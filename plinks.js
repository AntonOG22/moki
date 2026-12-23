// Premium-Links: https://mokiorg.netlify.app/#/p/CODE. Einmal einloesbar, erzeugen kann sie nur das Admin-Panel (moki_admin_link_make).
// Hier: Karte im Chat (MOKI_LINK.split / card), Einloese-Fenster und Feier. Geprueft und gutgeschrieben wird nur auf dem Server (moki_link_redeem).
(function () {
  "use strict";
  const A = window.MOKI_ACC, S = window.MOKI_SOCIAL; if (!A || !S) return;
  const BASE = "https://mokiorg.netlify.app/#/p/", KEY = "moki-plink";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RX = () => /(?:https?:\/\/)?mokiorg\.netlify\.app\/#\/p\/([A-Za-z0-9]{16})(?![A-Za-z0-9])/g;
  const NAME = { basic: "Premium\u00a0Basic", premium: "Moki\u00a0Premium" };
  const UN = { day: ["Tag", "Tage"], week: ["Woche", "Wochen"], month: ["Monat", "Monate"], year: ["Jahr", "Jahre"] };
  const len2 = i => len(i) + " " + NAME[i.tier];
  const len = i => i.n + " " + UN[i.unit][i.n === 1 ? 0 : 1];
  const date = u => new Date(u).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const hour = u => date(u) + (new Date(u) - Date.now() < 2 * 864e5 ? ", " + new Date(u).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr" : "");
  const G = { basic: '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,4 41,22 23,22" fill="#eaf2ff"/><polygon points="32,4 23,22 13,22" fill="#b4d0ff"/><polygon points="32,4 51,22 41,22" fill="#86abff"/><polygon points="13,22 23,22 32,60" fill="#7c9dff"/><polygon points="23,22 41,22 32,60" fill="#5b78f2"/><polygon points="41,22 51,22 32,60" fill="#6f55dd"/><polygon points="32,4 51,22 32,60 13,22" fill="none" stroke="#e6ecff" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    premium: '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="18,12 46,12 38,25 26,25" fill="#eafff9"/><polygon points="18,12 26,25 4,25" fill="#7dffd9"/><polygon points="46,12 60,25 38,25" fill="#00d9a0"/><polygon points="4,25 26,25 32,58" fill="#00c493"/><polygon points="26,25 38,25 32,58" fill="#009a78"/><polygon points="38,25 60,25 32,58" fill="#00ad87"/><polygon points="18,12 46,12 60,25 32,58 4,25" fill="none" stroke="#ffd23f" stroke-width="2.6" stroke-linejoin="round"/></svg>' };
  const I = { ok: '<svg class="pl-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.500L19 7.5"/></svg>', no: '<svg class="pl-i no" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>', x: '<svg class="pl-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', copy: '<svg class="pl-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.500A2.5 2.5 0 0 1 7.5 4H15"/></svg>' };
  // ---------- Bilder: die Moki-Figur ist das "o" aus dem Logo. Premium: auf dem Raketen-Controller. Basic: am Kristall-Ballon ----------
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="plS1" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#083a5e"/><stop offset=".48" stop-color="#0b9c8c"/><stop offset=".8" stop-color="#7fdc8f"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
<linearGradient id="plS2" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#2b2a86"/><stop offset=".5" stop-color="#5f63e6"/><stop offset=".82" stop-color="#b18cf4"/><stop offset="1" stop-color="#ffc4dc"/></linearGradient>
<linearGradient id="plR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00e5a8"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
<linearGradient id="plP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a49d6"/><stop offset="1" stop-color="#2c2184"/></linearGradient>
<linearGradient id="plF" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6c9"/><stop offset=".35" stop-color="#ffc93f"/><stop offset="1" stop-color="#ff6a3d" stop-opacity="0"/></linearGradient>
<radialGradient id="plG"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs></svg>`;
  const cloud = (x, y, k, o) => `<path transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}" d="M0 30a14 14 0 0 1 3-27 20 20 0 0 1 37-5 16 16 0 0 1 27 7 12.5 12.5 0 0 1 3 25z"/>`;
  const line = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="1.6" stroke-linecap="round" d="M2 22h46M8 22a9 9 0 0 1 3-17 13 13 0 0 1 24-2 10 10 0 0 1 9 19"/>`;
  const stars = l => l.map(([x, y, r], n) => `<path class="tw" style="animation-delay:${-n * .7}s" transform="translate(${x} ${y}) scale(${r})" fill="#fff" d="M0-6C.700-1.5 1.5-.700 6 0 1.5.700.7 1.5 0 6-.700 1.5-1.5.700-6 0-1.5-.700-.700-1.5 0-6z"/>`).join("");
  const limb = d => `<path d="${d}" fill="none" stroke="#0f1547" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  const glove = (x, y) => `<circle cx="${x}" cy="${y}" r="5.8" fill="#fff"/>`;
  // Kopf: Ring wie im Logo, das Auge ist das Play-Zeichen und zwinkert ab und zu
  const head = `<circle r="25" fill="url(#plR)"/><path d="M-17-13a21.5 21.5 0 0 1 14-8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round"/><circle r="15.5" fill="#0f1547"/><path class="ey" d="M-4.5-7.5L8 0-4.5 7.5z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  const gem = `<polygon points="-14,-13 14,-13 7,-3 -7,-3" fill="#eafff9"/><polygon points="-14,-13 -7,-3 -24,-3" fill="#7dffd9"/><polygon points="14,-13 24,-3 7,-3" fill="#00d9a0"/><polygon points="-24,-3 -7,-3 0,22" fill="#00c493"/><polygon points="-7,-3 7,-3 0,22" fill="#009a78"/><polygon points="7,-3 24,-3 0,22" fill="#00ad87"/><polygon points="-14,-13 14,-13 24,-3 0,22 -24,-3" fill="none" stroke="#ffd23f" stroke-width="2.8" stroke-linejoin="round"/>`;
  const SC = {
    premium: `<svg class="sc" viewBox="0 0 292 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="292" height="170" fill="url(#plS1)"/><circle cx="222" cy="118" r="74" fill="url(#plG)" opacity=".55"/><circle cx="222" cy="122" r="30" fill="#fff3c4" opacity=".9"/>${stars([[34, 30, 1], [78, 16, .6], [252, 26, .9], [274, 66, .55], [118, 34, .5], [20, 78, .6]])}<g class="dr2">${line(28, 42, .8)}${line(214, 40, 1)}</g><g class="dr">${cloud(188, 118, .9, .5)}${cloud(-14, 112, .8, .4)}</g>
<g class="fl"><g transform="translate(140 98) rotate(-13)"><path class="fm" d="M-52-8C-76-14-104-6-140 7-104 14-76 18-52 13z" fill="url(#plF)"/><path class="fm b" d="M-52-3C-68-6-84-2-104 4-84 9-68 11-52 9z" fill="#fff6c9" opacity=".9"/><rect x="-60" y="-10" width="16" height="25" rx="5" fill="#ffd23f"/><rect x="-60" y="-10" width="6" height="25" rx="3" fill="#e09b1a"/>
${limb("M-8-20C-20-14-24-8-22 2")}<path d="M-34-15C-22-22 28-22 42-15 58-9 66 14 60 27 55 37 44 35 37 25 33 19 28 17 20 17H-13C-21 17-26 19-30 25-37 35-48 37-53 27-59 14-50-9-34-15z" fill="url(#plP)"/><path d="M-31-10C-16-16 24-16 38-10" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/><path d="M-33-2h7v-7h7v7h7v7h-7v7h-7V5h-7z" fill="#fff"/><circle cx="33" cy="-5" r="4.2" fill="#ffd23f"/><circle cx="43" cy="3" r="4.2" fill="#ff6f91"/><circle cx="23" cy="3" r="4.2" fill="#4fd8ff"/><circle cx="33" cy="11" r="4.2" fill="#00e5a8"/>
${limb("M6-22C16-16 14-6 10 2")}<ellipse cx="13" cy="4" rx="8" ry="5" fill="#fff"/><path d="M-20-38C-38-40-52-32-66-40-58-26-44-18-22-22z" fill="#ff5f7d"/><path d="M-20-38C-34-36-46-30-60-34" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>${limb("M-18-34C-28-28-32-22-29-15")}${glove(-29, -15)}${limb("M18-46C28-52 34-60 38-68")}<g transform="translate(-1 -40)">${head}</g></g><g transform="translate(175 33)"><circle r="38" fill="url(#plG)"/><g class="gm">${gem}</g></g></g>
<g>${cloud(222, 140, 1.15, 1)}${cloud(-22, 146, 1, 1)}${cloud(48, 156, .8, .92)}${cloud(150, 158, .85, .95)}</g></svg>`,
    basic: `<svg class="sc" viewBox="0 0 292 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="292" height="170" fill="url(#plS2)"/><circle cx="64" cy="60" r="60" fill="url(#plG)" opacity=".35"/><path d="M62 28a15 15 0 1 0 13 21A13 13 0 0 1 62 28z" fill="#fff4d6"/>${stars([[24, 24, .8], [104, 22, .55], [212, 26, 1], [264, 44, .7], [236, 82, .5], [94, 78, .6]])}<g class="dr2">${line(206, 50, .9)}${line(20, 74, .7)}</g><g class="dr">${cloud(204, 106, .85, .45)}${cloud(10, 112, .75, .4)}</g>
<g transform="translate(0 7) translate(146 88) scale(.96) translate(-146 -88)"><g class="fl"><circle cx="146" cy="44" r="66" fill="url(#plG)" opacity=".5"/><g fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.8"><path d="M119 36L126 128M173 36L166 128M146 88V96"/></g><g><polygon points="146,2 160,30 132,30" fill="#eef4ff"/><polygon points="146,2 132,30 116,30" fill="#b9d3ff"/><polygon points="146,2 176,30 160,30" fill="#8fb2ff"/><polygon points="116,30 132,30 146,86" fill="#7f9fff"/><polygon points="132,30 160,30 146,86" fill="#5b78f2"/><polygon points="160,30 176,30 146,86" fill="#6f55dd"/><polygon points="146,2 176,30 146,86 116,30" fill="none" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"/><path d="M125 29L143 9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
<rect x="117" y="126" width="58" height="8" rx="4" fill="#ffd23f"/><rect x="117" y="131" width="58" height="3" rx="1.5" fill="#e09b1a"/><g transform="translate(146 106)">${limb("M-9 20C-10 28-12 32-16 38")}${limb("M9 20C12 28 14 31 20 34")}<ellipse cx="-19" cy="40" rx="7" ry="4.5" fill="#fff"/><ellipse cx="24" cy="36" rx="7" ry="4.5" fill="#fff"/>${limb("M-20-4C-25-8-25-14-23-22")}${limb("M20-4C25-8 25-14 23-22")}${glove(-23, -23)}${glove(23, -23)}<g transform="scale(.92)">${head}</g></g></g></g>
<g>${cloud(214, 142, 1.1, 1)}${cloud(-20, 144, 1.05, 1)}${cloud(62, 158, .8, .92)}${cloud(150, 160, .75, .95)}</g></svg>`
  };
  const PERKS = { basic: ["10 animierte Profilrahmen", "Namensfarben und Titel", "15 Farbwelten für ganz Moki", "10 animierte Hintergründe", "GIFs im Chat und eigenes Abzeichen"], premium: ["Alles aus Premium Basic", "Exklusive Spiele", "Frühzugriff auf neue Spiele", "50 MB Speicher und Spiele-Wünsche", "Statistik und Premium-Edelstein"] };
  const css = `.plc{--a:#7aa2ff;--b:#8b5cf6;--ink:#0a0f2e;all:unset;box-sizing:border-box;position:relative;display:block;width:min(292px,100%);overflow:hidden;isolation:isolate;border-radius:22px;background:#1c2463;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .2s cubic-bezier(.2,.8,.3,1),filter .3s}
.plc.premium{--a:#00e5a8;--b:#ffd23f}.plc:hover{transform:translateY(-2px)}.plc:active{transform:scale(.98)}.plc:focus-visible{outline:3px solid #fff;outline-offset:3px}
.plc .t{position:relative;display:block;height:160px;overflow:hidden;background:#17205c}.sc{position:absolute;inset:0;display:block;width:100%;height:100%}
.sc .fl{animation:pl-ride 5s ease-in-out infinite}.sc .dr{animation:pl-dr 16s ease-in-out infinite alternate}.sc .dr2{animation:pl-dr 24s ease-in-out infinite alternate-reverse}.sc .fm{transform-box:fill-box;transform-origin:100% 50%;animation:pl-fm .32s ease-in-out infinite alternate}.sc .fm.b{animation-duration:.21s}.sc .gm{animation:pl-gm 3s ease-in-out infinite}.sc .tw{transform-box:fill-box;transform-origin:center;animation:pl-tw 3.4s ease-in-out infinite}.sc .ey{transform-box:fill-box;transform-origin:center;animation:pl-ey 5.5s infinite}
.plc .c{position:relative;display:block;padding:14px 16px 16px}.plc b{display:block;font-size:17px;font-weight:800;line-height:1.25}.plc small{display:block;margin-top:3px;font-size:14px;line-height:1.4;color:#ccd3f5;overflow-wrap:anywhere}.plc small strong{color:#fff;font-weight:750}.plc .ex{margin-top:10px;font-size:12.5px;text-align:center;color:#a9b2de}
.plc .go{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;margin-top:12px;border-radius:99px;background:linear-gradient(100deg,var(--a),color-mix(in srgb,var(--a) 45%,var(--b)));color:var(--ink);font-size:14.5px;font-weight:800}
.plc.off{cursor:default}.plc.off .t{filter:grayscale(.85) brightness(.62)}.plc.off .sc *{animation:none!important}.plc.off .go{background:#ffffff14;color:#c3caef}.plc.mine .t{filter:none}.plc.mine .go{color:#7dffc4}
.plc.wait b,.plc.wait small,.plc.wait .go{color:transparent;background:#ffffff14;border-radius:8px;width:62%}.plc.wait small{width:40%;margin-top:7px}.plc.wait .go{width:100%;border-radius:99px}.plc.wait .t{filter:grayscale(1) brightness(.55)}
.n-ms .plc+.plc,.n-ms p+.plc{margin-top:8px}.n-ms.me .plc{margin-left:auto}
.pl-i{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@keyframes pl-ride{0%,100%{transform:translate(-2px,2px) rotate(-1deg)}50%{transform:translate(3px,-4px) rotate(1deg)}}.sc .fl{transform-origin:146px 90px}@keyframes pl-dr{from{transform:translateX(-10px)}to{transform:translateX(12px)}}@keyframes pl-fm{from{transform:scaleX(.82)}to{transform:scaleX(1.06)}}@keyframes pl-gm{50%{transform:scale(1.09)}}@keyframes pl-tw{50%{opacity:.25}}@keyframes pl-ey{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}@keyframes pl-in{from{opacity:0}}@keyframes pl-up{from{opacity:0;transform:translateY(26px) scale(.96)}}@keyframes pl-spin{to{transform:rotate(360deg)}}
#plo{--a:#7aa2ff;--b:#8b5cf6;position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;overflow:auto;overscroll-behavior:contain;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));background:radial-gradient(70% 60% at 50% 24%,color-mix(in srgb,var(--a) 26%,transparent),transparent 72%),#060922;color:#fff;font-family:inherit;animation:pl-in .25s}
#plo.premium{--a:#00e5a8;--b:#ffd23f}#plo canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
#plo .w{position:relative;z-index:2;width:min(420px,100%);text-align:center;animation:pl-up .5s cubic-bezier(.2,.9,.3,1)}
#plo .x{position:fixed;right:max(16px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top));z-index:4;display:grid;place-items:center;width:46px;height:46px;border:0;border-radius:50%;background:#ffffff1a;color:#fff;cursor:pointer}#plo .x:hover{background:#ffffff30}
#plo .pl-s{perspective:900px;margin:0 auto 22px;width:min(330px,86vw)}
#plo .pl-c{position:relative;aspect-ratio:1.62;transform-style:preserve-3d;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s ease-out}#plo.done .pl-c{transition:transform 1.100s cubic-bezier(.3,1.200,.4,1);transform:rotateY(360deg)}
#plo .pl-f{position:absolute;inset:0;overflow:hidden;border-radius:26px;text-align:left;background:radial-gradient(110% 130% at 8% 0%,var(--a),transparent 58%),radial-gradient(110% 140% at 100% 100%,var(--b),transparent 60%),#151d58;box-shadow:0 30px 70px #000a,0 0 90px color-mix(in srgb,var(--a) 34%,transparent)}
#plo .pl-f::after{content:"";position:absolute;inset:0;background:radial-gradient(260px circle at var(--mx,30%) var(--my,10%),#ffffff59,transparent 70%);mix-blend-mode:soft-light;pointer-events:none}
#plo h2{margin:0;position:relative;z-index:1;font-size:27px;font-weight:850;line-height:1.15;text-wrap:balance}#plo .p{margin:8px auto 0;max-width:36ch;font-size:15.5px;line-height:1.5;color:#c9d0f3;text-wrap:pretty}
#plo ul{display:grid;gap:9px;width:max-content;max-width:100%;margin:18px auto 0;padding:0;list-style:none;text-align:left;font-size:15px;font-weight:600}#plo li{display:flex;align-items:center;gap:10px}#plo li .pl-i{color:var(--a)}
#plo .g{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:56px;margin-top:22px;padding:0 22px;border:0;border-radius:99px;background:linear-gradient(100deg,var(--a),color-mix(in srgb,var(--a) 40%,var(--b)));color:#0a0f2e;font-family:inherit;font-size:17px;font-weight:800;line-height:1.2;cursor:pointer;box-shadow:0 12px 36px color-mix(in srgb,var(--a) 34%,transparent);transition:transform .15s,filter .15s}#plo .g:hover{filter:brightness(1.08)}#plo .g:active{transform:scale(.98)}#plo .g:disabled{cursor:default;filter:saturate(.5) brightness(.8)}
#plo .g.s{min-height:48px;margin-top:10px;background:#ffffff17;color:#fff;box-shadow:none;font-size:15px}#plo button:focus-visible{outline:3px solid #fff;outline-offset:3px}
#plo .e{min-height:0;margin-top:12px;font-size:14.5px;font-weight:650;color:#ffb0b8}#plo .n{margin-top:12px;font-size:13.5px;color:#a9b2de}#plo .sp{width:20px;height:20px;border:3px solid #0a0f2e44;border-top-color:#0a0f2e;border-radius:50%;animation:pl-spin .8s linear infinite}
#plo.bad .pl-f{filter:grayscale(.9) brightness(.6)}
@media(max-height:700px){#plo .pl-s{width:min(250px,70vw);margin-bottom:14px}#plo ul{gap:6px;margin-top:12px;font-size:14px}#plo .g{margin-top:14px;min-height:50px}#plo h2{font-size:23px}}
@media(prefers-reduced-motion:reduce){.plc *,.plc *::before,.plc *::after,#plo *,#plo *::before,#plo *::after{animation:none!important}#plo .pl-c{transform:none!important}}`;
  { const s = document.createElement("style"); s.id = "moki-plink-css"; s.textContent = css; document.head.appendChild(s); document.body.insertAdjacentHTML("beforeend", DEFS); }

  // ---------- Zustand der Links: gebuendelt laden, offene Links alle 20 Sekunden auffrischen ----------
  const C = {}; let want = new Set(), wT = 0;
  async function load(codes) {
    const r = await A.callAnon("moki_link_info", { p_token: A.token || null, p_codes: codes }); const now = Date.now();
    codes.forEach(c => { C[c] = { i: (r && r[c]) || { state: "none" }, z: now }; document.querySelectorAll(`[data-plink="${c}"]`).forEach(redraw); });
  }
  function ask(c) { want.add(c); clearTimeout(wT); wT = setTimeout(() => { const l = [...want].slice(0, 20); want = new Set([...want].slice(20)); load(l).catch(() => { l.forEach(x => { if (C[x]) C[x].z = Date.now() - 1e4; }); }); }, 60); }
  setInterval(() => { if (document.hidden) return; document.querySelectorAll("[data-plink]").forEach(e => { const c = e.dataset.plink, x = C[c]; if (!x || (x.i.state === "open" && Date.now() - x.z > 19000)) ask(c); }); }, 5000);
  addEventListener("moki-acc", () => { for (const k in C) C[k].z = 0; });
  const OFF = { used: "Schon eingelöst", revoked: "Nicht mehr gültig", expired: "Abgelaufen", none: "Ungültiger Link" };
  const left = u => { const m = Math.max(1, Math.round((new Date(u) - Date.now()) / 6e4)); return m < 60 ? m + " Min" : m < 2880 ? Math.round(m / 60) + " Std" : Math.round(m / 1440) + " Tagen"; };
  function card(c, me, who) {
    const x = C[c], i = x && x.i, d = `data-plink="${c}" data-me="${me ? 1 : ""}" data-w="${esc(who || "")}"`; if (!x || Date.now() - x.z > 19000) ask(c);
    if (!i) return `<button type="button" class="plc wait" ${d} aria-label="Premium-Link wird geladen"><span class="t"></span><span class="c"><b>Moki</b><small>Lädt</small><span class="go">Lädt</span></span></button>`;
    const op = i.state === "open", t = i.tier || "basic", w = i.unit ? `<strong>${len2(i)}</strong>` : "";
    const h = i.state === "none" ? "Kein gültiger Link" : i.mine ? "Das gehört jetzt dir" : op ? me ? "Dein Geschenk ist unterwegs" : "Du hast ein Geschenk!" : i.state === "used" ? "Schon ausgepackt" : i.state === "expired" ? "Leider zu spät" : "Zurückgezogen";
    const b = i.state === "none" ? "Diesen Premium-Link gibt es nicht." : op ? me ? `Du verschenkst ${w}. Wer zuerst einlöst, bekommt es.` : `${who ? `<strong>${esc(who)}</strong> schenkt dir` : "Für dich:"} ${w}.` : i.mine ? `${w}, läuft bis ${date(i.until)}.` : `${w}`;
    return `<button type="button" class="plc ${t}${op ? "" : " off"}${i.mine ? " mine" : ""}" ${d}${op || i.mine ? "" : ' aria-disabled="true"'}><span class="t">${SC[t]}</span><span class="c"><b>${h}</b><small>${b}</small><span class="go">${op ? me ? "Ansehen" : "Annehmen" : i.mine ? I.ok + "Eingelöst" : OFF[i.state]}</span>${op && i.exp ? `<small class="ex">Noch ${left(i.exp).replace("Tagen", "Tage")} einlösbar</small>` : ""}</span></button>`;
  }
  const redraw = e => { const n = card(e.dataset.plink, e.dataset.me, e.dataset.w); if (e.outerHTML !== n) e.outerHTML = n; };
  // Nachricht zerlegen: Text ohne Links und die Karten dazu
  function split(t, me, who) { const l = []; const rest = String(t || "").replace(RX(), (_, c) => { if (!l.includes(c)) l.push(c); return " "; }).replace(/\s+/g, " ").trim(); return l.length ? { rest, html: l.slice(0, 3).map(c => card(c, me, who)).join("") } : null; }
  const plain = t => { const s = String(t || ""); return RX().test(s) ? s.replace(RX(), "Premium-Link").trim() : s; };

  // ---------- Einloesen ----------
  let o = null, raf = 0;
  const put = c => { try { if (c) sessionStorage.setItem(KEY, c); else sessionStorage.removeItem(KEY); } catch (e) {} }, get = () => { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  function close(keep) { if (!keep) { put(""); fest(""); } cancelAnimationFrame(raf); if (o) { const b = o._b; o.remove(); o = null; removeEventListener("keydown", key, true); if (b && b.isConnected) b.focus({ preventScroll: true }); } }
  function key(e) { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.key === "Tab" && o) { const l = [...o.querySelectorAll("button:not(:disabled)")], a = l[0], z = l[l.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } else e.stopPropagation(); }
  function shell(cls, face, body) {
    const b = o ? o._b : document.activeElement; if (!o) { o = document.createElement("div"); o.id = "plo"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Premium-Link einlösen"); document.body.appendChild(o); addEventListener("keydown", key, true);
      o.addEventListener("click", e => { const t = e.target.closest("[data-pl]"); if (e.target === o) return close(); if (t) act(t.dataset.pl, t); e.stopPropagation(); });
      o.addEventListener("pointermove", e => { const f = o.querySelector(".pl-c"); if (!f || e.pointerType === "touch") return; const r = f.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)), y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)); f.style.cssText = `--ry:${(x * 11).toFixed(1)}deg;--rx:${(-y * 9).toFixed(1)}deg;--mx:${50 + x * 50}%;--my:${50 + y * 50}%`; }); }
    o._b = b; o.className = cls; o.innerHTML = `<button class="x" type="button" data-pl="x" aria-label="Schließen">${I.x}</button><div class="w"><div class="pl-s"><div class="pl-c"><div class="pl-f">${face}</div></div></div>${body}</div>`;
    const g = o.querySelector(".g"); (g || o.querySelector(".x")).focus({ preventScroll: true });
  }
  const face = i => SC[i.tier];
  const btn = (k, t, s) => `<button class="g${s ? " s" : ""}" type="button" data-pl="${k}">${t}</button>`;
  const perks = t => `<ul>${PERKS[t].map(x => `<li>${I.ok}${x}</li>`).join("")}</ul>`;
  const fest = v => { try { if (v === undefined) return sessionStorage.getItem(KEY + "-f") || ""; if (v) sessionStorage.setItem(KEY + "-f", v); else sessionStorage.removeItem(KEY + "-f"); } catch (e) {} return ""; };
  let cur = "", inf = null;
  async function open(c) {
    if (!/^[A-Za-z0-9]{16}$/.test(c || "")) return; cur = c; put(c);
    if (!C[c]) shell("", SC.basic, `<h2>Einen Moment</h2>`);
    try { await load([c]); } catch (e) { if (cur === c) shell("bad", SC.basic, `<h2>Keine Verbindung</h2><p class="p">Der Link konnte nicht geprüft werden. Er geht dadurch nicht verloren.</p>${btn("again", "Nochmal versuchen")}`); return; }
    if (cur === c) paint();
  }
  function paint() {
    const i = inf = C[cur].i; if (i.mine && fest() === cur) return won(i);
    if (i.state === "none") return shell("bad", SC.basic, `<h2>Diesen Link gibt es nicht</h2><p class="p">Prüfe, ob du den ganzen Link geöffnet hast.</p>${btn("x", "Schließen")}`);
    if (i.mine) return shell(i.tier, face(i), `<h2>Den hast du schon eingelöst</h2><p class="p">${NAME[i.tier]} läuft bei dir bis ${hour(i.until)}.</p>${btn("page", "Zu meinem Premium")}`);
    if (i.state === "used" && !A.name && fest() === cur) return shell(i.tier, face(i), `<h2>Eingelöst</h2><p class="p">Melde dich an, dann ist alles da.</p>${btn("in", "Anmelden")}`);
    if (i.state !== "open") return shell("bad " + i.tier, face(i), `<h2>${OFF[i.state]}</h2><p class="p">${i.state === "used" ? "Jemand war schneller. Jeder Link geht nur ein einziges Mal." : i.state === "expired" ? "Die Zeit zum Einlösen ist vorbei." : "Dieser Link wurde zurückgezogen."}</p>${btn("x", "Schließen")}`);
    const p = A.p || {}, ever = A.name && (p.dev || (p.prem && !p.until));
    const head = `<h2>${len(i)} ${NAME[i.tier]}</h2>`;
    if (!A.name) return shell(i.tier, face(i), `${head}<p class="p">Mit einem Moki-Konto kannst du den Link einlösen. Das Konto ist kostenlos, und der Link wartet hier auf dich.</p>${perks(i.tier)}${btn("up", "Konto erstellen")}${btn("in", "Ich habe schon ein Konto", 1)}`);
    if (ever) return shell(i.tier, face(i), `${head}<p class="p">Dein Konto hat Premium schon für immer. Der Link bleibt gültig, du kannst ihn verschenken.</p>${btn("copy", I.copy + "Link kopieren")}`);
    const add = i.tier === "premium" ? p.prem ? `Dein Premium läuft noch bis ${date(p.until)}. Die Zeit kommt oben drauf.` : p.basic ? "Dein Basic macht solange Pause und läuft danach weiter." : "" : p.prem ? `Basic startet, wenn dein Premium am ${date(p.until)} endet.` : p.basic ? `Dein Basic läuft noch bis ${date(p.buntil)}. Die Zeit kommt oben drauf.` : "";
    shell(i.tier, face(i), `${head}${add ? `<p class="p">${add}</p>` : ""}${perks(i.tier)}${btn("go", "Jetzt einlösen")}<p class="n">Geht an dein Konto ${esc(A.name)}. Endet von allein, kostet nichts.${i.exp ? " Einlösbar bis " + hour(i.exp) + "." : ""}</p><p class="e" role="alert"></p>`);
  }
  async function act(k, b) {
    if (k === "x") return close(); if (k === "again") return open(cur);
    if (k === "up" || k === "in") { const c = cur; close(true); put(c); return A.auth(k); }
    if (k === "copy") { try { await navigator.clipboard.writeText(BASE + cur); b.innerHTML = I.ok + "Kopiert"; } catch (e) { b.textContent = "Kopieren geht hier nicht"; } return; }
    if (k === "page" || k === "look" || k === "prof") { close(); document.querySelectorAll('.n-ov [data-a="close"]').forEach((e, n) => { if (!n) e.click(); }); if (k === "prof") return S.edit({ tab: "frame" }); return window.MOKI_PREMIUM && MOKI_PREMIUM.page(k === "look" ? "look" : "over"); }
    if (k !== "go") return;
    b.disabled = true; b.innerHTML = '<i class="sp"></i>Wird eingelöst'; fest(cur); let r; try { r = await A.call("moki_link_redeem", { p_code: cur }); } catch (e) { r = { err: "net" }; }
    if (!o) { A.refresh(); return; }
    if (!r.ok && r.err !== "net") fest("");
    if (r.ok) { C[cur] = { i: Object.assign({}, inf, { state: "used", mine: true, until: r.until }), z: Date.now() }; document.querySelectorAll(`[data-plink="${cur}"]`).forEach(redraw); await A.refresh(); if (o) won(r); return; }
    if (["used", "revoked", "expired", "none"].includes(r.err)) { C[cur] = { i: r.err === "none" ? { state: "none" } : Object.assign({}, inf, { state: r.err }), z: Date.now() }; return paint(); }
    if (r.err === "have") { await A.refresh(); if (o) paint(); return; }
    b.disabled = false; b.textContent = "Jetzt einlösen"; const e = o.querySelector(".e"); if (e) e.textContent = r.err === "session" ? "Bitte melde dich neu an." : r.err === "ban" ? "Dein Konto ist gerade gesperrt." : r.err === "long" ? "Du hast schon Zeit für viele Jahre. Verschenk den Link lieber." : "Keine Verbindung. Der Link ist noch gültig, versuch es nochmal.";
  }
  function won(r) {
    put(""); setTimeout(() => fest(""), 4000);   // startet Moki gerade neu (erste Anmeldung), geht die Feier danach weiter
    shell(r.tier + " done", SC[r.tier], `<h2>${r.later ? "Gutgeschrieben" : "Viel Spaß damit!"}</h2><p class="p">${r.later ? `Basic startet nach deinem Premium und läuft bis ${hour(r.until)}.` : `${NAME[r.tier]} ist jetzt aktiv und läuft bis ${hour(r.until)}. Danach endet es von allein.`}</p>${btn("prof", "Rahmen aussuchen")}${btn("look", "Farben und Hintergrund wählen", 1)}`);
    burst(r.tier === "premium" ? ["#00e5a8", "#7dffd9", "#ffd23f", "#fff3b0", "#ffffff"] : ["#7aa2ff", "#b4d0ff", "#8b5cf6", "#d9ccff", "#ffffff"]);
  }
  function burst(col) {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return; const cv = document.createElement("canvas"), k = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * k; cv.height = innerHeight * k; o.appendChild(cv); const x = cv.getContext("2d"), cx = cv.width / 2, cy = cv.height * .3;
    const P = Array.from({ length: 150 }, (_, n) => { const a = Math.random() * 6.283, v = (240 + Math.random() * 780) * k; return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * k, r: Math.random() * 6.28, w: (Math.random() - .5) * 11, s: (5 + Math.random() * 9) * k, c: col[n % col.length], g: n % 3 }; }); let t0 = 0, last = 0;
    const f = t => { if (!cv.isConnected) return; if (!t0) t0 = last = t; const d = Math.min(.04, (t - last) / 1000), age = (t - t0) / 1000; last = t; x.clearRect(0, 0, cv.width, cv.height); if (age > 3.4) return cv.remove(); x.globalAlpha = Math.min(1, (3.4 - age) / .9);
      P.forEach(p => { p.vx *= 1 - 1.7 * d; p.vy = p.vy * (1 - 1.7 * d) + 620 * k * d; p.x += p.vx * d; p.y += p.vy * d; p.r += p.w * d; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.abs(Math.cos(p.r * 1.7)) * .8 + .2); x.fillStyle = p.c; x.beginPath(); if (p.g) { x.moveTo(0, -p.s); x.lineTo(p.s * .62, 0); x.lineTo(0, p.s); x.lineTo(-p.s * .62, 0); } else x.arc(0, 0, p.s * .4, 0, 6.3); x.fill(); x.restore(); }); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  }

  // ---------- Aufruf ueber die Adresse, nach dem Anmelden geht es von allein weiter ----------
  function fromHash() { const m = /^#\/p\/([A-Za-z0-9]{16})\/?$/.exec(location.hash); if (!m) return false; history.replaceState(null, "", location.pathname + location.search); put(m[1]); later(); return true; }
  const busy = () => document.querySelector(".ann,#moki-terms,#mi,#intro.on,#lupd,#wgu,#wgf,.agiftv,.modal,#player");
  let lT = 0; function later() { clearTimeout(lT); lT = setTimeout(() => { const c = get() || fest(); if (!c || o) return; if (busy()) return later(); open(c); }, 350); }
  addEventListener("hashchange", fromHash); let was = A.name || ""; addEventListener("moki-acc", () => { const n = A.name || ""; if (n && n !== was && get()) later(); was = n; if (o && o.querySelector('[data-pl="go"],[data-pl="copy"]') && C[cur] && !o.querySelector(".sp")) { const k = o.querySelector('[data-pl="go"]') ? 1 : 0, p = A.p || {}, ever = p.dev || (p.prem && !p.until) ? 0 : 1; if (k !== ever) paint(); } });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-plink]"); if (!b) return; e.preventDefault(); e.stopPropagation(); if (!b.classList.contains("wait")) { const i = (C[b.dataset.plink] || {}).i; if (i && (i.state === "open" || i.mine)) open(b.dataset.plink); } }, true);
  if (!fromHash() && (get() || fest())) later();
  window.MOKI_LINK = { split, plain, open, card, NAME, G, date };
})();
