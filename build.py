# Baut moki.html (alles in einer Datei, Bilder eingebettet). Aufruf: python3 build.py
import base64,re,json,os
_L={}
for _f in sorted(os.listdir("launchers")):
    if _f.endswith(".html"):
        _h=open(os.path.join("launchers",_f),encoding="utf-8").read()
        # Eingebettete iframes bekommen alle Berechtigungen (sonst "gamepad is disallowed by permissions policy")
        _h=re.sub(r'<iframe\b[^>]*>',lambda m: re.sub(r' allow="[^"]*"','',m.group(0)).replace('<iframe','<iframe allow="autoplay *; fullscreen *; gamepad *; pointer-lock *; clipboard-write *"',1),_h)
        _L[_f[:-5]]=_h
_LJ=json.dumps(_L,ensure_ascii=False).replace("<","\\u003c").replace(">","\\u003e").replace("\u2028","\\u2028").replace("\u2029","\\u2029")
r=lambda f:open(f,encoding="utf-8").read()
_BUILD=str(int(__import__("time").time()))   # Bau-Stempel: steckt als <meta name="moki-build"> ganz oben in der Seite und in watch.js
# ---------- App-Feed: steckt als <script id="moki-app-feed"> in moki.html (keine Extra-Datei). Neuigkeiten fuer die Android-App (Benachrichtigungen) ----------
# Die App laedt regelmaessig die Startseite und liest diesen Block und meldet neue Spiele und neue Updates. Aenderungen am Update-Text: app-update.json (neue "id" = neue Benachrichtigung).
_gs=open("games.js",encoding="utf-8").read()
_gs=_gs.split("window.MOKI_PRIVATE_GAMES")[0]   # Premium- und Fruehzugriff-Spiele gehoeren nicht in den oeffentlichen Feed
_ent=[(m.start(),m.group(1),m.group(2)) for m in re.finditer(r'\bid:\s*"([\w-]+)",\s*title:\s*"([^"]+)"',_gs)]
_games=[]
for _i,(_p,_id,_t) in enumerate(_ent):
    _end=_ent[_i+1][0] if _i+1<len(_ent) else len(_gs)
    _a=re.search(r'added:\s*"(\d{4}-\d\d-\d\d)"',_gs[_p:_end])
    _f=re.search(r'\bfrom:\s*"(\d{4}-\d\d-\d\d)"',_gs[_p:_end])
    if _f and _f.group(1)>__import__("datetime").date.today().isoformat(): continue   # noch gesperrte Spiele (z. B. Nikolaus-Geschenk) nicht ankuendigen
    _games.append({"id":_id,"title":_t,"added":_a.group(1) if _a else "2000-01-01"})
