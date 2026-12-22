// Moki: ohne Internet wird Startseite oder Spiel sofort durch einen Hinweis-Bildschirm ersetzt, damit keine Spieldaten
// verloren gehen. Sobald die Verbindung wieder da ist, zeigt er kurz "Wieder online" und verschwindet von selbst.
(function () {
  "use strict";
  const ID = "moki-offline";
  let el = null, since = 0, tClock = 0, tHide = 0, tCount = 0, nextCheck = 0;

  const CSS = `
#${ID}{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px 16px 18vh;overflow:auto;color:#eaf0ff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:linear-gradient(180deg,#070a1c 0%,#0d1233 38%,#1a1b4a 62%,#0f3340 100%);animation:mof-in .3s ease both}
#${ID}.mof-out{animation:mof-out .45s ease both}
@keyframes mof-in{from{opacity:0}to{opacity:1}}@keyframes mof-out{to{opacity:0;transform:scale(1.02)}}
#${ID} .mof-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#${ID} .mof-star{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;opacity:0;animation:mof-tw 4s ease-in-out infinite}
@keyframes mof-tw{0%,100%{opacity:0;transform:scale(.6)}50%{opacity:.9;transform:scale(1.2)}}
#${ID} .mof-moon{position:absolute;right:9%;top:7%;width:clamp(54px,9vw,96px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fffbe0,#ffe58a 60%,#ffd23f);box-shadow:0 0 60px 18px #ffd23f40,0 0 140px 50px #ffd23f1c;animation:mof-fl 7s ease-in-out infinite}
#${ID} .mof-moon::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 62% 30%,#e2c05c55 0 9%,transparent 10%),radial-gradient(circle at 40% 66%,#e2c05c44 0 12%,transparent 13%),radial-gradient(circle at 74% 62%,#e2c05c44 0 6%,transparent 7%)}
#${ID} .mof-cloud{position:absolute;height:26px;border-radius:30px;background:#ffffff0d;filter:blur(1px);animation:mof-cl linear infinite}
#${ID} .mof-cloud::before,#${ID} .mof-cloud::after{content:"";position:absolute;bottom:8px;border-radius:50%;background:inherit}
#${ID} .mof-cloud::before{width:44%;height:150%;left:14%}#${ID} .mof-cloud::after{width:34%;height:120%;right:12%}
@keyframes mof-cl{from{transform:translateX(-30vw)}to{transform:translateX(130vw)}}
#${ID} .mof-garden{position:absolute;left:0;right:0;bottom:0;width:100%;height:min(46vh,430px);display:block}
#${ID} .mof-sway{transform-box:fill-box;transform-origin:50% 100%;animation:mof-sw 4s ease-in-out infinite}
@keyframes mof-sw{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
#${ID} .mof-bob{transform-box:fill-box;transform-origin:50% 100%;animation:mof-bb 3s ease-in-out infinite}
@keyframes mof-bb{0%,100%{transform:scale(1,1)}50%{transform:scale(1.06,.94)}}
#${ID} .mof-ff{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffe98a;box-shadow:0 0 10px 4px #ffd23f99;opacity:0;animation:mof-ffa ease-in-out infinite}
@keyframes mof-ffa{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}50%{transform:translate(28px,-34px);opacity:.4}75%{opacity:1}100%{opacity:0;transform:translate(-14px,-70px)}}
#${ID} .mof-box{position:relative;width:min(520px,100%);text-align:center;animation:mof-up .6s cubic-bezier(.2,.9,.3,1) both}
@keyframes mof-up{from{opacity:0;transform:translateY(18px) scale(.97)}to{opacity:1;transform:none}}
#${ID} .mof-mascot{display:block;width:min(400px,92%);height:auto;margin:0 auto 2px;overflow:visible}
#${ID} .mof-m{display:flex;align-items:center;justify-content:center;gap:10px;font:800 .78rem/1 system-ui,sans-serif;letter-spacing:.26em;text-transform:uppercase;background:linear-gradient(90deg,#00e5a8,#ffd23f);-webkit-background-clip:text;background-clip:text;color:transparent;margin:4px 0 8px}
#${ID} .mof-m u{display:block;width:34px;height:2px;background:linear-gradient(90deg,transparent,#00e5a8);border-radius:2px}
#${ID} .mof-m u:last-child{background:linear-gradient(90deg,#ffd23f,transparent)}
#${ID} h1{font-size:clamp(1.8rem,6vw,2.5rem);font-weight:800;margin:0 0 8px;line-height:1.1;text-shadow:0 2px 18px #000a}
#${ID} .mof-lead{margin:0 0 8px;color:#f0f4ff;font-weight:600;font-size:1.1rem;text-shadow:0 2px 12px #000a}
#${ID} .mof-sub{margin:0 auto 6px;max-width:410px;color:#c3cdea;line-height:1.5;font-size:.95rem;text-shadow:0 2px 12px #000a}
#${ID} .mof-st{display:inline-flex;align-items:center;gap:9px;margin-top:12px;padding:9px 16px;border-radius:999px;background:#0b1030b3;border:1px solid #ffffff2a;font-size:.88rem;color:#d7def5;backdrop-filter:blur(6px)}
#${ID} .mof-st i{width:9px;height:9px;border-radius:50%;background:#ffb35c;animation:mof-pu 1.4s infinite}
@keyframes mof-pu{0%{box-shadow:0 0 0 0 #ffb35c99}70%{box-shadow:0 0 0 9px #ffb35c00}100%{box-shadow:0 0 0 0 #ffb35c00}}
#${ID} .mof-btn{position:relative;margin-top:16px;font:inherit;font-weight:700;padding:11px 24px;border:0;border-radius:13px;background:linear-gradient(90deg,#00e5a8,#ffd23f);color:#06231c;cursor:pointer;overflow:hidden;box-shadow:0 8px 24px -8px #00e5a8aa;transition:transform .1s,filter .15s}
#${ID} .mof-btn:hover{filter:brightness(1.07)}#${ID} .mof-btn:active{transform:scale(.97)}
#${ID} .mof-btn::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,#ffffff66 50%,transparent 70%);transform:translateX(-120%);animation:mof-sh 3.4s ease-in-out infinite}
@keyframes mof-sh{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
#${ID} .mof-time{margin-top:12px;color:#9fb0d4;font-size:.8rem}
#${ID} .mof-time b{color:#dbe3fa;font-variant-numeric:tabular-nums}
@keyframes mof-fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
#${ID} .mof-dot3::after{content:"";display:inline-block;width:1.1em;text-align:left;animation:mof-dt 1.4s steps(4,end) infinite}
@keyframes mof-dt{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
/* Wieder online: Tag bricht an */
#${ID} .mof-day{position:absolute;inset:0;opacity:0;transition:opacity 1.8s ease;background:linear-gradient(180deg,#2d8fe0 0%,#6fcdf0 45%,#ffe7a0 78%,#ffd9a0 100%)}
#${ID} .mof-sun{position:absolute;left:14%;top:64%;width:clamp(64px,10vw,110px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fffbe0,#ffe46b 55%,#ffc93a);box-shadow:0 0 70px 26px #ffe46b88,0 0 180px 70px #ffd23f55;transition:top 2.2s cubic-bezier(.2,.8,.3,1),opacity .6s;opacity:0}
#${ID} .mof-sun::before{content:"";position:absolute;inset:-70%;border-radius:50%;background:repeating-conic-gradient(#fff6b855 0 6deg,transparent 6deg 20deg);-webkit-mask-image:radial-gradient(circle,transparent 24%,#000 26%,transparent 70%);mask-image:radial-gradient(circle,transparent 24%,#000 26%,transparent 70%);animation:mof-ro 24s linear infinite}
@keyframes mof-ro{to{transform:rotate(360deg)}}
#${ID} .mof-moon,#${ID} .mof-star,#${ID} .mof-cloud,#${ID} .mof-garden{transition:opacity 1.2s,transform 1.8s ease-in,filter 1.8s}
#${ID}.mof-ok .mof-day{opacity:1}
#${ID}.mof-ok .mof-sun{top:9%;opacity:1}
#${ID}.mof-ok .mof-moon{animation:none;transform:translateY(70vh);opacity:0}
#${ID}.mof-ok .mof-star{animation:none;opacity:0}
#${ID}.mof-ok .mof-cloud{background:#ffffffcc}
#${ID}.mof-ok .mof-garden{filter:brightness(1.55) saturate(1.2)}
#${ID}.mof-ok .mof-ff{display:none}
#${ID} .mof-okbox{display:none;text-align:center;animation:mof-up .5s .5s cubic-bezier(.2,.9,.3,1) both}
#${ID}.mof-ok .mof-okbox{display:block}#${ID}.mof-ok .mof-main{display:none}
#${ID}.mof-ok h1,#${ID}.mof-ok .mof-lead{text-shadow:0 2px 14px #0a3a66cc}
#${ID} .mof-conf{position:absolute;left:50%;top:22%;width:8px;height:8px;border-radius:2px;opacity:0;animation:mof-cf 1.3s ease-out forwards}
@keyframes mof-cf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@media (prefers-reduced-motion:reduce){#${ID} *{animation-duration:.01s!important;animation-iteration-count:1!important}}`;

  function gardenSvg() {
    const rnd = (a, b) => a + Math.random() * (b - a), W = 1200;
    const col = ["#ff6b9a", "#ffd23f", "#00e5a8", "#8f7bff", "#ffffff"];
    let o = '<svg class="mof-garden" viewBox="0 0 1200 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
      + '<defs><linearGradient id="mof-h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c6b6a"/><stop offset="1" stop-color="#0d3a45"/></linearGradient><linearGradient id="mof-h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12534f"/><stop offset="1" stop-color="#0a2c3a"/></linearGradient><linearGradient id="mof-h3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c3d3b"/><stop offset="1" stop-color="#061f2c"/></linearGradient></defs>'
      + '<path d="M0 190Q160 110 340 170T700 150T1000 160T1200 130V430H0Z" fill="url(#mof-h3)" opacity=".9"/>'
      + '<path d="M0 240Q220 160 470 230T900 210T1200 200V430H0Z" fill="url(#mof-h2)"/>';
    // Baeume auf den hinteren Huegeln
    [[120, 200, 1], [980, 190, 1.15], [1110, 180, .8], [420, 232, .7]].forEach(t => {
      o += '<g transform="translate(' + t[0] + ' ' + t[1] + ') scale(' + t[2] + ')"><rect x="-5" y="-6" width="10" height="46" rx="4" fill="#0b2a2e"/><g class="mof-sway"><circle cx="0" cy="-26" r="34" fill="#0f6a5a"/><circle cx="-22" cy="-10" r="24" fill="#12806a"/><circle cx="22" cy="-8" r="26" fill="#0e5f55"/><circle cx="-8" cy="-34" r="6" fill="#ffd23f" opacity=".85"/><circle cx="18" cy="-22" r="5" fill="#ff6b9a" opacity=".85"/></g></g>';
    });
    o += '<path d="M0 300Q260 230 560 290T1200 270V430H0Z" fill="url(#mof-h1)"/>';
    // Zaun
    for (let x = 40; x < W; x += 52) if (x < 300 || x > 900) o += '<rect x="' + x + '" y="' + (262 + (x < 300 ? (300 - x) * 0.05 : 0)) + '" width="9" height="40" rx="3" fill="#2a3f63" opacity=".8"/>';
    o += '<rect x="30" y="274" width="270" height="6" rx="3" fill="#2a3f63" opacity=".8"/><rect x="900" y="274" width="290" height="6" rx="3" fill="#2a3f63" opacity=".8"/>';
    // Pilze
    [[250, 346, 1], [940, 352, .85], [560, 372, .7]].forEach(m => { o += '<g transform="translate(' + m[0] + ' ' + m[1] + ') scale(' + m[2] + ')"><rect x="-6" y="-2" width="12" height="22" rx="5" fill="#f4ead2"/><path d="M-24 0a24 20 0 0 1 48 0z" fill="#ff6b9a"/><circle cx="-8" cy="-8" r="3" fill="#fff"/><circle cx="8" cy="-5" r="2.5" fill="#fff"/></g>'; });
    // Gras + Blumen im Vordergrund
    o += '<path d="M0 360Q300 320 640 352T1200 336V430H0Z" fill="#0a3340"/>';
    for (let i = 0; i < 90; i++) { const x = rnd(0, W), y = rnd(346, 430), h = rnd(14, 34); o += '<path class="mof-sway" style="animation-delay:' + (-Math.random() * 4).toFixed(2) + 's" d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'q' + rnd(-6, 6).toFixed(0) + ' -' + (h / 2).toFixed(0) + ' ' + rnd(-9, 9).toFixed(0) + ' -' + h.toFixed(0) + '" stroke="' + (i % 3 ? "#1fae7a" : "#12805f") + '" stroke-width="3" stroke-linecap="round" fill="none"/>'; }
    for (let i = 0; i < 26; i++) {
      const x = rnd(10, W - 10), y = rnd(352, 424), h = rnd(30, 62), c = col[i % 5], sc = rnd(.8, 1.25);
      o += '<g class="mof-sway" style="animation-delay:' + (-Math.random() * 4).toFixed(2) + 's;animation-duration:' + rnd(3, 5).toFixed(1) + 's"><path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'v-' + h.toFixed(0) + '" stroke="#1fae7a" stroke-width="3" stroke-linecap="round"/><g transform="translate(' + x.toFixed(0) + ' ' + (y - h).toFixed(0) + ') scale(' + sc.toFixed(2) + ')" fill="' + c + '"><circle cx="0" cy="-8" r="6"/><circle cx="8" cy="-2" r="6"/><circle cx="5" cy="7" r="6"/><circle cx="-5" cy="7" r="6"/><circle cx="-8" cy="-2" r="6"/><circle cx="0" cy="0" r="4.5" fill="' + (c === "#ffd23f" ? "#ff9f2e" : "#ffd23f") + '"/></g></g>';
    }
    return o + '</svg>';
  }

  function fmt(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m + ":" + String(s).padStart(2, "0"); }

  function build() {
    if (!document.getElementById("moki-offline-css")) {
      const st = document.createElement("style"); st.id = "moki-offline-css"; st.textContent = CSS; document.head.appendChild(st);
    }
    el = document.createElement("div"); el.id = ID; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Kein Internet");
    let sky = ""; for (let i = 0; i < 40; i++) sky += '<i class="mof-star" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 55).toFixed(1) + '%;animation-delay:' + (Math.random() * 4).toFixed(2) + 's;animation-duration:' + (3 + Math.random() * 3).toFixed(1) + 's"></i>';
    for (let i = 0; i < 3; i++) sky += '<i class="mof-cloud" style="width:' + (110 + i * 40) + 'px;top:' + (10 + i * 11) + '%;animation-duration:' + (70 + i * 30) + 's;animation-delay:' + (-i * 35) + 's"></i>';
    let ff = ""; for (let i = 0; i < 16; i++) ff += '<i class="mof-ff" style="left:' + (Math.random() * 98).toFixed(1) + '%;bottom:' + (3 + Math.random() * 26).toFixed(1) + '%;animation-delay:' + (-Math.random() * 8).toFixed(1) + 's;animation-duration:' + (6 + Math.random() * 6).toFixed(1) + 's"></i>';
    el.innerHTML = '<div class="mof-bg"><div class="mof-day"></div><i class="mof-sun"></i>' + sky + '<i class="mof-moon"></i>' + gardenSvg() + ff + '</div>'
      + '<div class="mof-box">' + (window.MokiGhost ? MokiGhost.svg({ scene: "offline", mood: "sad", cls: "mof-mascot" }) : "") + '<div class="mof-main">'
      + '<div class="mof-m"><u></u>moki<u></u></div><h1>Kein Internet</h1>'
      + '<p class="mof-lead">Bitte schalte dein Internet wieder an.</p>'
      + '<p class="mof-sub">Moki speichert deinen Spielstand online. Ohne Verbindung könnten deine Spieldaten verloren gehen, deshalb geht es erst weiter, wenn du wieder online bist.</p>'
      + '<div class="mof-st"><i></i><span class="mof-stx">Warte auf Verbindung</span><span class="mof-dot3"></span></div><div><button type="button" class="mof-btn">Erneut prüfen</button></div>'
      + '<div class="mof-time">Offline seit <b class="mof-clock">0:00</b></div></div>'
      + '<div class="mof-okbox"><div class="mof-m"><u></u>moki<u></u></div><h1>Wieder online</h1><p class="mof-lead">Alles gut, es geht gleich weiter.</p></div></div>';
    el.querySelector(".mof-btn").onclick = () => { const b = el && el.querySelector(".mof-stx"); if (b) b.textContent = "Prüfe Verbindung"; setTimeout(update, 600); };
    document.body.appendChild(el);
    if (window.MokiGhost) MokiGhost.mount(el.querySelector(".mg"));
    since = Date.now();
    clearInterval(tClock); tClock = setInterval(() => { const c = el && el.querySelector(".mof-clock"); if (c) c.textContent = fmt(Math.round((Date.now() - since) / 1000)); }, 1000);
  }

  function show() {
    clearTimeout(tHide);
    if (el && el.isConnected) { el.classList.remove("mof-out", "mof-ok"); if (window.MokiGhost) MokiGhost.setMood(el.querySelector(".mg"), "sad"); el.querySelectorAll(".mof-conf").forEach(n => n.remove()); return; }
    build();
    // Tastatur aus dem Spiel nehmen, sonst laeuft die Eingabe hinter dem Hinweis weiter
    try { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); el.querySelector(".mof-btn").focus({ preventScroll: true }); } catch (e) {}
  }
  function hide() {
    if (!el || !el.isConnected || el.classList.contains("mof-ok")) return;
    const e = el; clearInterval(tClock);
    e.classList.add("mof-ok"); if (window.MokiGhost) MokiGhost.setMood(e.querySelector(".mg"), "happy");                                  // kurz "Wieder online" mit Haken und Konfetti
    const cols = ["#00e5a8", "#ffd23f", "#6a5cff", "#ff6b6b"];
    for (let i = 0; i < 22; i++) { const c = document.createElement("i"); c.className = "mof-conf"; const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 150; c.style.cssText = "background:" + cols[i % 4] + ";--dx:" + Math.round(Math.cos(a) * d) + "px;--dy:" + Math.round(Math.sin(a) * d - 30) + "px;--r:" + Math.round(Math.random() * 540 - 270) + "deg;animation-delay:" + (1.1 + Math.random() * 0.2).toFixed(2) + "s"; e.appendChild(c); }
    tHide = setTimeout(() => { e.classList.add("mof-out"); setTimeout(() => { try { e.remove(); } catch (x) {} if (el === e) el = null; }, 450); }, 3200);
  }
  // Premium: kein Offline-Bildschirm. Nur ein kleiner Hinweis, das Spiel laeuft ohne Unterbrechung weiter.
  const prem = () => { try { return !!(window.MOKI_SOFT_OFFLINE && window.MOKI_SOFT_OFFLINE()) || !!(window.MOKI_PREMIUM && window.MOKI_PREMIUM.active()); } catch (e) { return false; } };
  let softEl = null, softOff = false, softT = 0;
  function softShow() {
    if (softEl || !document.body) return; clearTimeout(softT); softOff = true;
    softEl = document.createElement("div"); softEl.id = "moki-offsoft"; softEl.setAttribute("role", "status");
    softEl.innerHTML = "<i></i><span>Kein Internet. Du kannst ganz normal weiterspielen, Moki sichert wieder, sobald du online bist.</span>"; document.body.appendChild(softEl);
  }
  function softHide() {
    if (!softEl || !softOff) return; softOff = false; softEl.classList.add("ok"); softEl.querySelector("span").textContent = "Wieder online";
    const e = softEl; softT = setTimeout(() => { try { e.remove(); } catch (x) {} if (softEl === e) softEl = null; }, 2200);
  }
  function update() {
    const off = navigator.onLine === false;
    if (prem()) { if (el) { try { el.remove(); } catch (e) {} el = null; clearInterval(tClock); } if (off) softShow(); else softHide(); return; }
    if (softEl) { try { softEl.remove(); } catch (e) {} softEl = null; softOff = false; }
    if (off) show(); else hide();
  }

  addEventListener("offline", update);
  addEventListener("online", update);
  setInterval(update, 2000);      // Sicherheitsnetz, falls ein Browser das Ereignis verpasst
  if (document.body) update(); else addEventListener("DOMContentLoaded", update);
  window.MOKI_OFFLINE_CHECK = update;
})();
