# Baut moki.html (alles in einer Datei, Bilder eingebettet). Aufruf: python3 build.py
import base64,re,json,os,hashlib,shutil,subprocess,io
# ---------- Bandbreite: grosse Teile liegen als Dateien mit Inhalts-Hash in moki-assets/ (1 Jahr Cache), die Seite bleibt klein ----------
shutil.rmtree("moki-assets",ignore_errors=True);os.makedirs("moki-assets")
# Was im Chat alles geschickt werden kann ausser Spielen: [Anfang der Kennung, Name, Bild (rakete, wrapped, spiel, neu)]. Aeltere Versionen schlagen hier nach (neu/inhalt.js).
INHALT_SORTEN=[["silvester-","Neujahrsrakete","rakete"],["wrapped-","Moki Wrapped","wrapped"]]
def _inhalte():
    q=open("games.js",encoding="utf-8").read().split("window.MOKI_PRIVATE_GAMES")[0]+open("xmasgames.js",encoding="utf-8").read()
    g=dict(re.findall(r'\bid"?:\s*"([a-z0-9-]+)",\s*"?title"?:\s*"([^"]+)"',q))
    open("moki-assets/inhalte.json","w",encoding="utf-8").write(json.dumps({"s":INHALT_SORTEN,"g":g},ensure_ascii=False,separators=(",",":")));return len(g)
def _asset(data,ext,name=""):
    hs=hashlib.sha256(data).hexdigest()[:12];fn=(name+"-" if name else "moki-")+hs+"."+ext
    open("moki-assets/"+fn,"wb").write(data);return "./moki-assets/"+fn
def _wp(path):   # Bild -> WebP als data-URI
    from PIL import Image
    im=Image.open(path);im=im.convert("RGBA" if im.mode in("RGBA","LA","P") else "RGB");b=io.BytesIO();im.save(b,"WEBP",quality=80,method=6)
    return "data:image/webp;base64,"+base64.b64encode(b.getvalue()).decode()
_BIGL=300000   # Launcher ueber ~300 KB werden erst beim Spielstart nachgeladen (haelt die Seite klein)
_LURL={}
_L={}
for _f in sorted(os.listdir("launchers")):
    if _f.endswith(".html"):
        _h=open(os.path.join("launchers",_f),encoding="utf-8").read()
        # Eingebettete iframes bekommen alle Berechtigungen (sonst "gamepad is disallowed by permissions policy")
        _h=re.sub(r'<iframe\b[^>]*>',lambda m: re.sub(r' allow="[^"]*"','',m.group(0)).replace('<iframe','<iframe allow="autoplay *; fullscreen *; gamepad *; pointer-lock *; clipboard-write *"',1),_h)
        if len(_h.encode())>_BIGL: _LURL[_f[:-5]]=_asset(_h.encode(),"html",_f[:-5]); continue
        _L[_f[:-5]]=_h
# Premium-Spiele und Fruehzugriff vor dem Freigabetag kommen NIE in die Seite. Sie liegen nur in der Datenbank (Tabelle moki_launcher), Funktion moki_launch prueft Premium.
_pgs=re.split(r'\n  \{',re.sub(r'(?m)^\s*//.*$',"",open("games.js",encoding="utf-8").read()).split("window.MOKI_PRIVATE_GAMES")[1].split("window.MOKI_SITES")[0])
_today=__import__("datetime").date.today().isoformat()
for _p in _pgs:
    _pid=re.search(r'\bid:\s*"([\w-]+)"',_p)
    if not _pid: continue
    _rel=re.search(r'\brelease:\s*"(\d{4}-\d\d-\d\d)"',_p)
    if 'access: "premium"' in _p or ("early: true" in _p and _rel and _rel.group(1)>_today): _L.pop(_pid.group(1),None);_LURL.pop(_pid.group(1),None);print("gesperrt, nicht in der Seite:",_pid.group(1))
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
_apkb=open("Moki.apk","rb").read() if os.path.exists("Moki.apk") else b""
_APKTAG=('<meta name="moki-apk" content="'+_asset(_apkb,"apk","moki")+'" data-mb="'+("%.1f"%(len(_apkb)/1048576)).replace(".",",")+' MB">\n') if _apkb else ""   # APK steckt in der Seite (Download ohne Extra-Datei)
_FEEDTAG='<script type="application/json" id="moki-app-feed">'+_FEED+'</script>\n'

