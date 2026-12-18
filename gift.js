// Wichtelgeschenk: Der Poster-QR-Code fuehrt auf moki?geschenk=CODE. Wer den Code mit einem Moki-Konto einloest (einmalig!), bekommt
// dauerhaft Moki Premium und den animierten Wichtel-Rahmen, den es sonst nirgends gibt. Die Pruefung laeuft auf dem Server (moki_gift_claim).
// Testen: MOKI_GIFT.demo("ok" | "used" | "code" | "login") zeigt das jeweilige Fenster ohne Server.
(function () {
  "use strict";
  const A = window.MOKI_ACC, S = () => window.MOKI_SOCIAL, KEY = "moki-gift-code";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  const put = v => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} };
  let ov = null, busy = false;
  try {
    const m = /[?&]geschenk=([\w-]{6,64})/.exec(location.search);
    if (m) { put(m[1]); const u = new URL(location.href); u.searchParams.delete("geschenk"); history.replaceState(null, "", u.pathname + (u.search || "") + u.hash); }
  } catch (e) {}
  const css = `#wgf{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:16px;background:rgba(5,8,18,.82);backdrop-filter:blur(6px);animation:wgin .3s ease}
@keyframes wgin{from{opacity:0}to{opacity:1}}
#wgf .wg-s{position:relative;width:min(460px,100%);max-height:94vh;overflow:auto;border-radius:26px;padding:34px 26px 26px;text-align:center;color:#fff;background:radial-gradient(520px 260px at 50% -10%,#ffd23f33,transparent 70%),linear-gradient(165deg,#16224d,#0a1030);border:1px solid #ffd23f77;box-shadow:0 26px 90px #000b,0 0 80px #ffd23f22}
#wgf .wg-sn{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:26px}
#wgf .wg-sn i{position:absolute;top:-10px;width:6px;height:6px;border-radius:50%;background:#fff;opacity:.8;animation:wgf 7s linear infinite}
@keyframes wgf{to{transform:translateY(520px) translateX(24px);opacity:0}}
#wgf .wg-t{position:relative;margin:0 0 6px;font-weight:900;font-size:28px;line-height:1.15;background:linear-gradient(90deg,#ffd23f,#fff3b0,#00e5a8);-webkit-background-clip:text;background-clip:text;color:transparent}
#wgf .wg-p{position:relative;margin:8px 0 0;font-size:15px;line-height:1.5;color:#cfe0ff}
#wgf .wg-av{position:relative;display:flex;justify-content:center;margin:22px 0 14px}
#wgf .wg-li{position:relative;list-style:none;margin:16px auto 4px;padding:0;max-width:330px;text-align:left;display:grid;gap:8px;font-size:14.5px;font-weight:700}
#wgf .wg-li li{display:flex;gap:10px;align-items:center;background:#ffffff12;border-radius:12px;padding:9px 12px}
#wgf .wg-li svg{flex:none;width:20px;height:20px;fill:none;stroke:#ffd23f;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#wgf .wg-b{position:relative;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px}
#wgf .wg-b button{font-weight:800;font-size:15px;font-family:inherit;padding:12px 20px;border-radius:14px;border:0;cursor:pointer;color:#fff;background:#ffffff1c}
#wgf .wg-b button.go{color:#2a1c00;background:linear-gradient(90deg,#ffd23f,#ffe98a)}
#wgf .wg-gift{position:relative;width:96px;height:96px;margin:0 auto 6px}
@media (prefers-reduced-motion:reduce){#wgf *{animation:none!important}}`;
  const GIFT = '<svg class="wg-gift" viewBox="0 0 96 96"><rect x="14" y="40" width="68" height="46" rx="6" fill="#d7263d"/><rect x="8" y="30" width="80" height="16" rx="5" fill="#ef3b52"/><rect x="42" y="30" width="12" height="56" fill="#ffd23f"/><path d="M48 30C30 8 12 18 26 30zM48 30C66 8 84 18 70 30z" fill="#ffd23f"/><circle cx="48" cy="30" r="6" fill="#e0b020"/></svg>';
  const CHK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function close() { if (ov) { ov.remove(); ov = null; } }
  function show(html) {
    close(); if (!document.getElementById("wgf-css")) { const s = document.createElement("style"); s.id = "wgf-css"; s.textContent = css; document.head.appendChild(s); }
    ov = document.createElement("div"); ov.id = "wgf";
    const sn = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 9) % 100}%;animation-delay:${-(i * 0.7) % 7}s;animation-duration:${5 + i % 4}s"></i>`).join("");
    ov.innerHTML = `<div class="wg-s" role="dialog" aria-modal="true"><div class="wg-sn">${sn}</div>${html}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-w]"); if (!a) return; const k = a.dataset.w; close();
      if (k === "in") A.auth("in"); else if (k === "up") A.auth("up"); else if (k === "equip") { if (S()) S().edit({ frame: "wichtel" }); } });
  }
  const avatarHtml = () => { try { return S().avatar({ name: A.name || "Du", frame: "wichtel" }, 112); } catch (e) { return ""; } };
  const login = () => show(`${GIFT}<h2 class="wg-t">Ein Wichtelgeschenk für dich</h2><p class="wg-p">Du hast den Geschenk-Code gescannt. Das Geschenk ist ein Moki-Premium-Konto und ein Rahmen, den es nur einmal gibt. Dafür brauchst du ein Moki-Konto.</p><div class="wg-b"><button class="go" data-w="up">Konto erstellen</button><button data-w="in">Anmelden</button></div>`);
  const ok = () => show(`<h2 class="wg-t">Frohe Weihnachten!</h2><p class="wg-p">Das Wichtelgeschenk gehört jetzt dir.</p><div class="wg-av">${avatarHtml()}</div><ul class="wg-li"><li>${CHK}Moki Premium für immer</li><li>${CHK}Dein Wichtel-Rahmen, nur für dich</li></ul><div class="wg-b"><button class="go" data-w="equip">Rahmen ansehen</button><button data-w="x">Fertig</button></div>`);
  const used = () => show(`${GIFT}<h2 class="wg-t">Schon eingelöst</h2><p class="wg-p">Dieses Wichtelgeschenk hat schon jemand bekommen. Es gibt es nur ein einziges Mal.</p><div class="wg-b"><button class="go" data-w="x">Schließen</button></div>`);
  const bad = () => show(`${GIFT}<h2 class="wg-t">Code ungültig</h2><p class="wg-p">Mit diesem Code geht das Geschenk nicht. Prüfe, ob du den ganzen QR-Code gescannt hast.</p><div class="wg-b"><button class="go" data-w="x">Schließen</button></div>`);

  // ---------- Geschenk auspacken: Schleife ziehen, Papier aufreissen, Klebeband zerschneiden, Deckel oeffnen ----------
  const SNOW = "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"><path d="M14 8v12M8 14h12M9.8 9.8l8.4 8.4M18.2 9.8l-8.4 8.4"/><path d="M42 36v12M36 42h12M37.8 37.8l8.4 8.4M46.2 37.8l-8.4 8.4"/></g><g fill="#ffd23f" opacity=".7"><circle cx="40" cy="12" r="2.2"/><circle cx="12" cy="42" r="2.2"/></g></svg>') + "\")";
  const NOISE = "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter><rect width="160" height="160" filter="url(#n)"/></svg>') + "\")";
  const ucss = `#wgu{position:fixed;inset:0;z-index:2147482500;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:radial-gradient(900px 600px at 50% 40%,#1d2f6b,#0a1030 70%);color:#fff;animation:wgin .35s ease;font-family:inherit}
