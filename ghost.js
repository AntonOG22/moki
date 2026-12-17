// Moki-Geist: gemeinsames Maskottchen fuer den Offline-Bildschirm und die 404-Seite.
// Stimmungen: sad (offline), happy (wieder online), confused (404), idle. Augen folgen dem Zeiger oder wandern von selbst.
(function () {
  "use strict";
  const CSS = `
.mg{display:block;overflow:visible;cursor:pointer;-webkit-tap-highlight-color:transparent;transform-origin:50% 100%}
.mg *{pointer-events:none}
.mg-float{animation:mg-fl 3.6s ease-in-out infinite}
@keyframes mg-fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.mg-sq{transform-box:fill-box;transform-origin:50% 100%;animation:mg-sqa 3.6s ease-in-out infinite}
@keyframes mg-sqa{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,.97)}}
.mg-shadow{transform-box:fill-box;transform-origin:50% 50%;animation:mg-sh 3.6s ease-in-out infinite}
@keyframes mg-sh{0%,100%{transform:scale(1);opacity:.3}50%{transform:scale(.82);opacity:.18}}
.mg-glow{transform-box:fill-box;transform-origin:50% 50%;animation:mg-gl 3.2s ease-in-out infinite}
@keyframes mg-gl{0%,100%{transform:scale(.92);opacity:.7}50%{transform:scale(1.1);opacity:1}}
.mg-eye{transform-box:fill-box;transform-origin:50% 50%;animation:mg-bl 4.6s infinite}
@keyframes mg-bl{0%,90%,100%{transform:scaleY(1)}93%{transform:scaleY(.07)}}
.mg-pup{transform:translate(calc(var(--lx,0)*5px),calc(var(--ly,0)*4px));transition:transform .14s ease-out}
.mg-arm{transform-box:fill-box;transform-origin:50% 0%;animation:mg-aw 3.6s ease-in-out infinite}
.mg-arm.r{animation-delay:-1.8s}
@keyframes mg-aw{0%,100%{transform:rotate(6deg)}50%{transform:rotate(-6deg)}}
.mg-mic{animation:mg-mp 1.6s ease-in-out infinite}
@keyframes mg-mp{0%,100%{opacity:1}50%{opacity:.45}}
/* Varianten ein- und ausblenden */
.mg-v{display:none}
.mg-idle .mg-m-smile,.mg-idle .mg-e-open,.mg-idle .mg-b-n{display:inline}
.mg-sad .mg-m-frown,.mg-sad .mg-e-open,.mg-sad .mg-b-s,.mg-sad .mg-sweat,.mg-sad .mg-tear{display:inline}
.mg-happy .mg-m-grin,.mg-happy .mg-e-happy,.mg-happy .mg-spk{display:inline}
.mg-confused .mg-m-wavy,.mg-confused .mg-e-open,.mg-confused .mg-b-c,.mg-confused .mg-q{display:inline}
.mg-sad .mg-body-g{fill:url(#mg-bodys)}
.mg-sad .mg-mic{fill:#ff5a5a}.mg-happy .mg-mic{fill:#00e5a8}
.mg-sad .mg-sq{animation:mg-dr 4.2s ease-in-out infinite}
@keyframes mg-dr{0%,100%{transform:scale(1,.97)}50%{transform:scale(.99,.94)}}
.mg-sad .mg-float{animation-duration:5s}
.mg-confused .mg-sq{animation:mg-tl 3.6s ease-in-out infinite}
@keyframes mg-tl{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}
.mg-happy .mg-float{animation:mg-hu .8s ease-in-out infinite}
@keyframes mg-hu{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.mg-happy .mg-sq{animation:mg-hs .8s ease-in-out infinite}
@keyframes mg-hs{0%,100%{transform:scale(1.04,.96)}50%{transform:scale(.97,1.04)}}
.mg-happy .mg-arm.r{animation:mg-wv .38s ease-in-out infinite alternate;transform-origin:50% 8%}
.mg-happy .mg-arm.l{animation:mg-wv2 .45s ease-in-out infinite alternate}
@keyframes mg-wv{from{transform:rotate(-70deg)}to{transform:rotate(-120deg)}}
@keyframes mg-wv2{from{transform:rotate(70deg)}to{transform:rotate(110deg)}}
.mg-sad .mg-arm{animation-duration:6s}
.mg-sweat{animation:mg-sd 2.6s ease-in infinite}
@keyframes mg-sd{0%{opacity:0;transform:translateY(-8px)}25%{opacity:.95}100%{opacity:0;transform:translateY(18px)}}
.mg-tear{animation:mg-te 3s ease-in infinite}
@keyframes mg-te{0%,20%{opacity:0;transform:translateY(0)}35%{opacity:.9}100%{opacity:0;transform:translateY(38px)}}
.mg-spk g{transform-box:fill-box;transform-origin:center;animation:mg-tw 1.1s ease-in-out infinite}
.mg-spk g:nth-child(2){animation-delay:.25s}.mg-spk g:nth-child(3){animation-delay:.5s}.mg-spk g:nth-child(4){animation-delay:.75s}.mg-spk g:nth-child(5){animation-delay:.15s}
@keyframes mg-tw{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1.2) rotate(40deg)}}
.mg-q text{font:800 34px system-ui,sans-serif;animation:mg-qf 2.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.mg-q text:nth-child(2){animation-delay:.9s}.mg-q text:nth-child(3){animation-delay:1.8s}
@keyframes mg-qf{0%{opacity:0;transform:translateY(14px) rotate(-10deg) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translateY(-34px) rotate(14deg) scale(1.1)}}
.mg-hop{animation:mg-hp .65s ease-out}
@keyframes mg-hp{30%{transform:translateY(-34px) scale(1.06,.94)}60%{transform:translateY(0) scale(.94,1.06)}100%{transform:none}}
/* Offline-Szene: Stecker und Steckdose */
.mg-reachg{transition:transform .8s cubic-bezier(.3,1.5,.5,1) .5s}
.mg-happy .mg-reachg{transform:translate(18px,2px)}
.mg-sock-spark{transform-box:fill-box;transform-origin:center;animation:mg-ss 1.2s ease-in-out infinite}
.mg-sock-spark.s2{animation-delay:.4s}.mg-sock-spark.s3{animation-delay:.8s}
@keyframes mg-ss{0%,100%{opacity:0;transform:scale(.4)}40%{opacity:1;transform:scale(1.2) rotate(20deg)}70%{opacity:.3}}
.mg-happy .mg-sock-spark{display:none}
.mg-socklight{fill:#ff5a5a;animation:mg-mp 1.2s infinite}.mg-happy .mg-socklight{fill:#00e5a8;animation:none}
svg[data-scene=offline] .mg-rn{display:none}
@media (prefers-reduced-motion:reduce){.mg *{animation-duration:.01s!important;animation-iteration-count:1!important}}`;

  const D1 = "M40 190V92C40 52 66 28 100 28S160 52 160 92V190q-12 -16 -24 0q-12 -16 -24 0q-12 -16 -24 0q-12 -16 -24 0q-12 -16 -24 0Z";
  const D2 = "M40 190V92C40 52 66 28 100 28S160 52 160 92V190q-12 16 -24 0q-12 16 -24 0q-12 16 -24 0q-12 16 -24 0q-12 16 -24 0Z";

  function ghostG() {
    return '<ellipse class="mg-shadow" cx="100" cy="208" rx="62" ry="7" fill="#000"/>'
      + '<g class="mg-float"><g class="mg-sq">'
      + '<circle class="mg-glow" cx="100" cy="108" r="96" fill="url(#mg-glow)"/>'
      // Arme (hinter dem Koerper-Rand)
      + '<ellipse class="mg-arm l" cx="36" cy="146" rx="9" ry="17" fill="#27d6a2"/>'
      + '<ellipse class="mg-arm r mg-rn" cx="164" cy="146" rx="9" ry="17" fill="#8be08a"/>'
      // Koerper
      + '<path class="mg-body-g" fill="url(#mg-body)" d="' + D1 + '"><animate attributeName="d" dur="2.2s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1" values="' + D1 + ';' + D2 + ';' + D1 + '"/></path>'
      + '<path d="M58 62q10-22 34-28" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round" fill="none"/>'
      // Headset
      + '<path d="M32 98q0-78 68-78t68 78" stroke="#0d1233" stroke-width="9" fill="none" stroke-linecap="round"/>'
      + '<rect x="22" y="92" width="20" height="40" rx="10" fill="#6a5cff"/><rect x="158" y="92" width="20" height="40" rx="10" fill="#6a5cff"/>'
      + '<rect x="26" y="100" width="5" height="24" rx="2.5" fill="#fff" opacity=".35"/><rect x="169" y="100" width="5" height="24" rx="2.5" fill="#fff" opacity=".35"/>'
      + '<path d="M40 126q-4 22 22 26" stroke="#0d1233" stroke-width="5" fill="none" stroke-linecap="round"/><circle class="mg-mic" cx="64" cy="152" r="5.5" fill="#ffd23f"/>'
      // Wangen
      + '<circle cx="62" cy="118" r="8" fill="#ff6b9a" opacity=".42"/><circle cx="138" cy="118" r="8" fill="#ff6b9a" opacity=".42"/>'
      // Augen offen
      + '<g class="mg-v mg-e-open"><g class="mg-eye"><ellipse cx="78" cy="98" rx="12" ry="16" fill="#fff"/><g class="mg-pup"><ellipse cx="78" cy="101" rx="7" ry="9" fill="#0a0d2b"/><circle cx="81" cy="97" r="2.6" fill="#fff"/></g></g>'
      + '<g class="mg-eye"><ellipse cx="122" cy="98" rx="12" ry="16" fill="#fff"/><g class="mg-pup"><ellipse cx="122" cy="101" rx="7" ry="9" fill="#0a0d2b"/><circle cx="125" cy="97" r="2.6" fill="#fff"/></g></g></g>'
      // Augen froehlich
      + '<g class="mg-v mg-e-happy"><path d="M65 102q13-22 26 0M109 102q13-22 26 0" stroke="#0a0d2b" stroke-width="5.5" stroke-linecap="round" fill="none"/></g>'
      // Augenbrauen
      + '<g class="mg-v mg-b-n"></g>'
      + '<g class="mg-v mg-b-s"><path d="M63 82l26-10M111 72l26 10" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>'
      + '<g class="mg-v mg-b-c"><path d="M63 70q13-9 27-3" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M112 80l25-3" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>'
      // Muender
      + '<path class="mg-v mg-m-smile" d="M88 132q12 11 24 0" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/>'
      + '<path class="mg-v mg-m-frown" d="M87 142q13-13 26 0" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/>'
      + '<g class="mg-v mg-m-grin"><path d="M82 128q18 30 36 0z" fill="#0a0d2b"/><path d="M90 143q10 -7 20 0q-10 8 -20 0z" fill="#ff6b9a"/></g>'
      + '<path class="mg-v mg-m-wavy" d="M84 138q6-8 11 0t11 0t11 0" stroke="#0a0d2b" stroke-width="4.5" stroke-linecap="round" fill="none"/>'
      // Schweiss und Traene
      + '<path class="mg-v mg-sweat" d="M146 66c6 10 8 15 3 19-6 3-11-2-3-19z" fill="#9fe7ff"/>'
      + '<path class="mg-v mg-tear" d="M70 114c4 7 6 11 2 14-4 2-8-1-2-14z" fill="#9fe7ff"/>'
      + '</g></g>'
      // Funkeln (froehlich)
      + '<g class="mg-v mg-spk" fill="#ffd23f"><g><path transform="translate(24 40)" d="M0-12L3-3L12 0L3 3L0 12L-3 3L-12 0L-3-3Z"/></g><g><path transform="translate(176 48)" fill="#00e5a8" d="M0-10L2.5-2.5L10 0L2.5 2.5L0 10L-2.5 2.5L-10 0L-2.5-2.5Z"/></g><g><path transform="translate(14 120)" fill="#ff6b9a" d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z"/></g><g><path transform="translate(188 126)" d="M0-9L2.2-2.2L9 0L2.2 2.2L0 9L-2.2 2.2L-9 0L-2.2-2.2Z"/></g><g><path transform="translate(100 8)" fill="#fff" d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z"/></g></g>'
      // Fragezeichen (verwirrt)
      + '<g class="mg-v mg-q"><text x="150" y="40" fill="#ffd23f">?</text><text x="28" y="52" fill="#00e5a8">?</text><text x="96" y="14" fill="#ff6b9a">?</text></g>';
  }

  function defs() {
    return '<defs><linearGradient id="mg-body" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#00e5a8"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>'
      + '<linearGradient id="mg-bodys" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#19c9b0"/><stop offset="1" stop-color="#c9d05a"/></linearGradient>'
      + '<radialGradient id="mg-glow"><stop offset="0" stop-color="#00e5a8" stop-opacity=".32"/><stop offset=".6" stop-color="#ffd23f" stop-opacity=".1"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>';
  }

  function ensureCss() {
    if (document.getElementById("mg-css")) return;
    const st = document.createElement("style"); st.id = "mg-css"; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  }

  // opts: scene "plain" | "offline", mood, cls
  function svg(o) {
    o = o || {}; ensureCss();
    const mood = o.mood || "idle", cls = o.cls ? " " + o.cls : "";
    if (o.scene === "offline") {
      return '<svg class="mg mg-' + mood + cls + '" viewBox="0 0 340 232" aria-hidden="true" data-scene="offline">' + defs()
        // Kabel am Boden
        + '<path d="M236 188C214 204 190 196 160 204C120 212 70 208 20 200" stroke="#2b3566" stroke-width="7" stroke-linecap="round" fill="none"/>'
        + '<g transform="translate(40 4)">' + ghostG() + '</g>'
        // Steckdose
        + '<g transform="translate(290 138)"><rect width="38" height="56" rx="10" fill="#26305e" stroke="#ffffff30" stroke-width="2"/><rect x="10" y="16" width="5" height="12" rx="2" fill="#0a0d2b"/><rect x="23" y="16" width="5" height="12" rx="2" fill="#0a0d2b"/><circle class="mg-socklight" cx="19" cy="42" r="3.5"/></g>'
        // Funken
        + '<g stroke="#ffd23f" stroke-width="3" stroke-linecap="round" fill="none"><g class="mg-sock-spark"><path d="M278 150v-9M273 154l-7-6M283 154l7-6"/></g><g class="mg-sock-spark s2"><path d="M270 166l-9 2M274 172l-7 7"/></g><g class="mg-sock-spark s3"><path d="M284 162l9-3M280 146l4-8"/></g></g>'
        // Arm + Stecker (rutscht beim Anstecken vor)
        + '<g class="mg-reachg"><rect x="196" y="140" width="40" height="15" rx="7.5" fill="#8be08a"/><g transform="translate(236 147.5)"><rect x="-4" y="-9" width="22" height="18" rx="5" fill="#46548f"/><rect x="16" y="-6" width="12" height="3" rx="1.5" fill="#d7def5"/><rect x="16" y="3" width="12" height="3" rx="1.5" fill="#d7def5"/></g></g>'
        + '</svg>';
    }
    return '<svg class="mg mg-' + mood + cls + '" viewBox="-10 0 220 226" aria-hidden="true">' + defs() + ghostG() + '</svg>';
  }

  // ---- Blicksteuerung ----
  const set = new Set(); let tm = 0, px = -1, py = -1, lastMove = 0, timer = 0;
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; lastMove = Date.now(); }, { passive: true });
  function tick() {
    const now = Date.now(), t = now / 1000;
    set.forEach(s => {
      if (!s.isConnected) { set.delete(s); return; }
      const r = s.getBoundingClientRect(); if (!r.width) return;
      let tx = 0, ty = 0;
      const mood = (s.getAttribute("class").match(/mg-(sad|happy|confused|idle)/) || [0, "idle"])[1];
      if (now - lastMove < 2500 && px >= 0) { tx = Math.max(-1, Math.min(1, (px - (r.left + r.width / 2)) / (innerWidth / 3))); ty = Math.max(-1, Math.min(1, (py - (r.top + r.height * .4)) / (innerHeight / 3))); }
      else if (mood === "confused") { tx = Math.sin(t * 1.6); ty = -0.2 + Math.sin(t * .8) * .3; }
      else if (mood === "sad") { const ph = Math.floor(t / 2.2) % 3; tx = ph === 0 ? .95 : ph === 1 ? 0 : -.5; ty = ph === 0 ? .4 : .9; }
      else if (mood === "happy") { tx = Math.sin(t * 2) * .5; ty = -.3; }
      else { const k = Math.floor(t / 1.8); tx = ((k * 7919) % 200) / 100 - 1; ty = (((k * 104729) % 120) / 100) - .5; }
      const cx = parseFloat(s._lx || 0), cy = parseFloat(s._ly || 0);
      s._lx = cx + (tx - cx) * .35; s._ly = cy + (ty - cy) * .35;
      s.style.setProperty("--lx", s._lx.toFixed(3)); s.style.setProperty("--ly", s._ly.toFixed(3));
    });
    if (!set.size) { clearInterval(timer); timer = 0; }
  }
  function setMood(s, m) {
    if (!s) return;
    s.setAttribute("class", s.getAttribute("class").replace(/\bmg-(sad|happy|confused|idle)\b/g, "").replace(/\s+/g, " ").trim() + " mg-" + m);
  }
  function mount(s) {
    if (!s) return s;
    set.add(s);
    if (!s._mgClick) {
      s._mgClick = 1;
      s.addEventListener("click", () => { s.classList.remove("mg-hop"); void s.getBoundingClientRect(); s.classList.add("mg-hop"); setTimeout(() => s.classList.remove("mg-hop"), 700); });
    }
    if (!timer) timer = setInterval(tick, 60);
    return s;
  }
  window.MokiGhost = { svg, mount, setMood };
})();