_games.sort(key=lambda x:x["added"],reverse=True)
try: _upd=json.load(open("app-update.json",encoding="utf-8"))
except Exception: _upd=None
_FEED=json.dumps({"v":1,"update":_upd,"games":_games[:12],"total":len(_games)},ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
_APKTAG=('<script type="text/plain" id="moki-apk">'+base64.b64encode(open("Moki.apk","rb").read()).decode()+'</script>\n') if os.path.exists("Moki.apk") else ""   # APK steckt in der Seite (Download ohne Extra-Datei)
_FEEDTAG='<script type="application/json" id="moki-app-feed">'+_FEED+'</script>\n'

h=r("index.html").replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="moki-build" content="'+_BUILD+'">',1).replace('<link rel="stylesheet" href="style.css">',"<style>\n"+r("style.css")+"\n</style>")
g=r("games.js")
g=re.sub(r'"([\w-]+\.(?:jpg|png))"',lambda m:'"data:image/'+('png' if m.group(1).endswith('.png') else 'jpeg')+';base64,'+base64.b64encode(open(m.group(1),"rb").read()).decode()+'"',g)
h=h.replace('<script src="games.js"></script>',"<script>\n"+g+"\n</script>").replace('<script src="app.js"></script>',"<script>window.MOKI_LAUNCH="+_LJ+";</script>\n<script>\n"+r("app.js")+"\n</script>").replace('<script src="intro.js"></script>',"<script>\n"+r("intro.js")+"\n</script>").replace('<script src="intro3d/intro3d.bundle.js"></script>',"<script>\n"+r("intro3d/intro3d.bundle.js").replace("</script","<\\/script")+"\n</script>").replace('<script src="megaintro.js"></script>',"<script>\n"+r("megaintro.js")+"\n</script>").replace('<script src="randomspin.js"></script>',"<script>\n"+r("randomspin.js")+"\n</script>").replace('<script src="stats.js"></script>',"<script>\n"+r("stats.js")+"\n</script>").replace('<script src="creations.js"></script>',"<script>\n"+r("creations.js")+"\n</script>").replace('<script src="config.js"></script>',"<script>\n"+r("config.js")+"\nwindow.MOKI_ENGINE = "+json.dumps(r("motifs.js")+"\n"+r("engine.js")).replace("<","\\u003c")+";\n</script>")
i=h.rindex("</body>");h=h[:i]+_FEEDTAG+_APKTAG+"<script>\n"+r("terms.js")+"\n</script>\n<script>\n"+r("challenge.js")+"\n</script>\n<script>\n"+r("announcements.js")+"\n</script>\n<script>\n"+r("tester.js")+"\n</script>\n<script>\n"+r("accounts.js")+"\n</script>\n<script>\n"+r("social.js")+"\n</script>\n<script>\n"+r("premium.js")+"\n</script>\n<script>\n"+r("loginupdate.js")+"\n</script>\n<script>\n"+r("premiumintro.js")+"\n</script>\n<script>\n"+r("nocopy.js")+"\n</script>\n<script>\n"+r("appcard.js")+"\n</script>\n<script>\n"+r("nikolaus.js")+"\n</script>\n<script>\n"+r("ghost.js")+"\n</script>\n<script>\n"+r("nf.js")+"\n</script>\n<script>\n"+r("watch.js").replace("__BUILD__",_BUILD)+"\n</script>\n<script>\n"+r("chat.js")+"\n</script>\n<script>\n"+r("offline.js")+"\n</script>\n"+h[i:]
open("moki.html","w",encoding="utf-8").write(h)

# ---------- Weihnachts-Ausgabe (moki_weinachten.html): gleiche Seite, dazu Winter-Design, Adventskalender, Weihnachts-Einleitung ----------
_mi="<script>\n"+r("megaintro.js")+"\n</script>"
assert _mi in h
import base64 as _b64
_mu=[("Jingle Bells","jingle-bells.mp3"),("Stille Nacht","stille-nacht.mp3"),("We Wish You a Merry Christmas","we-wish-you.mp3")]
_mj="window.MOKI_XMAS_MUSIC="+json.dumps([{"n":n,"u":"data:audio/mpeg;base64,"+_b64.b64encode(open("musik/"+f,"rb").read()).decode()} for n,f in _mu if os.path.exists("musik/"+f)])+";"
_xg=re.sub(r'"(xmas/[\w-]+\.jpg)"',lambda m:'"data:image/jpeg;base64,'+base64.b64encode(open(m.group(1),"rb").read()).decode()+'"',r("xmasgames.js"))
_xl={f[:-5]:re.sub(r'<iframe\b[^>]*>',lambda m:re.sub(r' allow="[^"]*"','',m.group(0)).replace('<iframe','<iframe allow="autoplay *; fullscreen *; gamepad *; pointer-lock *; clipboard-write *"',1),open("xmas/launchers/"+f,encoding="utf-8").read()) for f in sorted(os.listdir("xmas/launchers")) if f.endswith(".html")}
_xj=json.dumps(_xl,ensure_ascii=False).replace("<","\\u003c").replace(">","\\u003e").replace("\u2028","\\u2028").replace("\u2029","\\u2029")
_xm="<script>\n"+_mj+"\n"+_xg+"\nwindow.MOKI_LAUNCH=Object.assign(window.MOKI_LAUNCH||{},"+_xj+");\n"+r("advent.js")+"\n"+r("stickmen.js")+"\n"+r("playground.js")+"\n</script>"
if os.path.exists("xmasintro.js"): _xm+="\n<script>\n"+r("xmasintro.js")+"\n</script>"
x=h.replace(_mi,_xm).replace("moki-intro-v3","moki-xmas-intro-v1").replace("</head>","<style>\n"+r("weihnachten.css")+"\n</style>\n</head>",1)
open("moki_weinachten.html","w",encoding="utf-8").write(x)


# ---------- Studio (studio.html) ----------
import json
studio=r("studio-src.html")
idx=r("index.html")
links="\n".join(re.findall(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>',idx))
logo=r("logo/moki-logo.svg").replace('id="mg"','id="slg"').replace('url(#mg)','url(#slg)').replace(' xmlns="http://www.w3.org/2000/svg"','').replace('role="img" aria-label="Moki"','aria-hidden="true"')
eng=json.dumps(r("motifs.js")+"\n"+r("engine.js")).replace("<","\\u003c")
studio=studio.replace("<!--ICON-->",links).replace("<!--LOGO-->",logo).replace("/*CSS*/",r("studio.css"))
studio=studio.replace("/*CONFIG*/",r("config.js")+"\nwindow.MOKI_ENGINE = "+eng+";")
studio=studio.replace("/*JS*/",r("terms.js")+"\n"+r("motifs.js")+"\n"+r("studio-icons.js")+"\n"+r("studio-core.js")+"\n"+r("studio-model.js")+"\n"+r("studio-builder.js")+"\n"+r("studio-main.js")+"\n"+r("studio-extras.js")+"\nwindow.MOKI_NF_STUDIO=true;\n"+r("ghost.js")+"\n"+r("nf.js"))
open("studio.html","w",encoding="utf-8").write(studio)