h=r("index.html").replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="moki-build" content="'+_BUILD+'">',1).replace('<link rel="stylesheet" href="style.css">',"<style>\n"+r("style.css")+"\n</style>")
g=r("games.js")
g=re.sub(r'"([\w-]+\.(?:jpg|png))"',lambda m:'"'+_wp(m.group(1))+'"',g)
h=h.replace('<script src="games.js"></script>',"<script>\n"+g+"\n</script>").replace('<script src="app.js"></script>',"<script>window.MOKI_LAUNCH="+_LJ+";window.MOKI_LAUNCH_URL="+json.dumps(_LURL)+";</script>\n<script>\n"+r("app.js")+"\n</script>").replace('<script src="intro.js"></script>',"<script>\n"+r("intro.js")+"\n</script>").replace('<script src="intro3d/intro3d.bundle.js"></script>',"<script>\n"+r("intro3d/intro3d.bundle.js").replace("</script","<\\/script")+"\n</script>").replace('<script src="megaintro.js"></script>',"<script>\n"+r("megaintro.js")+"\n</script>").replace('<script src="randomspin.js"></script>',"<script>\n"+r("randomspin.js")+"\n</script>").replace('<script src="stats.js"></script>',"<script>\n"+r("stats.js")+"\n</script>").replace('<script src="creations.js"></script>',"<script>\n"+r("creations.js")+"\n</script>").replace('<script src="config.js"></script>',"<script>\n"+r("config.js")+"\nwindow.MOKI_ENGINE = "+json.dumps(r("motifs.js")+"\n"+r("engine.js")).replace("<","\\u003c")+";\n</script>")
i=h.rindex("</body>");h=h[:i]+_FEEDTAG+_APKTAG+"<script>\n"+r("terms.js")+"\n</script>\n<script>\n"+r("challenge.js")+"\n</script>\n<script>\n"+r("announcements.js")+"\n</script>\n<script>\n"+r("tester.js")+"\n</script>\n<script>\n"+r("accounts.js")+"\n</script>\n<script>\n"+r("ban.js")+"\n</script>\n<script>\n"+r("social.js")+"\n</script>\n<script>\n"+r("premium.js")+"\n</script>\n<script>\n"+r("plinks.js")+"\n</script>\n<script>\n"+r("loginupdate.js")+"\n</script>\n<script>\n"+r("premiumintro.js")+"\n</script>\n<script>\n"+r("nocopy.js")+"\n</script>\n<script>\n"+r("appcard.js")+"\n</script>\n<script>\n"+r("nikolaus.js")+"\n</script>\n<script>\n"+r("gift.js")+"\n</script>\n<script>\n"+r("earlypopup.js")+"\n</script>\n<script>\n"+r("ghost.js")+"\n</script>\n<script>\n"+r("nf.js")+"\n</script>\n<script>\n"+r("watch.js").replace("__BUILD__",_BUILD)+"\n</script>\n<script>\n"+r("chat.js")+"\n</script>\n<script>\n"+r("offline.js")+"\n</script>\n"+h[i:]
open("moki.html","w",encoding="utf-8").write(h)

# ---------- Neues Design (moki_neu.html): gleicher Code, neue Oberflaeche. Vorerst nur zum lokalen Testen: alles eingebettet, kommt in keinen Upload-Ordner ----------
def _ncol():   # kraeftigste Farbe je Titelbild
    from PIL import Image
    import colorsys
    o={}
    for m in re.finditer(r'\bid:\s*"([\w-]+)".*?\bimage:\s*"([\w-]+\.(?:jpg|png))"',r("games.js"),re.S):
        p=Image.open(m.group(2)).convert("RGB").resize((40,40)).quantize(8).convert("RGB").getcolors(1600)
        def sc(c): _,s,v=colorsys.rgb_to_hsv(*[x/255 for x in c[1]]);return c[0]*(s*s+.02)*(.2+v)
        o[m.group(1)]="#%02x%02x%02x"%max(p,key=sc)[1]
    return o
