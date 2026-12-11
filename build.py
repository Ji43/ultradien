#!/usr/bin/env python3
"""Assemble l'appli à partir de src/.

    python3 build.py            -> ./index.html          (version PWA : synchro Supabase + installation)
    python3 build.py --offline  -> dist/ultradien-hors-ligne.html  (un seul fichier, sans synchro)
    python3 build.py --bump     -> idem + incrémente VERSION dans sw.js (à faire à chaque mise en ligne)
    python3 build.py --check    -> reconstruit en mémoire et compare avec ./index.html (aucune écriture)

Marqueurs de src/ultradien.src.html :
    /*%%FONTS%%*/            polices Patrick Hand (fonts/*.woff2 en base64, modèle src/fonts.css.tpl)
    <!--%%INSTALLBTN%%-->    bouton « Installer » de l'en-tête        (src/pwa/install-btn.part.html)
    <!--%%SYNCUI%%-->        lignes « Installer » + « Synchronisation » du panneau (src/pwa/ui.part.html)
    /*%%SYNC%%*/             synchro Supabase, installation, service worker (src/pwa/sync.part.js)
"""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
rd = lambda p: p.read_text(encoding="utf-8")

OFFLINE_HEAD = ('<!doctype html><html lang="fr"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
                '<meta name="theme-color" content="#FFFFFF"></head><body>')

def fonts_css():
    css = rd(SRC / "fonts.css.tpl").rstrip("\n").split("\n")
    names = ["patrick-hand-latin", "patrick-hand-latin-ext"]
    out = []
    for line, n in zip(css, names):
        b64 = base64.b64encode((ROOT / "fonts" / f"{n}.woff2").read_bytes()).decode()
        out.append(line.replace("%%B64%%", b64))
    return "\n".join(out)

def assemble(offline=False):
    src = rd(SRC / "ultradien.src.html")
    for marker in ("/*%%FONTS%%*/", "<!--%%INSTALLBTN%%-->", "<!--%%SYNCUI%%-->", "/*%%SYNC%%*/"):
        assert src.count(marker) == 1, f"marqueur {marker} attendu une seule fois dans la source"
    src = src.replace("/*%%FONTS%%*/", fonts_css())
    if offline:
        src = src.replace("          <!--%%SYNCUI%%-->\n", "").replace("    <!--%%INSTALLBTN%%-->\n", "").replace("/*%%SYNC%%*/\n", "")
        head = OFFLINE_HEAD
    else:
        src = src.replace("<!--%%INSTALLBTN%%-->", rd(SRC / "pwa" / "install-btn.part.html").rstrip("\n"))
        src = src.replace("          <!--%%SYNCUI%%-->", rd(SRC / "pwa" / "ui.part.html").rstrip("\n"))
        src = src.replace("/*%%SYNC%%*/", rd(SRC / "pwa" / "sync.part.js").rstrip("\n"))
        head = rd(SRC / "head.html")
    return head + src

def bump_sw():
    p = ROOT / "sw.js"; s = rd(p)
    m = re.search(r'const VERSION = "ultradien-v(\d+)"', s); assert m, "VERSION introuvable dans sw.js"
    new = int(m.group(1)) + 1
    p.write_text(s.replace(m.group(0), f'const VERSION = "ultradien-v{new}"'), encoding="utf-8")
    return new

def main(argv):
    if "--check" in argv:
        ok = assemble() == rd(ROOT / "index.html")
        print("index.html à jour avec src/" if ok else "index.html DIFFÈRE de ce que produirait src/ : relance python3 build.py")
        return 0 if ok else 1
    if "--offline" in argv:
        (ROOT / "dist").mkdir(exist_ok=True)
        out = ROOT / "dist" / "ultradien-hors-ligne.html"
    else:
        out = ROOT / "index.html"
    out.write_text(assemble("--offline" in argv), encoding="utf-8")
    print(f"écrit {out.relative_to(ROOT)} ({out.stat().st_size // 1024} Ko)")
    if "--bump" in argv:
        print(f"service worker -> ultradien-v{bump_sw()}")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
