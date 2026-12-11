#!/usr/bin/env python3
"""Confettis de papier en fin de bloc (profond, léger, fin de session), jamais pour un bloc oublié ni avec « réduire les animations »."""
import http.server, functools, threading, pathlib, json, os, shutil, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=h.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{h.server_address[1]}"
fails = []
def ok(c, m): print(("  ok  " if c else "  KO  ") + m); fails.append(m) if not c else None
S = {"projects": [], "tasks": [{"id": "t1", "name": "Rapport", "projectId": None, "upd": 1}], "currentTaskId": "t1", "settings": {"cap": 90, "warm": 7, "ritual": False}}
DEEP = "{id:'b1',taskId:'t1',start:Date.now()-20*60000,cap:90,warm:7,base:0,recenters:[],warmChimed:true}"
LIGHT = "{id:'b2',taskId:'t1',start:Date.now()-20*60000,light:true,cap:0,warm:0,base:0,recenters:[],longChimed:false}"
def init(active, seen="Date.now()"):
    return ("if(!sessionStorage.getItem('s')){const S=" + json.dumps(S) + ";S.active=" + active + ";localStorage.setItem('ultradien.v1',JSON.stringify({S,LOGS:{},NOTES:{items:[]}}));"
            "localStorage.setItem('ultradien.welcome','x');localStorage.setItem('ultradien.seen',String(" + seen + "));sessionStorage.setItem('s','1');}")
with sync_playwright() as p:
    chrome = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
    b = p.chromium.launch(executable_path=chrome, headless=True) if chrome else p.chromium.launch(headless=True)
    def run(active, click, label, reduce=False, seen="Date.now()", expect=True, shot=None):
        ctx = b.new_context(viewport={"width": 1180, "height": 900}, locale="fr-FR", reduced_motion="reduce" if reduce else "no-preference")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.add_init_script(init(active, seen))
        pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(400)
        pg.click(click); pg.wait_for_timeout(450)
        here = pg.locator("#confetti").count() == 1
        if shot and here: pg.screenshot(path=shot, clip={"x": 0, "y": 60, "width": 1180, "height": 760})
        ok(here == expect, f"{label} : {'confettis' if expect else 'pas de confettis'}")
        if here:
            pg.wait_for_timeout(2600); ok(pg.locator("#confetti").count() == 0, f"{label} : la toile disparaît ensuite")
        ok(not errs, f"{label} : aucune erreur JS {errs[:1]}"); ctx.close()
    run(DEEP, "#b-end", "fin de bloc profond", shot=os.environ.get("SHOT"))
    run(LIGHT, "#b-lp", "pause en mode léger")
    run(LIGHT, "#b-stop", "« Terminer la session » pendant un bloc léger")
    run(DEEP, "#b-end", "réduire les animations", reduce=True, expect=False)
    run(LIGHT, "#st-at", "bloc oublié rangé", seen="Date.now()-19*60000", expect=False)
    b.close()
h.shutdown(); print("ÉCHECS:", len(fails)); sys.exit(1 if fails else 0)