def _neu(h,xm=""):   # xm = Skripte der Weihnachts-Ausgabe: dann bleibt die Weihnachts-Einleitung drin
    a=h.index("<header>");b=h.index("</header>")+9;hd=h[a:b]
    logo=re.search(r'<a class="logo".*?</a>',hd,re.S).group(0);btn=dict(re.findall(r'(?s)(<button id="(?:rnd|inv|acc)".*?</button>)()',hd));rnd,inv,acc=[x for x in btn]
    I=json.loads(r("neu/icons.js").split("window.MOKI_NIC=",1)[1].rstrip().rstrip(";"));ic=lambda n:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>'
    acc=acc.replace('class="rndbtn"','class="rndbtn n-acc"').replace("<svg",'<i class="n-ring" aria-hidden="true"></i><svg',1)
    hd='<header><div class="n-hin">'+logo+'<div class="search" role="search">'+ic("find")+'<input id="q" type="search" placeholder="Spiel suchen" autocomplete="off" spellcheck="false" aria-label="Spiel suchen" role="combobox" aria-expanded="false" aria-controls="n-hits"><kbd>/</kbd><div class="n-hits" id="n-hits" role="listbox" hidden></div></div>'+rnd+inv+'<button class="n-ib n-dot" type="button" data-a="friends" aria-label="Freunde und Chats">'+ic("chat")+'</button>'+acc+'</div></header>'
    h=h[:a]+hd+h[b:]
    bot='<nav class="n-bot" aria-label="Schnellleiste"><button type="button" data-ncat="Alle">'+ic("home")+'Start</button><button type="button" data-ncat="__fav">'+ic("star")+'Favoriten</button><button type="button" class="mid" data-a="rnd">'+ic("mix")+'Zufall</button><button type="button" class="n-dot" data-a="friends">'+ic("chat")+'Chats</button><button type="button" data-a="me">'+ic("user")+'Profil</button></nav>'
    ap="<script>\n"+r("app.js")+"\n</script>";assert ap in h
    h=h.replace(ap,bot+"\n"+ap+"\n<script>\n"+r("neu/icons.js")+r("neu/abzeichen-liste.js")+r("neu/abzeichen-form.js")+"window.MOKI_NCOL="+json.dumps(_ncol())+";\n"+r("neu/neu.js").replace("/*INHALT*/",r("neu/inhalt.js").replace("__INHALT_SORTEN__",json.dumps(INHALT_SORTEN,ensure_ascii=False))).replace("/*PROFIL*/",r("neu/profil.js")+r("neu/abzeichen.js")+r("neu/vierhundertvier.js")+r("neu/menus.js"))+"\n</script>",1)
    css=r("neu/neu.css").replace("__FONT__",base64.b64encode(open("neu/inter.woff2","rb").read()).decode())
    # Bildschirme aelterer Updates raus: Wartung/Countdown, Update-Uebersicht, Kino-Einleitung, Konto-Update, Premium-Trailer, Nikolaus-Gewinner
    if not xm: h,c=re.subn(r'<script>\n\(function \(\) \{\n  // Mega-Intro.*?</script>\n','',h,count=1,flags=re.S);assert c==1
    a=h.index('<div id="intro"');b=h.index("<header>",a);assert '<div id="upd"' in h[a:b];h=h[:a]+h[b:]
    for f in("intro","megaintro","loginupdate","premiumintro"):
        t="<script>\n"+r(f+".js")+"\n</script>";assert t in h,f;h=h.replace(t,xm if f=="megaintro" else "",1)
    t='<a class="pback" href="#/">&larr; Back to Moki</a>';assert t in h;h=h.replace(t,'<a class="pback" href="#/" aria-label="Zurück zu Moki">'+ic("back")+'<span>Zurück zu Moki</span></a><button class="n-ib n-dot" type="button" data-a="friends" aria-label="Chats">'+ic("chat")+'</button>',1)
    t="refreshHome(); maybeWon();";assert t in h;h=h.replace(t,"refreshHome();",1)
    if xm: h=h.replace("moki-intro-v3","moki-xmas-intro-v1");css=r("weihnachten.css")+"\n"+css+"\n"+r("neu/xmas.css")
    return h.replace("</head>","<style>\n"+css+"\n</style>\n</head>",1)
