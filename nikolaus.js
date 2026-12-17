// Moki Nikolaus 2026: Stiefel zum Selbst-Auspacken (6. bis 9. Dezember), dazu
//  - fuer ALLE: das Spiel Hill Climb Racing (steht ab 6. Dezember dauerhaft in der Liste, auch ohne Stiefel; siehe "from" in games.js)
//  - fuer jeden, der auspackt: Glücksflocken
//  - nur mit Moki-Konto: animierter Nikolaus-Rahmen, Nikolaus-Design und ein Los fuer die Premium-Verlosung
//    (Ziehung am 10. Dezember auf dem Server, Anton ist ausgeschlossen; siehe Datenbank-Funktionen moki_nik_*)
// Testen: moki.html?nikolaus erzwingt den Zeitraum (die Datenbank lehnt Konto-Claims vor dem 6. Dezember trotzdem ab).
(function () {
  "use strict";
  const A = window.MOKI_ACC, S = () => window.MOKI_SOCIAL;
  const START = new Date("2026-12-06T00:00:00").getTime(), END = new Date("2026-12-10T00:00:00").getTime(), DAY = 864e5;
  const FORCE = /[?&]nikolaus(=1)?(&|$)/.test(location.search);
  const FLAKES = 25, KEY = "moki-nik-v1", TKEY = "moki-nik-th", WKEY = "moki-nik-won";
  const GAME = { id: "hill-climb-racing", title: "Hill Climb Racing" };
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => { try { if (typeof mtoast === "function") mtoast(m); } catch (e) {} };
  const phase = () => FORCE ? "open" : Date.now() < START ? "before" : Date.now() < END ? "open" : "after";
  const loc = () => (window.MOKI_GAMES || []).find(g => g.id === GAME.id) || GAME;
  let ST = null;   // Status vom Server (nur mit Konto): gezogen, Gewinner, ...

  // ---------- Symbole (gezeichnet) ----------
  const P = {
    gift: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C10 3 6 3.5 7.5 6S12 7 12 7zm0 0c2-4 6-3.5 4.5-1S12 7 12 7z"/>',
    flake: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
    gem: '<path d="M7 3.5h10l4 5L12 20.5 3 8.5z"/><path d="M3 8.5h18M9.5 8.5 12 20.5l2.5-12M7 3.5l2.5 5M17 3.5l-2.5 5"/>',
    play: '<path d="M8 5v14l11-7z"/>', brush: '<path d="M4 20c3 0 5-1 5-4M9 16l9-11 2 2-11 9zM13 8l3 3"/>',
    theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const ic = (n, s, f) => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

  // ---------- Stiefel (Zeichnung), gewickelt oder ausgepackt ----------
  const BOOT = "M64 38H132V138C132 152 144 158 164 166C186 175 198 186 198 204V212C198 221 192 226 184 226H70C56 226 50 219 50 206Z";
  let uidN = 0;
  function boot(wrapped) {
    const u = "nk" + (++uidN);
    const cuff = [0, 1, 2, 3, 4].map(i => `<circle cx="${67 + i * 17.5}" cy="${i % 2 ? 50 : 48}" r="9" fill="#fff"/>`).join("");
    const dots = [[78, 80], [112, 70], [96, 100], [118, 128], [150, 176], [92, 158], [70, 124], [128, 100]].map(d => `<circle cx="${d[0]}" cy="${d[1]}" r="2.4" fill="#fff" opacity=".7"/>`).join("");
    const strips = wrapped ? [[0, 92], [92, 160], [160, 260]].map((b, i) => `<g class="nk-st" data-i="${i}" style="--tx:${i % 2 ? 60 : -60}px;--ty:${-30 - i * 12}px;--tr:${i % 2 ? 24 : -24}deg"><rect x="0" y="${b[0]}" width="220" height="${b[1] - b[0]}" fill="url(#${u}p)"/><path d="M0 ${b[1] - 1}H220" stroke="#0b5a35" stroke-width="3"/><path d="M0 ${b[0] + 2}H220" stroke="#ffffff55" stroke-width="2"/></g>`).join("") : "";
    const rib = wrapped ? `<g clip-path="url(#${u}w)"><g class="nk-rib"><rect x="88" y="0" width="24" height="260" fill="#ffd23f"/><rect x="88" y="0" width="7" height="260" fill="#fff3b0" opacity=".7"/><rect x="0" y="98" width="220" height="22" fill="#ffd23f"/><rect x="0" y="98" width="220" height="6" fill="#fff3b0" opacity=".7"/></g></g>
      <g class="nk-bow"><path d="M100 109C70 80 52 96 66 110C78 122 98 111 100 109Z" fill="#ffc400" stroke="#b88600" stroke-width="2"/><path d="M100 109C130 80 148 96 134 110C122 122 102 111 100 109Z" fill="#ffc400" stroke="#b88600" stroke-width="2"/><path d="M100 111L78 142M100 111L124 140" stroke="#ffc400" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="109" r="9" fill="#ffd95a" stroke="#b88600" stroke-width="2"/></g>` : "";
    return `<svg class="nk-boot" viewBox="0 0 220 250" aria-hidden="true"><defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f23a55"/><stop offset="1" stop-color="#9c0b22"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4a22"/><stop offset="1" stop-color="#4a2210"/></linearGradient>
      <pattern id="${u}p" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#14804a"/><circle cx="8" cy="8" r="3" fill="#fff" opacity=".6"/><circle cx="23" cy="22" r="2.2" fill="#fff" opacity=".5"/><path d="M0 30L30 0" stroke="#ffd23f" stroke-width="1.6" opacity=".55"/></pattern>
      <clipPath id="${u}c"><path d="${BOOT}"/></clipPath><clipPath id="${u}w"><path d="${BOOT}"/><rect x="48" y="14" width="96" height="44" rx="20"/></clipPath></defs>
      <ellipse cx="124" cy="236" rx="86" ry="9" fill="#000" opacity=".28"/>
      <g clip-path="url(#${u}c)"><rect x="0" y="0" width="220" height="250" fill="url(#${u}b)"/><rect x="64" y="38" width="22" height="190" fill="#fff" opacity=".13"/><rect x="40" y="206" width="170" height="30" fill="url(#${u}s)"/><path d="M40 206H210" stroke="#fff" stroke-width="3" opacity=".7"/>
        <path d="M150 166C176 176 196 188 198 206H150Z" fill="#c4152f"/><rect x="60" y="108" width="80" height="16" fill="#ffd23f"/><rect x="92" y="105" width="22" height="22" rx="3" fill="none" stroke="#b88600" stroke-width="4"/>${dots}</g>
      <g><rect x="52" y="16" width="88" height="38" rx="19" fill="#eef2ff"/>${cuff}<rect x="56" y="22" width="80" height="6" rx="3" fill="#fff" opacity=".9"/></g>
      ${wrapped ? `<g clip-path="url(#${u}w)">${strips}</g>${rib}` : ""}</svg>`;
  }

  // ---------- Design (Theme) ----------
  function themeOn() { try { return !!(A && A.nik && A.name && (jget(TKEY, {})[String(A.name).toLowerCase()] === 1)); } catch (e) { return false; } }
  function applyTheme() {
    const on = themeOn(), h = document.documentElement;
    if (on) h.setAttribute("data-mt", "nik"); else h.removeAttribute("data-mt");
    let sn = document.getElementById("nk-snow");
    if (on && !window.MOKI_XMAS) {
      if (!sn) { sn = document.createElement("div"); sn.id = "nk-snow"; sn.setAttribute("aria-hidden", "true"); sn.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${9 + (i * 7) % 9}s;--w:${(i * 11) % 7 + 3}px;animation-delay:-${(i * 13) % 17}s;opacity:${.35 + (i % 4) * .12}"></i>`).join(""); document.body.appendChild(sn); }
    } else if (sn) sn.remove();
  }
  function setTheme(v) {
    if (!A || !A.name || !A.nik) return;
    const m = jget(TKEY, {}); const k = String(A.name).toLowerCase(); if (v === "nik") m[k] = 1; else delete m[k]; jset(TKEY, m);
    applyTheme(); toast(v === "nik" ? "Nikolaus-Design ist aktiv." : "Standard-Design ist aktiv.");
  }

  const CSS = `
html[data-mt=nik]{--bg:#12070c;--panel:#2a0e19;--panel2:#3b1523;--muted:#e8bcc4;--accent:#ff5a67;--accent2:#ffd86b;--bgimg:radial-gradient(1100px 560px at 85% -10%,#c8102e44,transparent 60%),radial-gradient(900px 520px at -10% 35%,#0f5c3a44,transparent 60%),radial-gradient(700px 300px at 50% 112%,#ffd86b22,transparent 70%)}
html[data-mt=nik] header{background:rgba(26,8,16,.97);border-bottom:0;position:sticky;box-shadow:0 2px 0 #c8102e}
html[data-mt=nik] header::after{content:"";position:absolute;left:0;right:0;bottom:-9px;height:9px;pointer-events:none;background:radial-gradient(circle at 12px 4px,#ff4d6d 0 3.4px,#0000 4.6px) 0 0/80px 9px,radial-gradient(circle at 32px 4px,#ffd23f 0 3.4px,#0000 4.6px) 0 0/80px 9px,radial-gradient(circle at 52px 4px,#3ddc84 0 3.4px,#0000 4.6px) 0 0/80px 9px,radial-gradient(circle at 72px 4px,#5cc0ff 0 3.4px,#0000 4.6px) 0 0/80px 9px;animation:nk-bl 2.4s ease-in-out infinite}
html[data-mt=nik] .cat.on{background:linear-gradient(90deg,#e0243c,#ffb347);color:#fff}
html[data-mt=nik] .tile:hover,html[data-mt=nik] .tile:focus-visible{box-shadow:0 16px 34px #000a,0 0 0 3px #ff5a67}
html[data-mt=nik] .modal .go{color:#2a0610}
@keyframes nk-bl{0%,100%{opacity:1}50%{opacity:.5}}
#nk-snow{position:fixed;inset:0;z-index:1;pointer-events:none;overflow:hidden}
#nk-snow i{position:absolute;top:-12px;width:var(--w);height:var(--w);border-radius:50%;background:#fff;animation:nk-fall var(--d) linear infinite}
@keyframes nk-fall{to{transform:translate(40px,105vh)}}
.nkc{position:relative;display:flex;align-items:center;gap:26px;margin:0 0 26px;padding:26px 30px 26px 40px;border-radius:26px;overflow:hidden;color:#fff;border:1px solid #ffd23f55;background:radial-gradient(circle at 12% 20%,#ffffff14 0 2px,#0000 3px) 0 0/46px 46px,radial-gradient(circle at 70% 70%,#ffffff10 0 1.6px,#0000 2.6px) 0 0/62px 62px,linear-gradient(125deg,#5a0b1d,#9c1230 45%,#0d4a34);box-shadow:0 14px 44px #0007,0 0 0 1px #00000040 inset;animation:nk-bgm 28s linear infinite}
@keyframes nk-bgm{to{background-position:46px 92px,-62px 124px,0 0}}
.nkc::before{content:"";position:absolute;left:0;top:0;bottom:0;width:14px;background:repeating-linear-gradient(-45deg,#e3112f 0 9px,#fff 9px 18px)}
.nkc .nk-art{flex:none;width:150px;position:relative}.nkc .nk-art svg{width:100%;height:auto;display:block;transform-origin:50% 100%;animation:nk-sway 3.6s ease-in-out infinite;filter:drop-shadow(0 10px 18px #0007)}
@keyframes nk-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.nkc .nk-art::after,.nkc .nk-art::before{content:"";position:absolute;width:14px;height:14px;background:radial-gradient(circle,#fff 0 22%,#fff0 26%),linear-gradient(90deg,#fff0 44%,#fff 50%,#fff0 56%),linear-gradient(0deg,#fff0 44%,#fff 50%,#fff0 56%);animation:pv-tw 2.6s ease-in-out infinite}
.nkc .nk-art::before{left:-6px;top:20%}.nkc .nk-art::after{right:-4px;top:6%;animation-delay:-1.2s}
.nkc .nk-t{min-width:0;flex:1}.nkc .nk-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;background:#ffd23f;color:#4a1a00;font-weight:800;font-size:14px}
.nkc h2{margin:10px 0 8px;font-size:clamp(22px,3.2vw,32px);line-height:1.15;font-weight:900;letter-spacing:-.01em}.nkc p{margin:0 0 16px;color:#ffe3e6;font-size:15.5px;line-height:1.55;max-width:560px}
.nkc .nk-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px}.nkc .nk-left{font-weight:800;color:#ffd86b;font-size:14.5px}
.nkb{display:inline-flex;align-items:center;gap:10px;border:0;cursor:pointer;border-radius:999px;padding:14px 26px;font-weight:900;font-size:16px;color:#4a1a00;background:linear-gradient(90deg,#ffd23f,#ffb347);box-shadow:0 8px 22px #0006,0 0 0 0 #ffd23f66;font-family:inherit;transition:transform .15s}
.nkb:hover{transform:translateY(-2px) scale(1.03)}.nkb.alt{background:#ffffff1f;color:#fff;box-shadow:none;border:1px solid #ffffff44}.nkb.pulse{animation:nk-pl 1.8s ease-out infinite}
@keyframes nk-pl{0%{box-shadow:0 8px 22px #0006,0 0 0 0 #ffd23f99}100%{box-shadow:0 8px 22px #0006,0 0 0 18px #ffd23f00}}
.nkc .nk-win{margin:14px 0 0;padding:10px 14px;border-radius:14px;background:#00000033;border:1px solid #ffd23f44;font-size:14.5px;color:#fff3c4}
@media (max-width:700px){.nkc{flex-direction:column;text-align:center;padding:22px 18px 24px 30px;gap:14px}.nkc .nk-art{width:118px}.nkc .nk-row{justify-content:center}.nkc p{margin-left:auto;margin-right:auto}}
/* Auspack-Szene */
#nkw{position:fixed;inset:0;z-index:2147482000;overflow:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(circle at 50% 28%,#5a0e24,#1b0a12 62%,#0a0508);color:#fff;display:flex;flex-direction:column;align-items:center;padding:22px 16px 46px;animation:nk-in .4s ease}
@keyframes nk-in{from{opacity:0}to{opacity:1}}
#nkw .nk-fl{position:fixed;inset:0;pointer-events:none;overflow:hidden}#nkw .nk-fl i{position:absolute;top:-14px;border-radius:50%;background:#fff;opacity:.6;animation:nk-fall var(--d) linear infinite}
#nkw .nk-x{position:absolute;top:14px;right:14px;width:44px;height:44px;border-radius:50%;border:1px solid #ffffff33;background:#ffffff14;color:#fff;cursor:pointer;display:grid;place-items:center;z-index:3}
#nkw h2{margin:6px 0 4px;text-align:center;font-size:clamp(24px,5vw,36px);font-weight:900;line-height:1.15;position:relative;z-index:2}
#nkw .nk-sub{margin:0 0 6px;text-align:center;color:#ffd0d6;font-size:15px;position:relative;z-index:2;max-width:480px}
#nkw .nk-stage{position:relative;z-index:2;background:none;border:0;padding:0;cursor:pointer;width:min(400px,80vw);margin:4vh auto 6px;-webkit-tap-highlight-color:transparent}
#nkw .nk-stage svg{width:100%;height:auto;display:block;filter:drop-shadow(0 18px 26px #000a)}
#nkw .nk-stage.idle svg{animation:nk-sway 2.4s ease-in-out infinite;transform-origin:50% 100%}
#nkw .nk-stage.shake svg{animation:nk-shk .45s ease}@keyframes nk-shk{0%,100%{transform:rotate(0)}25%{transform:rotate(-5deg) scale(1.03)}60%{transform:rotate(4deg) scale(1.03)}}
#nkw .nk-st,#nkw .nk-rib,#nkw .nk-bow{transform-box:fill-box;transform-origin:center;transition:transform .8s cubic-bezier(.5,-.3,.7,1),opacity .8s}
#nkw .nk-st.t{transform:translate(var(--tx),var(--ty)) rotate(var(--tr));opacity:0}
#nkw .nk-rib.t{transform:translateY(-40px);opacity:0}#nkw .nk-bow.t{transform:translateY(-60px) rotate(40deg) scale(.4);opacity:0}
#nkw .nk-hint{position:relative;z-index:2;margin:6px 0 10px;font-weight:800;color:#ffd86b;font-size:17px;text-align:center;min-height:26px}
#nkw .nk-dots{display:flex;gap:10px;position:relative;z-index:2}#nkw .nk-dots i{width:11px;height:11px;border-radius:50%;background:#ffffff30;transition:background .3s,transform .3s}#nkw .nk-dots i.on{background:#ffd23f;transform:scale(1.25)}
#nkw .nk-fx{position:fixed;z-index:5;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:nk-fxa .95s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes nk-fxa{from{transform:translate(0,0) rotate(0);opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(var(--rot));opacity:0}}
#nkw .nk-res{position:relative;z-index:2;width:min(560px,100%);display:flex;flex-direction:column;gap:12px;margin-top:6px}
#nkw .nk-top{display:flex;flex-direction:column;align-items:center;position:relative;z-index:2}#nkw .nk-top svg{width:min(150px,38vw);height:auto;filter:drop-shadow(0 10px 18px #000a);animation:nk-pop .7s cubic-bezier(.2,1.4,.4,1)}
@keyframes nk-pop{from{transform:scale(.4) rotate(-14deg);opacity:0}to{transform:none;opacity:1}}
.nkr{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:20px;background:linear-gradient(135deg,#ffffff1c,#ffffff0d);border:1px solid #ffffff2a;backdrop-filter:blur(4px);opacity:0;animation:nk-up .6s cubic-bezier(.2,.9,.3,1) forwards;animation-delay:calc(var(--i)*.28s + .2s)}
@keyframes nk-up{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
.nkr .ri{flex:none;width:58px;height:58px;border-radius:16px;display:grid;place-items:center;overflow:hidden;background:#ffffff1a;color:#ffd86b}.nkr .ri img{width:100%;height:100%;object-fit:cover;display:block}
.nkr .rt{flex:1;min-width:0}.nkr .rt b{display:block;font-size:16.5px;line-height:1.2}.nkr .rt small{display:block;margin-top:3px;color:#ffd0d6;font-size:13.5px;line-height:1.4}
.nkr .nkb{padding:10px 16px;font-size:14px;flex:none}.nkr .tag{flex:none;font-weight:800;font-size:12.5px;padding:4px 10px;border-radius:999px;background:#3ddc8433;color:#9bffc4}
.nkr.dim{border-style:dashed;background:#ffffff0a}
#nkw .nk-done{align-self:center;margin-top:6px}
@media (max-width:520px){.nkr{flex-wrap:wrap}.nkr .nkb{width:100%;justify-content:center}}
@media (prefers-reduced-motion:reduce){.nkc,.nkc .nk-art svg,#nk-snow i,#nkw .nk-fl i,.nkb.pulse{animation:none!important}}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  // ---------- Zustand ----------
  const rec = () => jget(KEY, {});
  const claimed = () => A && A.name ? !!A.nik : !!rec().g;
  const daysLeft = () => Math.max(1, Math.ceil((END - Date.now()) / DAY));
  const left = () => FORCE && Date.now() < START ? "Testmodus" : daysLeft() <= 1 ? "Letzter Tag zum Auspacken" : "Noch " + daysLeft() + " Tage zum Auspacken";

  // ---------- Karte auf der Startseite ----------
  window.MOKI_NIK_CARD = () => {
    const ph = phase();
    const win = ST && ST.drawn && ST.winner ? `<div class="nk-win">Die Verlosung ist gelaufen: <b>${esc(ST.winner)}</b> hat Moki Premium gewonnen.</div>` : "";
    if (ph === "after") { const tail = Date.now() < END + 8 * DAY && win; return tail ? `<section class="nkc" aria-label="Nikolaus-Verlosung"><div class="nk-art">${boot(false)}</div><div class="nk-t"><span class="nk-chip">${ic("gem", 16)}Nikolaus-Verlosung</span><h2>Moki Premium ist verlost</h2>${win}</div></section>` : ""; }
    if (ph !== "open") return "";
    const g = loc(), done = claimed();
    if (!done) return `<section class="nkc" aria-label="Nikolaus-Stiefel"><div class="nk-art">${boot(true)}</div><div class="nk-t"><span class="nk-chip">${ic("gift", 16)}Nikolaus 2026</span>
      <h2>${A && A.name && rec().g ? "Dein Konto-Geschenk wartet noch" : "Der Nikolaus hat etwas in deinen Stiefel gesteckt"}</h2>
      <p>Pack ihn selbst aus: ein neues Spiel für alle, Glücksflocken und mit Moki-Konto noch einen animierten Rahmen, ein besonderes Design und ein Los für Moki Premium.</p>
      <div class="nk-row"><button type="button" class="nkb pulse" data-nik="open">${ic("gift", 20)}Stiefel auspacken</button><span class="nk-left">${left()}</span></div></div></section>`;
    return `<section class="nkc" aria-label="Nikolaus-Geschenk"><div class="nk-art">${boot(false)}</div><div class="nk-t"><span class="nk-chip">${ic("ok", 16)}Ausgepackt</span>
      <h2>Dein Stiefel ist leer, deine Geschenke sind da</h2>
      <p>${A && A.name ? "Das Spiel gehört jetzt allen für immer. Rahmen und Design findest du in deinem Profil." : "Mit einem Moki-Konto gibt es noch einen animierten Rahmen, ein Design und ein Los für Moki Premium."}</p>
      <div class="nk-row"><button type="button" class="nkb" data-nik="play">${ic("play", 18, 1)}${esc(g.title)} spielen</button>${A && A.name ? `<button type="button" class="nkb alt" data-nik="equip">${ic("brush", 18)}Rahmen und Design</button>` : `<button type="button" class="nkb alt" data-nik="acct">${ic("user", 18)}Konto erstellen</button>`}</div>${win}</div></section>`;
  };
  const refreshHome = () => { try { if (typeof home === "function" && typeof category !== "undefined" && category === "Alle" && !document.getElementById("nkw") && !document.querySelector(".modal")) home(); } catch (e) {} };

  // ---------- Auspack-Szene ----------
  let ov = null;
  function snow(n) { return `<div class="nk-fl" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 29) % 100}%;width:${(i % 4) + 3}px;height:${(i % 4) + 3}px;--d:${8 + (i * 5) % 8}s;animation-delay:-${(i * 7) % 13}s"></i>`).join("")}</div>`; }
  function burst(x, y, n) {
    const cols = ["#ffd23f", "#ff4d6d", "#3ddc84", "#fff", "#5cc0ff"];
    for (let i = 0; i < (n || 26); i++) { const e = document.createElement("i"); e.className = "nk-fx"; const a = Math.random() * 6.283, d = 70 + Math.random() * 150; e.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % 5]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + 40}px;--rot:${Math.random() * 720 - 360}deg`; ov.appendChild(e); setTimeout(() => e.remove(), 1000); }
  }
  function close() { if (!ov) return; ov.remove(); ov = null; document.documentElement.style.overflow = ""; removeEventListener("keydown", onKey); refreshHome(); }
  const onKey = e => { if (e.key === "Escape") close(); };
  function open() {
    if (ov || phase() !== "open") return;
    ov = document.createElement("div"); ov.id = "nkw"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Nikolaus-Stiefel auspacken");
    document.documentElement.style.overflow = "hidden"; addEventListener("keydown", onKey);
    ov.innerHTML = `${snow(34)}<button type="button" class="nk-x" aria-label="Schließen">${ic("x", 20)}</button>
      <h2>Dein Nikolaus-Stiefel</h2><p class="nk-sub">Der Nikolaus hat ihn eingepackt. Du musst ihn selbst auspacken.</p>
      <button type="button" class="nk-stage idle" aria-label="Stiefel auspacken, tippen">${boot(true)}</button>
      <div class="nk-hint">Tippe auf die Schleife</div><div class="nk-dots"><i></i><i></i><i></i><i></i></div>`;
    document.body.appendChild(ov); ov.style.overflow = "auto";
    ov.querySelector(".nk-x").onclick = close;
    let step = 0, lock = false; const stage = ov.querySelector(".nk-stage"), hint = ov.querySelector(".nk-hint"), dots = ov.querySelectorAll(".nk-dots i");
    const HINTS = ["Tippe auf die Schleife", "Reiß das Papier auf", "Noch zweimal", "Noch einmal"];
    stage.onclick = ev => {
      if (lock || step >= 4) return; lock = true; setTimeout(() => { lock = false; }, 380);
      const r = stage.getBoundingClientRect(); burst(ev.clientX || r.left + r.width / 2, ev.clientY || r.top + r.height / 2, 16);
      try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
      stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake"); stage.classList.remove("idle");
      if (step === 0) { stage.querySelector(".nk-rib").classList.add("t"); stage.querySelector(".nk-bow").classList.add("t"); }
      else stage.querySelectorAll(".nk-st")[step - 1].classList.add("t");
      dots[step].classList.add("on"); step++; hint.textContent = step < 4 ? HINTS[step] : "Es ist geschafft ...";
      if (step === 4) { stage.disabled = true; setTimeout(() => reveal(), 900); }
    };
  }

  async function reveal() {
    if (!ov) return;
    const acct = !!(A && A.name); let err = "";
    if (acct) {
      try { const r = await A.call("moki_nik_claim"); if (!r.ok) err = r.err === "early" ? "Der Stiefel lässt sich erst am 6. Dezember öffnen." : r.err === "closed" ? "Die drei Tage zum Auspacken sind leider vorbei." : r.err === "session" ? "Bitte melde dich neu an." : "Das hat nicht geklappt."; }
      catch (e) { err = "Keine Verbindung. Versuch es gleich noch einmal."; }
    }
    if (!ov) return;
    if (err) { ov.querySelector(".nk-hint").innerHTML = esc(err) + `<br><button type="button" class="nkb alt" style="margin-top:12px" data-nik="close">Schließen</button>`; return; }
    const R = rec(); let gotFlakes = 0;
    if (!R.fl) { gotFlakes = FLAKES; try { if (window.MOKI_XMAS_FLAKES_ADD) window.MOKI_XMAS_FLAKES_ADD(FLAKES); else jset("moki-advent-flakes", (+jget("moki-advent-flakes", 0) || 0) + FLAKES); } catch (e) {} R.fl = 1; }
    if (!acct) R.g = 1; jset(KEY, R);
    if (acct) { try { await A.refresh(); } catch (e) {} fetchStatus(); }
    if (!ov) return;
    burst(innerWidth / 2, innerHeight / 3, 60);
    const g = loc(), img = g.image ? `<img alt="" src="${esc(g.image)}">` : ic("play", 26, 1);
    let i = 0; const row = (icon, t, s, btn, cls) => `<div class="nkr ${cls || ""}" style="--i:${i++}"><span class="ri">${icon}</span><span class="rt"><b>${t}</b><small>${s}</small></span>${btn || ""}</div>`;
    const av = acct && S() ? S().avatar({ name: A.name, frame: "nikolaus" }, 44) : "";
    const rows = [
      row(img, esc(g.title), "Neu für alle, für immer auf Moki. Das Geschenk des Nikolaus an alle.", `<button type="button" class="nkb" data-nik="play">${ic("play", 16, 1)}Spielen</button>`),
      row(ic("flake", 28), gotFlakes ? "+" + gotFlakes + " Glücksflocken" : "Glücksflocken", gotFlakes ? "Sie zählen in der Bestenliste der Weihnachts-Ausgabe." : "Die Flocken hast du schon bekommen.", "", "")
    ];
    if (acct) rows.push(
      row(av, "Nikolaus-Rahmen", "Animiert, mit Zuckerstange und blinkenden Lichtern. Nur mit Stiefel.", `<button type="button" class="nkb" data-nik="equip">${ic("brush", 16)}Ausrüsten</button>`),
      row(`<svg viewBox="0 0 48 48" width="48" height="48"><rect width="48" height="48" rx="12" fill="#12070c"/><circle cx="10" cy="40" r="22" fill="#c8102e" opacity=".55"/><circle cx="42" cy="38" r="18" fill="#0f5c3a" opacity=".7"/><g fill="#ff4d6d"><circle cx="8" cy="7" r="2.4"/><circle cx="24" cy="7" r="2.4" fill="#ffd23f"/><circle cx="40" cy="7" r="2.4" fill="#3ddc84"/></g><circle cx="30" cy="24" r="2" fill="#fff"/><circle cx="14" cy="28" r="1.6" fill="#fff"/></svg>`, "Nikolaus-Design", "Rot und Grün mit Lichterkette und Schnee für ganz Moki.", `<button type="button" class="nkb" data-nik="theme">${ic("brush", 16)}Ausrüsten</button>`),
      row(ic("gem", 28), "Los für Moki Premium", "Am 10. Dezember wird ein Konto gezogen und bekommt Moki Premium komplett gratis. Du bist dabei.", "", "")
    ); else rows.push(
      row(ic("user", 28), "Mit Konto gäbe es noch mehr", "Animierten Nikolaus-Rahmen, Nikolaus-Design und ein Los für Moki Premium. Erstelle ein Konto, dann kannst du den Stiefel nochmal für dein Konto öffnen, solange die drei Tage laufen.", `<button type="button" class="nkb" data-nik="acct">Konto erstellen</button>`, "dim"));
    ov.innerHTML = `${snow(30)}<button type="button" class="nk-x" aria-label="Schließen">${ic("x", 20)}</button>
      <div class="nk-top">${boot(false)}<h2>Frohen Nikolaus</h2><p class="nk-sub">Das hat der Nikolaus für dich in den Stiefel gesteckt.</p></div>
      <div class="nk-res">${rows.join("")}</div><button type="button" class="nkb alt nk-done" data-nik="close">Fertig</button>`;
    ov.querySelector(".nk-x").onclick = close; ov.scrollTop = 0;
    for (let k = 0; k < 4; k++) setTimeout(() => ov && burst(innerWidth * (.2 + .2 * k), innerHeight * .3, 18), 250 + k * 350);
  }

  // ---------- Gewinner ----------
  async function fetchStatus() {
    if (!A || !A.name || phase() === "before") return;
    try { const r = await A.call("moki_nik_status"); if (r && r.ok) { const was = JSON.stringify(ST); ST = r; if (JSON.stringify(ST) !== was) { refreshHome(); maybeWon(); } } } catch (e) {}
  }
  function maybeWon() {
    if (!ST || !ST.won || !A || !A.name) return;
    const k = String(A.name).toLowerCase(), w = jget(WKEY, {}); if (w[k]) return;
    const go = () => {
      if (ov || document.querySelector("#mi, #lupd, #moki-terms, #intro.on, .modal, #ann, .ann-ov, #pi")) return setTimeout(go, 4000);
      w[k] = 1; jset(WKEY, w); try { A.refresh(); } catch (e) {}
      ov = document.createElement("div"); ov.id = "nkw"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Du hast Moki Premium gewonnen");
      document.documentElement.style.overflow = "hidden"; addEventListener("keydown", onKey);
      const crown = '<svg viewBox="0 0 64 64" width="130" height="130" aria-hidden="true" style="filter:drop-shadow(0 0 22px #00e5a899)"><path d="M18 8h28l14 16-28 34L4 24z" fill="#00d9a0" stroke="#ffd23f" stroke-width="4" stroke-linejoin="round"/><path d="M18 8h28l14 16H4z" fill="#7dffd9"/><path d="M4 24h56M24 24l8 34 8-34M18 8l6 16M46 8l-6 16" stroke="#fff" stroke-opacity=".65" stroke-width="2" fill="none"/></svg>';
      ov.innerHTML = `${snow(40)}<button type="button" class="nk-x" aria-label="Schließen">${ic("x", 20)}</button><div class="nk-top" style="margin-top:8vh"><div style="width:130px;height:130px;display:grid;place-items:center;animation:nk-pop .8s cubic-bezier(.2,1.4,.4,1)">${crown}</div><h2>Du hast Moki Premium gewonnen</h2><p class="nk-sub">Bei der Nikolaus-Verlosung wurde dein Konto gezogen. Moki Premium ist ab sofort für dich freigeschaltet, komplett gratis. Frohen Nikolaus.</p><button type="button" class="nkb nk-done pulse" data-nik="close">Super</button></div>`;
      document.body.appendChild(ov); ov.querySelector(".nk-x").onclick = close;
      setTimeout(() => ov && [0, 1, 2, 3, 4].forEach(k => setTimeout(() => ov && burst(innerWidth * (.15 + .175 * k), innerHeight * .28, 24), k * 260)), 300);
    };
    go();
  }

  // ---------- Klicks ----------
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-nik]"); if (!b) return; const a = b.dataset.nik;
    if (a === "open") { e.preventDefault(); open(); }
    else if (a === "close") close();
    else if (a === "play") { close(); location.hash = "#/play/" + GAME.id; }
    else if (a === "acct") { close(); if (A) A.auth("up"); }
    else if (a === "equip") { close(); if (S()) S().edit({ frame: "nikolaus" }); }
    else if (a === "theme") { close(); setTheme("nik"); if (S()) S().edit({ frame: "nikolaus" }); }
  });
  addEventListener("moki-acc", () => { applyTheme(); fetchStatus(); refreshHome(); });
  window.MOKI_NIK = { theme: themeOn, setTheme, open, card: window.MOKI_NIK_CARD, status: () => ST };
  const boot0 = () => { applyTheme(); fetchStatus(); refreshHome(); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => setTimeout(boot0, 1200)); else setTimeout(boot0, 1200);
  // um Mitternacht (6. Dezember) erscheint das Spiel und die Karte, ohne dass man neu laden muss: einfach neu laden lassen
  const wait = START - Date.now(); if (wait > 0 && wait < 2147e6 && !FORCE) setTimeout(() => { if (!document.getElementById("player") && !document.querySelector(".modal, #nkw")) location.reload(); }, wait + 2000);
})();
