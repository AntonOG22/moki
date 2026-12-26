// Moki Profile und Bestenlisten: Avatar mit Rahmen (Premium: aufwendig animiert), Profilseite, Profil bearbeiten,
// Bestenlisten (Spielzeit, in der Weihnachts-Ausgabe auch Flocken und Sterne). Profile sind nur ueber die Bestenlisten erreichbar,
// es gibt keine Nachrichten. Nur angemeldete Konten tauchen in den Listen auf. Spielzeit wird nur beim Spielen gezaehlt.
(function () {
  "use strict";
  const A = window.MOKI_ACC;
  if (!A || !window.fetch) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => { if (typeof mtoast === "function") mtoast(m); };
  const XMAS = () => !!window.MOKI_XMAS;

  // ---------- Auswahl ----------
  const FRAMES = [
    { id: "", n: "Kein Rahmen", free: 1 }, { id: "mint", n: "Mint", free: 1 }, { id: "sky", n: "Himmel", free: 1 }, { id: "rose", n: "Rosé", free: 1 }, { id: "sun", n: "Sonne", free: 1 },
    { id: "aurora", n: "Polarlicht" }, { id: "inferno", n: "Inferno" }, { id: "galaxy", n: "Galaxie" }, { id: "neon", n: "Neon" }, { id: "gold", n: "Gold" },
    { id: "sakura", n: "Kirschblüte" }, { id: "glitch", n: "Glitch" }, { id: "ocean", n: "Ozean" }, { id: "rainbow", n: "Regenbogen" }, { id: "frost", n: "Frost" },
    { id: "nikolaus", n: "Nikolaus", nik: 1 }, { id: "wichtel", n: "Wichtel", wicht: 1 }, { id: "dev", n: "Entwickler", dev: 1 }
  ];
  const TITLES = [{ n: "", free: 1 }, { n: "Neuling", free: 1 }, { n: "Zocker", free: 1 }, { n: "Entdecker", free: 1 }, { n: "Rätselfan", free: 1 }, { n: "Legende" }, { n: "VIP" }, { n: "Champion" }, { n: "Meister" }, { n: "Sammler" }, { n: "Nachteule" }, { n: "Rekordjäger" }, { n: "Entwickler", dev: 1 }, { n: "Moki Dev", dev: 1 }, { n: "Gründer", dev: 1 }];
  const NCOLS = [{ id: "", n: "Normal", c: "#fff", free: 1 }, { id: "gold", n: "Gold", c: "#ffd23f" }, { id: "mint", n: "Mint", c: "#00e5a8" }, { id: "rose", n: "Rosé", c: "#ff7eb3" }, { id: "sky", n: "Himmel", c: "#5cc0ff" }, { id: "violet", n: "Violett", c: "#b48cff" }, { id: "fire", n: "Feuer", c: "#ff7a1a" }, { id: "ice", n: "Eis", c: "#bfefff" }, { id: "dev", n: "Entwickler", c: "#00ff9d", dev: 1 }];
  const BANNER = { aurora: ["#00ffa3", "#9b5cff"], inferno: ["#ff7a00", "#e11d00"], galaxy: ["#2a0e7a", "#6a2cff"], neon: ["#ff2bd6", "#00f0ff"], gold: ["#b8860b", "#ffd23f"], sakura: ["#ff9ec4", "#ffd6e8"], glitch: ["#ff004c", "#00fff0"], ocean: ["#0a3d91", "#00b4ff"], rainbow: ["#ff4d4d", "#4d79ff"], frost: ["#8fdcff", "#e8fbff"], dev: ["#00ff9d", "#0a2e4a"], nikolaus: ["#c8102e", "#0f5c3a"], mint: ["#00e5a8", "#0f6b55"], sky: ["#3da5ff", "#1b3a8a"], rose: ["#ff6b9a", "#8a1c4e"], sun: ["#ffd23f", "#c97a00"] };
  const PREMF = id => { const f = FRAMES.find(x => x.id === id); return !!f && !f.free && !f.dev && !f.nik && !f.wicht; };

  // ---------- Symbole (gezeichnet, keine Emojis) ----------
  const IC = {
    star: '<path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z"/>',
    heart: '<path d="M12 20.5s-8-5-8-10.7A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z"/>',
    bolt: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
    flame: '<path d="M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-3 2-4.5 3-6.5 1 2 2 2 3 0-.8-2-.8-3.5 0-5z"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2l1.8 1.8M17 17l1.8 1.8M5.2 18.8 7 17M17 7l1.8-1.8"/>',
    gamepad: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M8 10v5M5.5 12.5h5"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="18" cy="14" r=".9"/>',
    rocket: '<path d="M12 2.5c3.5 2.5 5 6 5 10l-2.5 3.5h-5L7 12.5c0-4 1.5-7.5 5-10z"/><circle cx="12" cy="10" r="1.8"/><path d="M7 13l-3 3 1 3 3-2M17 13l3 3-1 3-3-2M10 19.5l2 2 2-2"/>',
    ghost: '<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.3-2-2.400 2-2.3-2-2.3 2-2.400-2z"/><circle cx="9.5" cy="11" r="1"/><circle cx="14.5" cy="11" r="1"/>',
    leaf: '<path d="M5 19C5 10 10 5 20 4c0 10-5 15-13 15zM5 19 13 11"/>',
    drop: '<path d="M12 2.5s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>',
    diamond: '<path d="M12 2.5 21 9.5 12 21.5 3 9.5z"/><path d="M3 9.5h18"/>',
    cloud: '<path d="M7 18.5a4 4 0 0 1-.5-8A6 6 0 0 1 18 11.5a3.5 3.5 0 0 1-.5 7z"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    shield: '<path d="M12 2.5l8 3v6c0 5-3.5 8.5-8 10.5-4.5-2-8-5.5-8-10.5v-6z"/>',
    paw: '<circle cx="6" cy="11" r="2"/><circle cx="10" cy="6.5" r="2"/><circle cx="14" cy="6.5" r="2"/><circle cx="18" cy="11" r="2"/><path d="M12 12.5c-3 0-5 3-5 5 0 1.8 1.5 2.5 3 2s1.5-.5 2-.5 .5 0 2 .5 3 -.7 3-2.5c0-2-2-4.5-5-4.5z"/>',
    planet: '<circle cx="12" cy="12" r="5.5"/><path d="M3 15c-1-2 4-6.5 11-8.5s7.5-.5 7.5 1.5-3 5.5-9 7.5S4 17 3 15z"/>',
    flake: '<path d="M12 2.5v19M3.8 7.2l16.400 9.600M3.8 16.8 20.2 7.2M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
    cube: '<path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5s1.5 2.5 4 2.5 4-2.5 4-2.5"/><circle cx="9" cy="9.5" r=".8"/><circle cx="15" cy="9.5" r=".8"/>',
    trophy: '<path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 15v4M8.5 20h7"/>',
    crown: '<path d="M7 3.5h10l4 5L12 20.5 3 8.5z"/><path d="M3 8.5h18M9.5 8.5 12 20.5l2.5-12M7 3.5l2.5 5M17 3.5l-2.5 5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    frown: '<circle cx="12" cy="12" r="9"/><path d="M8 16.5s1.5-2 4-2 4 2 4 2"/><circle cx="9" cy="9.5" r=".8"/><circle cx="15" cy="9.5" r=".8"/>',
    pal: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="M3 17l6-6 5 5 3-3 4 4"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".9"/>',
    fwd: '<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
    wave: '<path d="M2 12c3-4.5 5-4.5 8 0s5 4.5 8 0c1.5-2.2 3-2.7 4-2"/><path d="M2 17c3-4 5-4 8 0s5 4 8 0"/>',
    grid: '<path d="M3 21 8 8h8l5 13M3 21h18M6.5 14.5h11M10 8 8.5 21M14 8l1.5 13M12 8v13"/>',
    flower: '<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6" r="2.8"/><circle cx="17.7" cy="10.1" r="2.8"/><circle cx="15.5" cy="16.8" r="2.8"/><circle cx="8.5" cy="16.8" r="2.8"/><circle cx="6.3" cy="10.1" r="2.8"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    bubble: '<circle cx="9" cy="14" r="5"/><circle cx="17" cy="8" r="3"/><circle cx="17" cy="17.5" r="1.8"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    palette2: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 15c4-4 7 1 11-3s5 0 7-1"/>'
  };
  const AVATARS = ["star", "heart", "bolt", "flame", "moon", "sun", "gamepad", "rocket", "ghost", "leaf", "drop", "diamond", "cloud", "music", "shield", "paw", "planet", "flake", "cube", "target", "smile", "trophy"];
  const ico = (n, sz) => `<svg class="mi" viewBox="0 0 24 24" width="${sz || 20}" height="${sz || 20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ""}</svg>`;

  // ---------- Stil ----------
  const CSS = `
.pav{--s:64px;--rw:calc(var(--s)*.085);position:relative;display:inline-grid;place-items:center;width:var(--s);height:var(--s);flex:none;vertical-align:middle;font-style:normal}
.pav .pim{position:relative;z-index:3;width:calc(100% - var(--rw)*2 - 3px);height:calc(100% - var(--rw)*2 - 3px);border-radius:50%;display:grid;place-items:center;font-size:calc(var(--s)*.44);font-weight:800;color:#fff;background:linear-gradient(135deg,var(--c1,#3b4cc0),var(--c2,#0fb98f));overflow:hidden;line-height:1;font-style:normal;text-shadow:0 1px 4px #0006}
.pav .pim .pph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}
.pav .pim svg{display:block;filter:drop-shadow(0 1px 3px #0006)}
.pav .rg,.pav .gl,.pav .p1,.pav .p2,.pav .p3,.pav .p4{position:absolute;pointer-events:none;display:none}
.pav[data-f] .rg{display:block;inset:0;border-radius:50%;z-index:2;padding:var(--rw);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}
.pav[data-f] .gl{display:block;inset:-14%;border-radius:50%;z-index:0}
@keyframes pv-spin{to{transform:rotate(360deg)}}
@keyframes pv-pulse{0%,100%{opacity:.45;transform:scale(.96)}50%{opacity:.95;transform:scale(1.06)}}
@keyframes pv-tw{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(90deg)}}
/* kostenlose Rahmen */
.pav[data-f=mint] .rg{background:#00e5a8}.pav[data-f=sky] .rg{background:#3da5ff}.pav[data-f=rose] .rg{background:#ff6b9a}.pav[data-f=sun] .rg{background:#ffd23f}
/* Premium: Polarlicht */
.pav[data-f=aurora] .rg{background:conic-gradient(#00ffa3,#00b8ff,#9b5cff,#ff5cd6,#00ffa3);animation:pv-spin 4s linear infinite}
.pav[data-f=aurora] .gl{background:conic-gradient(#00ffa3,#00b8ff,#9b5cff,#ff5cd6,#00ffa3);filter:blur(calc(var(--s)*.16));opacity:.55;animation:pv-spin 6s linear infinite reverse}
.pav[data-f=aurora] .p1{display:block;inset:-6%;border-radius:50%;border:1px solid #9bffe3;opacity:.5;z-index:1;animation:pv-pulse 3s ease-in-out infinite}
/* Inferno */
.pav[data-f=inferno] .rg{background:conic-gradient(#ffec6a,#ff7a00,#e11d00,#ff7a00,#ffec6a);animation:pv-spin 2.2s linear infinite}
.pav[data-f=inferno] .gl{background:radial-gradient(circle,#ff7a0000 52%,#ff5a0099 68%,#ff2a0000 78%);animation:pv-pulse .9s ease-in-out infinite}
.pav[data-f=inferno] .p1,.pav[data-f=inferno] .p2,.pav[data-f=inferno] .p3{display:block;width:20%;height:28%;top:-14%;z-index:1;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:radial-gradient(circle at 50% 75%,#fff3a0,#ff9a1a 45%,#ff3a00 72%,#ff3a0000 80%);animation:pv-fl 1.1s ease-in-out infinite;transform-origin:50% 100%}
.pav[data-f=inferno] .p1{left:14%;animation-delay:-.3s}.pav[data-f=inferno] .p2{left:40%;height:34%;top:-20%}.pav[data-f=inferno] .p3{left:66%;animation-delay:-.7s}
@keyframes pv-fl{0%,100%{transform:scale(.8,.7) translateY(2px);opacity:.75}40%{transform:scale(1.05,1.25) translateY(-3px) rotate(-6deg);opacity:1}70%{transform:scale(.9,1) translateY(-1px) rotate(5deg);opacity:.9}}
/* Galaxie */
.pav[data-f=galaxy] .rg{background:conic-gradient(#1b0b4d,#6a2cff,#00d1ff,#ff4fd8,#1b0b4d);animation:pv-spin 7s linear infinite}
.pav[data-f=galaxy] .gl{background:radial-gradient(circle,#6a2cff00 55%,#7a3cff88 72%,#00d1ff00 82%);animation:pv-pulse 4s ease-in-out infinite}
.pav[data-f=galaxy] .p1,.pav[data-f=galaxy] .p2,.pav[data-f=galaxy] .p3,.pav[data-f=galaxy] .p4{display:block;width:13%;height:13%;z-index:4;background:radial-gradient(circle,#fff 0 28%,#fff0 30%),linear-gradient(90deg,#fff0 40%,#fff 50%,#fff0 60%),linear-gradient(0deg,#fff0 40%,#fff 50%,#fff0 60%);animation:pv-tw 2.4s ease-in-out infinite}
.pav[data-f=galaxy] .p1{left:6%;top:12%}.pav[data-f=galaxy] .p2{right:4%;top:30%;animation-delay:-.8s;width:10%;height:10%}.pav[data-f=galaxy] .p3{left:20%;bottom:2%;animation-delay:-1.5s}.pav[data-f=galaxy] .p4{right:16%;bottom:6%;animation-delay:-2s;width:9%;height:9%}
/* Neon */
.pav[data-f=neon] .rg{background:linear-gradient(135deg,#ff2bd6,#00f0ff);animation:pv-neon 1.8s ease-in-out infinite;filter:drop-shadow(0 0 6px #ff2bd6) drop-shadow(0 0 12px #00f0ff)}
.pav[data-f=neon] .gl{inset:-9%;border:2px solid #00f0ffcc;background:none;box-shadow:0 0 12px #00f0ff,inset 0 0 10px #ff2bd666;animation:pv-flick 3.2s steps(1) infinite}
@keyframes pv-neon{0%,100%{filter:drop-shadow(0 0 5px #ff2bd6) drop-shadow(0 0 10px #00f0ff) hue-rotate(0)}50%{filter:drop-shadow(0 0 9px #ff2bd6) drop-shadow(0 0 20px #00f0ff) hue-rotate(25deg)}}
@keyframes pv-flick{0%,100%{opacity:1}6%{opacity:.25}8%{opacity:1}52%{opacity:.5}54%{opacity:1}}
/* Gold */
.pav[data-f=gold] .rg{background:conic-gradient(#7a5200,#ffd23f,#fff6b0,#ffd23f,#7a5200,#ffd23f,#7a5200);animation:pv-spin 4.5s linear infinite}
.pav[data-f=gold] .gl{background:radial-gradient(circle,#ffd23f00 55%,#ffd23f77 72%,#ffd23f00 82%);animation:pv-pulse 2.6s ease-in-out infinite}
.pav[data-f=gold] .p1,.pav[data-f=gold] .p2{display:block;width:20%;height:20%;z-index:4;background:radial-gradient(circle,#fff 0 22%,#fff0 26%),linear-gradient(90deg,#fff0 42%,#fff 50%,#fff0 58%),linear-gradient(0deg,#fff0 42%,#fff 50%,#fff0 58%);animation:pv-tw 2.2s ease-in-out infinite}
.pav[data-f=gold] .p1{right:-2%;top:-2%}.pav[data-f=gold] .p2{left:-1%;bottom:2%;animation-delay:-1.1s;width:15%;height:15%}
/* Kirschblüte */
.pav[data-f=sakura] .rg{background:conic-gradient(#ffd6e8,#ff7eb3,#ffd6e8,#ff9ec4,#ffd6e8);animation:pv-spin 9s linear infinite}
.pav[data-f=sakura] .gl{background:radial-gradient(circle,#ff9ec400 55%,#ff9ec466 72%,#ff9ec400 82%);animation:pv-pulse 4s ease-in-out infinite}
.pav[data-f=sakura] .p1,.pav[data-f=sakura] .p2,.pav[data-f=sakura] .p3{display:block;width:13%;height:10%;top:-8%;z-index:4;background:#ffc3dc;border-radius:100% 0 100% 0;box-shadow:0 0 4px #ff9ec4;animation:pv-pet 4.2s ease-in infinite;opacity:0}
.pav[data-f=sakura] .p1{left:18%}.pav[data-f=sakura] .p2{left:52%;animation-delay:-1.5s;animation-duration:5s}.pav[data-f=sakura] .p3{left:76%;animation-delay:-3s}
@keyframes pv-pet{0%{opacity:0;transform:translate(0,0) rotate(0)}12%{opacity:1}100%{opacity:0;transform:translate(calc(var(--s)*.22),calc(var(--s)*1.05)) rotate(260deg)}}
/* Glitch */
.pav[data-f=glitch] .rg{background:conic-gradient(#ff004c,#00fff0,#7a00ff,#ff004c);animation:pv-spin 3.4s steps(10) infinite}
.pav[data-f=glitch] .gl{inset:0;border:calc(var(--rw)*.7) solid #00fff0;background:none;mix-blend-mode:screen;animation:pv-gl 1.7s steps(1) infinite}
.pav[data-f=glitch] .p1{display:block;inset:0;border-radius:50%;border:calc(var(--rw)*.7) solid #ff004c;mix-blend-mode:screen;z-index:2;animation:pv-gl2 1.7s steps(1) infinite}
@keyframes pv-gl{0%,100%{transform:translate(0,0);clip-path:inset(0)}10%{transform:translate(-3px,1px);clip-path:inset(0 0 55% 0)}12%{transform:translate(3px,-1px);clip-path:inset(45% 0 0 0)}14%,60%{transform:translate(0,0);clip-path:inset(0)}62%{transform:translate(4px,0);clip-path:inset(30% 0 30% 0)}66%{transform:translate(0,0);clip-path:inset(0)}}
@keyframes pv-gl2{0%,100%{transform:translate(0,0)}11%{transform:translate(3px,-1px)}13%,61%{transform:translate(0,0)}63%{transform:translate(-4px,1px)}67%{transform:translate(0,0)}}
/* Ozean */
.pav[data-f=ocean] .rg{background:conic-gradient(#00b4ff,#0a3d91,#38e8ff,#0a3d91,#00b4ff);animation:pv-spin 5s linear infinite}
.pav[data-f=ocean] .gl{background:radial-gradient(circle,#00b4ff00 55%,#00b4ff77 72%,#00b4ff00 82%);animation:pv-pulse 3.2s ease-in-out infinite}
.pav[data-f=ocean] .p1,.pav[data-f=ocean] .p2,.pav[data-f=ocean] .p3{display:block;width:9%;height:9%;bottom:-4%;z-index:4;border-radius:50%;border:1px solid #d8f6ff;background:#ffffff33;animation:pv-bub 3.4s ease-in infinite;opacity:0}
.pav[data-f=ocean] .p1{left:22%}.pav[data-f=ocean] .p2{left:58%;animation-delay:-1.2s;width:7%;height:7%}.pav[data-f=ocean] .p3{left:78%;animation-delay:-2.3s}
@keyframes pv-bub{0%{opacity:0;transform:translateY(0) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translateY(calc(var(--s)*-1.05)) scale(1.1)}}
/* Regenbogen */
.pav[data-f=rainbow] .rg{background:conic-gradient(#ff3d3d,#ff9d00,#ffe600,#35e85a,#18d6ff,#4d6bff,#c13dff,#ff3d3d);animation:pv-spin 2.4s linear infinite}
.pav[data-f=rainbow] .gl{background:conic-gradient(#ff3d3d,#ff9d00,#ffe600,#35e85a,#18d6ff,#4d6bff,#c13dff,#ff3d3d);filter:blur(calc(var(--s)*.14));opacity:.5;animation:pv-spin 3s linear infinite reverse}
/* Frost */
.pav[data-f=frost] .rg{background:conic-gradient(#fff,#9fe3ff,#4ab8ff,#e8fbff,#fff);animation:pv-spin 6s linear infinite}
.pav[data-f=frost] .gl{background:radial-gradient(circle,#9fe3ff00 55%,#bfefff88 72%,#bfefff00 82%);animation:pv-pulse 3.4s ease-in-out infinite}
.pav[data-f=frost] .p1,.pav[data-f=frost] .p2,.pav[data-f=frost] .p3{display:block;width:12%;height:12%;z-index:4;background:radial-gradient(circle,#fff 0 24%,#fff0 28%),linear-gradient(90deg,#fff0 44%,#fff 50%,#fff0 56%),linear-gradient(0deg,#fff0 44%,#fff 50%,#fff0 56%),linear-gradient(45deg,#fff0 46%,#fff 50%,#fff0 54%),linear-gradient(-45deg,#fff0 46%,#fff 50%,#fff0 54%);animation:pv-tw 3s ease-in-out infinite}
.pav[data-f=frost] .p1{left:4%;top:16%}.pav[data-f=frost] .p2{right:2%;top:46%;animation-delay:-1s}.pav[data-f=frost] .p3{left:34%;bottom:-3%;animation-delay:-2s}
/* Nikolaus-Rahmen (Geschenk vom Nikolaus-Stiefel): Zuckerstange, blinkende Lichter, Zipfelmuetze */
.pav[data-f=nikolaus]{margin-top:calc(var(--s)*.14)}
.pav[data-f=nikolaus] .rg{background:repeating-conic-gradient(#d4142f 0 12deg,#fff 12deg 24deg);animation:pv-spin 7s linear infinite}
.pav[data-f=nikolaus] .gl{background:radial-gradient(circle,#c8102e00 52%,#ffd23f88 70%,#0f5c3a00 82%);animation:pv-pulse 2.6s ease-in-out infinite}
.pav[data-f=nikolaus] .p1,.pav[data-f=nikolaus] .p2,.pav[data-f=nikolaus] .p3,.pav[data-f=nikolaus] .p4{display:block;width:11%;height:11%;border-radius:50%;z-index:4;animation:pv-nl 1.8s ease-in-out infinite}
.pav[data-f=nikolaus] .p1{left:6%;top:14%;background:#ffd23f;box-shadow:0 0 8px #ffd23f}
.pav[data-f=nikolaus] .p2{right:3%;top:30%;background:#3ddc84;box-shadow:0 0 8px #3ddc84;animation-delay:-.45s}
.pav[data-f=nikolaus] .p3{right:12%;bottom:6%;background:#ff4d6d;box-shadow:0 0 8px #ff4d6d;animation-delay:-.9s}
.pav[data-f=nikolaus] .p4{left:12%;bottom:8%;background:#5cc0ff;box-shadow:0 0 8px #5cc0ff;animation-delay:-1.35s}
.pav[data-f=nikolaus]::after{content:"";position:absolute;z-index:6;width:46%;height:40%;left:50%;top:-17%;transform:translateX(-18%) rotate(14deg);background:radial-gradient(circle at 88% 82%,#fff 0 11%,#fff0 12%),linear-gradient(160deg,#e3112f,#a80c22);clip-path:polygon(0 100%,18% 20%,60% 0,100% 55%,100% 100%);filter:drop-shadow(0 2px 3px #0008)}
.pav[data-f=wichtel]{margin-top:calc(var(--s)*.14)}
.pav[data-f=wichtel] .rg{background:conic-gradient(#ffd23f,#fff3b0,#d7263d,#ffd23f,#12b981,#fff3b0,#ffd23f);animation:pv-spin 5s linear infinite}
.pav[data-f=wichtel] .gl{background:radial-gradient(circle,#ffd23f00 50%,#ffd23faa 68%,#d7263d00 84%);animation:pv-pulse 2.2s ease-in-out infinite}
.pav[data-f=wichtel] .p1,.pav[data-f=wichtel] .p2,.pav[data-f=wichtel] .p3,.pav[data-f=wichtel] .p4{display:block;width:13%;height:13%;background:#fff3b0;z-index:4;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);filter:drop-shadow(0 0 4px #ffd23f);animation:pv-nl 1.6s ease-in-out infinite}
.pav[data-f=wichtel] .p1{left:4%;top:16%}.pav[data-f=wichtel] .p2{right:2%;top:34%;animation-delay:-.4s}.pav[data-f=wichtel] .p3{right:10%;bottom:4%;animation-delay:-.8s}.pav[data-f=wichtel] .p4{left:10%;bottom:6%;animation-delay:-1.2s}
.pav[data-f=wichtel]::after{content:"";position:absolute;z-index:6;width:58%;height:36%;left:21%;top:-20%;background:radial-gradient(circle at 50% 62%,#ffd23f 0 15%,#ffd23f00 16%),linear-gradient(90deg,#d7263d 0 46%,#ffd23f 46% 54%,#d7263d 54%);clip-path:polygon(0 6%,42% 56%,50% 44%,58% 56%,100% 6%,100% 94%,58% 70%,50% 100%,42% 70%,0 94%);filter:drop-shadow(0 2px 3px #0008)}
@keyframes pv-nl{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
.pthm{display:flex;gap:8px;margin:2px 0 4px}.pthm button{flex:1;padding:10px 12px;border-radius:12px;border:2px solid #ffffff22;background:#ffffff0d;color:#fff;font-weight:800;cursor:pointer}.pthm button.on{border-color:var(--accent);background:#ffffff1c;box-shadow:0 0 0 2px var(--accent) inset}
@media (prefers-reduced-motion:reduce){.pav *{animation:none!important}}
/* Namen und Abzeichen */
.pn{font-weight:800}.nc-gold{color:#ffd23f;text-shadow:0 0 12px #ffd23f66}.nc-mint{color:#00e5a8}.nc-rose{color:#ff7eb3}.nc-sky{color:#5cc0ff}.nc-violet{color:#b48cff}
.nc-fire,.nc-ice{background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pv-txt 3s linear infinite}
.nc-fire{background-image:linear-gradient(90deg,#ffec6a,#ff7a00,#e11d00,#ffec6a)}.nc-ice{background-image:linear-gradient(90deg,#fff,#7fd8ff,#fff)}
@keyframes pv-txt{to{background-position:-200% 0}}
.pcrown{display:inline-grid;place-items:center;width:1.15em;height:1.15em;margin-left:5px;vertical-align:-.16em;color:#ffd23f;filter:drop-shadow(0 0 5px #00e5a888)}.pcrown svg{width:100%;height:100%}.pcrown.pbas{filter:drop-shadow(0 0 5px #6f8dffaa)}
/* Entwickler-Rang */
.pav[data-f=dev] .rg{background:conic-gradient(#00ff9d,#00c8ff,#7a5cff,#00ff9d,#0a3a2a,#00ff9d);animation:pv-spin 3.2s linear infinite}
.pav[data-f=dev] .gl{background:radial-gradient(circle,#00ff9d00 52%,#00ff9d66 70%,#00c8ff00 82%);animation:pv-pulse 2s ease-in-out infinite}
.pav[data-f=dev] .p1,.pav[data-f=dev] .p2,.pav[data-f=dev] .p3,.pav[data-f=dev] .p4{display:block;inset:-9%;z-index:5;animation:pv-orb 6s linear infinite}
.pav[data-f=dev] .p2{animation-duration:8s;animation-direction:reverse}.pav[data-f=dev] .p3{animation-duration:10s;animation-delay:-3s}.pav[data-f=dev] .p4{animation-duration:7s;animation-delay:-2s;animation-direction:reverse}
.pav[data-f=dev] .p1::before,.pav[data-f=dev] .p2::before,.pav[data-f=dev] .p3::before,.pav[data-f=dev] .p4::before{position:absolute;left:50%;top:-3%;transform:translateX(-50%);font:800 calc(var(--s)*.2)/1 ui-monospace,Menlo,Consolas,monospace;color:#7dffc4;text-shadow:0 0 6px #00ff9d,0 0 12px #00c8ff}
.pav[data-f=dev] .p1::before{content:"<"}.pav[data-f=dev] .p2::before{content:"/"}.pav[data-f=dev] .p3::before{content:">"}.pav[data-f=dev] .p4::before{content:"{}";letter-spacing:-.1em}
@keyframes pv-orb{to{transform:rotate(360deg)}}
.pav .pim.cl{background:none;box-shadow:none;border-radius:0;overflow:visible}.pav:not([data-f]) .pim.cl{width:100%;height:100%}.pav .pim.cl svg{width:100%;height:100%;filter:none}.pav:has(.pim.cl):not([data-f]) .rg{display:none}
.pav .pim.dv{background:radial-gradient(circle at 30% 20%,#0f5a3c,#021a12 70%);color:#7dffc4;position:relative;overflow:hidden}
.pav .pim.dv::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#00ff9d14 0 2px,#0000 2px 4px);animation:pv-scan 3s linear infinite}
.pav .pim.dv svg{filter:drop-shadow(0 0 5px #00ff9d);position:relative;z-index:1}
@keyframes pv-scan{to{background-position:0 16px}}
.nc-dev{background:linear-gradient(90deg,#00ff9d,#00c8ff,#a78bfa,#00ff9d);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pv-txt 3.5s linear infinite;filter:drop-shadow(0 0 8px #00ff9d55)}
.pver{display:inline-block;width:.95em;height:.95em;margin-left:.3em;vertical-align:-.1em;line-height:0}.pver svg{display:block;width:100%;height:100%;overflow:visible}
.ptitle.dv{color:#7dffc4;border-color:#00ff9d88;background:linear-gradient(90deg,#00ff9d22,#00c8ff22);text-shadow:0 0 8px #00ff9d77}
.ptitle{display:inline-block;margin-left:6px;padding:2px 9px;border-radius:999px;background:#ffffff1c;border:1px solid #ffffff2a;font-size:.72em;font-weight:700;color:var(--muted);vertical-align:.1em}
/* Profilfenster */
.pmodal .box{position:relative;width:min(460px,100%);max-height:92vh;overflow:auto;padding:0;border-radius:24px;overflow-x:hidden}
.pbn{position:relative;height:110px;background:linear-gradient(120deg,var(--b1,#2a3a8a),var(--b2,#0f8f78));background-size:200% 200%;animation:pv-bn 8s ease-in-out infinite}
@keyframes pv-bn{0%,100%{background-position:0 50%}50%{background-position:100% 50%}}
.pbn::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 20% 120%,#ffffff30,#fff0 50%),radial-gradient(circle at 90% -20%,#ffffff22,#fff0 45%)}
.pbn.dv{background:radial-gradient(circle at 18% 130%,#00ff9d55,#0000 55%),radial-gradient(circle at 92% -30%,#00b8ff44,#0000 50%),linear-gradient(135deg,#031512,#06222b);animation:none;overflow:hidden}
.pbn.dv::before{content:"</>  { }  const dev = true;  =>  [ ]  </>  { }  git push  //  </>  { }  =>  [ ]  const dev = true;";position:absolute;left:-10px;right:-10px;top:8px;font:700 13px/22px ui-monospace,Menlo,Consolas,monospace;color:#00ff9d33;letter-spacing:3px;word-spacing:6px;white-space:normal;overflow:hidden;height:100px;text-shadow:0 0 8px #00ff9d55}
.pbn.dv::after{background:repeating-linear-gradient(0deg,#00ff9d12 0 2px,#0000 2px 4px),linear-gradient(0deg,#0b1b4a00 40%,#00ff9d12);animation:pv-scan 3s linear infinite}
.pbd{padding:0 22px 22px;margin-top:-46px;position:relative}
.pbd .pav{box-shadow:0 8px 24px #0009;border-radius:50%;background:var(--panel)}
.pbd h3{font-size:24px;margin:10px 0 2px;color:var(--text)}
.pbd .psub{color:var(--muted);font-size:14px;margin-bottom:12px}
.pbio{margin:8px 0 14px;padding:12px 14px;border-radius:14px;background:#ffffff0d;border:1px solid #ffffff14;line-height:1.45;color:#dfe5ff;word-break:break-word;min-height:20px}
.pbio.none{color:var(--muted);font-style:italic}
.pst{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:14px}
.pst div{padding:12px;border-radius:14px;background:#ffffff0d;border:1px solid #ffffff14}
.pst b{display:block;font-size:20px;color:var(--accent2)}.pst small{color:var(--muted);font-size:12px}
.ptop{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.ptop span{padding:6px 12px;border-radius:999px;background:#ffffff14;font-size:13px;font-weight:700}
.pbd .acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:6px}
.pclose{position:absolute;right:12px;top:12px;z-index:5;width:34px;height:34px;border-radius:50%;border:0;background:#0008;color:#fff;font-size:16px;cursor:pointer}
/* Bearbeiten */
.pedit{padding:20px 22px 22px}.pedit h3{margin-bottom:14px}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:8px;margin:6px 0 14px}
.pgrid button{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:14px;border:2px solid transparent;background:#ffffff0d;color:var(--text);font-size:22px;cursor:pointer}
.pgrid button.on{border-color:var(--accent);background:#00e5a822}
.pgrid.fr{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}.pgrid.fr button{aspect-ratio:auto;padding:12px 4px 8px;gap:6px;font-size:12px;font-weight:700}
.pgrid .lock{position:absolute;right:4px;top:4px;font-size:12px}
.pgrid button.lk{opacity:.72}
.plab{display:block;margin:10px 0 2px;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pedit textarea{width:100%;min-height:74px;resize:vertical;padding:10px 12px;border-radius:12px;border:1px solid #ffffff22;background:var(--bg);color:var(--text);font:15px "Segoe UI",system-ui,sans-serif}
.pedit select{width:100%;padding:10px 12px;border-radius:12px;border:1px solid #ffffff22;background:var(--bg);color:var(--text);font:15px "Segoe UI",system-ui,sans-serif}
.pcnt{text-align:right;font-size:12px;color:var(--muted)}
.pnc{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}.pnc button{padding:7px 12px;border-radius:999px;border:2px solid transparent;background:#ffffff0d;color:var(--text);font:800 13px "Segoe UI",system-ui,sans-serif;cursor:pointer}.pnc button.on{border-color:var(--accent)}.pnc button.lk{opacity:.6}
/* Bestenliste */
.board{max-width:760px}
.btabs{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.btabs button{padding:10px 18px;border-radius:999px;border:0;background:var(--panel);color:var(--muted);font:800 15px "Segoe UI",system-ui,sans-serif;cursor:pointer}
.btabs button.on{background:linear-gradient(90deg,var(--accent),#2fe0c0);color:#04201a}
.bme{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:18px;margin-bottom:14px;background:linear-gradient(90deg,#00e5a822,#ffd23f1c);border:1px solid #ffffff1c}
.bme b{color:var(--accent2)}.btabs button{display:inline-flex;align-items:center;gap:7px}
.bnote{padding:14px 16px;border-radius:16px;background:#3a2e08;border:1px solid #ffd23f55;color:#ffe9a0;margin-bottom:14px;line-height:1.45}
.brows{display:flex;flex-direction:column;gap:8px}
.brow{display:flex;align-items:center;gap:14px;padding:10px 16px;border-radius:18px;background:var(--panel);border:2px solid transparent;color:var(--text);text-align:left;font:inherit;cursor:pointer;transition:transform .15s,border-color .15s;width:100%}
.brow:hover,.brow:focus-visible{transform:translateX(4px);border-color:var(--accent);outline:none}
.brow.me{background:linear-gradient(90deg,#00e5a826,var(--panel))}
.brow .rk{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;text-align:center;font-weight:800;font-size:16px;color:var(--muted)}
.brow .rk.m1{background:linear-gradient(135deg,#fff1b0,#ffb300);color:#4a3200}.brow .rk.m2{background:linear-gradient(135deg,#f4f7ff,#9aa6c4);color:#26304a}.brow .rk.m3{background:linear-gradient(135deg,#ffd0a0,#b5651d);color:#3c1f07}
.brow .nm{flex:1;min-width:0;line-height:1.25}.brow .nm span.pn{display:inline-block;max-width:calc(100% - 1.9em);vertical-align:bottom;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brow .nm .ptitle{display:table}
.brow .vl{flex:none;font-weight:800;color:var(--accent2);font-size:17px}
.bempty{padding:30px 0;color:var(--muted);font-size:17px}
@media (max-width:560px){.brow{gap:10px;padding:9px 12px}.pbd{padding:0 16px 18px}}`;
  (function () { const st = document.createElement("style"); st.id = "moki-social-css"; st.textContent = CSS; document.head.appendChild(st); })();

  // ---------- Bausteine ----------
  // Premium Basic: eigener blauer Kristall statt des Edelsteins
  const BASICB = '<span class="pcrown pbas" data-tip="basic" role="img" aria-label="Premium Basic"><svg viewBox="0 0 64 64"><polygon points="32,4 41,22 23,22" fill="#eaf2ff"/><polygon points="32,4 23,22 13,22" fill="#b4d0ff"/><polygon points="32,4 51,22 41,22" fill="#86abff"/><polygon points="13,22 23,22 32,60" fill="#7c9dff"/><polygon points="23,22 41,22 32,60" fill="#5b78f2"/><polygon points="41,22 51,22 32,60" fill="#6f55dd"/><polygon points="32,4 51,22 32,60 13,22" fill="none" stroke="#e6ecff" stroke-width="4" stroke-linejoin="round"/></svg></span>';
  const CROWN = '<span class="pcrown" data-tip="prem" role="img" aria-label="Premium"><svg viewBox="0 0 64 64"><polygon points="18,14 46,14 38,26 26,26" fill="#d9fff4"/><polygon points="18,14 26,26 4,26" fill="#7dffd9"/><polygon points="46,14 60,26 38,26" fill="#00d9a0"/><polygon points="4,26 26,26 32,58" fill="#00c493"/><polygon points="26,26 38,26 32,58" fill="#009a78"/><polygon points="38,26 60,26 32,58" fill="#00ad87"/><polygon points="18,14 46,14 60,26 32,58 4,26" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linejoin="round"/></svg></span>';
  const hue = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
  function avatar(o, size) {
    o = o || {}; const nm = String(o.name || "?"), h = hue(nm), f = o.frame || "";
    const ph = /^p:([a-f0-9]{32})$/.exec(o.avatar || ""), ai = /^i:(\w+)$/.exec(o.avatar || ""), dv = !!ai && ai[1] === "dev", cl = !!ai && ai[1] === "claude", inner = cl ? CLSVG : ph ? `<img class="pph" src="${(window.MOKI_CFG || {}).sbUrl}/storage/v1/object/public/moki-photos/${ph[1]}.jpg" alt="" draggable="false" onerror="this.remove()">` + esc(nm.trim().charAt(0).toUpperCase() || "?") : dv ? ico("code", Math.round((size || 64) * .5)) : ai && IC[ai[1]] ? ico(ai[1], Math.round((size || 64) * .5)) : esc(nm.trim().charAt(0).toUpperCase() || "?");
    const sf = window.MOKI_SHOPF && o.wear && MOKI_SHOPF[o.wear.frame]; if (sf) return `<span class="pav sf" style="--s:${size || 64}px"><b class="pim${dv ? " dv" : cl ? " cl" : ""}" style="--c1:hsl(${h} 62% 46%);--c2:hsl(${(h + 50) % 360} 70% 36%)">${inner}</b>${sf}</span>`;   // Rahmen aus dem Moki Shop
    return `<span class="pav" ${f ? `data-f="${esc(f)}"` : ""} style="--s:${size || 64}px"><i class="gl"></i><i class="rg"></i><i class="p1"></i><i class="p2"></i><i class="p3"></i><i class="p4"></i><b class="pim${dv ? " dv" : cl ? " cl" : ""}" style="--c1:hsl(${h} 62% 46%);--c2:hsl(${(h + 50) % 360} 70% 36%)">${inner}</b></span>`;
  }
  const DEVB = '<span class="pver" data-tip="ver" role="img" aria-label="Verifiziert"><svg viewBox="0 0 24 24"><path d="M12.0 1.0L14.8 3.3L18.5 3.1L19.4 6.6L22.5 8.6L21.2 12.0L22.5 15.4L19.4 17.4L18.5 20.9L14.8 20.7L12.0 23.0L9.2 20.7L5.5 20.9L4.6 17.4L1.5 15.4L2.8 12.0L1.5 8.6L4.6 6.6L5.5 3.1L9.2 3.3z" fill="#2f9bff" stroke="#2f9bff" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.3 12.4l3.2 3.2 6.2-6.6" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';   // Dev-Konten tragen den Verifiziert-Haken
  const CLP = "M27.5 3L24.4 7.2L25.5 12.4L33.5 25.7L39.2 37.1L16.8 20.7L11.9 20.8L10.1 23L10.3 26.7L12.4 29.2L38.9 47.2L39.8 48.5L6.2 46.3L5.6 46.9L5.6 51.5L12.8 52.6L39.1 53.4L39.9 54.5L13.9 70.4L12.7 71.9L12.9 74.9L14.9 76.2L19.1 75.6L43.4 60L24.9 84.3L23.7 86.5L24.1 89L26.4 90.1L29.1 88.4L34.8 82.2L49.2 63.2L47.7 74L43.9 91.9L45 95.3L47.8 97L50.4 95.8L51.6 93.7L54.6 66.1L69.9 89.1L72.3 89.8L74.7 89.3L75.7 87.9L75.2 83.3L65.2 68.3L64.9 66.7L84.1 81.9L85.6 82.2L86.5 81.4L86.7 78.9L65 57.8L68.7 58.1L91.3 63.7L94.4 62.1L94.3 56.6L91.7 54.8L66.1 53.1L67.4 52.2L94.3 46.1L94.4 40.8L93.5 39.8L68.4 44.4L67.7 43.9L71.8 36.9L83.1 22.2L84.2 17L81.2 13.1L76.9 13.5L71.6 18.6L57.5 35.7L61.7 7.5L59.6 4.7L56.8 4.5L54.8 6L53.5 9.1L51.1 34.9L50.3 38.1L34.5 4.5L32.6 3z", CLSVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${CLP}" fill="#d97757" stroke="#d97757" stroke-width="1.5" stroke-linejoin="round"/></svg>`;   // Logo fuer das offizielle Claude-Konto
  const CLB = `<span class="pver pcl" data-tip="claude" role="img" aria-label="Claude">${CLSVG}</span>`;
  const MODB = '<span class="pver" data-tip="mod" role="img" aria-label="Moderator"><svg viewBox="0 0 72 72"><rect width="72" height="72" rx="8" fill="#00ad03"/><path transform="rotate(45 36 36)" d="M36 14.4C38.4 14.4 40 16 40 18.4L40 21.4C40.6 24 43.4 25.3 46.4 24C48.6 23 49.4 21.2 52.4 21.2L56.7 21.2C58.63 21.2 60.2 22.77 60.2 24.7L60.2 41.5C60.2 43.42 58.63 45 56.7 45L52.4 45C49.4 45 48.8 43.2 46.4 42.2C43.4 41 40.6 42.2 40 45L40 69.8C40 72.2 38.4 73.8 36 73.8C33.6 73.8 32 72.2 32 69.8L32 45C31.4 42.2 28.6 41 25.6 42.2C23.2 43.2 22.6 45 19.6 45L15.3 45C13.38 45 11.8 43.42 11.8 41.5L11.8 24.7C11.8 22.77 13.38 21.2 15.3 21.2L19.6 21.2C22.6 21.2 23.4 23 25.6 24C28.6 25.3 31.4 24 32 21.4L32 18.4C32 16 33.6 14.4 36 14.4Z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg></span>';
  const marks = o => `${o.dev ? DEVB : o.prem ? CROWN : o.basic ? BASICB : ""}${o.mod ? MODB : ""}${o.claude ? CLB : ""}`;   // Zeichen hinter dem Namen
  const nameHtml = o => `<span class="pn${o.ncol ? " nc-" + esc(o.ncol) : ""}">${esc(o.name)}</span>${marks(o)}`;
  const titleHtml = (t, st) => t ? `<span class="ptitle${TITLES.some(x => x.n === t && x.dev) ? " dv" : ""}"${st ? ` style="${st}"` : ""}>${esc(t)}</span>` : "";
  const fmtSecs = s => { s = Math.max(0, s | 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " Std " + m + " Min" : m ? m + " Min" : s + " Sek"; };
  const gameTitle = id => { try { const g = (window.games || games || []).find(x => x.id === id) || (window.MOKI_XMAS_GAMES || []).find(x => x.id === id) || (window.MOKI_PRIVATE_GAMES || []).find(x => x.id === id); return g ? g.title : id; } catch (e) { return id; } };
  function modal(html, cls) {
    const o = document.createElement("div"); o.className = "modal pmodal " + (cls || ""); o.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { o.remove(); removeEventListener("keydown", k); }; const k = e => { if (e.key === "Escape") close(); };
    o.addEventListener("click", e => { if (e.target === o || (e.target.dataset && e.target.dataset.a === "close")) close(); }); addEventListener("keydown", k);
    document.body.appendChild(o); o.close = close; return o;
  }
  const me = () => (A.p ? Object.assign({ name: A.name }, A.p) : null);
  function needLogin() { toast("Melde dich an, um Profile zu sehen."); A.auth("in"); }

  // ---------- Profil ansehen ----------
  async function openProfile(name) {
    if (window.MOKI_PROFILE_UI) return MOKI_PROFILE_UI.view(String(name));   // neues Design
    if (!A.name) return needLogin();
    const o = modal('<div class="pbn"></div><div class="pbd"><p class="psub" style="padding-top:60px">Lade Profil …</p></div>');
    let r; try { r = await A.call("moki_profile_get", { p_name: name }); } catch (e) { r = null; }
    if (!o.isConnected) return;
    if (!r || !r.ok) { o.querySelector(".pbd").innerHTML = `<p class="psub" style="padding-top:60px">${r && r.err === "none" ? "Dieses Konto gibt es nicht mehr." : "Das Profil konnte nicht geladen werden."}</p><div class="acts"><button class="btn" data-a="close">Schließen</button></div>`; return; }
    const bn = BANNER[r.frame] || BANNER.mint, since = new Date(r.since).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    const xm = XMAS();
    o.querySelector(".box").innerHTML = `<button class="pclose" data-a="close" aria-label="Schließen">✕</button><div class="pbn${r.dev ? " dv" : ""}" style="--b1:${bn[0]};--b2:${bn[1]}"></div>
      <div class="pbd">${avatar(r, 96)}<h3>${nameHtml({ name: r.name, ncol: r.ncol, prem: r.prem, basic: r.basic, dev: r.dev })}${titleHtml(r.title)}</h3>
      <div class="psub">Dabei seit ${esc(since)}${r.dev ? " · Moki Entwickler" : r.prem ? " · Moki Premium" : r.basic ? " · Premium Basic" : ""}</div>
      <div class="pbio${r.bio ? "" : " none"}">${r.bio ? esc(r.bio) : "Noch keine Beschreibung."}</div>
      <div class="pst"><div><b>${esc(fmtSecs(r.secs))}</b><small>Spielzeit</small></div><div><b>#${r.rank_time}</b><small>Platz Spielzeit</small></div>${xm ? `<div><b>${r.flakes}</b><small>Glücksflocken</small></div><div><b>${r.stars}</b><small>Quiz-Sterne</small></div>` : ""}</div>
      ${(r.top || []).length ? `<small style="color:var(--muted)">Lieblingsspiele</small><div class="ptop">${r.top.map(t => `<span>${esc(gameTitle(t.g))}</span>`).join("")}</div>` : ""}
      <div class="acts">${r.me ? '<button class="btn" data-a="menu">Konto & Speicher</button><button class="btn go" data-a="edit">Profil bearbeiten</button>' : ""}${r.me && !A.prem ? '<button class="btn" data-a="prem">Premium</button>' : ""}<button class="btn" data-a="close">Schließen</button></div></div>`;
    o.addEventListener("click", e => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === "edit") { o.close(); edit(); } else if (a === "menu") { o.close(); A.menu(); } else if (a === "prem") { o.close(); if (window.MOKI_PREMIUM) MOKI_PREMIUM.open(); }
    });
  }

  // ---------- Profil bearbeiten ----------
  function edit(opts) {
    if (window.MOKI_PROFILE_UI) return MOKI_PROFILE_UI.edit(opts);
    const p = me(); if (!p) return A.auth("in");
    const st = { avatar: p.avatar, frame: p.frame, title: p.title, ncol: p.ncol }, prem = A.vip, dev = A.dev;
    if (opts && typeof opts.frame === "string" && (opts.frame !== "nikolaus" || A.nik) && (opts.frame !== "wichtel" || A.wicht)) st.frame = opts.frame;   // z. B. vom Nikolaus-Geschenk: Rahmen vorausgewaehlt
    const o = modal("", "pedit-m"); const box = o.querySelector(".box");
    const draw = () => {
      box.innerHTML = `<div class="pedit"><h3>Profil bearbeiten</h3>
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:6px">${avatar({ name: p.name, avatar: st.avatar, frame: st.frame }, 84)}<div><div style="font-size:20px">${nameHtml({ name: p.name, ncol: st.ncol, prem: A.prem, basic: A.basic, dev })}</div>${titleHtml(st.title, "margin:4px 0 0")}</div></div>
        <span class="plab">Avatar</span><div class="pgrid" data-g="avatar"><button type="button" data-v="" class="${st.avatar === "" ? "on" : ""}" title="Buchstabe">${esc(p.name.charAt(0).toUpperCase())}</button>${dev ? `<button type="button" data-v="i:dev" title="Entwickler" class="${st.avatar === "i:dev" ? "on" : ""}">${avatar({ name: p.name, avatar: "i:dev" }, 34)}</button>` : ""}${AVATARS.map(e => `<button type="button" data-v="i:${e}" title="${e}" class="${st.avatar === "i:" + e ? "on" : ""}">${ico(e, 24)}</button>`).join("")}</div>
        <span class="plab">Rahmen ${prem ? "" : '<span style="text-transform:none;letter-spacing:0;font-weight:600">· animierte Rahmen gibt es mit Premium</span>'}</span><div class="pgrid fr" data-g="frame">${FRAMES.filter(f => (!f.dev || dev) && (!f.nik || A.nik) && (!f.wicht || A.wicht)).map(f => `<button type="button" data-v="${f.id}" class="${st.frame === f.id ? "on" : ""}${!f.free && !f.nik && !f.wicht && !prem ? " lk" : ""}">${avatar({ name: p.name, avatar: st.avatar, frame: f.id }, 46)}<span>${esc(f.n)}</span>${!f.free && !f.nik && !f.wicht && !prem ? `<i class="lock">${ico("lock", 13)}</i>` : ""}</button>`).join("")}</div>${A.nik && window.MOKI_NIK ? `<span class="plab">Moki-Design</span><div class="pthm" data-g="theme"><button type="button" data-th="" class="${MOKI_NIK.theme() ? "" : "on"}">Standard</button><button type="button" data-th="nik" class="${MOKI_NIK.theme() ? "on" : ""}">Nikolaus</button></div>` : ""}
        <span class="plab">Titel</span><select data-g="title">${TITLES.filter(t => !t.dev || dev).map(t => `<option value="${esc(t.n)}"${st.title === t.n ? " selected" : ""}${!t.free && !prem ? " disabled" : ""}>${t.n ? esc(t.n) : "Kein Titel"}${!t.free && !prem ? " (Premium)" : ""}</option>`).join("")}</select>
        <span class="plab">Namensfarbe</span><div class="pnc" data-g="ncol">${NCOLS.filter(c => !c.dev || dev).map(c => `<button type="button" data-v="${c.id}" class="${st.ncol === c.id ? "on" : ""}${!c.free && !prem ? " lk" : ""}" style="color:${c.c}">${esc(c.n)}${!c.free && !prem ? " (Premium)" : ""}</button>`).join("")}</div>
        <span class="plab">Über mich</span><textarea id="pe-bio" maxlength="140" placeholder="Schreib etwas über dich …">${esc(p.bio)}</textarea><div class="pcnt"><span id="pe-n">0</span> / 140</div>
        <div class="tf-err" id="pe-e" role="alert"></div>
        <div class="acts"><button class="btn" data-a="close">Abbrechen</button><button class="btn go" id="pe-save">Speichern</button></div></div>`;
      const bio = box.querySelector("#pe-bio"), cnt = () => { box.querySelector("#pe-n").textContent = bio.value.length; }; bio.oninput = cnt; cnt();
      ["keydown", "keyup", "keypress"].forEach(t => bio.addEventListener(t, e => e.stopPropagation()));
      box.querySelector("select").onchange = e => { st.title = e.target.value; draw(); };
    };
    let bioKeep = p.bio;
    draw();
    if (opts && opts.frame) setTimeout(() => { const on = box.querySelector(".pgrid.fr .on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "center" }); }, 60);
    box.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      const g = b.parentElement && b.parentElement.dataset.g;
      if (g === "theme" && window.MOKI_NIK) { bioKeep = box.querySelector("#pe-bio").value; MOKI_NIK.setTheme(b.dataset.th); draw(); box.querySelector("#pe-bio").value = bioKeep; box.querySelector("#pe-n").textContent = bioKeep.length; return; }
      if (g && (g === "avatar" || g === "frame" || g === "ncol")) {
        const v = b.dataset.v, locked = b.classList.contains("lk");
        if (locked) { o.close(); if (window.MOKI_PREMIUM) MOKI_PREMIUM.open(); return; }
        bioKeep = box.querySelector("#pe-bio").value; st[g] = v; draw(); box.querySelector("#pe-bio").value = bioKeep; box.querySelector("#pe-n").textContent = bioKeep.length; return;
      }
      if (b.id === "pe-save") {
        b.disabled = true; b.textContent = "Speichere …";
        try {
          const r = await A.call("moki_profile_set", { p_bio: box.querySelector("#pe-bio").value, p_avatar: st.avatar, p_frame: st.frame, p_title: st.title, p_ncol: st.ncol });
          if (r.ok) { await A.refresh(); o.close(); toast("Profil gespeichert."); return; }
          box.querySelector("#pe-e").textContent = r.err === "prem" ? "Dieses Aussehen gibt es nur mit Premium." : r.err === "bio" ? "Die Beschreibung ist zu lang." : r.err === "session" ? "Bitte melde dich neu an." : "Das hat nicht geklappt.";
        } catch (er) { box.querySelector("#pe-e").textContent = "Keine Verbindung."; }
        b.disabled = false; b.textContent = "Speichern";
      }
    });
  }

  // ---------- Bestenlisten ----------
  const KINDS = [{ k: "time", n: "Spielzeit", ic: "clock" }, { k: "flakes", n: "Glücksflocken", ic: "flake", xmas: 1 }, { k: "stars", n: "Quiz-Sterne", ic: "star", xmas: 1 }].concat(window.MOKI_BOARD_EXTRA || []);
  const cache = {}; let kind = "time", loading = false;
  const valTxt = (k, v) => { const x = KINDS.find(y => y.k === k); if (x && x.txt) return x.txt(v); return k === "time" ? fmtSecs(v) : String(v); };
  async function load(k, force) {
    const c = cache[k]; if (c && !force && Date.now() - c.t < 45000) return c.d;
    let r; try { const x = KINDS.find(y => y.k === k); r = x && x.fn ? await A.callAnon(x.fn, { p_token: A.token || null }) : await A.callAnon("moki_board", { p_token: A.token || null, p_kind: k }); } catch (e) { r = null; }
    if (r && r.ok) cache[k] = { t: Date.now(), d: r }; return r && r.ok ? r : (c ? c.d : null);
  }
  function boardView() {
    const kinds = KINDS.filter(x => !x.xmas || XMAS()); if (!kinds.some(x => x.k === kind)) kind = "time";
    const app = document.getElementById("app"); if (!app) return; if (!app.querySelector(".board")) { try { scrollTo({ top: 0 }); } catch (e) {} }
    const paint = d => {
      if (!document.getElementById("app") || document.getElementById("app") !== app) return;
      const k = KINDS.find(x => x.k === kind), rows = d ? d.rows : null, meR = d && d.me;
      app.innerHTML = `<section class="board"><h2>${icon("trophy")}Bestenliste</h2><p class="sub">${k.sub || "Wer spielt am meisten?"} Nur angemeldete Konten tauchen hier auf. Tippe auf einen Eintrag, um das Profil zu sehen.</p>
        <div class="btabs" role="tablist">${kinds.map(x => `<button type="button" role="tab" data-k="${x.k}" class="${x.k === kind ? "on" : ""}">${ico(x.ic, 16)} ${x.n}</button>`).join("")}</div>
        ${A.name ? (meR && meR.v > 0 ? `<div class="bme">${avatar(Object.assign({ name: A.name }, A.p), 44)}<div>Dein Platz: <b>#${meR.rank}</b> · ${esc(valTxt(kind, meR.v))}</div></div>` : `<div class="bme">${avatar(Object.assign({ name: A.name }, A.p), 44)}<div>${kind === "time" ? "Spiele ein bisschen, dann tauchst du hier auf." : "Du hast hier noch keinen Wert."}</div></div>`) : `<div class="bnote">Du bist nicht angemeldet. Nur Moki-Konten bekommen einen Platz in der Bestenliste. <button class="btn go" type="button" id="bl-in" style="margin-left:8px">Anmelden</button></div>`}
        <div class="brows">${rows === null ? '<p class="bempty">Die Bestenliste konnte gerade nicht geladen werden.</p>' : !rows.length ? '<p class="bempty">Noch niemand in dieser Liste. Sei der Erste!</p>' : rows.map((r, i) => `<button type="button" class="brow${A.name && r.name.toLowerCase() === A.name.toLowerCase() ? " me" : ""}" data-n="${esc(r.name)}"><span class="rk${i < 3 ? " m" + (i + 1) : ""}">${i + 1}</span>${avatar(r, 46)}<span class="nm">${nameHtml(r)}${titleHtml(window.MOKI_SHOPT ? MOKI_SHOPT(r) : r.title, "margin:3px 0 0")}</span><span class="vl">${esc(valTxt(kind, r.v))}</span></button>`).join("")}</div></section>`;
      app.querySelectorAll(".btabs button").forEach(b => b.onclick = () => { kind = b.dataset.k; boardView(); });
      app.querySelectorAll(".brow").forEach(b => b.onclick = () => openProfile(b.dataset.n));
      const bi = app.querySelector("#bl-in"); if (bi) bi.onclick = () => A.auth("in");
    };
    const c = cache[kind]; paint(c ? c.d : { rows: [], me: null, ok: true, loadingHint: 1 });
    if (!c) { const app0 = app.querySelector(".brows"); if (app0) app0.innerHTML = '<p class="bempty">Lade Bestenliste …</p>'; }
    load(kind, !!c).then(d => { if (document.getElementById("app") === app && (category === "__board")) paint(d); });
  }

  // ---------- Zusammenfassung ins Menue ----------
  CATLABEL.__board = "Bestenliste"; CATICON.__board = "trophy";
  window.MOKI_EXT_CATS = (window.MOKI_EXT_CATS || []).filter(c => c !== "__board").concat(["__board"]);
  (function () { const prev = window.MOKI_EXT_COUNT; window.MOKI_EXT_COUNT = c => c === "__board" ? "" : (prev ? prev(c) : null); })();
  window.MOKI_EXT_VIEW = Object.assign(window.MOKI_EXT_VIEW || {}, { __board: boardView });
  try { renderSide(); } catch (e) {}

  // ---------- Spielzeit zaehlen und melden ----------
  const secs = {}; let sent = 0, lastFlush = Date.now();
  const cur = () => { const m = /^#\/play\/([\w.-]+)/.exec(location.hash); return m && !(window.MOKI_NUR_ICH && MOKI_NUR_ICH(m[1])) ? m[1] : (document.getElementById("player") ? "andere" : ""); };
  setInterval(() => {
    if (!A.name || document.hidden || !document.getElementById("player")) return;
    const id = cur(); if (!id) return; secs[id] = (secs[id] || 0) + 1;
  }, 1000);
  const xmasVals = () => { if (!XMAS()) return [0, 0]; let f = 0, s = 0; try { f = +JSON.parse(localStorage.getItem("moki-advent-flakes")) || 0; } catch (e) {} try { const q = JSON.parse(localStorage.getItem("moki-advent-quiz")) || {}; s = Object.values(q).filter(v => v === 1).length; } catch (e) {} return [f, s]; };
  let lastX = "";
  async function flush(unload) {
    if (!A.name) return;
    const ks = Object.keys(secs), [f, s] = xmasVals(), xs = f + "," + s;
    if (!ks.length && xs === lastX) return;
    const games = {}; ks.forEach(k => { games[k] = secs[k]; });
    const body = { p_token: A.token, p_games: games, p_flakes: f, p_stars: s };
    ks.forEach(k => { delete secs[k]; });
    try {
      const C = window.MOKI_CFG || {};
      const r = await fetch(C.sbUrl + "/rest/v1/rpc/moki_stats_push", { method: "POST", keepalive: !!unload, headers: { "Content-Type": "application/json", apikey: C.sbKey, Authorization: "Bearer " + C.sbKey }, body: JSON.stringify(body) });
      if (!r.ok) throw 0; lastX = xs;
    } catch (e) { ks.forEach(k => { secs[k] = (secs[k] || 0) + games[k]; }); }
  }
  setInterval(() => flush(false), 60000);
  setTimeout(() => flush(false), 20000);
  addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(true); });

  window.MOKI_SOCIAL = { flush: () => flush(false), ico, IC, me: () => { if (A.name) openProfile(A.name); else A.auth("in"); }, profile: openProfile, edit, avatar, nameHtml, marks, fmtSecs, titleHtml, gameTitle, BANNER, AVATARS, FRAMES, TITLES, NCOLS, CLP, CROWN, PREMF, modal };
})();
