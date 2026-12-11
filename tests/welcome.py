import http.server, functools, threading, pathlib, json, time, os, shutil, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(ROOT)))
threading.Thread(target=h.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{h.server_address[1]}"
DAY=86400000
def seed(days_ago, nxt="Relire la règle du marfūʿ, puis l'exercice 3"):
    now=int(time.time()*1000); end=now-days_ago*DAY; start=end-45*60000
    import datetime
    d=datetime.datetime.fromtimestamp(start/1000); mk=f"log-{d.year}-{d.month:02d}"
    S={"projects":[{"id":"p1","name":"Arabe","ink":"lav","upd":1}],
       "tasks":[{"id":"t1","name":"Leçon de grammaire","projectId":"p1","next":nxt,"upd":1},{"id":"t2","name":"Autre tâche","projectId":None,"upd":1}],
       "currentTaskId":"t2","settings":{"cap":90,"warm":7,"ritual":True}}
    LOGS={mk:{"sessions":[{"id":"s1","taskId":"t1","start":start,"end":end,"ms":45*60000,"recenters":0}]}}
    return json.dumps({"S":S,"LOGS":LOGS,"NOTES":{"items":[]}})
fails=[]
def ok(c,m): print(("  ok  " if c else "  KO  ")+m); fails.append(m) if not c else None
with sync_playwright() as p:
    b=(p.chromium.launch(executable_path=(os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")),headless=True) if (os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")) else p.chromium.launch(headless=True))
    for days,expect in [(1,"Tu en étais là"),(3,"Tu en étais là"),(4,"Bon retour"),(30,"Bon retour")]:
        ctx=b.new_context(viewport={"width":1180,"height":900},locale="fr-FR"); pg=ctx.new_page(); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.add_init_script(f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('ultradien.v1',{json.dumps(seed(days))});sessionStorage.setItem('seeded','1');}}")
        pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(300)
        vis=pg.locator("#welcome").is_visible(); h2=pg.locator("#welcome-h").inner_text() if vis else ""
        ok(vis and h2==expect, f"dernier bloc il y a {days} j -> « {h2} » (attendu « {expect} »)")
        if days==1:
            ok("Dernier bloc" in pg.locator("#welcome").inner_text() and "45 min" in pg.locator("#welcome").inner_text(), "dernier bloc de la tâche affiché")
            ok("Relire la règle" not in pg.locator("#welcome").inner_text(), "plus de prochaine étape affichée")
            ok("Leçon de grammaire" in pg.locator("#welcome").inner_text(), "dernière tâche affichée (et non la tâche courante)")
            pg.click("#w-go"); pg.wait_for_timeout(300)
            st=pg.evaluate("JSON.parse(localStorage.getItem('ultradien.v1')).S")
            ok(st.get("currentTaskId")=="t1" and bool(st.get("rite") or st.get("active")), "« Reprendre » sélectionne la tâche et lance le bloc")
            ok(not pg.locator("#welcome").is_visible(), "la carte disparaît pendant le bloc")
            pg.click("#b-x") if pg.locator("#b-x").count() else None; pg.wait_for_timeout(200)
            pg.reload(); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(300)
            ok(not pg.locator("#welcome").is_visible(), "pas de nouvelle carte le même jour après rechargement")
        if days==30:
            pg.click("#w-later"); pg.wait_for_timeout(200)
            ok(not pg.locator("#welcome").is_visible(), "« Autre chose » ferme la carte")
            pg.reload(); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(300)
            ok(not pg.locator("#welcome").is_visible(), "elle ne revient pas après rechargement")
        ok(not errs, "aucune erreur JS "+str(errs[:2]))
        ctx.close()
    # mobile + aucun historique
    ctx=b.new_context(viewport={"width":390,"height":800},locale="fr-FR"); pg=ctx.new_page()
    pg.add_init_script(f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('ultradien.v1',{json.dumps(seed(30))});sessionStorage.setItem('seeded','1');}}")
    pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1, "mobile : pas de débordement horizontal")
    ctx=b.new_context(viewport={"width":1180,"height":900}); pg=ctx.new_page(); pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(200)
    ok(not pg.locator("#welcome").is_visible(), "nouvel utilisateur sans historique : pas de carte"); ctx.close()
    b.close()
h.shutdown(); print("ÉCHECS:",len(fails)); sys.exit(1 if fails else 0)
