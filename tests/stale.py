#!/usr/bin/env python3
"""Bloc resté ouvert pendant que l'appli était fermée : la question à la réouverture et ses trois réponses."""
import http.server, functools, threading, pathlib, json, os, shutil, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=h.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{h.server_address[1]}"
MIN = 60000
fails = []
def ok(c, m): print(("  ok  " if c else "  KO  ") + m); fails.append(m) if not c else None
def seed(active_js, seen_js):
    S = {"projects": [], "tasks": [{"id": "t1", "name": "Rapport", "projectId": None, "upd": 1}], "currentTaskId": "t1", "settings": {"cap": 90, "warm": 7, "ritual": False}}
    return ("if(!sessionStorage.getItem('seeded')){const S=" + json.dumps(S) + ";S.active=" + active_js + ";"
            "localStorage.setItem('ultradien.v1',JSON.stringify({S,LOGS:{},NOTES:{items:[]}}));"
            "localStorage.setItem('ultradien.welcome','x');"
            + (f"localStorage.setItem('ultradien.seen',String({seen_js}));" if seen_js else "") + "sessionStorage.setItem('seeded','1');}")
LIGHT = "{id:'b1',taskId:'t1',start:Date.now()-5*3600000,light:true,cap:0,warm:0,base:0,recenters:[],longChimed:false}"
DEEP = "{id:'b2',taskId:'t1',start:Date.now()-3*3600000,cap:90,warm:7,base:0,recenters:[],warmChimed:true}"
def sessions(pg): return pg.evaluate("Object.values(JSON.parse(localStorage.getItem('ultradien.v1')).LOGS).flatMap(l=>l.sessions)")
def active(pg): return pg.evaluate("JSON.parse(localStorage.getItem('ultradien.v1')).S.active")
with sync_playwright() as p:
    chrome = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
    b = p.chromium.launch(executable_path=chrome, headless=True) if chrome else p.chromium.launch(headless=True)
    def page(init):
        ctx = b.new_context(viewport={"width": 1180, "height": 900}, locale="fr-FR"); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.add_init_script(init)
        pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(500); return ctx, pg, errs
    # 1. bloc léger oublié : appli fermée 20 min après le début
    ctx, pg, errs = page(seed(LIGHT, "Date.now()-5*3600000+20*60000"))
    ok(pg.locator(".stale").is_visible(), "bloc léger oublié : la question s'affiche")
    ok(pg.locator("#b-stop").count() == 0, "les boutons du bloc sont remplacés par la question")
    pg.click("#st-at"); pg.wait_for_timeout(300); ss = sessions(pg)
    ok(active(pg) is None and len(ss) == 1 and abs(ss[0]["ms"] - 20*MIN) < 2000 and ss[0]["mode"] == "light", "« Arrêté vers… » enregistre 20 min en léger")
    ok(not errs, "aucune erreur JS " + str(errs[:2])); ctx.close()
    # 2. bloc profond oublié : « Bloc complet » plafonné à la durée choisie
    ctx, pg, errs = page(seed(DEEP, "Date.now()-3*3600000+30*60000"))
    ok("Bloc complet" in pg.locator("#st-now").inner_text(), "bloc profond dépassé : proposition « Bloc complet »")
    pg.click("#st-now"); pg.wait_for_timeout(300); ss = sessions(pg)
    ok(len(ss) == 1 and abs(ss[0]["ms"] - 90*MIN) < 2000, "« Bloc complet » enregistre 90 min, pas 3 h")
    ok(pg.locator("#review").count() == 0 and pg.evaluate("JSON.parse(localStorage.getItem('ultradien.v1')).S.pause") is None, "pas de bilan ni de pause fantômes")
    ctx.close()
    # 3. ne pas l'enregistrer
    ctx, pg, errs = page(seed(LIGHT, "Date.now()-5*3600000+20*60000"))
    pg.click("#st-drop"); pg.wait_for_timeout(300)
    ok(active(pg) is None and len(sessions(pg)) == 0, "« Ne pas l'enregistrer » efface le bloc sans rien compter"); ctx.close()
    # 4. appli restée ouverte (dernier signe de vie il y a 1 min) : pas de question
    ctx, pg, errs = page(seed(LIGHT, "Date.now()-60000"))
    ok(not pg.locator(".stale").is_visible() and pg.locator("#b-stop").count() == 1, "appli restée ouverte : pas de question"); ctx.close()
    # 5. bloc lancé sur un autre appareil : pas de question
    ctx, pg, errs = page(seed(LIGHT[:-1] + ",dev:'autre-appareil'}", "Date.now()-5*3600000+20*60000"))
    ok(not pg.locator(".stale").is_visible(), "bloc d'un autre appareil : pas de question"); ctx.close()
    # 6. le signe de vie est bien écrit
    ctx, pg, errs = page(seed("null", None))
    seen = pg.evaluate("+localStorage.getItem('ultradien.seen')")
    ok(seen > 0 and abs(seen - pg.evaluate("Date.now()")) < 20000, "l'appli note qu'elle est ouverte"); ctx.close()
    b.close()
h.shutdown(); print("ÉCHECS:", len(fails)); sys.exit(1 if fails else 0)
