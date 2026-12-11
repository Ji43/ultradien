#!/usr/bin/env python3
"""Test de fumée d'Ultradien (Playwright + Chrome), sans réseau ni Supabase.

    pip install playwright          # une fois ; Chrome doit être installé (ou: playwright install chromium)
    python3 tests/smoke.py          # teste index.html et dist/ultradien-hors-ligne.html
    CHROME=/chemin/vers/chrome python3 tests/smoke.py

Vérifie : la source et index.html sont synchronisés, aucune erreur JS, onglets, ajout de tâche,
persistance après rechargement, démarrage d'un bloc, onglet Notes, et rendu mobile (pas de défilement horizontal).
"""
import functools, http.server, os, pathlib, shutil, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(ok, msg):
    print(("  ok  " if ok else "  KO  ") + msg)
    if not ok: fails.append(msg)

# 1. le build est à jour
r = subprocess.run([sys.executable, "-I", str(ROOT / "build.py"), "--check"], capture_output=True, text=True)
check(r.returncode == 0, "index.html correspond à src/ (python3 build.py --check)")
subprocess.run([sys.executable, "-I", str(ROOT / "build.py"), "--offline"], check=True, capture_output=True)

# 2. petit serveur statique
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}"

def run(p, page_path):
    print(f"\n== {page_path}")
    chrome = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
    b = p.chromium.launch(executable_path=chrome, headless=True) if chrome else p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1280, "height": 900}, locale="fr-FR", service_workers="allow")
    page = ctx.new_page(); errs = []
    page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    page.on("console", lambda m: errs.append(f"console.error: {m.text}") if m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text else None)
    # ressources introuvables : seul l'audio NSDR (facultatif) peut manquer dans la variante hors ligne
    page.on("response", lambda r: errs.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "favicon" not in r.url and not r.url.endswith("audio/nsdr.mp3") else None)
    page.goto(f"{base}/{page_path}"); page.wait_for_selector("#tab-focus")
    check(page.title() != "" , "la page s'ouvre")
    check(page.locator("#tab-notes").count() == 1 and page.locator("#tab-hist").count() == 1, "onglets Concentration / Notes / Historique")

    page.fill("#add-name", "Tâche de test"); page.click("#add-btn")
    check(page.locator("#groups").inner_text().count("Tâche de test") >= 1, "ajout d'une tâche")

    page.reload(); page.wait_for_selector("#tab-focus")
    check("Tâche de test" in page.locator("#groups").inner_text(), "la tâche survit au rechargement (persistance locale)")

    if page.locator("#b-start").count():
        page.click("#b-start"); page.wait_for_timeout(600)
        st = page.evaluate("JSON.parse(localStorage.getItem('ultradien.v1')||'{}')")
        S = st.get("S", {})
        check(bool(S.get("active") or S.get("rite")), "démarrer lance un bloc (ou son rituel)")
    else:
        check(False, "bouton #b-start introuvable")

    page.click("#tab-notes"); page.wait_for_timeout(200)
    check(page.locator("#view-notes").is_visible(), "onglet Notes")
    page.click("#tab-hist"); page.wait_for_timeout(200)
    check(page.locator("#view-hist").is_visible(), "onglet Historique")

    page.set_viewport_size({"width": 390, "height": 800}); page.click("#tab-focus"); page.wait_for_timeout(300)
    over = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check(over <= 1, f"pas de défilement horizontal en largeur téléphone (débordement : {over}px)")

    check(not errs, "aucune erreur JS" + ("" if not errs else " -> " + " | ".join(errs[:3])))
    b.close()

with sync_playwright() as p:
    run(p, "index.html")
    run(p, "dist/ultradien-hors-ligne.html")
srv.shutdown()
print("\n" + ("TOUT EST OK" if not fails else f"{len(fails)} ÉCHEC(S)"))
sys.exit(1 if fails else 0)
