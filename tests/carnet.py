import http.server, functools, threading, pathlib, json, time, random, datetime, os, shutil, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(ROOT)))
threading.Thread(target=h.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{h.server_address[1]}"
random.seed(4); MIN=60000
now=datetime.datetime.now()
S={"projects":[{"id":"p1","name":"Arabe","ink":"lav","upd":1},{"id":"p2","name":"SolarWinds","ink":"aqua","upd":1},{"id":"p3","name":"IODAS","ink":"butter","upd":1}],
   "tasks":[{"id":"t1","name":"Leçon de grammaire","projectId":"p1","upd":1},{"id":"t2","name":"Scénarios WPM","projectId":"p2","upd":1},{"id":"t3","name":"Courriers MDPH","projectId":"p3","upd":1,"mode":"light"},{"id":"t4","name":"Lecture","projectId":None,"upd":1}],
   "currentTaskId":"t1","settings":{"cap":90,"warm":7,"ritual":False}}
LOGS={}
for back in range(1,330):
    d=now-datetime.timedelta(days=back)
    if random.random()<0.45: continue
    for j in range(random.randint(1,4)):
        st=d.replace(hour=8+2*j,minute=0,second=0,microsecond=0); ms=random.choice([10,15,30,45,60,90])*MIN
        t=random.choice(["t1","t1","t2","t3","t4"]); s={"id":f"s{back}_{j}","taskId":t,"start":int(st.timestamp()*1000),"end":int(st.timestamp()*1000)+ms,"ms":ms,"recenters":random.randint(0,3)}
        if t=="t3": s["mode"]="light"
        if random.random()<.6: s["focus"]=random.randint(1,4)
        k=f"log-{st.year}-{st.month:02d}"; LOGS.setdefault(k,{"sessions":[]})["sessions"].append(s)
# aujourd'hui : 2 blocs déjà faits
for j,mins in enumerate([45,25]):
    st=now.replace(hour=7,minute=0)+datetime.timedelta(hours=j); ms=mins*MIN
    k=f"log-{st.year}-{st.month:02d}"; LOGS.setdefault(k,{"sessions":[]})["sessions"].append({"id":f"today{j}","taskId":"t1" if j==0 else "t2","start":int(st.timestamp()*1000),"end":int(st.timestamp()*1000)+ms,"ms":ms,"recenters":1,"focus":3})
NOTES={"items":[{"id":"n1","text":"Penser à relancer Nexpublica","at":int(time.time()*1000)-3600000,"upd":1}]}
seed=json.dumps({"S":S,"LOGS":LOGS,"NOTES":NOTES})
fails=[]
def ok(c,m): print(("  ok  " if c else "  KO  ")+m); fails.append(m) if not c else None
init=f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('ultradien.v1',{json.dumps(seed)});localStorage.setItem('ultradien.welcome',(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))(new Date()));sessionStorage.setItem('seeded','1');}}"
with sync_playwright() as p:
    b=(p.chromium.launch(executable_path=(os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")),headless=True) if (os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")) else p.chromium.launch(headless=True))
    ctx=b.new_context(viewport={"width":1180,"height":1000},locale="fr-FR"); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.add_init_script(init)
    pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(300)
    ok(pg.locator("#tab-hist").inner_text()=="Carnet","onglet renommé « Carnet »")
    pg.click("#tab-hist"); pg.wait_for_timeout(400)
    n_on=pg.locator("#year-grid .yc.on").count(); ok(n_on>50, f"grille remplie depuis l'historique ({n_on} jours)")
    ok(pg.locator("#daypage .stamp").count()==2, "page d'aujourd'hui : 2 tampons")
    ok("Notes du jour" in pg.locator("#daypage").inner_text(), "notes du jour affichées")
    # clavier : flèche gauche = veille
    pg.locator("#year-grid [tabindex='0']").focus(); pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(150)
    yday=(now-datetime.timedelta(days=1)); ok(pg.evaluate("document.activeElement.dataset.day")==yday.strftime("%Y-%m-%d"), "flèche gauche : jour précédent")
    pg.keyboard.press("ArrowUp"); pg.wait_for_timeout(150)
    ok(pg.evaluate("document.activeElement.dataset.day")[:7]!=yday.strftime("%Y-%m"), "flèche haut : mois précédent")
    ok(pg.evaluate("[...document.querySelectorAll('#year-grid [tabindex=\"0\"]')].length")==1, "une seule case dans l'ordre de tabulation")
    # année précédente
    if not pg.locator("#year-prev").is_disabled():
        pg.click("#year-prev"); pg.wait_for_timeout(300); ok(pg.locator("#year-label").inner_text()==str(now.year-1), "année précédente")
        pg.click("#year-next"); pg.wait_for_timeout(300)
    ok(pg.locator("#year-next").is_disabled(), "pas d'année future")
    # sections existantes toujours là
    for sel in ["#summary","#chart","#totals","#journal","#backup-acc"]: ok(pg.locator(sel).count()==1, f"section conservée {sel}")
    # clôture de session -> page du jour animée dans Concentration
    pg.click("#tab-focus"); pg.wait_for_timeout(200)
    pg.evaluate("""()=>{ const o=JSON.parse(localStorage.getItem('ultradien.v1')); o.S.active={id:'live1',taskId:'t3',start:Date.now()-12*60000,light:true,cap:0,warm:0,base:0,recenters:[],longChimed:false}; localStorage.setItem('ultradien.v1',JSON.stringify(o)); localStorage.setItem('ultradien.seen',String(Date.now())); }""")
    pg.reload(); pg.wait_for_selector("#tab-focus"); pg.wait_for_timeout(400)
    pg.click("#b-stop"); pg.wait_for_timeout(300)
    ok(pg.locator("#b-close").count()==0 and pg.locator("#next-step").count()==0, "« Terminer la session » clôture en un seul clic")
    ok(pg.locator("#today-page").is_visible(), "page du jour affichée après « Terminer la session »")
    ok(pg.locator("#today-page .stamp.press").count()==3, "tampons animés à la clôture (le bloc en cours est compté)")
    ok("Prochaine étape" not in pg.locator("#today-page").inner_text(), "plus de prochaine étape sur la page du jour")
    pg.click("#dp-open"); pg.wait_for_timeout(300); ok(pg.locator("#view-hist").is_visible(), "« Ouvrir le carnet » bascule sur l'onglet")
    ok(not errs, "aucune erreur JS "+str(errs[:2])); ctx.close()
    # mobile
    ctx=b.new_context(viewport={"width":390,"height":844},locale="fr-FR"); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.add_init_script(init)
    pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.click("#tab-hist"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1, "mobile : pas de débordement horizontal")
    ok(not errs, "mobile : aucune erreur JS"); ctx.close()
    # tablette paysage
    ctx=b.new_context(viewport={"width":1280,"height":800},locale="fr-FR"); pg=ctx.new_page(); pg.add_init_script(init)
    pg.goto(f"{base}/index.html"); pg.wait_for_selector("#tab-focus"); pg.click("#tab-hist"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1, "tablette paysage : pas de débordement"); ctx.close()
    b.close()
h.shutdown(); print("ÉCHECS:",len(fails)); sys.exit(1 if fails else 0)