#wgu .u-sn i{position:absolute;top:-12px;border-radius:50%;background:#fff;opacity:.75;animation:wgf2 9s linear infinite}
@keyframes wgf2{to{transform:translateY(110vh) translateX(40px)}}
#wgu .u-st{position:absolute;left:50%;top:46%;width:400px;height:440px;margin:-220px 0 0 -200px;perspective:900px}
#wgu .u-sh{position:absolute;left:30px;top:372px;width:340px;height:36px;border-radius:50%;background:radial-gradient(#000c,#0000 70%);filter:blur(3px)}
#wgu .u-bob{position:absolute;inset:0;animation:ubob 3.2s ease-in-out infinite}
@keyframes ubob{50%{transform:translateY(-6px)}}
#wgu .u-in{position:absolute;left:62px;top:110px;width:276px;height:260px;border-radius:6px;background:linear-gradient(180deg,#3a2410,#1a0f06)}
#wgu .u-box{position:absolute;left:56px;top:150px;width:288px;height:222px;border-radius:4px 4px 8px 8px;background:${NOISE},repeating-linear-gradient(90deg,#0000 0 9px,#0002 9px 10px,#fff1 10px 11px),linear-gradient(90deg,#9d7140,#cf9d62 14%,#c69558 50%,#bb8a4e 86%,#8d6236);background-blend-mode:multiply,normal,normal;box-shadow:inset 0 -18px 30px #0004,inset 0 10px 20px #0002,0 2px 0 #0006}
#wgu .u-lab{position:absolute;left:150px;top:282px;width:132px;padding:9px 10px;border-radius:3px;background:#fffdf5;color:#3a2410;text-align:center;transform:rotate(-2deg);box-shadow:0 2px 6px #0005;font-weight:900;font-size:11px;letter-spacing:.14em}
#wgu .u-lab b{display:block;font-size:19px;letter-spacing:.02em;color:#c1121f;margin-top:3px}
#wgu .u-lid{position:absolute;left:46px;top:112px;width:308px;height:60px;border-radius:5px 5px 3px 3px;background:${NOISE},repeating-linear-gradient(90deg,#0000 0 9px,#0002 9px 10px,#fff1 10px 11px),linear-gradient(180deg,#d8a96c,#b98a4f);background-blend-mode:multiply,normal,normal;box-shadow:0 8px 14px #0005,inset 0 -4px 0 #0003;transform-origin:50% 100%;transition:transform .9s cubic-bezier(.3,1.2,.4,1),opacity .6s .5s}
#wgu .u-tp{position:absolute;top:108px;width:17px;height:146px;transition:transform .7s cubic-bezier(.3,1.4,.5,1),opacity .5s .3s;background:linear-gradient(90deg,#f3dc9a,#e4c677 50%,#f1d88e);box-shadow:0 1px 4px #0006;clip-path:polygon(0 0,100% 0,100% 94%,70% 100%,35% 95%,0 100%)}
#wgu .u-tp.l{left:183px;border-radius:2px 0 0 2px}#wgu .u-tp.r{left:200px;border-radius:0 2px 2px 0}
#wgu .u-pp{position:absolute;left:40px;top:96px;width:320px;height:290px}
#wgu .u-s{position:absolute;top:0;height:100%;background-image:${NOISE},${SNOW},repeating-linear-gradient(100deg,#0000 0 70px,#0003 71px 72px,#fff2 72px 74px,#0000 74px 150px),linear-gradient(160deg,#dc1633,#9b0a22);background-size:160px 160px,56px 56px,320px 290px,320px 290px;background-blend-mode:multiply,normal,normal,normal;transition:transform .9s cubic-bezier(.5,0,.9,.6),opacity .9s ease-in;filter:drop-shadow(0 3px 3px #0006)}
#wgu .u-s::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#fff3,#0000 25%,#0003)}
#wgu .u-s.t{pointer-events:none;opacity:0}
#wgu .u-rb{position:absolute;background:linear-gradient(90deg,#8f6209,#e0ac2c 18%,#fff4b8 46%,#f3cd55 60%,#9b6c0b);box-shadow:0 2px 6px #0007;transition:transform .8s cubic-bezier(.5,0,.9,.6),opacity .7s ease-in}
#wgu .u-rv{left:176px;top:92px;width:48px;height:300px}
#wgu .u-rh{left:36px;top:212px;width:328px;height:48px;background:linear-gradient(180deg,#8f6209,#e0ac2c 18%,#fff4b8 46%,#f3cd55 60%,#9b6c0b)}
#wgu .u-bow{position:absolute;left:110px;top:166px;width:180px;height:130px;cursor:grab;filter:drop-shadow(0 6px 6px #0008);transition:transform .8s cubic-bezier(.5,0,.9,.6),opacity .7s ease-in}
#wgu .u-go .u-rb,#wgu .u-go .u-bow{opacity:0}
#wgu .u-go .u-rv{transform:translateY(-120px) rotate(8deg)}#wgu .u-go .u-rh{transform:translateX(160px) rotate(4deg)}
#wgu .u-glow{position:absolute;left:30px;top:20px;width:340px;height:300px;opacity:0;pointer-events:none;background:conic-gradient(from 0deg,#ffe98a00,#ffe98aaa 4%,#ffe98a00 8%,#ffe98aaa 12%,#ffe98a00 16%,#ffe98aaa 20%,#ffe98a00 24%,#ffe98aaa 28%,#ffe98a00 32%,#ffe98aaa 36%,#ffe98a00 40%,#ffe98aaa 44%,#ffe98a00 48%,#ffe98aaa 52%,#ffe98a00 56%,#ffe98aaa 60%,#ffe98a00 64%,#ffe98aaa 68%,#ffe98a00 72%,#ffe98aaa 76%,#ffe98a00 80%,#ffe98aaa 84%,#ffe98a00 88%,#ffe98aaa 92%,#ffe98a00);-webkit-mask:radial-gradient(circle,#000 20%,#0000 70%);mask:radial-gradient(circle,#000 20%,#0000 70%);transition:opacity .8s}
#wgu.u-fin .u-glow{opacity:1;animation:wgsp 12s linear infinite}
@keyframes wgsp{to{transform:rotate(360deg)}}
#wgu .u-prize{position:absolute;left:0;top:0;width:400px;text-align:center;opacity:0;pointer-events:none;transform:translateY(120px) scale(.4);transition:transform 1.1s cubic-bezier(.2,1.3,.4,1) .3s,opacity .5s .3s}
#wgu.u-fin .u-prize{opacity:1;transform:translateY(-62px) scale(1.1);pointer-events:auto}
#wgu.u-fin .u-lid{transform:translateY(-130px) rotate(-14deg) translateX(-30px);opacity:0}
#wgu .u-tx{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 34px);text-align:center;padding:0 20px;pointer-events:none}
#wgu .u-tx b{display:block;font-size:22px;font-weight:900;letter-spacing:.01em;text-shadow:0 2px 12px #000a}#wgu .u-tx span{display:block;margin-top:5px;font-size:14px;color:#cfe0ff}
#wgu .u-dt{display:flex;gap:8px;justify-content:center;margin-top:12px}#wgu .u-dt i{width:34px;height:5px;border-radius:3px;background:#ffffff33;transition:background .3s}#wgu .u-dt i.on{background:#ffd23f}
#wgu .u-x{position:absolute;right:14px;top:calc(env(safe-area-inset-top) + 12px);background:#ffffff1c;color:#fff;border:0;border-radius:12px;padding:9px 14px;font-weight:700;font-family:inherit;cursor:pointer}
#wgu .u-btn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 34px);display:none;border:0;border-radius:16px;padding:14px 28px;font-size:17px;font-weight:900;font-family:inherit;color:#2a1c00;background:linear-gradient(90deg,#ffd23f,#ffe98a);cursor:pointer;box-shadow:0 10px 30px #ffd23f55;z-index:3}
#wgu .u-cf i{position:absolute;top:-16px;width:9px;height:14px;opacity:.95;animation:wgc linear forwards}
@keyframes wgc{to{transform:translateY(105vh) rotate(720deg) translateX(var(--dx))}}
#wgu .u-bit{position:absolute;width:9px;height:9px;background:#d4142f;pointer-events:none;animation:wgb .9s ease-out forwards}
@keyframes wgb{to{transform:translate(var(--dx),var(--dy)) rotate(260deg);opacity:0}}
@media (prefers-reduced-motion:reduce){#wgu .u-bob,#wgu .u-glow{animation:none!important}}`;
  const BOW = '<svg class="u-bow" viewBox="0 0 180 130"><defs><linearGradient id="wgb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#e5b232"/><stop offset="1" stop-color="#8f6209"/></linearGradient><linearGradient id="wgb2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#e5b232"/><stop offset="1" stop-color="#8f6209"/></linearGradient></defs><path d="M90 66C70 14 12 6 10 40c-2 32 54 34 80 26z" fill="url(#wgb1)"/><path d="M90 66C110 14 168 6 170 40c2 32-54 34-80 26z" fill="url(#wgb2)"/><path d="M90 66C58 70 30 62 22 44M90 66C122 70 150 62 158 44" stroke="#7a5206" stroke-width="2" fill="none" opacity=".5"/><path d="M84 72L52 124l22-8 10 14zM96 72l32 52-22-8-10 14z" fill="url(#wgb1)" stroke="#7a5206" stroke-width="1" opacity=".95"/><ellipse cx="90" cy="64" rx="17" ry="15" fill="url(#wgb1)"/><ellipse cx="85" cy="59" rx="6" ry="4.5" fill="#fff" opacity=".5"/></svg>';
  let uov = null, scening = false;
  function scene(done) {
    if (uov) return; scening = true;
    if (!document.getElementById("wgu-css")) { const st = document.createElement("style"); st.id = "wgu-css"; st.textContent = ucss; document.head.appendChild(st); }
    const NS = 8, SW = 320 / NS, R = (a, b) => a + Math.random() * (b - a);
    let strips = ""; const rot = [];
    for (let i = 0; i < NS; i++) {
      const L = [], Rr = [], n = 9; for (let k = 0; k <= n; k++) { L.push([(i ? R(0, 7) : 0), k / n * 100]); Rr.push([SW + (i < NS - 1 ? R(0, 7) : 0), k / n * 100]); }
      const pts = L.map(p => p[0].toFixed(1) + "px " + p[1] + "%").concat(Rr.reverse().map(p => p[0].toFixed(1) + "px " + p[1] + "%")).join(",");
      strips += `<div class="u-s" data-i="${i}" style="left:${i * SW}px;width:${SW + 7}px;background-position:${-i * SW}px 0,${-i * SW}px 0,${-i * SW}px 0,${-i * SW}px 0;clip-path:polygon(${pts})"></div>`;
    }
    const sn = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 53 + 7) % 100}%;width:${3 + i % 4}px;height:${3 + i % 4}px;animation-duration:${7 + i % 6}s;animation-delay:${-(i * 1.3) % 9}s"></i>`).join("");
    const el = uov = document.createElement("div"); el.id = "wgu";
    el.innerHTML = `<div class="u-sn">${sn}</div><button class="u-x" type="button">Später</button>
<div class="u-st"><div class="u-sh"></div><div class="u-glow"></div><div class="u-bob">
<div class="u-in"></div><div class="u-box"></div><div class="u-lab">MOKI<b>Für dich</b></div>
<div class="u-tp l"></div><div class="u-tp r"></div><div class="u-lid"></div>
<div class="u-prize">${avatarHtml()}<div style="margin-top:14px;font-weight:900;font-size:24px;text-shadow:0 2px 14px #000a">Dein Wichtelgeschenk</div></div>
<div class="u-pp">${strips}</div>
<div class="u-rb u-rv"></div><div class="u-rb u-rh"></div>${BOW}</div></div>
<div class="u-tx"><b></b><span></span><div class="u-dt"><i class="on"></i><i></i><i></i><i></i></div></div><button class="u-btn" type="button">Weiter</button><div class="u-cf"></div>`;
    document.body.appendChild(el);
    const $ = q => el.querySelector(q), st = $(".u-st"), tb = $(".u-tx b"), ts = $(".u-tx span"), dots = el.querySelectorAll(".u-dt i");
    const fit = () => { const k = Math.min(1.25, innerWidth / 430, (innerHeight - 170) / 450); st.style.transform = "scale(" + k + ")"; st.style.top = Math.max(46, (innerHeight - 140) / 2 * 0.98) + "px"; };
    fit(); addEventListener("resize", fit);
    const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
    const say = (a, b, d) => { tb.textContent = a; ts.textContent = b; dots.forEach((x, i) => x.classList.toggle("on", i === d)); };
    let stage = 1, torn = 0, drag = null, cut = 0, lastX = null, lidY = 0;
    say("Ein Geschenk für dich", "Zieh an der Schleife und zieh sie ab.", 0);
    const finish = () => { removeEventListener("resize", fit); el.remove(); uov = null; scening = false; try { localStorage.setItem("moki-gift-open", get()); } catch (e) {} if (done) done(); };
    $(".u-x").addEventListener("click", () => { removeEventListener("resize", fit); el.remove(); uov = null; scening = false; });
    const bits = (x, y, col) => { for (let i = 0; i < 9; i++) { const b = document.createElement("i"); b.className = "u-bit"; b.style.cssText = `left:${x}px;top:${y}px;background:${col || "#d4142f"};--dx:${R(-70, 70)}px;--dy:${R(20, 110)}px`; el.appendChild(b); setTimeout(() => b.remove(), 950); } };
    const confetti = () => { const c = $(".u-cf"), cols = ["#ffd23f", "#ff4d6d", "#4cc9f0", "#00e5a8", "#c084fc", "#fff"]; for (let i = 0; i < 90; i++) { const q = document.createElement("i"); q.style.cssText = `left:${R(0, 100)}%;background:${cols[i % 6]};--dx:${R(-60, 60)}px;animation-duration:${R(2.4, 4.6)}s;animation-delay:${R(0, 1)}s`; c.appendChild(q); } setTimeout(() => { c.innerHTML = ""; }, 6500); };
    const ribbonOff = () => { stage = 2; st.classList.add("u-go"); const bw = $(".u-bow"); bw.style.transform = "translate(" + (drag ? drag.dx : 0) + "px,-260px) rotate(40deg) scale(.8)"; buzz(30); say("Papier aufreißen", "Wische mit dem Finger über das Papier.", 1); };
    const tearStrip = s => {
      if (!s || s.classList.contains("t")) return; s.classList.add("t");
      const d = (+s.dataset.i - 3.5) * 14, sgn = Math.random() < .5 ? -1 : 1;
      s.style.transform = `translate(${d + R(-30, 30)}px,${R(260, 420)}px) rotate(${sgn * R(14, 40)}deg) rotateX(${R(20, 70)}deg)`;
      const r = s.getBoundingClientRect(); bits(r.left + r.width / 2, r.top + R(20, r.height - 20)); buzz(14);
      if (++torn >= NS) setTimeout(() => { stage = 3; say("Klebeband zerschneiden", "Wische schnell quer über das Klebeband.", 2); }, 900);
    };
    const cutTape = () => { stage = 4; el.querySelectorAll(".u-tp").forEach((t, i) => { t.style.transform = `translateX(${i ? 18 : -18}px) rotate(${i ? 9 : -9}deg) translateY(-6px)`; t.style.opacity = "0"; }); buzz([20, 30, 40]); say("Deckel aufmachen", "Zieh den Deckel nach oben.", 3); };
    const open = () => { stage = 5; el.classList.add("u-fin"); confetti(); buzz([40, 40, 80]); say("Frohe Weihnachten!", "Das Geschenk gehört dir.", 3); setTimeout(() => { const b = $(".u-btn"); b.style.display = "block"; $(".u-tx").style.opacity = "0"; }, 2600); };
    $(".u-btn").addEventListener("click", finish);
    el.addEventListener("pointerdown", e => {
      if (e.target.closest(".u-x,.u-btn")) return; drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; lastX = e.clientX;
      if (stage === 2) tearStrip(document.elementFromPoint(e.clientX, e.clientY).closest && document.elementFromPoint(e.clientX, e.clientY).closest(".u-s"));
    });
    el.addEventListener("pointermove", e => {
      if (!drag) return; drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      if (stage === 1) { const bw = $(".u-bow"); bw.style.transition = "none"; bw.style.transform = `translate(${drag.dx}px,${Math.min(0, drag.dy)}px) rotate(${drag.dx / 12}deg)`; if (Math.hypot(drag.dx, drag.dy) > 90) { bw.style.transition = ""; ribbonOff(); } }
      else if (stage === 2) { const t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.closest) tearStrip(t.closest(".u-s")); }
      else if (stage === 3) { const r = $(".u-tp.l").getBoundingClientRect(), r2 = $(".u-tp.r").getBoundingClientRect(); if (e.clientX > r.left - 30 && e.clientX < r2.right + 30 && e.clientY > r.top - 10 && e.clientY < r.bottom + 10) { cut += Math.abs(e.clientX - lastX); if (cut > 90) cutTape(); } }
      else if (stage === 4) { const l = $(".u-lid"); const y = Math.max(-110, Math.min(0, drag.dy)); l.style.transition = "none"; l.style.transform = `translateY(${y}px) rotate(${y / 14}deg)`; if (y < -55) { l.style.transition = ""; l.style.transform = ""; open(); } }
      lastX = e.clientX;
    });
    const up = () => { drag = null; if (stage === 1) { const bw = $(".u-bow"); bw.style.transition = ""; bw.style.transform = ""; } if (stage === 4) { const l = $(".u-lid"); l.style.transition = ""; l.style.transform = ""; } };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    window.MOKI_GIFT_SCENE = { stage: () => stage, el };
  }
  async function run() {
    const code = get(); if (!code || busy) return;
    if (!A || !A.name) { if (!ov) login(); return; }
    busy = true;
    let r; try { r = await A.call("moki_gift_claim", { p_code: code }); } catch (e) { r = null; }
    busy = false;
    if (!r) return;   // Netzwerkfehler: Code bleibt gemerkt, naechster Versuch beim naechsten Besuch
    if (r.ok) { put(""); try { await A.refresh(); } catch (e) {} ok(); }
    else if (r.err === "used") { put(""); used(); }
    else if (r.err === "code") { put(""); bad(); }
  }
  addEventListener("moki-acc", () => { if (get() && opened() && !scening) setTimeout(run, 700); });
  window.MOKI_GIFT = { run, scene, demo: k => ({ ok, used, code: bad, login }[k] || ok)() };
  const opened = () => { try { return localStorage.getItem("moki-gift-open") === get(); } catch (e) { return false; } };
  async function start() {
    const code = get(); if (!code) return;
    if (opened()) return run();   // schon ausgepackt
    let r = null; try { r = await A.callAnon("moki_gift_peek", { p_code: code }); } catch (e) {}
    if (r && r.err === "used") { put(""); return used(); }
    if (r && r.err === "code") { put(""); return bad(); }
    scene(run);
  }
  const boot = () => { if (get()) setTimeout(start, 1800); };
  if (document.readyState === "complete") boot(); else addEventListener("load", boot);
})();