def _lokal(_n):   # lokal (file://) klappt kein Nachladen: grosse Spiele direkt einbetten
  for _k,_u in _LURL.items():
    _n=_n.replace("window.MOKI_LAUNCH=","window.MOKI_LAUNCH_BIG=Object.assign(window.MOKI_LAUNCH_BIG||{},"+json.dumps({_k:open(_u,encoding="utf-8").read()},ensure_ascii=False).replace("<","\\u003c").replace("\u2028","\\u2028").replace("\u2029","\\u2029")+");window.MOKI_LAUNCH=",1).replace(";window.MOKI_LAUNCH_URL=",";Object.assign(window.MOKI_LAUNCH,window.MOKI_LAUNCH_BIG);window.MOKI_LAUNCH_URL=",1)
  return _n
_xg=re.sub(r'"(xmas/[\w-]+\.jpg)"',lambda m:'"'+_wp(m.group(1))+'"',r("xmasgames.js"))
_xl={f[:-5]:re.sub(r'<iframe\b[^>]*>',lambda m:re.sub(r' allow="[^"]*"','',m.group(0)).replace('<iframe','<iframe allow="autoplay *; fullscreen *; gamepad *; pointer-lock *; clipboard-write *"',1),open("xmas/launchers/"+f,encoding="utf-8").read()) for f in sorted(os.listdir("xmas/launchers")) if f.endswith(".html")}
# Normale Ausgabe nach Weihnachten: alle Kalenderspiele stehen fest in der Liste, fuer alle, 7 Tage mit NEU-Schild
_KDATE="2026-12-24"   # ab wann das NEU-Schild zaehlt
def _mit_kalender(h):
    from PIL import Image
    import colorsys
    def farbe(f):
        p=Image.open(f).convert("RGB").resize((40,40)).quantize(8).convert("RGB").getcolors(1600)
        def sc(c): _,a,v=colorsys.rgb_to_hsv(*[x/255 for x in c[1]]);return c[0]*(a*a+.02)*(.2+v)
        c=max(p,key=sc)[1];return ["#%02x%02x%02x"%c,"#%02x%02x%02x"%tuple(int(x*.45) for x in c)]
    src=r("xmasgames.js");cols={m.group(1):farbe(m.group(2)) for m in re.finditer(r'\bid: "([\w-]+)".*?image: "(xmas/[\w-]+\.jpg)"',src)}
    assert len(cols)==len(_xl) and set(cols)==set(_xl),set(cols)^set(_xl)
    lst=_xg.split("window.MOKI_XMAS_GAMES = ",1)[1].rstrip().rstrip(";");C=json.dumps(cols)
    a="<script>\n"+g+"\n</script>";assert h.count(a)==1
    h=h.replace(a,"<script>\n"+g+"\n(function(){var C="+C+";"+lst+".forEach(function(x){x.colors=C[x.id];x.added=\""+_KDATE+"\";x.chFrom=\"2026-12-28\";window.MOKI_GAMES.push(x)})})();\n</script>",1)
    a=";window.MOKI_LAUNCH_URL=";assert h.count(a)==1
    h=h.replace(a,";Object.assign(window.MOKI_LAUNCH,"+json.dumps(_xl,ensure_ascii=False).replace("<","\\u003c").replace(">","\\u003e").replace("\u2028","\\u2028").replace("\u2029","\\u2029")+")"+a,1)
    k=[{"id":m.group(1),"title":m.group(2),"added":_KDATE} for m in re.finditer(r'\bid: "([\w-]+)", title: "([^"]+)"',src)]
    f=json.dumps({"v":1,"update":_upd,"games":(k+_games)[:12],"total":len(k)+len(_games)},ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    assert h.count(_FEED)==1;return h.replace(_FEED,f,1)
_nn=_neu(_mit_kalender(h))
# Moki Shop (nur in der normalen neuen Ausgabe, nicht in der Weihnachts-Ausgabe)
_sm=r("neu/menus.js");assert _nn.count(_sm)==1
_nn=_nn.replace(_sm,_sm+r("shop/hintergrund.js")+r("shop/drache.js")+r("shop/rahmen.js")+r("shop/glrahmen.js")+r("shop/loch.js")+r("shop/glflaeche.js")+r("shop/flut.js")+r("shop/portal.js")+r("shop/bruch.js")+r("shop/kristall.js")+r("shop/leviathan.js")+r("shop/poster.js")+r("shop/shop-liste.js")+r("shop/shop.js"),1).replace("</head>","<style>\n"+r("shop/shop.css")+"\n</style>\n</head>",1)
# Moki Wrapped 2026 (neu/wrapped.js): Folien-CSS und Schrift stecken direkt im Skript
_wrap=r("neu/wrapped.js").replace("__WCSS__",r("neu/wrapped-folien.css"),1).replace("__UNB__",base64.b64encode(open("neu/unbounded.woff2","rb").read()).decode(),1)
# Silvester 2026 (silvester/): Musik, Klaenge und Stadtbilder sind eigene Dateien und werden erst geladen, wenn man sie braucht
_nyd={"musik":("silvester/ton/musik.mp3","mp3"),"klaenge":("silvester/ton/klaenge.mp3","mp3"),"bild":("silvester/stadt/bild.webp","webp"),"daten":("silvester/stadt/daten.webp","webp"),"ober":("silvester/stadt/ober.webp","webp")}
_nyu={k:_asset(open(f,"rb").read(),e,"nye-"+k) for k,(f,e) in _nyd.items()}
_nyk,_nyw=r("silvester/silvester.css").split("/*WELT*/")
_nyt=lambda s:"`"+s.replace("\\","\\\\").replace("`","\\`").replace("${","\\${")+"`"
_nye="\n  const TON_DATEN = "+json.dumps({k:_nyu[k] for k in("musik","klaenge")})+", STADT_DATEN = "+json.dumps({k:_nyu[k] for k in("bild","daten","ober")})+", KLANG_ZEITEN = "+r("silvester/ton/klaenge.json")+", STADT_UHR = [.69131, .45265, .01196];"+"".join(r("silvester/"+f+".js") for f in("himmel","buehne","klang","show"))+"\n  const WELT_CSS = "+_nyt(_nyw)+", KARTEN_CSS = "+_nyt(_nyk)+";\n"+r("silvester/silvester.js")
# Trailer "Das neue Moki": einmal pro Geraet, sobald nichts anderes offen ist
_ss=r("shop/shop.js");assert _nn.count(_ss)==1
_nn=_nn.replace(_ss,_ss+r("neu/moderation.js")+_nye+_wrap+r("trailer/trailer.js")+'  document.addEventListener("DOMContentLoaded", () => TRL.auto());\n',1).replace("</head>","<style>\n"+r("trailer/trailer.css")+"\n"+r("neu/wrapped.css")+"\n"+_nyk+"\n</style>\n</head>",1)
# Adressen (neu/adresse.js): alle Stellen, die location.hash lesen oder loeschen, laufen ueber MOKI_LOC. Die Zeile mit den Spiel-Dateien bleibt unberuehrt.
def _adr(h):
    z=h.split("\n");n=0
    for i,l in enumerate(z):
        if "location." not in l or "window.MOKI_LAUNCH=" in l: continue
        l=l.replace('(PATHS.test(location.pathname) ? "/" : location.pathname) + location.search','location.pathname + location.search').replace('history.pushState(null, "", location.pathname + location.search + "#/app")','MOKI_LOC.hash = "#/app"')
        l=l.replace('history.replaceState(null, "", location.pathname + location.search)','MOKI_LOC.clear()')
        n+=l.count("location.hash");z[i]=l.replace("location.hash","MOKI_LOC.hash")
    assert n>30,n
    h="\n".join(z);t=r' || /^\/spiel\/([a-z0-9-]{1,80})\/?$/i.exec(location.pathname)';assert h.count(t)==1;h=h.replace(t,"")   # /spiel/<id> loest MOKI_LOC auf (Spiel oder Kreation)
    assert "location.pathname + location.search)" not in h
    k=h.index("<style>");assert 0<h.index("moki-build")<k<h.index("</head>");return h[:k]+"<script>\n"+r("neu/adresse.js")+"</script>\n"+h[k:]
_nn=_adr(_nn).replace('"./moki-assets/','"/moki-assets/')   # Pfade wie /spiel/x: Dateien immer ab der Wurzel laden
_i=_nn.rindex("</body>");_nn=_nn[:_i]+"<script>\n"+r("neu/warnung.js")+"</script>\n"+_nn[_i:]   # Warnung vor Gruselspielen
open("moki_neu_seite.html","w",encoding="utf-8").write(_nn)
_n=_lokal(_nn)
for _k,(_f,_e) in _nyd.items():   # lokal (file://) gibt es kein Nachladen: Silvester-Dateien einbetten
    _u='"'+_nyu[_k].replace("./","/",1)+'"';assert _n.count(_u)==1,_u;_n=_n.replace(_u,'"data:'+("audio/mpeg" if _e=="mp3" else "image/webp")+";base64,"+base64.b64encode(open(_f,"rb").read()).decode()+'"')
open("moki_neu.html","w",encoding="utf-8").write(_n);print("moki_neu.html %.1f MB"%(len(_n.encode())/1048576))

# ---------- Weihnachts-Ausgabe (moki_weinachten.html): gleiche Seite, dazu Winter-Design, Adventskalender, Weihnachts-Einleitung ----------
_mi="<script>\n"+r("megaintro.js")+"\n</script>"
assert _mi in h
import base64 as _b64
_mu=[("Jingle Bells","jingle-bells.mp3"),("Stille Nacht","stille-nacht.mp3"),("We Wish You a Merry Christmas","we-wish-you.mp3")]
def _m4a(f):
    o="/tmp/_moki_"+f+".m4a";subprocess.run(["ffmpeg","-y","-loglevel","error","-i","musik/"+f,"-c:a","aac","-b:a","48k","-ac","1","-vn",o],check=True);return open(o,"rb").read()
_mj="window.MOKI_XMAS_MUSIC="+json.dumps([{"n":n,"u":_asset(_m4a(f),"m4a","musik")} for n,f in _mu if os.path.exists("musik/"+f)])+";"
_xj=json.dumps(_xl,ensure_ascii=False).replace("<","\\u003c").replace(">","\\u003e").replace("\u2028","\\u2028").replace("\u2029","\\u2029")
_xm="<script>\n"+_mj+"\n"+_xg+"\nwindow.MOKI_LAUNCH=Object.assign(window.MOKI_LAUNCH||{},"+_xj+");\n"+r("advent.js")+"\n"+r("stickmen.js")+"\n"+r("playground.js")+"\n</script>"
if os.path.exists("xmasintro.js"): _xm+="\n<script>\n"+r("xmasintro.js")+"\n</script>"
x=h.replace(_mi,_xm).replace("moki-intro-v3","moki-xmas-intro-v1").replace("</head>","<style>\n"+r("weihnachten.css")+"\n</style>\n</head>",1)
open("moki_weinachten.html","w",encoding="utf-8").write(x)
# Neues Design als Weihnachts-Ausgabe: Upload-Fassung (Ordner moki-weihnachten-neu-upload) und lokale Fassung (alles in einer Datei, auch die Musik)
_xn=_neu(h,_xm+"\n<script>\n"+r("neu/xmas.js")+"\n</script>");open("moki_weihnachten_neu.html","w",encoding="utf-8").write(_xn)
_xl2=re.sub(r'"(\./moki-assets/[\w-]+\.m4a)"',lambda m:'"data:audio/mp4;base64,'+_b64.b64encode(open(m.group(1),"rb").read()).decode()+'"',_lokal(_xn));open("moki_weihnachten_neu_test.html","w",encoding="utf-8").write(_xl2);print("moki_weihnachten_neu_test.html %.1f MB"%(len(_xl2.encode())/1048576))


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

print("inhalte.json: %d Spiele"%_inhalte())
open("_headers","w").write("/moki-assets/*\n  Cache-Control: public, max-age=31536000, immutable\n")
print("moki.html %.1f MB, assets %d Dateien %.1f MB"%(os.path.getsize("moki.html")/1048576,len(os.listdir("moki-assets")),sum(os.path.getsize("moki-assets/"+f) for f in os.listdir("moki-assets"))/1048576))

# ---------- Geraete-Zugang: index.html ist nur eine kleine Huelle (gate.html). Die echte Seite liegt als moki-app-<hash>.html in moki-assets
# und wird erst geladen, wenn der Server (moki_gate_status) das Geraet durchlaesst; gesperrte Geraete-Arten sehen vorher nur den Anmelde-Bildschirm. ----------
_CFG=r("config.js");_SBU=re.search(r'sbUrl:\s*"([^"]+)"',_CFG).group(1);_SBK=re.search(r'sbKey:\s*"([^"]+)"',_CFG).group(1)
_GLOGO=re.sub(r'\s+xmlns="[^"]+"|\s+role="img"|\s+aria-label="Moki"','',r("logo/moki-logo.svg").replace("\n","")).replace("'","&#39;")
def _gate(src,outdir,dst):
    hs=hashlib.sha256(open(src,"rb").read()).hexdigest()[:12];fn="moki-app-"+hs+".html"
    shutil.copy(src,os.path.join(outdir,"moki-assets",fn))
    open(os.path.join(outdir,dst),"w",encoding="utf-8").write(r("gate.html").replace("__BUILD__",_BUILD).replace("__APP__","/moki-assets/"+fn).replace("__SB__",_SBU).replace("__KEY__",_SBK).replace("__LOGO__",_GLOGO))
# ---------- Upload-Ordner: alles, was auf Netlify hochgeladen wird (Ordner "moki-upload" bzw. moki-upload.zip) ----------
shutil.rmtree("moki-upload",ignore_errors=True);shutil.copytree("moki-assets","moki-upload/moki-assets")
for _s,_d in [("_headers","_headers"),("_redirects","_redirects"),("moki-version-retired.txt","moki-version-retired.txt"),("robots.txt","robots.txt")]:
    if os.path.exists(_s): shutil.copy(_s,"moki-upload/"+_d)
_gate("moki.html","moki-upload","index.html");_gate("moki_weinachten.html","moki-upload","moki_weinachten.html")
shutil.make_archive("moki-upload","zip","moki-upload");print("moki-upload.zip %.1f MB"%(os.path.getsize("moki-upload.zip")/1048576))
# ---------- Nur Weihnachtsversion als index.html (solange das Weihnachtsevent laeuft) ----------
shutil.rmtree("moki-weihnachten-upload",ignore_errors=True);shutil.copytree("moki-assets","moki-weihnachten-upload/moki-assets")
for _s,_d in [("_headers","_headers"),("_redirects","_redirects"),("moki-version-retired.txt","moki-version-retired.txt"),("robots.txt","robots.txt")]:
    if os.path.exists(_s): shutil.copy(_s,"moki-weihnachten-upload/"+_d)
_gate("moki_weinachten.html","moki-weihnachten-upload","index.html")
shutil.rmtree("moki-weihnachten-neu-upload",ignore_errors=True);shutil.copytree("moki-weihnachten-upload","moki-weihnachten-neu-upload",ignore=shutil.ignore_patterns("moki-app-*.html","index.html"));_gate("moki_weihnachten_neu.html","moki-weihnachten-neu-upload","index.html")
shutil.make_archive("moki-weihnachten-neu-upload","zip","moki-weihnachten-neu-upload");print("moki-weihnachten-neu-upload.zip %.1f MB"%(os.path.getsize("moki-weihnachten-neu-upload.zip")/1048576))
shutil.make_archive("moki-weihnachten-upload","zip","moki-weihnachten-upload");print("moki-weihnachten-upload.zip %.1f MB"%(os.path.getsize("moki-weihnachten-upload.zip")/1048576))
# ---------- Neues Design ohne Weihnachten als index.html (ab 25. Dezember) ----------
shutil.rmtree("moki-neu-upload",ignore_errors=True);shutil.copytree("moki-weihnachten-upload","moki-neu-upload",ignore=shutil.ignore_patterns("moki-app-*.html","index.html","musik-*"));_gate("moki_neu_seite.html","moki-neu-upload","index.html")
shutil.make_archive("moki-neu-upload","zip","moki-neu-upload");print("moki-neu-upload.zip %.1f MB"%(os.path.getsize("moki-neu-upload.zip")/1048576))
