// Moki Premium: einmaliger Kauf (0,50 €), Freigabe durch das Admin-Dashboard. Es gibt keine Zahlungsart im Spiel:
// die Bestellung geht als Anfrage an den Admin, der sie genehmigt oder ablehnt (nach Ablehnung 24 Stunden Pause).
// Vorteile: Designs und animierte Hintergruende, animierte Profilrahmen, Premium-Leiste im Spiel, kein Offline-Bildschirm,
// exklusive Spiele, Fruehzugriff, 50 MB Cloud-Speicher, Spiele-Wuensche.
(function () {
  "use strict";
  const A = window.MOKI_ACC, S = window.MOKI_SOCIAL;
  if (!A || !S) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => { if (typeof mtoast === "function") mtoast(m); };
  const LSG = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const LSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const PRICE = "0,50 €";

  const BEN = [
    ["smile", "Neu: GIFs im Chat", "Schick GIFs an alle deine Freunde."],
    ["pal", "15 Farbwelten", "Eigene Akzentfarbe, drei Kachelgrößen."],
    ["wave", "10 animierte Hintergründe", "Sterne, Polarlicht, Regen und mehr."],
    ["img", "Animierte Profilrahmen", "10 Rahmen, Namensfarben, Titel."],
    ["crown", "Premium-Abzeichen", "Edelstein neben deinem Namen."],
    ["target", "Statistik und Verlauf", "Spielzeit pro Tag, Lieblingsspiele."],
    ["gamepad", "Exklusive Spiele", "Nur für Premium-Mitglieder."],
    ["fwd", "Frühzugriff", "Neue Spiele vor allen anderen."],
    ["eye", "Premium-Leiste im Spiel", "Spielzeit und Zuschauer-Anzeige."],
    ["wifi", "Kein Offline-Bildschirm", "Ohne Internet ungestört weiterspielen."],
    ["cloud", "50 MB Cloud und Wünsche", "Mehr Platz, Spiele vorschlagen."]
  ];
  const THEMES = [
    { id: "", n: "Standard", c: ["#0a0d2b", "#00e5a8"] },
    { id: "aurora", n: "Polarlicht", v: { bg: "#04121c", panel: "#0b2335", panel2: "#12405a", accent: "#3dffb0", accent2: "#b48cff", muted: "#9ad0cf", hdr: "rgba(4,18,28,.97)", img: "radial-gradient(1100px 600px at 85% -10%,#3dffb035,transparent 60%),radial-gradient(900px 520px at -10% 40%,#b48cff30,transparent 60%)" } },
    { id: "sunset", n: "Abendrot", v: { bg: "#1b0a1c", panel: "#2e1230", panel2: "#4a1a42", accent: "#ff7a59", accent2: "#ffd166", muted: "#e0a9bd", hdr: "rgba(27,10,28,.97)", img: "radial-gradient(1100px 600px at 80% -10%,#ff7a5938,transparent 60%),radial-gradient(900px 500px at -10% 40%,#ffd16626,transparent 60%)" } },
    { id: "sakura", n: "Kirschblüte", v: { bg: "#1e0c18", panel: "#321529", panel2: "#4d1f3f", accent: "#ff8fc2", accent2: "#ffe0ef", muted: "#e3a9c7", hdr: "rgba(30,12,24,.97)", img: "radial-gradient(1000px 600px at 85% -10%,#ff8fc230,transparent 60%),radial-gradient(800px 500px at 0% 50%,#ffe0ef18,transparent 60%)" } },
    { id: "lava", n: "Lava", v: { bg: "#130706", panel: "#281210", panel2: "#3f1a14", accent: "#ff5a1f", accent2: "#ffc233", muted: "#d9a590", hdr: "rgba(19,7,6,.97)", img: "radial-gradient(1100px 600px at 80% 110%,#ff5a1f3a,transparent 60%),radial-gradient(800px 500px at 0% 0%,#ffc23322,transparent 60%)" } },
    { id: "ocean", n: "Ozean", v: { bg: "#041428", panel: "#0a2547", panel2: "#103a6b", accent: "#2ec8ff", accent2: "#7ff0e0", muted: "#8fb7e0", hdr: "rgba(4,20,40,.97)", img: "radial-gradient(1100px 600px at 70% -10%,#2ec8ff30,transparent 60%),radial-gradient(900px 500px at 0% 100%,#7ff0e022,transparent 60%)" } },
    { id: "neon", n: "Neon-Nacht", v: { bg: "#09051a", panel: "#170d2e", panel2: "#27154d", accent: "#ff2bd6", accent2: "#00f0ff", muted: "#b9a0e0", hdr: "rgba(9,5,26,.97)", img: "radial-gradient(1000px 600px at 85% -10%,#ff2bd633,transparent 60%),radial-gradient(900px 520px at -10% 60%,#00f0ff26,transparent 60%)" } },
    { id: "gold", n: "Gold-Luxus", v: { bg: "#0d0a04", panel: "#1c1608", panel2: "#2f250c", accent: "#ffd23f", accent2: "#fff1b0", muted: "#cdbd8a", hdr: "rgba(13,10,4,.97)", img: "radial-gradient(1000px 560px at 80% -10%,#ffd23f2c,transparent 60%),radial-gradient(800px 480px at 0% 50%,#fff1b014,transparent 60%)" } },
    { id: "forest", n: "Wald", v: { bg: "#06130b", panel: "#0f2618", panel2: "#173a20", accent: "#6ee26e", accent2: "#e8d56a", muted: "#9cc6a3", hdr: "rgba(6,19,11,.97)", img: "radial-gradient(1000px 580px at 85% -10%,#6ee26e26,transparent 60%),radial-gradient(800px 500px at -10% 60%,#e8d56a1c,transparent 60%)" } },
    { id: "ice", n: "Eis", v: { bg: "#09151f", panel: "#12273a", panel2: "#1b3b58", accent: "#8fdcff", accent2: "#ffffff", muted: "#a7c8dd", hdr: "rgba(9,21,31,.97)", img: "radial-gradient(1000px 580px at 80% -10%,#8fdcff30,transparent 60%),radial-gradient(800px 500px at 0% 60%,#ffffff12,transparent 60%)" } },
    { id: "midnight", n: "Mitternacht", v: { bg: "#070b1c", panel: "#0f1633", panel2: "#18234f", accent: "#7aa2ff", accent2: "#c7d7ff", muted: "#97a6d6", hdr: "rgba(7,11,28,.97)", img: "radial-gradient(1000px 600px at 85% -10%,#7aa2ff2c,transparent 60%),radial-gradient(800px 500px at -10% 60%,#c7d7ff12,transparent 60%)" } },
    { id: "mint", n: "Minze", v: { bg: "#051518", panel: "#0b282c", panel2: "#113c42", accent: "#5ef0d0", accent2: "#d2fff4", muted: "#92c9c4", hdr: "rgba(5,21,24,.97)", img: "radial-gradient(1000px 580px at 80% -10%,#5ef0d02c,transparent 60%),radial-gradient(800px 500px at 0% 60%,#d2fff414,transparent 60%)" } },
    { id: "rosegold", n: "Roségold", v: { bg: "#190e10", panel: "#2a1a1d", panel2: "#432a2d", accent: "#f2b5a0", accent2: "#ffe3d6", muted: "#d4aaa0", hdr: "rgba(25,14,16,.97)", img: "radial-gradient(1000px 580px at 85% -10%,#f2b5a02c,transparent 60%),radial-gradient(800px 500px at 0% 55%,#ffe3d614,transparent 60%)" } },
    { id: "graphite", n: "Graphit", v: { bg: "#0b0c0f", panel: "#181a20", panel2: "#262932", accent: "#e6e8ef", accent2: "#ffd23f", muted: "#9aa0b0", hdr: "rgba(11,12,15,.97)", img: "radial-gradient(1000px 560px at 85% -10%,#ffffff12,transparent 60%),radial-gradient(800px 480px at 0% 60%,#ffffff08,transparent 60%)" } },
    { id: "royal", n: "Königsviolett", v: { bg: "#0c0720", panel: "#1a1038", panel2: "#2b1a5c", accent: "#b99cff", accent2: "#f0abfc", muted: "#b5a3e6", hdr: "rgba(12,7,32,.97)", img: "radial-gradient(1000px 600px at 85% -10%,#b99cff33,transparent 60%),radial-gradient(800px 500px at -10% 60%,#f0abfc20,transparent 60%)" } }
  ];
  THEMES.forEach(t => { if (!t.v) return; t.c = [t.v.bg, t.v.accent]; });
  const BGS = [
    { id: "", n: "Kein Hintergrund", i: "ban" }, { id: "stars", n: "Sternenhimmel", i: "star" }, { id: "aurora", n: "Polarlicht-Wellen", i: "wave" }, { id: "grid", n: "Synthwave", i: "grid" },
    { id: "sakura", n: "Kirschblüten", i: "flower" }, { id: "embers", n: "Glut", i: "flame" }, { id: "matrix", n: "Code-Regen", i: "code" }, { id: "bubbles", n: "Blasen", i: "bubble" },
    { id: "fireflies", n: "Glühwürmchen", i: "sun" }, { id: "rain", n: "Regen", i: "drop" }, { id: "nebula", n: "Nebel", i: "cloud" }
  ];

  // ---------- Stil ----------
  let css = THEMES.filter(t => t.v).map(t => `html[data-pt="${t.id}"]{--bg:${t.v.bg};--panel:${t.v.panel};--panel2:${t.v.panel2};--accent:${t.v.accent};--accent2:${t.v.accent2};--muted:${t.v.muted};--bgimg:${t.v.img};--hdr:${t.v.hdr}}`).join("\n");
  css += `
html[data-pt] header{background:var(--hdr)}
#prem{background:linear-gradient(90deg,#ffd23f26,#ff7a5922);border:1px solid #ffd23f66;color:#ffe9a0}#prem:hover{background:linear-gradient(90deg,#ffd23f,#ffb347);color:#3a2a00}#prem .i{fill:currentColor;stroke:none}
.tile .xbadge.prm{background:linear-gradient(135deg,#ffd23f,#ff9f1a);border-color:#fff3b0;color:#3a2a00}
#pbg{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}#pbg canvas{position:absolute;inset:0;width:100%;height:100%}
html.player-open #pbg{display:none}
#pbg .au{position:absolute;inset:-20%;background:radial-gradient(40% 30% at 30% 40%,#3dffb04a,transparent 70%),radial-gradient(35% 28% at 70% 30%,#b48cff44,transparent 70%),radial-gradient(40% 30% at 55% 70%,#00b8ff3a,transparent 70%);filter:blur(34px);animation:pm-au 16s ease-in-out infinite alternate}
@keyframes pm-au{0%{transform:translate(-4%,-2%) rotate(-3deg) scale(1)}100%{transform:translate(5%,3%) rotate(4deg) scale(1.15)}}
#pbg .gd{position:absolute;left:-50%;right:-50%;bottom:0;height:60%;transform-origin:50% 100%;transform:perspective(420px) rotateX(62deg);background:linear-gradient(#ff2bd655 2px,transparent 2px) 0 0/60px 60px,linear-gradient(90deg,#00f0ff55 2px,transparent 2px) 0 0/60px 60px;animation:pm-gd 1.6s linear infinite;-webkit-mask-image:linear-gradient(transparent,#000 40%);mask-image:linear-gradient(transparent,#000 40%)}
@keyframes pm-gd{to{background-position:0 60px,0 0}}
#pbg .sn{position:absolute;left:0;right:0;bottom:24%;height:26vh;background:radial-gradient(circle at 50% 100%,#ff2bd666,#ff7a5933 45%,transparent 70%);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
@media (prefers-reduced-motion:reduce){#pbg .au,#pbg .gd{animation:none}}
/* Fenster */
.pmm .box{width:min(900px,100%);max-width:none;max-height:92vh;overflow:auto;padding:0;border-radius:30px;background:linear-gradient(180deg,#161b50,var(--panel));border:1px solid #ffffff1f;box-shadow:0 50px 120px #000d,0 0 0 1px #ffd23f14}
.pmm.sm .box{width:min(460px,100%);max-width:460px}
.pm-sheet{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr)}
.pm-side{position:relative;padding:40px 32px 32px;display:flex;flex-direction:column;gap:6px;background:radial-gradient(120% 80% at 10% 0,#ffd23f3d,transparent 60%),radial-gradient(90% 80% at 110% 100%,#8f7bff3d,transparent 60%),#100d30;overflow:hidden}
.pm-side .pm-crown{margin:0 0 8px;width:64px;height:64px}
.pm-side h3{font-size:36px;line-height:1.05;margin:0;letter-spacing:-.02em;background:linear-gradient(90deg,#fff3c4,#ffd23f 55%,#ff9f1a);-webkit-background-clip:text;background-clip:text;color:transparent}
.pm-side p{color:#c9d0f5;font-size:15px;line-height:1.5;margin:6px 0 0}
.pm-bot{margin-top:auto;padding-top:26px}
.pm-pr{display:flex;align-items:center;gap:12px;margin-bottom:14px}.pm-pr b{font-size:54px;line-height:1;letter-spacing:-.03em;color:#fff}.pm-pr span{color:#aeb7e6;font-size:13px;line-height:1.35}
.pm-main{padding:30px 26px 24px;display:flex;flex-direction:column;gap:14px;min-width:0}
.pm-main h4{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:0 0 -2px}
.pm-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pm-card{padding:12px 13px;border-radius:18px;background:linear-gradient(160deg,#ffffff10,#ffffff05);border:1px solid #ffffff14;display:flex;gap:12px;align-items:flex-start;transition:transform .2s,border-color .2s}
.pm-card:hover{transform:translateY(-2px);border-color:#ffd23f55}
.pm-card .ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:#ffe9a0;background:linear-gradient(135deg,#ffd23f2e,#ff7a5926)}
.pm-card b{display:block;font-size:14.5px;margin-bottom:2px}.pm-card small{display:block;color:var(--muted);font-size:12.5px;line-height:1.4}
.pm-cta{display:block;width:100%;padding:15px 18px;border:0;border-radius:16px;font:800 16px "Segoe UI",system-ui,sans-serif;cursor:pointer;color:#3a2a00;background:linear-gradient(90deg,#ffd23f,#ffb347);box-shadow:0 10px 30px #ffb3474d;position:relative;overflow:hidden;transition:transform .15s}
.pm-cta:hover:not(:disabled){transform:translateY(-1px)}
.pm-cta:disabled{filter:grayscale(.7) brightness(.8);cursor:not-allowed;box-shadow:none}
.pm-cta::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,#fff9 50%,transparent 70%);transform:translateX(-120%);animation:pm-sh 3.2s ease-in-out infinite}
.pm-cta:disabled::after{display:none}
.pm-cta.ghost{background:#ffffff12;color:var(--text);box-shadow:none;border:1px solid #ffffff1f}.pm-cta.ghost::after{display:none}
@keyframes pm-sh{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
.pm-sub{text-align:center;color:var(--muted);font-size:12.5px;margin-top:10px;line-height:1.5}
.pm-crown{display:block;width:80px;height:80px;filter:drop-shadow(0 6px 22px #00e5a8aa);animation:pm-fl 3s ease-in-out infinite}
.pm-shn{animation:pm-shn 3.6s ease-in-out infinite}@keyframes pm-shn{0%,40%{transform:translateX(0) skewX(-20deg)}100%{transform:translateX(150px) skewX(-20deg)}}.pm-tw1{transform-origin:54px 10px;animation:pm-tws 2.4s ease-in-out infinite}.pm-tw2{transform-origin:9px 10px;animation:pm-tws 2.4s ease-in-out .9s infinite}@keyframes pm-tws{0%,100%{opacity:.25;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
@keyframes pm-fl{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-5px) rotate(3deg)}}
.pm-sp{position:absolute;width:5px;height:5px;border-radius:50%;background:#fff;opacity:0;animation:pm-tw 3s ease-in-out infinite}
@keyframes pm-tw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.2)}}
.pm-x{position:absolute;right:14px;top:14px;z-index:3;width:34px;height:34px;border-radius:50%;border:1px solid #ffffff22;background:#0006;color:#fff;font-size:15px;cursor:pointer;backdrop-filter:blur(6px)}
.pm-x:hover{background:#000a}
/* Kasse */
.pm-steps{display:flex;gap:6px;margin-bottom:6px}.pm-steps i{flex:1;height:4px;border-radius:3px;background:#ffffff22}.pm-steps i.on{background:linear-gradient(90deg,#ffd23f,#ffb347)}
.pm-line{display:flex;justify-content:space-between;gap:10px;padding:7px 0;font-size:14.5px;color:#d6dcfa}.pm-line.t{border-top:1px solid #ffffff22;margin-top:8px;padding-top:14px;font-weight:800;font-size:20px;color:#fff}.pm-line.t b{color:#ffd23f}
.pm-prod{display:flex;gap:12px;align-items:center;padding:14px;border-radius:18px;background:#ffffff0d;border:1px solid #ffffff14;margin:10px 0 6px}
.pm-prod .ic{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;color:#3a2a00;background:linear-gradient(135deg,#ffd23f,#ff9f1a)}
.pm-prod b{display:block}.pm-prod small{color:var(--muted)}
.pm-box{padding:15px 16px;border-radius:18px;background:#ffffff0a;border:1px solid #ffffff14}
.pm-box p{font-size:14px;line-height:1.5;color:#dfe5ff;margin:0}
.pm-chk{display:flex;gap:11px;align-items:flex-start;font-size:13.5px;line-height:1.45;color:#dfe5ff;cursor:pointer}.pm-inc{margin:14px 0 0;display:grid;gap:7px}.pm-inc h4{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#aeb7e6;margin:0 0 2px}.pm-inc div{display:flex;align-items:center;gap:10px;font-size:14px;color:#e4e9ff}.pm-inc span{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#3a2a00;background:linear-gradient(135deg,#ffd23f,#ffb347)}.pm-inc .mi{stroke-width:3}
.pm-flow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;position:relative}.pm-flow div{padding:12px 10px;border-radius:16px;background:#ffffff0a;border:1px solid #ffffff14;text-align:center}.pm-flow i{display:grid;place-items:center;width:26px;height:26px;margin:0 auto 7px;border-radius:50%;font-style:normal;font-weight:800;font-size:13px;color:#3a2a00;background:linear-gradient(135deg,#ffd23f,#ffb347)}.pm-flow b{display:block;font-size:13.5px;margin-bottom:2px}.pm-flow small{display:block;color:var(--muted);font-size:12px;line-height:1.35}
.pm-sheet.co{min-height:min(600px,90vh)}.pm-buy{margin-top:auto;display:grid;gap:10px;padding-top:6px}.pm-buy .tf-err:empty{display:none}.pm-tl{color:#ffe9a0;text-decoration:underline;text-underline-offset:3px;font-weight:700}.pm-tl:hover{color:#fff}.pm-chk input{width:20px;height:20px;margin-top:1px;accent-color:#ffd23f;flex:none}
.pm-ok{text-align:center;padding:38px 30px 28px}
.pm-ring{width:92px;height:92px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;color:#ffe9a0;background:radial-gradient(circle at 30% 25%,#ffd23f33,#ffffff0a);border:1px solid #ffd23f55;box-shadow:0 0 0 8px #ffd23f10;animation:pm-fl 3s ease-in-out infinite}
.modal .pm-ok h3{display:block;text-align:center;color:#fff;font-size:26px;font-weight:900;letter-spacing:-.01em;margin:0 0 10px}.pm-ok p{line-height:1.55;color:#cdd4f7;margin:0 0 18px;font-size:15px}
.pm-pend{display:inline-flex;align-items:center;gap:9px;padding:9px 16px;border-radius:999px;background:#ffd23f1f;border:1px solid #ffd23f55;color:#ffe9a0;font-weight:700;margin:2px 0 14px;font-size:14px}
.pm-pend i{width:9px;height:9px;border-radius:50%;background:#ffd23f;animation:pm-pu 1.4s infinite}
@keyframes pm-pu{0%{box-shadow:0 0 0 0 #ffd23f99}70%{box-shadow:0 0 0 9px #ffd23f00}100%{box-shadow:0 0 0 0 #ffd23f00}}
.pm-acts{display:grid;gap:8px;margin-bottom:12px}.pm-acts button{display:flex;align-items:center;gap:12px;text-align:left;padding:13px 15px;border-radius:16px;border:1px solid #ffffff1a;background:#ffffff0d;color:var(--text);font:700 15px "Segoe UI",system-ui,sans-serif;cursor:pointer}.pm-acts button:hover{border-color:#ffd23f66;background:#ffd23f12}.pm-acts .ic{color:#ffe9a0}
.pm-cf{position:absolute;left:50%;top:26%;width:9px;height:9px;border-radius:2px;opacity:0;animation:pm-cf 1.6s ease-out forwards;pointer-events:none}
@keyframes pm-cf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@media(max-width:720px){.pm-sheet{grid-template-columns:1fr}.pm-side{padding:30px 22px 22px}.pm-side h3{font-size:30px}.pm-main{padding:22px 20px 22px}.pm-grid{grid-template-columns:1fr 1fr}.pm-pr b{font-size:42px}.pm-card{padding:12px}}
@media(max-width:420px){.pm-grid{grid-template-columns:1fr}}
/* Premium-Seite */
.pmx{max-width:1100px;margin:0 auto}
.pmx .hero2{position:relative;display:flex;gap:22px;align-items:center;padding:30px 32px;border-radius:30px;margin-bottom:20px;background:radial-gradient(110% 160% at 0 -40%,#ffd23f42,transparent 55%),radial-gradient(80% 120% at 100% 120%,#8f7bff38,transparent 60%),linear-gradient(135deg,#1b1650,var(--panel));border:1px solid #ffd23f33;overflow:hidden}
.pmx .hero2 .pm-crown{flex:none;width:84px;height:84px}
.pmx .hero2 h2{margin:0 0 6px;font-size:34px;letter-spacing:-.02em;background:linear-gradient(90deg,#fff3c4,#ffd23f,#ff9f1a);-webkit-background-clip:text;background-clip:text;color:transparent}
.pmx .hero2 p{color:#d4dafa;line-height:1.5;max-width:560px;margin:0}
.pmx .hero2 .cta{margin-left:auto;flex:none;min-width:220px}
.pmx .chip{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:999px;background:#ffd23f1f;border:1px solid #ffd23f55;color:#ffe9a0;font-weight:700;font-size:12.5px;margin-bottom:8px}
.pmx .tabs{display:flex;gap:4px;padding:5px;border-radius:999px;background:#ffffff0d;border:1px solid #ffffff12;margin-bottom:20px;overflow-x:auto;scrollbar-width:none;position:sticky;top:78px;z-index:5;backdrop-filter:blur(12px);background:color-mix(in srgb,var(--bg) 90%,transparent)}
.pmx .tabs::-webkit-scrollbar{display:none}
.pmx .tabs button{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;border:0;background:transparent;color:var(--muted);font:700 14px "Segoe UI",system-ui,sans-serif;cursor:pointer;transition:background .2s,color .2s}
.pmx .tabs button:hover{color:var(--text)}.pmx .tabs button.on{background:linear-gradient(90deg,#ffd23f,#ffb347);color:#3a2a00}
.pmx .pane{animation:pm-pane .35s ease both}@keyframes pm-pane{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.pmx .panel{padding:24px;border-radius:26px;background:linear-gradient(170deg,#ffffff0d,#ffffff04);border:1px solid #ffffff14;margin-bottom:16px}
.pmx .panel h3{font-size:19px;margin:0 0 4px}.pmx .panel p.hint{color:var(--muted);margin:0 0 16px;font-size:14px;line-height:1.5}
.pmx .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.pmx .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.pmx .th{position:relative;padding:8px;border-radius:20px;border:2px solid #ffffff12;background:#ffffff08;cursor:pointer;color:var(--text);font:700 13px "Segoe UI",system-ui,sans-serif;text-align:left;transition:transform .15s,border-color .15s}
.pmx .th:hover{transform:translateY(-3px)}.pmx .th.on{border-color:#ffd23f;box-shadow:0 0 0 4px #ffd23f22}
.pmx .th .mk{display:block;position:relative;height:74px;border-radius:13px;overflow:hidden;margin-bottom:8px;border:1px solid #ffffff14}
.pmx .th .mk i{position:absolute;display:block;border-radius:5px}
.pmx .th .l{display:flex;justify-content:space-between;align-items:center;padding:0 3px}
.pmx .th .tick{width:18px;height:18px;border-radius:50%;background:#ffd23f;color:#3a2a00;display:none;place-items:center;font-size:11px;font-weight:900}.pmx .th.on .tick{display:grid}
.pmx .bgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.pmx .bgo{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px 12px;border-radius:18px;border:2px solid #ffffff12;background:#ffffff08;color:var(--text);font:700 13px "Segoe UI",system-ui,sans-serif;cursor:pointer;transition:transform .15s}
.pmx .bgo:hover{transform:translateY(-3px)}.pmx .bgo.on{border-color:#ffd23f;box-shadow:0 0 0 4px #ffd23f22;background:#ffd23f12}.pmx .bgo .mi{color:#ffe9a0}
.pmx .dots{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.pmx .dot{width:36px;height:36px;border-radius:50%;border:3px solid #ffffff22;cursor:pointer;padding:0;transition:transform .15s}.pmx .dot:hover{transform:scale(1.12)}.pmx .dot.on{border-color:#fff;box-shadow:0 0 0 3px #ffffff30}
.pmx input[type=color]{width:44px;height:36px;border:0;border-radius:10px;background:none;padding:0;cursor:pointer}
.pmx .seg{display:inline-flex;padding:4px;border-radius:999px;background:#ffffff0d;border:1px solid #ffffff12}
.pmx .seg button{padding:9px 18px;border:0;border-radius:999px;background:transparent;color:var(--muted);font:700 14px "Segoe UI",system-ui,sans-serif;cursor:pointer}.pmx .seg button.on{background:#ffd23f;color:#3a2a00}
.pmx .frames{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px}
.pmx .fr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 6px 12px;border-radius:20px;background:#ffffff08;border:1px solid #ffffff10;font-weight:700;font-size:13px}
.pmx .prof{display:flex;gap:20px;align-items:center;flex-wrap:wrap}
.pmx .stat4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}
.pmx .sc{padding:18px;border-radius:22px;background:linear-gradient(160deg,#ffffff10,#ffffff05);border:1px solid #ffffff14}.pmx .sc b{display:block;font-size:28px;letter-spacing:-.02em}.pmx .sc small{color:var(--muted);font-size:12.5px}
.pmx .chart{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:10px}
.pmx .chart .c{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;height:100%;min-width:0}
.pmx .chart .c i{display:block;width:100%;max-width:34px;border-radius:8px 8px 3px 3px;background:linear-gradient(180deg,#ffd23f,#ff9f1a);min-height:3px}
.pmx .chart .c.z i{background:#ffffff1c}.pmx .chart .c small{font-size:10.5px;color:var(--muted)}
.pmx .rank{display:grid;gap:10px}.pmx .rk2{display:grid;grid-template-columns:22px 1fr auto;gap:12px;align-items:center;font-size:14px}.pmx .rk2 .bar{grid-column:2/4;height:7px;border-radius:99px;background:#ffffff14;overflow:hidden}.pmx .rk2 .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ffd23f,#ff9f1a)}.pmx .rk2 span.n{color:var(--muted);font-weight:800}
.pmx .gm{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:var(--gap)}
.pmx .lockt{position:relative;display:block;border-radius:var(--r);overflow:hidden;aspect-ratio:1;box-shadow:0 6px 18px #0007;filter:saturate(.7)}
.pmx .lockt .nm{position:absolute;left:0;right:0;bottom:0;padding:30px 12px 11px;font-weight:800;background:linear-gradient(transparent,#000d)}
.pmx .lockt .lk{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:6px;background:#000a;color:#ffe9a0;font-weight:800;text-align:center;padding:10px;font-size:14px}
.pmx .empty{padding:26px;border-radius:20px;border:1px dashed #ffffff26;color:var(--muted);text-align:center;font-size:14px;line-height:1.5}
.pmx .wish{display:flex;gap:10px;flex-wrap:wrap}.pmx .wish textarea{flex:1 1 280px;min-height:64px;padding:12px 14px;border-radius:16px;border:1px solid #ffffff22;background:var(--bg);color:var(--text);font:15px "Segoe UI",system-ui,sans-serif;resize:vertical}
.pmx .meter{height:12px;border-radius:99px;background:#ffffff18;overflow:hidden;margin:10px 0 6px}.pmx .meter i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ffd23f,#ff9f1a)}
.pmx .benc{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.pmx .row{display:flex;gap:10px;flex-wrap:wrap}
.pmx .sub{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin:18px 0 10px;font-weight:700}
@media(max-width:900px){.pmx .two{grid-template-columns:1fr}.pmx .stat4{grid-template-columns:1fr 1fr}.pmx .hero2{flex-direction:column;align-items:flex-start;padding:24px 20px}.pmx .hero2 .cta{margin-left:0;width:100%}.pmx .tabs{top:62px}.pmx .hero2 h2{font-size:28px}}
html[data-psz="s"] .grid{grid-template-columns:repeat(auto-fill,minmax(128px,1fr))}
html[data-psz="l"] .grid{grid-template-columns:repeat(auto-fill,minmax(236px,1fr))}
@media(max-width:900px){html[data-psz="s"] .grid{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}html[data-psz="l"] .grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}}
#pbg .nb{position:absolute;inset:-25%;background:radial-gradient(38% 30% at 25% 35%,#7c3aed55,transparent 70%),radial-gradient(34% 28% at 75% 30%,#06b6d44a,transparent 70%),radial-gradient(40% 32% at 55% 78%,#ec489944,transparent 70%);filter:blur(40px);animation:pm-au 22s ease-in-out infinite alternate}
/* Premium-Leiste im Spiel: Hinweis bei Offline unten */
#moki-offsoft{position:fixed;left:50%;bottom:16px;z-index:2147483000;transform:translateX(-50%);max-width:min(560px,calc(100vw - 24px));padding:10px 18px;border-radius:999px;background:#10183fee;border:1px solid #ffd23f77;color:#ffe9a0;font:700 14px system-ui,sans-serif;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px #000a;pointer-events:none;animation:pm-in .35s ease both}
#moki-offsoft i{flex:none;width:9px;height:9px;border-radius:50%;background:#ffb35c;animation:pm-pu 1.4s infinite}
#moki-offsoft.ok i{background:#34d399;animation:none}#moki-offsoft.ok{border-color:#34d39988;color:#bff5dc}
@keyframes pm-in{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
html.player-open.mk-prem #watch-banner{display:none!important}`;
  (function () { const st = document.createElement("style"); st.id = "moki-premium-css"; st.textContent = css; document.head.appendChild(st); })();

  // ---------- Zustand ----------
  const st = () => { const p = A.p || {}; const left = p.wait ? Math.max(0, p.wait - Math.floor((Date.now() - (p.waitAt || Date.now())) / 1000)) : 0; return { logged: !!A.name, prem: !!p.prem, basic: !!p.basic && !p.prem, ever: !!p.prem && !p.until, until: p.prem ? p.until : p.buntil, req: p.req || "", wait: left }; };
  const fmtWait = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " Std " + m + " Min" : m + " Min"; };
  const CROWN_SVG = '<svg class="pm-crown" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="pgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafff9"/><stop offset="1" stop-color="#9dffe6"/></linearGradient><linearGradient id="pgB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffd9"/><stop offset="1" stop-color="#00d9a0"/></linearGradient><linearGradient id="pgC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00d9a0"/><stop offset="1" stop-color="#007a62"/></linearGradient><linearGradient id="pgD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#c98a0b"/></linearGradient><clipPath id="pgK"><polygon points="18,14 46,14 60,26 32,58 4,26"/></clipPath></defs><g clip-path="url(#pgK)"><polygon points="18,14 46,14 38,26 26,26" fill="url(#pgA)"/><polygon points="18,14 26,26 4,26" fill="url(#pgB)"/><polygon points="46,14 60,26 38,26" fill="#00e0a6"/><polygon points="4,26 26,26 32,58" fill="#00c493"/><polygon points="26,26 38,26 32,58" fill="url(#pgC)"/><polygon points="38,26 60,26 32,58" fill="#00ad87"/><rect class="pm-shn" x="-30" y="0" width="14" height="70" fill="#fff" opacity=".55" transform="skewX(-20)"/></g><polygon points="18,14 46,14 60,26 32,58 4,26" fill="none" stroke="url(#pgD)" stroke-width="3.2" stroke-linejoin="round"/><path class="pm-tw1" d="M54 4l1.8 4.6 4.6 1.8-4.6 1.8L54 16.8l-1.8-4.6-4.6-1.8 4.6-1.8z" fill="#fff3b0"/><path class="pm-tw2" d="M9 6l1.2 3 3 1.2-3 1.2L9 14.4l-1.2-3-3-1.2 3-1.2z" fill="#fff3b0"/></svg>';
  const sparks = n => Array.from({ length: n }, (_, i) => `<i class="pm-sp" style="left:${(8 + Math.random() * 84).toFixed(0)}%;top:${(6 + Math.random() * 70).toFixed(0)}%;animation-delay:${(Math.random() * 3).toFixed(1)}s"></i>`).join("");
  function modal(html, cls) {
    const o = S.modal(html, "pmm " + (cls || "")); o.querySelector(".box").style.position = "relative"; return o;
  }
  function confetti(o) {
    const cols = ["#ffd23f", "#ff7a59", "#00e5a8", "#8f7bff", "#fff"], box = o.querySelector(".box");
    for (let i = 0; i < 40; i++) { const c = document.createElement("i"); c.className = "pm-cf"; const a = Math.random() * 6.283, d = 110 + Math.random() * 200; c.style.cssText = `background:${cols[i % 5]};--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;animation-delay:${(Math.random() * .25).toFixed(2)}s`; box.appendChild(c); }
  }

  // ---------- Fenster: Kein Konto / Vorteile / Kasse / Bestellung ----------
  const xBtn = '<button class="pm-x" data-a="close" aria-label="Schließen">✕</button>';
  const cards = list => list.map(b => `<div class="pm-card"><span class="ic">${S.ico(b[0], 20)}</span><div><b>${b[1]}</b><small>${b[2]}</small></div></div>`).join("");
  function needAccount() {
    const o = modal(`${xBtn}<div class="pm-ok"><div class="pm-ring">${S.ico("crown", 42)}</div><h3>Zuerst ein Moki-Konto</h3>
      <p>Premium hängt an deinem Konto. So kann Moki es dir zuordnen und deine Spielstände sichern. Das Konto ist kostenlos.</p>
      <button class="pm-cta" data-a="up">Konto erstellen</button><p class="pm-sub"><a href="#" data-a="in" style="text-decoration:underline">Ich habe schon ein Konto</a></p></div>`, "sm");
    o.addEventListener("click", e => { const a = e.target.dataset && e.target.dataset.a; if (a === "up" || a === "in") { e.preventDefault(); o.close(); A.auth(a); } });
  }
  function offer() {
    const s = st();
    if (!s.logged) return needAccount();
    let label = "Premium kaufen", dis = false, sub = "Einmaliger Kauf, kein Abo. Gilt für immer für dein Konto.";
    if (s.req === "pending") { label = "Wartet auf Freigabe"; dis = true; sub = "Dein Kauf ist beim Moki-Team eingegangen. Sobald er genehmigt wird, bekommst du Premium."; }
    else if (s.wait > 0) { label = "Neue Anfrage in " + fmtWait(s.wait); dis = true; sub = "Deine letzte Anfrage wurde abgelehnt. Nach 24 Stunden kannst du es erneut versuchen."; }
    const o = modal(`${xBtn}<div class="pm-sheet"><div class="pm-side">${sparks(18)}${CROWN_SVG}<h3>Moki<br>Premium</h3><p>Mehr Moki für dein Konto: Aussehen, Statistik, exklusive Spiele und Komfort.</p>
      <div class="pm-bot"><div class="pm-pr"><b>${PRICE}</b><span>einmalig<br>kein Abo</span></div><button class="pm-cta" data-a="buy"${dis ? " disabled" : ""}>${label}</button><p class="pm-sub">${sub}</p></div></div>
      <div class="pm-main"><h4>Das ist dabei</h4><div class="pm-grid">${cards(BEN)}</div></div></div>`);
    o.addEventListener("click", e => { if (e.target.dataset && e.target.dataset.a === "buy" && !e.target.disabled) { o.close(); checkout(); } });
  }
  function checkout() {
    const s = st(); if (!s.logged) return needAccount();
    const o = modal(`${xBtn}<div class="pm-sheet co"><div class="pm-side">${sparks(10)}<div class="pm-steps"><i class="on"></i><i class="on"></i><i></i></div><h3 style="font-size:30px">Kasse</h3><p>Bestellung prüfen und abschicken.</p>
      <div class="pm-prod"><span class="ic">${S.ico("crown", 26)}</span><div><b>Moki Premium</b><small>Einmalkauf · gilt für immer</small></div><b style="margin-left:auto">${PRICE}</b></div>
      <div class="pm-inc"><h4>Inklusive</h4>${BEN.slice(0, 8).map(b => `<div><span>${S.ico("check", 15)}</span>${b[1]}</div>`).join("")}</div>
      <div class="pm-bot" style="padding-top:8px"><div class="pm-line"><span>Zwischensumme</span><span>${PRICE}</span></div><div class="pm-line"><span>Lieferung</span><span>sofort nach Freigabe</span></div><div class="pm-line t"><span>Gesamt</span><b>${PRICE}</b></div></div></div>
      <div class="pm-main"><h4>Konto</h4><div class="pm-box"><div class="pm-line" style="padding:0"><span>Premium geht an</span><b>${esc(A.name)}</b></div></div>
        <h4>Bezahlung</h4><div class="pm-box"><p>Es gibt keine Online-Zahlung. Deine Bestellung geht an das Moki-Team, das sie prüft und genehmigt oder ablehnt. Bei Genehmigung bekommt dein Konto sofort Premium.</p></div>
        <h4>So läuft es ab</h4><div class="pm-flow"><div><i>1</i><b>Anfrage senden</b><small>Du klickst auf Jetzt kaufen.</small></div><div><i>2</i><b>Prüfung</b><small>Das Moki-Team schaut sie an.</small></div><div><i>3</i><b>Premium aktiv</b><small>Dein Konto bekommt es sofort.</small></div></div>
        <div class="pm-buy">        <label class="pm-chk"><input type="checkbox" id="pm-agree"><span>Ich habe die <a href="#" class="pm-tl" data-a="terms">Nutzungsbedingungen</a> gelesen und bestätige das.</span></label>
        <div class="tf-err" id="pm-e" role="alert"></div><button class="pm-cta" id="pm-go" disabled>Jetzt kaufen · ${PRICE}</button><p class="pm-sub" style="margin-top:0">Einmaliger Kauf, kein Abo. Du kannst die Kasse jederzeit schließen.</p></div></div></div>`);
    const tl = o.querySelector(".pm-tl"); if (tl) tl.onclick = e => { e.preventDefault(); e.stopPropagation(); if (window.MOKI_TERMS_VIEW) MOKI_TERMS_VIEW("prem"); };
    const chk = o.querySelector("#pm-agree"), go = o.querySelector("#pm-go");
    chk.onchange = () => { go.disabled = !chk.checked; };
    go.onclick = async () => {
      go.disabled = true; go.textContent = "Wird gesendet …"; const er = o.querySelector("#pm-e"); er.textContent = "";
      let r; try { r = await A.call("moki_prem_request"); } catch (e) { r = { err: "net" }; }
      if (r.ok) { await A.refresh(); o.close(); sent(); return; }
      go.disabled = false; go.textContent = "Jetzt kaufen · " + PRICE;
      er.textContent = r.err === "pending" ? "Du hast schon eine offene Anfrage." : r.err === "wait" ? "Deine letzte Anfrage wurde abgelehnt. Neue Anfrage in " + fmtWait(r.wait | 0) + "." : r.err === "already" ? "Du hast Premium schon." : r.err === "busy" ? "Gerade sind viele Anfragen offen. Versuche es später." : r.err === "session" ? "Bitte melde dich neu an." : "Das hat nicht geklappt. Prüfe dein Internet.";
    };
  }
  function sent() {
    LSS("moki-prem-last", "pending");
    modal(`${xBtn}<div class="pm-ok"><div class="pm-steps" style="margin-bottom:22px"><i class="on"></i><i class="on"></i><i class="on"></i></div><div class="pm-ring">${S.ico("mail", 40)}</div><h3>Bestellung eingegangen</h3><div class="pm-pend"><i></i>Wird vom Moki-Team geprüft</div>
      <p>Du musst nichts weiter tun. Sobald deine Bestellung genehmigt wird, bekommt dein Konto Premium und du siehst hier eine Meldung. Wird sie abgelehnt, kannst du nach 24 Stunden eine neue Anfrage senden.</p><button class="pm-cta" data-a="close">Alles klar</button></div>`, "sm");
  }
  function welcome() {
    LSS("moki-prem-last", "prem");
    const o = modal(`${xBtn}<div class="pm-sheet"><div class="pm-side">${sparks(22)}${CROWN_SVG}<h3>Willkommen<br>bei Premium</h3><p>Deine Bestellung wurde genehmigt. Dein Konto ist jetzt Premium, für immer. Danke für deine Unterstützung.</p></div>
      <div class="pm-main"><h4>Los geht's</h4><div class="pm-acts">
        <button data-t="look"><span class="ic">${S.ico("pal", 22)}</span>Design und Hintergrund wählen</button>
        <button data-t="prof"><span class="ic">${S.ico("img", 22)}</span>Profilrahmen und Titel aussuchen</button>
        <button data-t="stat"><span class="ic">${S.ico("target", 22)}</span>Deine Statistik ansehen</button>
        <button data-t="games"><span class="ic">${S.ico("gamepad", 22)}</span>Exklusive Spiele ansehen</button></div></div></div>`);
    confetti(o); o.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-t]"); if (b) { o.close(); openPage(b.dataset.t); } });
  }
  function rejected() {
    LSS("moki-prem-last", "rejected");
    modal(`${xBtn}<div class="pm-ok"><div class="pm-ring">${S.ico("frown", 40)}</div><h3>Anfrage abgelehnt</h3>
      <p>Deine Premium-Anfrage wurde leider abgelehnt. In 24 Stunden kannst du eine neue Anfrage senden.</p><button class="pm-cta" data-a="close">Okay</button></div>`, "sm");
  }

  // ---------- Aussehen ----------
  const root = document.documentElement;
  let look = { pt: LSG("moki-pt", ""), bg: LSG("moki-pbg", ""), ac: LSG("moki-pac", ""), sz: LSG("moki-psz", "") };
  function applyLook() {
    const on = A.vip;
    if (on && look.pt && THEMES.some(t => t.id === look.pt)) root.setAttribute("data-pt", look.pt); else root.removeAttribute("data-pt");
    root.classList.toggle("mk-prem", !!on);
    const ac = on && look.ac ? hslFix(look.ac) : ""; if (ac) root.style.setProperty("--accent", ac); else root.style.removeProperty("--accent");
    if (on && (look.sz === "s" || look.sz === "l")) root.setAttribute("data-psz", look.sz); else root.removeAttribute("data-psz");
    bgSet(on ? look.bg : "");
  }
  // Hintergrund-Maschine: eine Leinwand, Teilchen je nach Art; steht still, wenn die Seite verdeckt ist oder ein Spiel laeuft
  let bgEl = null, cv = null, ctx = null, kind = "", parts = [], raf = 0, lastT = 0, W = 0, H = 0, colX = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function bgSet(k) {
    if (k === kind && (k === "" || bgEl)) return;
    kind = k; cancelAnimationFrame(raf); raf = 0;
    if (bgEl) { bgEl.remove(); bgEl = null; cv = ctx = null; }
    if (!k) return;
    bgEl = document.createElement("div"); bgEl.id = "pbg"; bgEl.setAttribute("aria-hidden", "true");
    if (k === "aurora") bgEl.innerHTML = '<i class="au"></i>';
    else if (k === "nebula") bgEl.innerHTML = '<i class="nb"></i>';
    else if (k === "grid") bgEl.innerHTML = '<i class="sn"></i><i class="gd"></i>';
    else { cv = document.createElement("canvas"); bgEl.appendChild(cv); ctx = cv.getContext("2d"); fit(); init(k); raf = requestAnimationFrame(loop); }
    document.body.appendChild(bgEl);
  }
  function fit() { if (!cv) return; W = cv.width = Math.min(innerWidth, 1400); H = cv.height = Math.min(innerHeight, 900); }
  addEventListener("resize", () => { if (cv) { fit(); init(kind); } });
  function init(k) {
    parts = [];
    if (k === "stars") for (let i = 0; i < 130; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(.4, 1.8), p: rnd(0, 6.28), s: rnd(.6, 2.2), v: rnd(2, 9) });
    else if (k === "sakura") for (let i = 0; i < 38; i++) parts.push({ x: rnd(0, W), y: rnd(-H, H), r: rnd(5, 10), a: rnd(0, 6.28), v: rnd(22, 48), sw: rnd(.6, 1.8), p: rnd(0, 6.28) });
    else if (k === "embers") for (let i = 0; i < 80; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.2), v: rnd(24, 90), sw: rnd(.5, 2), p: rnd(0, 6.28), h: rnd(8, 48) });
    else if (k === "bubbles") for (let i = 0; i < 34; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(6, 34), v: rnd(14, 46), sw: rnd(.4, 1.2), p: rnd(0, 6.28) });
    else if (k === "fireflies") for (let i = 0; i < 46; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.4, 3), a: rnd(0, 6.28), v: rnd(6, 22), p: rnd(0, 6.28), s: rnd(.5, 1.6) });
    else if (k === "rain") for (let i = 0; i < 110; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), l: rnd(10, 26), v: rnd(420, 760), a: rnd(.15, .5) });
    else if (k === "matrix") { const n = Math.ceil(W / 18); colX = []; for (let i = 0; i < n; i++) colX.push({ y: rnd(-H, 0), v: rnd(60, 190), l: Math.floor(rnd(8, 22)) }); }
  }
  const GL = "01アイウエオカキクケコサシスセソタチツテトナニヌネ".split("");
  let shoot = null;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (document.hidden || root.classList.contains("player-open")) { lastT = t; return; }
    if (t - lastT < 33) return; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t;
    ctx.clearRect(0, 0, W, H);
    if (kind === "stars") {
      parts.forEach(s => { s.p += dt * s.s; s.x -= dt * s.v * .15; if (s.x < 0) s.x = W; ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(s.p)); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); });
      if (!shoot && Math.random() < .004) shoot = { x: rnd(W * .3, W), y: rnd(0, H * .4), l: 0 };
      if (shoot) { shoot.l += dt * 900; shoot.x -= dt * 700; shoot.y += dt * 380; ctx.globalAlpha = Math.max(0, 1 - shoot.l / 420); const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x + 90, shoot.y - 50); g.addColorStop(0, "#fff"); g.addColorStop(1, "#fff0"); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x + 90, shoot.y - 50); ctx.stroke(); if (shoot.l > 420) shoot = null; }
    } else if (kind === "sakura") {
      parts.forEach(s => { s.y += dt * s.v; s.p += dt * s.sw; s.x += Math.sin(s.p) * 24 * dt; s.a += dt * s.sw; if (s.y > H + 20) { s.y = -20; s.x = rnd(0, W); }
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.globalAlpha = .75; ctx.fillStyle = "#ffb7d5"; ctx.beginPath(); ctx.ellipse(0, 0, s.r, s.r * .55, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "#ff8fc2"; ctx.beginPath(); ctx.ellipse(s.r * .25, 0, s.r * .45, s.r * .25, 0, 0, 6.283); ctx.fill(); ctx.restore(); });
    } else if (kind === "embers") {
      parts.forEach(s => { s.y -= dt * s.v; s.p += dt * s.sw; s.x += Math.sin(s.p) * 18 * dt; if (s.y < -10) { s.y = H + 10; s.x = rnd(0, W); } const a = Math.max(0, Math.min(1, s.y / H)); ctx.globalAlpha = .25 + .75 * a; ctx.fillStyle = `hsl(${s.h + 10} 100% ${50 + a * 20}%)`; ctx.shadowColor = "#ff7a1a"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); }); ctx.shadowBlur = 0;
    } else if (kind === "bubbles") {
      parts.forEach(s => { s.y -= dt * s.v; s.p += dt * s.sw; s.x += Math.sin(s.p) * 14 * dt; if (s.y < -40) { s.y = H + 40; s.x = rnd(0, W); } ctx.globalAlpha = .55; ctx.strokeStyle = "#bfefff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .12; ctx.fillStyle = "#8fdcff"; ctx.fill(); ctx.globalAlpha = .6; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x - s.r * .35, s.y - s.r * .35, s.r * .16, 0, 6.283); ctx.fill(); });
    } else if (kind === "fireflies") {
      parts.forEach(s => { s.p += dt * s.s; s.a += Math.sin(s.p) * dt * .8; s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; if (s.x < -10) s.x = W + 10; if (s.x > W + 10) s.x = -10; if (s.y < -10) s.y = H + 10; if (s.y > H + 10) s.y = -10; const g = .25 + .75 * Math.abs(Math.sin(s.p * 1.3)); ctx.globalAlpha = g; ctx.fillStyle = "#e6ff7a"; ctx.shadowColor = "#d4ff3a"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); }); ctx.shadowBlur = 0;
    } else if (kind === "rain") {
      ctx.lineWidth = 1.2; parts.forEach(s => { s.y += dt * s.v; s.x -= dt * s.v * .18; if (s.y > H + 30) { s.y = -30; s.x = rnd(0, W + 120); } ctx.globalAlpha = s.a; ctx.strokeStyle = "#a9d8ff"; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.l * .18, s.y - s.l); ctx.stroke(); });
    } else if (kind === "matrix") {
      ctx.font = "16px monospace";
      colX.forEach((c, i) => { c.y += dt * c.v; if (c.y - c.l * 16 > H) { c.y = rnd(-200, 0); c.v = rnd(60, 190); } for (let k = 0; k < c.l; k++) { const yy = c.y - k * 16; if (yy < 0 || yy > H) continue; ctx.globalAlpha = k === 0 ? .95 : Math.max(.05, .55 - k * .035); ctx.fillStyle = k === 0 ? "#d8ffe4" : "#1fe36e"; ctx.fillText(GL[(i * 7 + k * 3 + (Math.floor(t / 180) + k)) % GL.length], i * 18, yy); } });
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Premium-Leiste im Spiel ----------
  const BARCSS = "#bar{border-bottom:1px solid #ffd23f66!important;box-shadow:0 2px 14px #ffd23f22!important}#moki-wt{flex:1;display:flex;justify-content:center;align-items:center;min-width:0}#moki-wt b{display:inline-flex;align-items:center;gap:8px;padding:5px 14px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff22;color:#d9e1ff;font:700 13px 'Segoe UI',system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;font-variant-numeric:tabular-nums}#moki-wt.w b{background:#ff4d6d33;border-color:#ff4d6d99;color:#ffd0d8;animation:wtp 1.6s ease-in-out infinite}@keyframes wtp{0%,100%{box-shadow:0 0 0 0 #ff4d6d66}50%{box-shadow:0 0 0 8px #ff4d6d00}}@media(max-width:520px){#moki-wt b{font-size:11px;padding:4px 9px}}";
  let barStart = 0;
  function bar(html) {
    if (!/<span id="moki-gt">/.test(html)) return html;
    barStart = Date.now();
    return html.replace(/(<span id="moki-gt">[^<]*<\/span>)/, '$1<span id="moki-wt"><b>⏱ 0:00</b></span>').replace("</head>", () => "<style>" + BARCSS + "</style></head>");
  }
  setInterval(() => {
    try {
      const f = document.querySelector("#player iframe"); if (!f || !f.contentDocument) return;
      const el = f.contentDocument.getElementById("moki-wt"); if (!el) return;
      const w = window.MOKI_WATCHED && window.MOKI_WATCHED(), b = el.firstElementChild, sec = Math.floor((Date.now() - barStart) / 1000);
      el.classList.toggle("w", !!w);
      const txt = w ? "Du wirst gerade beobachtet" : "Zeit " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
      if (b && b.textContent !== txt) b.textContent = txt;
    } catch (e) {}
  }, 1000);

  // ---------- Premium-Seite ----------
  CATLABEL.__prem = "Premium"; CATICON.__prem = "crown"; SVG.crown = '<path d="M7 3.5h10l4 5L12 20.5 3 8.5z"/><path d="M3 8.5h18M9.5 8.5 12 20.5l2.5-12M7 3.5l2.5 5M17 3.5l-2.5 5"/>';
  window.MOKI_EXT_CATS = ["__prem"].concat((window.MOKI_EXT_CATS || []).filter(c => c !== "__prem"));
  (function () { const prev = window.MOKI_EXT_COUNT; window.MOKI_EXT_COUNT = c => c === "__prem" ? "" : (prev ? prev(c) : null); })();
  const fmtMB = n => (n / 1e6).toFixed(1).replace(".0", "") + " MB";
  const gTitle = id => { const g = (typeof games !== "undefined" ? games : []).find(x => x.id === id) || (window.MOKI_PRIVATE_GAMES || []).find(x => x.id === id); return g ? g.title : id; };
  const dur = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " Std " + m + " Min" : m ? m + " Min" : s + " Sek"; };
  function gameLocked(pg) {
    const rel = pg.release ? new Date(pg.release + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" }) : "";
    return `<div class="lockt" style="background:linear-gradient(135deg,${(pg.colors || ["#333", "#111"])[0]},${(pg.colors || ["#333", "#111"])[1]})">${pg.image ? `<img src="${pg.image}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55">` : ""}<span class="nm">${esc(pg.title)}</span><div class="lk">${S.ico("lock", 26)}${pg.early ? "Frühzugang" + (rel ? "<br>für alle ab " + rel : "") : "Nur mit Premium"}</div></div>`;
  }
  const TABS = [["over", "Übersicht", "crown"], ["look", "Aussehen", "pal"], ["prof", "Profil", "img"], ["stat", "Statistik", "target"], ["games", "Spiele", "gamepad"], ["acct", "Konto", "cloud"]];
  let tab = LSG("moki-ptab", "over"); if (!TABS.some(t => t[0] === tab)) tab = "over";
  const thMock = t => { const v = t.v || { bg: "#0a0d2b", panel: "#141a4a", panel2: "#1d2566", accent: "#00e5a8" }; return `<span class="mk" style="background:${v.bg}"><i style="left:0;right:0;top:0;height:11px;background:${v.panel}"></i><i style="left:6px;top:3px;width:18px;height:5px;background:${v.accent}"></i><i style="left:6px;top:17px;width:16px;height:44px;background:${v.panel}"></i><i style="left:27px;top:17px;width:30px;height:20px;background:${v.panel2}"></i><i style="left:60px;top:17px;width:30px;height:20px;background:${v.panel2}"></i><i style="left:27px;top:41px;width:30px;height:20px;background:${v.panel2}"></i><i style="left:60px;top:41px;width:30px;height:20px;background:${v.accent};opacity:.85"></i></span>`; };
  const hslFix = hex => { const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return ""; const n = parseInt(m[1], 16); let r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return `hsl(${Math.round(h)} ${Math.round(Math.max(.55, s) * 100)}% ${Math.round(Math.min(.7, Math.max(.52, l)) * 100)}%)`; };
  const ACS = ["#00e5a8", "#ffd23f", "#ff7a59", "#ff5fa2", "#a78bfa", "#38bdf8", "#4ade80", "#f43f5e"];
  function lastDays(n) { const p = PS(), out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5), k = dayKey(d); out.push({ k, d, v: (p.d || {})[k] || 0 }); } return out; }
  const day = u => new Date(u).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const buyTxt = s => s.req === "pending" ? "Wartet auf Freigabe" : s.wait > 0 ? "Neue Anfrage in " + fmtWait(s.wait) : "Für immer holen · " + PRICE;
  const upBox = (s, t, x) => `<div class="panel"><h3>${t}</h3><p class="hint">${x}</p><button class="btn go" id="pmx-buy2" type="button"${s.req === "pending" || s.wait > 0 ? " disabled" : ""}>${buyTxt(s)}</button></div>`;
  function paneBasic(s) {
    return `<div class="panel"><h3>Das gehört zu Basic</h3><p class="hint">Läuft bis ${day(s.until)} und endet dann von allein.</p><div class="benc">${cards([BEN[0], BEN[1], BEN[2], BEN[3], ["crown", "Basic-Abzeichen", "Blauer Kristall neben deinem Namen."]])}</div><div class="row" style="margin-top:14px"><button class="btn go" data-go="look" type="button">Design wählen</button><button class="btn" data-go="prof" type="button">Profil gestalten</button></div></div>
      <div class="panel"><h3>Das gibt es mit Moki Premium dazu</h3><p class="hint">Einmal ${PRICE}, dann gilt es für immer.</p><div class="benc">${cards([BEN[6], BEN[7], BEN[5], BEN[8], BEN[9], BEN[10], BEN[4]])}</div><div class="row" style="margin-top:14px"><button class="btn go" id="pmx-buy2" type="button"${s.req === "pending" || s.wait > 0 ? " disabled" : ""}>${buyTxt(s)}</button></div></div>`;
  }
  function paneOver(s, prem) {
    if (s.basic) return paneBasic(s);
    const days = lastDays(7), wk = days.reduce((a, x) => a + x.v, 0);
    if (!prem) return `<div class="panel"><h3>Das bekommst du</h3><p class="hint">Alles einmalig für ${PRICE}. Kein Abo, kein Ablauf.</p><div class="benc">${cards(BEN)}</div></div>
      <div class="panel"><h3>So sieht Moki mit Premium aus</h3><p class="hint">15 Farbwelten, 10 animierte Rahmen und 10 Hintergründe.</p><div class="themes">${THEMES.map(t => `<div class="th">${thMock(t)}<span class="l">${esc(t.n)}</span></div>`).join("")}</div>
      <div class="sub">Animierte Profilrahmen</div><div class="frames">${S.FRAMES.filter(f => !f.free && !f.dev && !f.nik && !f.wicht).map(f => `<div class="fr">${S.avatar({ name: A.name || "Moki", frame: f.id }, 64)}<span>${esc(f.n)}</span></div>`).join("")}</div></div>`;
    return `<div class="stat4"><div class="sc"><b>${dur(wk)}</b><small>Spielzeit in 7 Tagen</small></div><div class="sc"><b>${dur((A.p && A.p.secs) || 0)}</b><small>Gesamte Spielzeit</small></div><div class="sc"><b>${streak()} ${streak() === 1 ? "Tag" : "Tage"}</b><small>Spiel-Serie</small></div><div class="sc"><b>${fmtMB(A.bytes || 0)}</b><small>von 50 MB Cloud</small></div></div>
      <div class="panel"><h3>Schnellzugriff</h3><p class="hint">Alles rund um dein Premium an einem Ort.</p><div class="row"><button class="btn go" data-go="look" type="button">Design wählen</button><button class="btn" data-go="prof" type="button">Profil gestalten</button><button class="btn" data-go="stat" type="button">Statistik</button><button class="btn" data-go="games" type="button">Premium-Spiele</button></div></div>${s.ever ? "" : upBox(s, "Premium für immer behalten", "Dein Premium läuft bis " + day(s.until) + ". Mit dem einmaligen Kauf bleibt es für immer.")}`;
  }
  function streak() { const p = PS(); let n = 0; for (let i = 0; i < 60; i++) { const k = dayKey(new Date(Date.now() - i * 864e5)); if ((p.d || {})[k] > 60) n++; else if (i === 0) continue; else break; } return n; }
  function paneLook() {
    const accOn = look.ac && /^#[0-9a-f]{6}$/i.test(look.ac);
    return `<div class="panel"><h3>Farbwelt</h3><p class="hint">Ändert die Farben von ganz Moki. Gilt auf allen deinen Geräten, sobald du angemeldet bist.</p>
      <div class="themes" data-g="pt">${THEMES.map(t => `<button type="button" class="th${look.pt === t.id ? " on" : ""}" data-v="${t.id}">${thMock(t)}<span class="l">${esc(t.n)}<i class="tick">✓</i></span></button>`).join("")}</div></div>
      <div class="two"><div class="panel"><h3>Eigene Akzentfarbe</h3><p class="hint">Überschreibt die Hauptfarbe der Farbwelt, zum Beispiel bei Knöpfen und Hervorhebungen.</p>
        <div class="dots" data-g="ac">${ACS.map(c => `<button type="button" class="dot${accOn && look.ac.toLowerCase() === c ? " on" : ""}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join("")}<input type="color" id="pmx-col" value="${accOn ? look.ac : "#00e5a8"}" aria-label="Eigene Farbe"><button class="btn" id="pmx-acx" type="button"${accOn ? "" : " disabled"}>Zurücksetzen</button></div></div>
        <div class="panel"><h3>Kachelgröße</h3><p class="hint">Wie groß die Spiele-Kacheln auf der Startseite sind.</p><div class="seg" data-g="sz">${[["s", "Klein"], ["", "Normal"], ["l", "Groß"]].map(x => `<button type="button" data-v="${x[0]}" class="${look.sz === x[0] ? "on" : ""}">${x[1]}</button>`).join("")}</div></div></div>
      <div class="panel"><h3>Animierter Hintergrund</h3><p class="hint">Sie pausieren im Spiel und wenn der Tab im Hintergrund ist.</p>
        <div class="bgs" data-g="bg">${BGS.map(t => `<button type="button" class="bgo${look.bg === t.id ? " on" : ""}" data-v="${t.id}">${S.ico(t.i, 26)}<span>${esc(t.n)}</span></button>`).join("")}</div></div>`;
  }
  function paneProf() {
    const p = A.p || {};
    return `<div class="panel"><div class="prof">${S.avatar({ name: A.name, avatar: p.avatar, frame: p.frame }, 96)}<div style="flex:1;min-width:200px"><div style="font-size:24px;font-weight:800;margin-bottom:4px">${S.nameHtml({ name: A.name, prem: A.prem, basic: A.basic, dev: A.dev, ncol: p.ncol })}</div><div style="color:var(--muted);margin-bottom:12px">${esc(p.title || "Noch kein Titel")}</div><div class="row"><button class="btn go" id="pmx-prof" type="button">Profil gestalten</button><button class="btn" id="pmx-me" type="button">Profil ansehen</button></div></div></div></div>
      <div class="panel"><h3>Animierte Rahmen</h3><p class="hint">Alle Rahmen im Überblick. Auswählen kannst du sie unter Profil gestalten.</p><div class="frames">${S.FRAMES.filter(f => f.id && (!f.dev || A.dev)).map(f => `<div class="fr">${S.avatar({ name: A.name, avatar: p.avatar, frame: f.id }, 64)}<span>${esc(f.n)}</span></div>`).join("")}</div></div>`;
  }
  function paneStat() {
    const p = PS(), days = lastDays(14), mx = Math.max(60, ...days.map(x => x.v)), t7 = days.slice(7).reduce((a, x) => a + x.v, 0), t14 = days.reduce((a, x) => a + x.v, 0);
    const gs = Object.entries(p.g || {}).sort((a, b) => b[1] - a[1]).slice(0, 6), gm = gs.length ? gs[0][1] : 1;
    return `<div class="stat4"><div class="sc"><b>${dur(days[13].v)}</b><small>Heute</small></div><div class="sc"><b>${dur(t7)}</b><small>Letzte 7 Tage</small></div><div class="sc"><b>${dur((A.p && A.p.secs) || 0)}</b><small>Insgesamt (Konto)</small></div><div class="sc"><b>${streak()} ${streak() === 1 ? "Tag" : "Tage"}</b><small>Serie (über 1 Min pro Tag)</small></div></div>
      <div class="panel"><h3>Spielzeit pro Tag</h3><p class="hint">Die letzten 14 Tage auf diesem Gerät.</p><div class="chart">${days.map(x => `<div class="c${x.v ? "" : " z"}" title="${dur(x.v)}"><i style="height:${Math.max(3, Math.round(x.v / mx * 118))}px"></i><small>${x.d.getDate()}.</small></div>`).join("")}</div><p class="hint" style="margin:10px 0 0">Zusammen ${dur(t14)} in 14 Tagen.</p></div>
      <div class="panel"><h3>Deine meistgespielten Spiele</h3><p class="hint">Gezählt ab jetzt, auf diesem Gerät.</p>${gs.length ? `<div class="rank">${gs.map((g, i) => `<div class="rk2"><span class="n">${i + 1}</span><b>${esc(gTitle(g[0]))}</b><span>${dur(g[1])}</span><div class="bar"><i style="width:${Math.max(4, Math.round(g[1] / gm * 100))}%"></i></div></div>`).join("")}</div>` : '<div class="empty">Spiel ein paar Runden, dann erscheinen hier deine Lieblingsspiele.</div>'}</div>`;
  }
  function paneGames(prem) {
    const pgs = window.MOKI_PRIVATE_GAMES || [];
    const excl = pgs.filter(g => g.access === "premium"), early = pgs.filter(g => g.early && !(typeof releasedPrivate === "function" && releasedPrivate(g)));
    const gl = g => { const x = games.find(y => y.id === g.id); return x ? tile(x) : gameLocked(g); };
    const rec = (JSON.parse(LSG("moki-recent", "[]")) || []).map(id => games.find(x => x.id === id)).filter(Boolean).slice(0, 12);
    return `<div class="panel"><h3>Zuletzt gespielt</h3><p class="hint">Mach da weiter, wo du aufgehört hast.</p>${rec.length ? `<div class="gm">${rec.map(tile).join("")}</div>` : '<div class="empty">Noch nichts gespielt. Starte ein Spiel, dann erscheint es hier.</div>'}</div>
      <div class="panel"><h3>Exklusive Premium-Spiele</h3><p class="hint">Diese Spiele gibt es nur mit Premium.</p>${excl.length ? `<div class="gm">${excl.map(gl).join("")}</div>` : '<div class="empty">Die ersten exklusiven Spiele sind in Arbeit. Sie erscheinen hier, sobald sie fertig sind.</div>'}</div>
      <div class="panel"><h3>Frühzugriff</h3><p class="hint">Neue Spiele, die Premium-Mitglieder vor allen anderen spielen.</p>${early.length ? `<div class="gm">${early.map(gl).join("")}</div>` : '<div class="empty">Gerade gibt es keinen Frühzugriff. Neue Titel tauchen hier zuerst auf.</div>'}</div>`;
  }
  function paneAcct(s) {
    const b = A.bytes || 0;
    return `<div class="two"><div class="panel"><h3>Cloud-Speicher</h3><p class="hint">Deine Spielstände haben bis zu 50 MB Platz (statt 20 MB).</p><div class="meter"><i style="width:${Math.min(100, Math.round(b / 50000000 * 100))}%"></i></div><small style="color:var(--muted)">${fmtMB(b)} von 50 MB genutzt</small></div>
      <div class="panel"><h3>Dein Konto</h3><p class="hint">${s.ever ? "Premium gilt für immer und hängt an deinem Konto." : "Dein Premium läuft bis " + day(s.until) + " und endet dann von allein."}</p><div class="row"><button class="btn" id="pmx-acc" type="button">Konto und Speicher verwalten</button></div></div></div>
      <div class="panel"><h3>Spiele-Wunsch</h3><p class="hint">Welches Spiel soll als Nächstes auf Moki? Wir sehen uns die Wünsche von Premium-Mitgliedern zuerst an. Bis zu 3 pro Tag.</p>
        <div class="wish"><textarea id="pmx-w" maxlength="200" placeholder="Zum Beispiel: Ein Rennspiel mit Drift …"></textarea><button class="btn go" id="pmx-ws" type="button">Wunsch senden</button></div><div class="tf-err" id="pmx-we" role="alert"></div></div>`;
  }
  function pageView() {
    const app = document.getElementById("app"); if (!app) return; if (!app.querySelector(".pmx")) { try { scrollTo({ top: 0 }); } catch (e) {} }
    try { savePS(); } catch (e) {}
    const s = st(), prem = s.prem || s.basic, tabs = s.basic ? TABS.filter(t => ["over", "look", "prof"].includes(t[0])) : TABS; if (!prem || !tabs.some(t => t[0] === tab)) tab = "over";
    const buyLbl = !s.logged ? "Konto erstellen und Premium holen" : s.req === "pending" ? "Wartet auf Freigabe" : s.wait > 0 ? "Neue Anfrage in " + fmtWait(s.wait) : "Premium holen · " + PRICE;
    const body = tab === "look" ? paneLook() : tab === "prof" ? paneProf() : tab === "stat" ? paneStat() : tab === "games" ? paneGames(prem) : tab === "acct" ? paneAcct(s) : paneOver(s, prem);
    app.innerHTML = `<section class="pmx"><div class="hero2">${sparks(12)}${s.basic && window.MOKI_LINK ? `<span class="pm-crown">${MOKI_LINK.G.basic}</span>` : CROWN_SVG}<div>${prem ? `<span class="chip">${S.ico(A.dev ? "code" : "check", 14)} ${A.dev ? "Entwickler" : s.basic ? "Basic bis " + day(s.until) : s.ever ? "Premium aktiv" : "Premium bis " + day(s.until)}</span>` : ""}<h2>${prem ? "Hallo, " + esc(A.name) : "Moki Premium"}</h2><p>${s.basic ? "Schön, dass du dabei bist. Mit Premium Basic gestaltest du Farben, Hintergrund, Rahmen und deinen Namen." : prem ? "Schön, dass du dabei bist. Hier gestaltest du dein Moki, siehst deine Statistik und findest die exklusiven Spiele." : "Mehr Moki für dein Konto: 15 Farbwelten, animierte Hintergründe und Profilrahmen, Statistik, exklusive Spiele, Frühzugriff und 50 MB Cloud. Einmalig " + PRICE + "."}</p></div>${prem ? "" : `<div class="cta"><button class="pm-cta" id="pmx-buy"${s.req === "pending" || s.wait > 0 ? " disabled" : ""}>${buyLbl}</button></div>`}</div>
      ${prem ? `<nav class="tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" data-t="${t[0]}" class="${tab === t[0] ? "on" : ""}">${S.ico(t[2], 17)}${t[1]}</button>`).join("")}</nav>` : ""}<div class="pane" key="${tab}">${body}</div></section>`;
    const $ = q => app.querySelector(q), $$ = q => app.querySelectorAll(q);
    const buy = $("#pmx-buy"); if (buy) buy.onclick = offer; const buy2 = $("#pmx-buy2"); if (buy2) buy2.onclick = offer;
    $$(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.t; LSS("moki-ptab", tab); pageView(); try { const t = $(".tabs"); if (t) scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + scrollY - 90), behavior: "smooth" }); } catch (e) {} });
    $$("[data-go]").forEach(b => b.onclick = () => { tab = b.dataset.go; LSS("moki-ptab", tab); pageView(); });
    const sel = (g, fn) => $$('[data-g="' + g + '"] [data-v]').forEach(b => b.onclick = () => fn(b.dataset.v));
    const setLook = (k, v, key) => { look[k] = v; LSS(key, v); applyLook(); pageView(); };
    sel("pt", v => setLook("pt", v, "moki-pt")); sel("bg", v => setLook("bg", v, "moki-pbg")); sel("sz", v => setLook("sz", v, "moki-psz")); sel("ac", v => setLook("ac", v, "moki-pac"));
    const col = $("#pmx-col"); if (col) col.onchange = () => setLook("ac", col.value, "moki-pac");
    const acx = $("#pmx-acx"); if (acx) acx.onclick = () => setLook("ac", "", "moki-pac");
    const pr = $("#pmx-prof"); if (pr) pr.onclick = () => S.edit(); const me = $("#pmx-me"); if (me) me.onclick = () => S.me();
    const ac = $("#pmx-acc"); if (ac) ac.onclick = () => A.menu();
    const ta = $("#pmx-w"); if (ta) ["keydown", "keyup", "keypress"].forEach(t => ta.addEventListener(t, e => e.stopPropagation()));
    const ws = $("#pmx-ws"); if (ws) ws.onclick = async () => {
      const er = $("#pmx-we"), txt = ta.value.trim(); er.textContent = ""; if (txt.length < 3) { er.textContent = "Schreib bitte ein paar Worte."; return; }
      ws.disabled = true; let r; try { r = await A.call("moki_wish_add", { p_txt: txt }); } catch (e) { r = { err: "net" }; } ws.disabled = false;
      if (r.ok) { ta.value = ""; toast("Danke! Dein Wunsch ist angekommen."); } else er.textContent = r.err === "limit" ? "Du hast heute schon 3 Wünsche gesendet." : r.err === "prem" ? "Wünsche gibt es nur mit Premium." : r.err === "len" ? "Der Wunsch braucht 3 bis 200 Zeichen." : "Das hat nicht geklappt.";
    };
  }
  window.MOKI_EXT_VIEW = Object.assign(window.MOKI_EXT_VIEW || {}, { __prem: pageView });
  function openPage(t) { if (t && TABS.some(x => x[0] === t)) { tab = t; LSS("moki-ptab", t); } category = "__prem"; home(); try { scrollTo({ top: 0 }); } catch (e) {} }

  // ---------- Statistik und Verlauf mitschreiben (lokal, wird mit dem Konto synchronisiert) ----------
  const dayKey = d => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const PS = () => { try { const v = JSON.parse(LSG("moki-pstat", "{}")); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  let pend = { d: {}, g: {} }, lastRec = "";
  function savePS() {
    if (!Object.keys(pend.d).length && !Object.keys(pend.g).length) return;
    const p = PS(); p.d = p.d || {}; p.g = p.g || {};
    Object.keys(pend.d).forEach(k => { p.d[k] = (p.d[k] || 0) + pend.d[k]; }); Object.keys(pend.g).forEach(k => { p.g[k] = (p.g[k] || 0) + pend.g[k]; });
    const keep = Object.keys(p.d).sort().slice(-60); Object.keys(p.d).forEach(k => { if (keep.indexOf(k) < 0) delete p.d[k]; });
    const top = Object.entries(p.g).sort((a, b) => b[1] - a[1]).slice(0, 40); p.g = {}; top.forEach(x => { p.g[x[0]] = x[1]; });
    pend = { d: {}, g: {} }; LSS("moki-pstat", JSON.stringify(p));
  }
  setInterval(() => {
    if (document.hidden || !document.getElementById("player")) return;
    const m = /^#\/play\/([\w.-]+)/.exec(location.hash); if (!m) return;
    const id = m[1], k = dayKey(); pend.d[k] = (pend.d[k] || 0) + 1; pend.g[id] = (pend.g[id] || 0) + 1;
    if (id !== lastRec) { lastRec = id; try { const r = JSON.parse(LSG("moki-recent", "[]")) || []; LSS("moki-recent", JSON.stringify([id].concat(r.filter(x => x !== id)).slice(0, 24))); } catch (e) {} }
  }, 1000);
  setInterval(savePS, 60000); addEventListener("pagehide", savePS);
  document.addEventListener("visibilitychange", () => { if (document.hidden) savePS(); });
  const origHash = () => { if (!/^#\/play\//.test(location.hash)) lastRec = ""; }; addEventListener("hashchange", origHash);

  // ---------- Kopfzeile ----------
  (function () {
    const hd = document.querySelector("header"), acc = document.getElementById("acc"); if (!hd || !acc || document.getElementById("prem")) return;
    const b = document.createElement("button"); b.id = "prem"; b.type = "button"; b.className = "rndbtn"; b.title = "Moki Premium";
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10l4 5L12 20.5 3 8.5z"/><path d="M3 8.5h18M9.5 8.5 12 20.5l2.5-12M7 3.5l2.5 5M17 3.5l-2.5 5"/></svg><span>Premium</span>'; acc.parentNode.insertBefore(b, acc);
  })();
  function open() { const s = st(); if (!s.logged) return needAccount(); if (s.prem || s.basic) return openPage(); offer(); }
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#prem")) { e.preventDefault(); open(); } });

  // ---------- Statuswechsel (Genehmigt / Abgelehnt) ----------
  let lastSeen = null;
  function onAcc() {
    applyLook();
    const s = st(), p = A.p;
    if (!p) { lastSeen = null; return; }
    const prevStored = LSG("moki-prem-last", "");
    const was = prevStored;
    ending(s);
    if (s.ever) { if (was === "pending") welcome(); else if (was !== "prem") LSS("moki-prem-last", "prem"); }
    else if (s.req === "pending") LSS("moki-prem-last", "pending");
    else if (s.req === "rejected" && was === "pending") rejected();
    else if (was === "prem") LSS("moki-prem-last", "");
    if (document.querySelector(".pmx") && category === "__prem") pageView();
    updBtn();
  }
  // Ablauf: 3 Tage vorher ein kurzer Hinweis, danach einmal ein Fenster
  function ending(s) {
    const K = "moki-prem-last-u", now = Date.now(); let o = null; try { o = JSON.parse(LSG(K, "null")); } catch (e) {}
    const cur = s.prem || s.basic ? { n: A.name, t: s.prem ? "p" : "b", u: s.ever ? 0 : +new Date(s.until), w: o && o.n === A.name && o.u === +new Date(s.until) ? o.w : 0 } : null;
    if (o && o.n === A.name && o.u && o.u <= now + 5000 && !(cur && cur.t === o.t)) ended(o.t === "p", s);
    if (cur && cur.u && !cur.w && cur.u - now < 3 * 864e5 && !document.getElementById("player")) { cur.w = 1; setTimeout(() => toast(`${s.prem ? "Dein Premium" : "Dein Premium Basic"} endet am ${day(s.until)}.`), 2500); }
    if (cur) LSS(K, JSON.stringify(cur)); else if (o && o.n === A.name) LSS(K, "null");
  }
  function ended(p, s) {
    if (document.querySelector("#plo,.pmm")) return;
    const o = modal(`${xBtn}<div class="pm-ok"><div class="pm-ring">${S.ico("clock", 40)}</div><h3>${p ? "Dein Premium ist abgelaufen" : "Premium Basic ist abgelaufen"}</h3><p>${s.basic ? "Dein Premium Basic läuft jetzt weiter, bis " + day(s.until) + "." : "Deine Spielstände und dein Profil bleiben. Animierte Rahmen, Farben und Hintergründe sind jetzt wieder aus."}</p><button class="pm-cta" data-a="close">Okay</button><p class="pm-sub"><a href="#" data-a="offer" style="text-decoration:underline">Moki Premium für immer ansehen</a></p></div>`, "sm");
    o.addEventListener("click", e => { if (e.target.dataset && e.target.dataset.a === "offer") { e.preventDefault(); o.close(); offer(); } });
  }
  function updBtn() { const b = document.getElementById("prem"); if (b) b.classList.toggle("on", A.vip); }
  addEventListener("moki-acc", onAcc);
  setInterval(() => { const s = st(); if (s.logged && !s.ever && (s.req === "pending" || LSG("moki-prem-last", "") === "pending") && !document.hidden) A.refresh(); }, 25000);
  setTimeout(() => { if (A.name) { A.refresh(); } applyLook(); }, 2500);
  applyLook();

  window.MOKI_PREMIUM = { open, bar, active: () => A.prem, offer, checkout, page: openPage, THEMES, BGS };
})();
