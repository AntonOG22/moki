// Moki: einfache Live-Anwesenheit fuer das Admin-Panel (game-gate, "Wer ist da"). Meldet alle 5 Sekunden Geraetetyp,
// Name (Konto oder Tester, falls vorhanden) und die aktuelle Seite/das aktuelle Spiel an moki_watch_push (Supabase).
// Dazu ein Bild vom laufenden Spiel: app.js traegt dafuer einen Patch (mokiCanvasPatch) in jede Spiel-Ebene, der
// die Zeichenflaeche liest oder, bei nicht-Canvas-Spielen, html2canvas direkt in der Spiel-Ebene laedt.
// Dauerhaft sichtbarer Hinweis auf der Seite: "Anton schaut zu". Es wird nichts heimlich aufgenommen.
(function () {
  "use strict";
  const CFG = window.MOKI_CFG || {};
  if (!CFG.sbUrl || !CFG.sbKey) return;
  const DKEY = "moki-watch-device";

  // Mit Wiederholung: ein kurzer Netzausfall darf keine Luecke in der Anzeige reissen.
  function rpc(fn, args, tries) {
    tries = tries == null ? 2 : tries;
    return fetch(CFG.sbUrl + "/rest/v1/rpc/" + fn, { method: "POST", keepalive: JSON.stringify(args).length < 60000, headers: { "Content-Type": "application/json", apikey: CFG.sbKey, Authorization: "Bearer " + CFG.sbKey }, body: JSON.stringify(args) })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); })
      .catch(e => { if (tries > 0) return new Promise(r => setTimeout(r, 1500)).then(() => rpc(fn, args, tries - 1)); throw e; });
  }

  function deviceId() {
    try {
      let d = localStorage.getItem(DKEY);
      if (!d || d.length < 10) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem(DKEY, d); }
      return d;
    } catch (e) { return "mem-" + Math.random().toString(16).slice(2) + Date.now().toString(16); }
  }
  const DID = deviceId();
  window.MOKI_DID = DID;

  function deviceType() {
    const ua = navigator.userAgent || "", plat = navigator.platform || "";
    const os = /iPad/.test(ua) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Android-Handy" : "Android-Tablet") : /Mac/.test(plat) ? (navigator.maxTouchPoints > 1 ? "iPad" : "Mac") : /Win/.test(plat) ? "Windows-PC" : /Linux/.test(plat) && !/Android/.test(ua) ? "Linux-PC" : "Unbekanntes Gerät";
    const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox/.test(ua) ? "Firefox" : /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Browser";
    return os + " · " + br;
  }
  const DTYPE = deviceType(); window.MOKI_DTYPE = DTYPE;

  function who() {
    try { if (window.MOKI_ACC && MOKI_ACC.name) return MOKI_ACC.name; } catch (e) {}
    try { if (window.MOKI_TESTER_NAME) { const n = MOKI_TESTER_NAME(); if (n) return n + " (Tester)"; } } catch (e) {}
    return "";
  }
  function current() {
    // Sichtbarer Zustand hat Vorrang: Spiel > Spielplatz > Geschenk > Einleitung > Tuerchen > Kalender > Kategorie > Startseite.
    const vis = el => { try { return !!el && (el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0); } catch (e) { return false; } };
    try {
      const h = location.hash || "";
      if (h.indexOf("#/play/") === 0 || vis(document.querySelector("#player iframe"))) {
        let id = h.indexOf("#/play/") === 0 ? decodeURIComponent(h.slice(7).split("/")[0]) : "";
        let title = id;
        try { const fr = document.querySelector("#player iframe"); const t = fr && fr.contentDocument && fr.contentDocument.querySelector("#moki-gt"); if (t && t.textContent) title = t.textContent; } catch (e) {}
        if (window.MOKI_NUR_ICH && MOKI_NUR_ICH(id)) return { page: "Spielt", game: "" };
        return { page: "Spielt", game: title };
      }
      if (vis(document.getElementById("xm-pg"))) return { page: "Spielplatz", game: "" };
      if (h.indexOf("#/geschenk/") === 0 || vis(document.querySelector(".agiftv"))) return { page: "Geschenk auspacken", game: "" };
      if (document.documentElement.classList.contains("mi-on")) return { page: "Einleitung", game: "" };
      if (vis(document.querySelector(".advm"))) return { page: "Adventskalender: Türchen offen", game: "" };
      if (vis(document.querySelector("#app .adv"))) return { page: "Adventskalender", game: "" };
      const lbl = document.querySelector(".cat.on .lbl");
      if (lbl && lbl.textContent && lbl.textContent !== "Alle") return { page: "Kategorie: " + lbl.textContent, game: "" };
    } catch (e) {}
    return { page: "Startseite", game: "" };
  }

  // "Tab im Hintergrund" nur melden, wenn die Seite wirklich nicht mehr gezeichnet wird. document.hidden ist auf manchen Geraeten
  // (iPad/Safari, Split View, Uebergaenge) kurzzeitig faelschlich true, obwohl die Seite sichtbar ist. In einem echten
  // Hintergrund-Tab laeuft requestAnimationFrame nicht: dort bleibt der Herzschlag aus.
  let lastRaf = Date.now();
  const beat = () => { try { requestAnimationFrame(() => { lastRaf = Date.now(); }); } catch (e) {} };
  setInterval(beat, 1000); beat();
  const isBg = () => document.hidden && Date.now() - lastRaf > 2500;

  // ---------- Bild der Moki-Oberflaeche (ohne Spiel-Iframes) ----------
  let h2cP = null;
  function loadH2C() {
    if (h2cP) return h2cP;
    h2cP = new Promise(res => {
      if (window.html2canvas) return res(window.html2canvas);
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      s.onload = () => res(window.html2canvas); s.onerror = () => { h2cP = null; res(null); };
      document.head.appendChild(s);
      setTimeout(() => { if (!window.html2canvas) { h2cP = null; res(null); } }, 6000);
    });
    return h2cP;
  }
  // Laeuft gerade ein Spiel: direkt dessen Zeichenflaeche lesen, oder - wenn es keine gibt (z.B. Flappy Bird
  // laeuft nur mit HTML/CSS) - html2canvas IN der Spiel-Ebene selbst (app.js traegt mokiCanvasPatch dafuer in
  // jede verschachtelte Ebene). Mit Zeitlimit, falls ein Versuch haengen bleibt.
  const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  async function findSnap(win, depth, maxW) {
    if (!win || depth > 4) return null;
    try {
      const frames = win.document.querySelectorAll("iframe");
      for (let i = frames.length - 1; i >= 0; i--) {
        let cw; try { cw = frames[i].contentWindow; } catch (e) { continue; }
        const deeper = await findSnap(cw, depth + 1, maxW);
        if (deeper) return deeper;
      }
    } catch (e) {}
    try { if (win.__mokiSnap) { const r = await withTimeout(Promise.resolve(win.__mokiSnap(maxW)), 3500); if (r) return r; } } catch (e) {}
    return null;
  }
  async function snapshot(gameOnly, maxW) {
    try {
      const fr = document.querySelector("#player iframe");
      if (fr && fr.contentWindow) { const s = await findSnap(fr.contentWindow, 0, maxW); if (s) return s; }
    } catch (e) {}
    if (gameOnly) return null;
    return loadH2C().then(h2c => {
      if (!h2c || isBg()) return null;
      // nur der sichtbare Ausschnitt (sonst nimmt html2canvas die ganze, oft sehr lange Seite)
      return h2c(document.body, { logging: false, backgroundColor: "#15121f", scale: Math.max(.08, (maxW > 420 ? Math.min(maxW, 1280) : 420) / innerWidth), x: scrollX, y: scrollY, width: innerWidth, height: innerHeight, windowWidth: innerWidth, windowHeight: innerHeight, useCORS: false, allowTaint: false, imageTimeout: 2500, ignoreElements: el => el.tagName === "IFRAME" || el.id === "watch-banner" })
        .then(cv => { try { return cv.toDataURL("image/jpeg", .45); } catch (e) { return null; } })
        .catch(() => null);
    }).catch(() => null);
  }

  // ---------- Hinweis: immer sichtbar, solange gemeldet wird ----------
  // Der Hinweis steht NUR, solange das Admin-Board wirklich offen ist (die Seite fragt alle paar Sekunden
  // moki_watch_active ab). Ist es zu, wird nichts gemeldet und nichts angezeigt.
  let active = false;
  function banner(on) {
    const ex = document.getElementById("watch-banner");
    if (!on) { if (ex) ex.remove(); return; }
    if (ex || !document.body) return;
    const b = document.createElement("div"); b.id = "watch-banner";
    b.textContent = "👀 Anton schaut zu";
    b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;padding:5px 10px;border-radius:999px;background:#000a;color:#fff;font:600 11px system-ui,sans-serif;pointer-events:none;opacity:.78;backdrop-filter:blur(2px)";
    document.body.appendChild(b);
  }
  function checkActive() {
    return fetch(CFG.sbUrl + "/rest/v1/rpc/moki_watch_active", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.sbKey, Authorization: "Bearer " + CFG.sbKey }, body: "{}" })
      .then(r => r.ok ? r.json() : false).catch(() => false)
      .then(v => { const was = active; active = v === true; banner(active); if (active && !was) report(); });
  }

  // ---------- Live-Bilder direkt an den Render-Dienst ----------
  // Der Dienst bestimmt die erlaubte Rate (Bilder/s, 0 = pausiert, z.B. wenn ein anderes Geraet im Fokus ist) und haelt
  // die Bilder nur kurz im Arbeitsspeicher. Fragt jede Sekunde-ish /moki/ctl ab und liest x-mw aus jeder Antwort.
  const RELAY = "";   // leer: kein Live-Server (das Panel laeuft bei Cloudflare), die Geraete schicken Standbilder ueber die Datenbank
  // ---------- Veraltete Version: Popup, das nicht weggeht ----------
  // BUILD wird beim Bauen eingesetzt. Jedes Geraet meldet seine Version beim Relay; der Dienst merkt sich die hoechste und
  // sagt sie allen weiter. Ist die eigene aelter, kommt ein Vollbild-Hinweis ohne Schliessen-Knopf.
  const BUILD = +"__BUILD__" || 0;
  let outdated = false;
  function onVer(lv) {
    if (outdated || !BUILD || !(lv > BUILD) || !document.body) return;
    outdated = true;
    const o = document.createElement("div"); o.id = "moki-outdated";
    o.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(6,8,22,.94);font-family:system-ui,sans-serif;color:#f3f5ff";
    o.innerHTML = '<div style="max-width:420px;width:100%;text-align:center;padding:28px 24px;border-radius:20px;background:#12163a;border:1px solid #00e5a855;box-shadow:0 20px 60px #000a">'
      + '<div style="font-size:2.4rem;font-weight:800;background:linear-gradient(90deg,#00e5a8,#ffd23f);-webkit-background-clip:text;background-clip:text;color:transparent">Neue Version</div>'
      + '<p style="margin:14px 0 6px;font-size:1.05rem;line-height:1.45;font-weight:600">Diese Moki-Version ist veraltet.</p>'
      + '<p style="margin:0 0 20px;font-size:.92rem;line-height:1.5;opacity:.82">Bitte lade die Seite neu. Wenn das Popup danach wieder kommt, schließe den Tab bzw. die App ganz und öffne Moki neu.</p>'
      + '<button type="button" style="font:inherit;font-weight:800;font-size:1rem;padding:13px 26px;border:0;border-radius:14px;cursor:pointer;color:#0d1233;background:linear-gradient(90deg,#00e5a8,#ffd23f)">Seite neu laden</button></div>';
    o.querySelector("button").onclick = () => { try { location.reload(); } catch (e) {} };
    for (const ev of ["keydown", "keyup", "keypress"]) o.addEventListener(ev, e => e.stopPropagation(), true);
    document.body.appendChild(o);
    try { new MutationObserver(() => { if (!document.getElementById("moki-outdated") && document.body) document.body.appendChild(o); }).observe(document.body, { childList: true }); } catch (e) {}
  }
  // Echte Pruefung: die eigene Seite frisch vom Server holen und deren Bau-Stempel mit dem eigenen vergleichen (nur dieselbe Seite, keine anderen Geraete/Dateien)
  // Nur die ersten paar KB der Seite holen (Bau-Stempel steht als <meta name="moki-build"> ganz oben), dann den Abruf abbrechen.
  // Frueher wurde jedes Mal die ganze Seite geladen (Dutzende MB, das hat die Netlify-Bandbreite verbraucht).
  function verCheck() {
    if (outdated || !BUILD || !/^https?:$/.test(location.protocol) || !window.AbortController) return;
    const ac = new AbortController();
    withTimeout(fetch(location.pathname + "?mv=" + Date.now(), { cache: "no-store", headers: { Range: "bytes=0-4095" }, signal: ac.signal }), 8000).then(async r => {
      if (!r || !r.ok || !r.body || !r.body.getReader) return;
      const rd = r.body.getReader(), dec = new TextDecoder(); let t = "", n = 0;
      while (n < 8192) { const c = await rd.read(); if (c.done) break; n += c.value.length; t += dec.decode(c.value, { stream: true }); if (/name="moki-build" content="\d+"/.test(t)) break; }
      try { ac.abort(); } catch (e) {}
      const m = /name="moki-build" content="(\d{9,11})"/.exec(t); if (m) onVer(+m[1]);
    }).catch(() => {});
  }
  setTimeout(verCheck, 4000); setInterval(verCheck, 300000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) verCheck(); });
  // Anti-Lag auf dem Geraet: kostet die Aufnahme viel Zeit, wird sie kleiner und seltener, damit das Spiel selbst fluessig bleibt
  let tEma = 0;
  const effW = () => (tEma > 120 ? Math.min(wid, 320) : tEma > 70 ? Math.min(wid, 480) : wid);
  let capErr = "", nullCnt = 0;   // Fehlerzustand der Aufnahme, wird dem Dashboard gemeldet
  let reloadBase = null, reloadPend = null, devBase = null;
  let rate = 0, wid = 320, ctlAt = 0, relayFails = 0, snapP = null, snapMode = null, inflight = 0;
  const isGame = () => !!document.querySelector("#player iframe");
  const relayAlive = () => Date.now() - ctlAt < 6000 && relayFails < 5;
  window.MOKI_WATCHED = () => active && !RELAY || active && rate > 0 && Date.now() - ctlAt < 6000;   // fuer die Premium-Leiste im Spiel: wird gerade zugeschaut?
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function toBlob(url) { const b = atob(url.split(",")[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: "image/jpeg" }); }
  async function pollCtl() {
    try {
      const r = await withTimeout(fetch(RELAY + "/moki/ctl?d=" + encodeURIComponent(DID) + "&v=" + BUILD + (capErr ? "&e=" + capErr : ""), { cache: "no-store" }), 3000);
      if (r && r.ok) { const j = await r.json(); rate = j.r | 0; wid = j.w | 0 || 320; ctlAt = Date.now(); relayFails = 0;
        if (j.x) { if (reloadBase === null) reloadBase = j.x; else if (j.x !== reloadBase) { reloadBase = j.x; reloadPend = j.xm === "idle" ? "idle" : "all"; } }
        if (typeof j.xd === "number") {   // Befehl nur fuer dieses Geraet (Dashboard: "Bild neu" / "Seite neu")
          if (devBase === null) devBase = j.xd;
          else if (j.xd !== devBase) {
            devBase = j.xd;
            if (j.xdm === "page") { location.reload(); return; }
            snapP = null; inflight = 0; relayFails = 0; ctlAt = 0; h2cP = window.html2canvas ? h2cP : null;   // Aufnahme neu starten
          }
        }
        if (reloadPend && (reloadPend === "all" || (location.hash || "").indexOf("#/play/") !== 0)) { reloadPend = null; location.reload(); } } else relayFails++;
    } catch (e) { relayFails++; }
  }
  function sendFrame(img) {
    inflight++;
    withTimeout(fetch(RELAY + "/moki/frame?d=" + encodeURIComponent(DID), { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: toBlob(img) }), 7000)
      .then(r => {
        if (!r) { relayFails += .5; return; }
        const h = r.headers.get("x-mw"); const hw = r.headers.get("x-mw-w"); if (hw) wid = +hw || 320;
        if (h !== null) { rate = +h || 0; ctlAt = Date.now(); relayFails = 0; }
        else if (r.status >= 500) relayFails++;
      }).catch(() => { relayFails++; }).then(() => { inflight--; });
  }
  async function frameLoop() {
    for (;;) {
      if (!active) { await sleep(500); continue; }
      if (Date.now() - ctlAt > 1500 || (rate <= 0 && Date.now() - ctlAt > 700)) await pollCtl();
      if (relayFails >= 3) capErr = "relay"; else if (capErr === "relay") capErr = "";
      if (relayFails >= 5) { await sleep(6000); relayFails = 3; await pollCtl(); continue; }   // Relay weg: Rueckfall auf Datenbank
      if (isBg() || rate <= 0) { await sleep(rate <= 0 ? 400 : 500); continue; }      // pausiert: nichts aufnehmen, nichts senden
      const t0 = Date.now();
      // Im Spiel: Leinwand lesen (schnell). Auf Startseite/Kategorie/Kalender: die Moki-Oberflaeche selbst abbilden
      // (html2canvas, schwerer): deshalb hoechstens alle 2 s und nie mehr als ca. 25 % der Zeit.
      const inGame = isGame();
      try {
        // Eine haengende Aufnahme darf nie alles blockieren: jede Aufnahme hat ein hartes Zeitlimit, und beim Wechsel
        // zwischen Oberflaeche und Spiel wird nicht auf die alte gewartet.
        if (!snapP || snapMode !== inGame) {
          snapMode = inGame;
          const mine = withTimeout(snapshot(inGame, effW()), inGame ? 3500 : 8000);
          snapP = mine; mine.then(() => { if (snapP === mine) snapP = null; }, () => { if (snapP === mine) snapP = null; });
        }
        const img = await withTimeout(snapP, inGame ? 1500 : 4000);
        if (img) { nullCnt = 0; if (capErr === "game" || capErr === "ui") capErr = ""; if (inflight < 2) sendFrame(img); }
        else if (++nullCnt >= 3) {   // keine Aufnahme moeglich: melden und neu ansetzen
          capErr = inGame ? "game" : "ui"; snapP = null; if (!inGame) h2cP = window.html2canvas ? h2cP : null;
          if (nullCnt % 4 === 3) ctlAt = 0;   // naechster Durchlauf meldet den Fehler sofort ans Dashboard
        }
      } catch (e) {}
      const took = Date.now() - t0; tEma = tEma * .7 + took * .3;
      // Pause in kleinen Schritten, damit ein Wechsel (z.B. Spiel gestartet) sofort beachtet wird
      const wait = Math.max(5, inGame ? Math.max(1000 / Math.max(1, rate) - took, took * 1.5) : Math.max(2000, took * 4) - took), tEnd = Date.now() + wait;
      while (Date.now() < tEnd && isGame() === inGame && active) await sleep(Math.min(150, Math.max(5, tEnd - Date.now())));
    }
  }
  if (RELAY) frameLoop();
  // Format-Wechsel (Drehen, Fenstergroesse, Vollbild): laufende Aufnahme im alten Format verwerfen, neue gleich im neuen
  let rzT = 0; const onFmt = () => { clearTimeout(rzT); rzT = setTimeout(() => { snapP = null; }, 250); };
  addEventListener("resize", onFmt); addEventListener("orientationchange", onFmt);

  // ---------- Meldeschleife ----------
  let busy = 0;
  function push(c, img) {
    return rpc("moki_watch_push", { p_device: DID, p_type: DTYPE, p_who: who(), p_page: c.page, p_game: c.game, p_img: img || null }).catch(() => {});
  }
  function report() {
    if (!active) return;
    // Tab im Hintergrund: weiter melden (sonst wirkt der Spieler "weg"), nur ohne Bild.
    if (isBg()) { const c = current(); push({ page: c.page + " (Tab im Hintergrund)", game: c.game }, null); return; }
    const c = current();
    // Text-Meldung geht immer sofort raus, unabhaengig vom Bild (haengt ein Bild, bleibt die Anzeige trotzdem aktuell).
    if (busy && Date.now() - busy < 12000) { push(c, null); return; }
    if (relayAlive()) { push(c, null); return; }   // Relay steuert die Bilder (auch bei Pause), hier nur der Text
    busy = Date.now();
    withTimeout(snapshot(), 5000).then(img => { busy = 0; return push(current(), img); }, () => { busy = 0; return push(c, null); });
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkActive(); report(); });
  addEventListener("pagehide", () => { try { if (active) push({ page: "Verlässt die Seite", game: "" }, null); } catch (e) {} });
  checkActive(); setInterval(checkActive, 4000);
  // setInterval wird in Hintergrund-Tabs gedrosselt; ein zusaetzlicher Takt faengt Verspaetungen auf.
  let last = Date.now();
  setInterval(() => { if (Date.now() - last >= 4500) { last = Date.now(); report(); } }, 1000);
})();
