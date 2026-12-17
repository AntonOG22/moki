// Moki Premium-Trailer: Kino-Einleitung zum Premium-Update (Premium, Profil, Bestenliste, Aussehen, Premium-Spiele).
// Laeuft genau einmal pro Browser auf einem Canvas, ist nicht ueberspringbar und startet erst, wenn keine andere
// Einleitung oder kein anderes Fenster offen ist. Testen: moki.html?premium-intro (erzwingt), mit ?premium-intro-test steht
// die Zeit still und window.__MOKI_PI.render(t) zeichnet Sekunde t.
(function () {
  "use strict";
  const KEY = "moki-premium-intro-v1", root = document.documentElement, q = location.search;
  const TEST = /[?&]premium-intro-test/.test(q), FORCE = /[?&]premium-intro(=1)?(&|$|-test)/.test(q) || TEST;
  const seen = () => { try { if (localStorage.getItem(KEY)) return true; } catch (e) {} try { return document.cookie.indexOf(KEY + "=1") > -1; } catch (e) { return false; } };
  const mark = () => {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    try { document.cookie = KEY + "=1; max-age=31536000; path=/; SameSite=Lax"; } catch (e) {}
    try { if (/[?&]premium-intro/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
  };
  if (!FORCE && seen()) return;
  if (!FORCE && /^#\/(spiel|geschenk|play)\//.test(location.hash)) return;   // Spiel-Link von Freunden: kein Trailer davor
  if (!FORCE && matchMedia("(prefers-reduced-motion: reduce)").matches) { mark(); return; }

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = t => 1 - Math.pow(1 - clamp(t), 3);
  const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const back = t => { t = clamp(t); const s = 2.2; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const MINT = "#00e5a8", GOLD = "#ffd23f", PINK = "#ff4d8d", BLUE = "#3da5ff", VIO = "#8b5cf6", ORG = "#ff7a00";
  const FONT = '"Inter","Segoe UI",system-ui,sans-serif';
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

  // Zeitplan (Sekunden)
  const T = { BOARD: 5, PROF: 13, PREM: 21, LOOK: 27, GAMES: 33.5, GIVE: 39.5, END: 47 }, DUR = 53;

  let pi = null, cv, ctx, blocked = [], W = 0, H = 0, dpr = 1, u = 1, ended = false, stopKeys = null;
  const IMG = new Map();
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const PREM = () => (window.MOKI_PRIVATE_GAMES || []).filter(g => g.access === "premium" && g.image);

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    u = Math.min(W / 760, H / 620);   // Buehne ist 760 x 620 gross und wird mittig eingepasst
  }
  // ---------- Zeichenhilfen ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function txt(s, x, y, size, col, o = {}) {
    ctx.save(); ctx.font = `${o.w || 800} ${size}px ${FONT}`; ctx.textAlign = o.al || "center"; ctx.textBaseline = o.bl || "middle";
    if (o.ls && "letterSpacing" in ctx) ctx.letterSpacing = o.ls + "px";
    ctx.globalAlpha *= o.a == null ? 1 : o.a;
    if (o.sh) { ctx.shadowColor = o.sh; ctx.shadowBlur = o.shb || 18; }
    ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
  }
  const env = (s, d, fi = .5, fo = .5) => clamp(Math.min(s / fi, (d - s) / fo));
  // Das Edelstein-Logo: in 64er Raster, mittig bei (cx,cy), Kantenlaenge sz. p = Aufbau 0..1 (Facetten poppen nacheinander auf)
  const GP = [[18, 14], [46, 14], [60, 26], [32, 58], [4, 26]];
  const FAC = [
    [[[18, 14], [46, 14], [38, 26], [26, 26]], "#d9fff4"], [[[18, 14], [26, 26], [4, 26]], "#7dffd9"], [[[46, 14], [60, 26], [38, 26]], "#00e0a6"],
    [[[4, 26], [26, 26], [32, 58]], "#00c493"], [[[26, 26], [38, 26], [32, 58]], "#009a78"], [[[38, 26], [60, 26], [32, 58]], "#00ad87"]
  ];
  function gem(cx, cy, sz, p = 1, shine = -1, glow = 1) {
    const k = sz / 64, P = a => [cx + (a[0] - 32) * k, cy + (a[1] - 36) * k];
    ctx.save();
    if (glow) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, sz * .95); g.addColorStop(0, hexA(MINT, .35 * clamp(p * 2))); g.addColorStop(1, hexA(MINT, 0)); ctx.fillStyle = g; ctx.fillRect(cx - sz, cy - sz, sz * 2, sz * 2); }
    ctx.beginPath(); GP.forEach((a, i) => { const q2 = P(a); i ? ctx.lineTo(q2[0], q2[1]) : ctx.moveTo(q2[0], q2[1]); }); ctx.closePath(); ctx.save(); ctx.clip();
    FAC.forEach((f, i) => {
      const s = back(clamp(p * 6.5 - i * .75)); if (s <= 0) return;
      const pts = f[0].map(P), mx = pts.reduce((a, b) => a + b[0], 0) / pts.length, my = pts.reduce((a, b) => a + b[1], 0) / pts.length;
      ctx.beginPath(); pts.forEach((a, j) => { const x = mx + (a[0] - mx) * s, y = my + (a[1] - my) * s; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fillStyle = f[1]; ctx.fill();
    });
    if (shine >= 0 && shine <= 1) { ctx.save(); ctx.translate(cx + (shine * 2 - 1) * sz * .9, cy); ctx.transform(1, 0, -.35, 1, 0, 0); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(-sz * .07, -sz * .6, sz * .14, sz * 1.2); ctx.restore(); }
    ctx.restore();
    if (p > .8) {
      const a = clamp((p - .8) / .2); ctx.beginPath(); GP.forEach((b, i) => { const q2 = P(b); i ? ctx.lineTo(q2[0], q2[1]) : ctx.moveTo(q2[0], q2[1]); }); ctx.closePath();
      const lg = ctx.createLinearGradient(cx - sz / 2, cy - sz / 2, cx + sz / 2, cy + sz / 2); lg.addColorStop(0, "#fff3b0"); lg.addColorStop(.5, GOLD); lg.addColorStop(1, "#c98a0b");
      ctx.strokeStyle = lg; ctx.globalAlpha = a; ctx.lineWidth = Math.max(2, sz * .05); ctx.lineJoin = "round"; ctx.stroke();
    }
    ctx.restore();
  }
  function star4(x, y, r, a, col = "#fff3b0") {
    ctx.save(); ctx.globalAlpha *= clamp(a); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const rad = i % 2 ? r * .28 : r, an = i * Math.PI / 4 - Math.PI / 2; ctx.lineTo(x + Math.cos(an) * rad, y + Math.sin(an) * rad); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function bg(t, tint) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#04050d"); g.addColorStop(1, "#0b1040"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    [[.2, .25, tint[0]], [.8, .75, tint[1]]].forEach((b, i) => {
      const x = W * (b[0] + Math.sin(t * .3 + i * 2) * .06), y = H * (b[1] + Math.cos(t * .27 + i) * .06), r = Math.max(W, H) * .55;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, hexA(b[2], .22)); rg.addColorStop(1, hexA(b[2], 0)); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    });
    for (let i = 0; i < 90; i++) {
      const x = rnd(i) * W, y = ((rnd(i + 200) * H + t * (6 + rnd(i + 50) * 22)) % H), tw = .35 + .65 * Math.abs(Math.sin(t * (.8 + rnd(i + 9)) + i));
      ctx.fillStyle = `rgba(255,255,255,${.18 + .5 * tw * rnd(i + 70)})`; const s = .6 + rnd(i + 3) * 1.6; ctx.fillRect(x, y, s, s);
    }
  }
  const stage = fn => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(u, u); fn(); ctx.restore(); };   // Koordinaten: Mitte = 0,0, Buehne 760 x 620
  function caption(chip, title, sub, s, y = -262) {
    const a = eo(s / .5);
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * -18);
    if (chip) { ctx.font = "800 15px " + FONT; const w = ctx.measureText(chip).width + 30; rr(-w / 2, y - 14, w, 28, 14); ctx.fillStyle = hexA(GOLD, .16); ctx.fill(); ctx.strokeStyle = hexA(GOLD, .6); ctx.lineWidth = 1.5; ctx.stroke(); txt(chip, 0, y + 1, 15, GOLD, { w: 800, ls: 1.5 }); }
    txt(title, 0, y + 44, 44, "#fff", { w: 900, sh: "rgba(0,0,0,.6)", shb: 14 });
    if (sub) txt(sub, 0, y + 84, 20, "#b9c6ea", { w: 600 });
    ctx.restore();
  }
  function flash(s, at, a = .5, d = .4) { const k = (s - at) / d; if (k < 0 || k > 1) return; ctx.save(); ctx.globalAlpha = a * (1 - k); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  function avatar(x, y, r, frame, t, letter, hue) {
    ctx.save(); const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, hue[0]); g.addColorStop(1, hue[1]);
    ctx.fillStyle = "#12163c"; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    txt(letter, x, y + 2, r * 1.0, "#fff", { w: 900 });
    if (frame) {
      let st = frame.c; const rot = t * frame.sp;
      if (frame.cols && ctx.createConicGradient) { const cg = ctx.createConicGradient(rot, x, y); frame.cols.forEach((c, i) => cg.addColorStop(i / (frame.cols.length - 1), c)); st = cg; }
      ctx.lineWidth = Math.max(3, r * .13); ctx.strokeStyle = st; if (frame.glow) { ctx.shadowColor = frame.glow; ctx.shadowBlur = r * .7; }
      ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  const FR = [
    { c: MINT, sp: 0, glow: MINT, n: "Mint" },
    { cols: [ORG, "#e11d00", GOLD, ORG], sp: 3, glow: ORG, n: "Inferno" },
    { cols: [PINK, VIO, BLUE, MINT, GOLD, PINK], sp: 2.2, glow: VIO, n: "Regenbogen" }
  ];

  // ---------- Szene 0: Eroeffnung ----------
  function sceneOpen(t, tg) {
    bg(tg, [MINT, BLUE]);
    stage(() => {
      const k = back((t - .3) / .7); if (k > 0) { ctx.save(); ctx.translate(0, -40); ctx.scale(k, k); txt("Moki", 0, 0, 150, "#fff", { w: 900, sh: hexA(MINT, .7), shb: 40 }); ctx.restore(); }
      const k2 = eo((t - 1.1) / .6); if (k2 > 0) txt("Das ist neu", 0, 76 + (1 - k2) * 16, 44, GOLD, { w: 900, a: k2 });
      ["Bestenliste", "Profil", "Premium"].forEach((n, i) => {
        const kk = back((t - 2 - i * .4) / .5); if (kk <= 0) return; ctx.save(); ctx.translate((i - 1) * 190, 160); ctx.scale(kk, kk); ctx.font = "800 20px " + FONT; const w = ctx.measureText(n).width + 44;
        rr(-w / 2, -21, w, 42, 21); ctx.fillStyle = "rgba(10,13,43,.85)"; ctx.fill(); ctx.strokeStyle = hexA([MINT, BLUE, GOLD][i], .9); ctx.lineWidth = 2; ctx.stroke(); txt(n, 0, 1, 20, "#fff", { w: 800 }); ctx.restore();
      });
      for (let i = 0; i < 6; i++) { const a2 = clamp((t - .8 - i * .15) / .5) * clamp(1 - (t - 2.2 - i * .15) / 1.2), an = i * 1.05 + tg * .3; star4(Math.cos(an) * 250, -40 + Math.sin(an) * 110, 9 + rnd(i) * 9, a2); }
    });
    flash(t, .25, .55, .35);
  }
  // ---------- Szene 3: Premium-Logo ----------
  function sceneLogo(t, tg) {
    bg(tg, [MINT, VIO]);
    stage(() => {
      const gp = clamp((t - .4) / 1.6), sh = (t - 2.4) / .9;
      ctx.save(); const y = lerp(-20, -70, eo((t - 2.6) / 1.2)); const pulse = 1 + (t > 3 ? Math.sin(t * 2.4) * .02 : 0);
      ctx.translate(0, y); ctx.scale(pulse, pulse); gem(0, 0, 190, gp, sh); ctx.restore();
      for (let i = 0; i < 7; i++) { const a = clamp((t - 2.4 - i * .12) / .5) * clamp(1 - (t - 3.4 - i * .12) / 1.2), an = i * 0.9 + t * .3; star4(Math.cos(an) * 150, y + Math.sin(an) * 120, 10 + rnd(i) * 10, a); }
      const k = back((t - 3.1) / .6); if (k > 0) { ctx.save(); ctx.translate(0, 70); ctx.scale(k, k); txt("Moki", 0, 0, 120, "#fff", { w: 900, sh: hexA(MINT, .6), shb: 30 }); ctx.restore(); }
      const k2 = eo((t - 3.8) / .7); if (k2 > 0) { ctx.save(); ctx.globalAlpha *= k2; const gr = ctx.createLinearGradient(-200, 0, 200, 0); gr.addColorStop(0, "#fff3b0"); gr.addColorStop(.5, GOLD); gr.addColorStop(1, "#c98a0b"); txt("PREMIUM", 0, 160 + (1 - k2) * 20, 58, gr, { w: 900, ls: 18 }); ctx.restore(); }
      const k3 = eo((t - 4.8) / .7); if (k3 > 0) txt("Noch mehr für dein Konto", 0, 224, 24, "#b9c6ea", { w: 600, a: k3 });
    });
    flash(t, 2.35, .7, .35);
  }
  // ---------- Szene 1: Profil ----------
  function sceneProfile(s, t) {
    bg(t, [MINT, BLUE]);
    stage(() => {
      caption("Neu für alle", "Dein eigenes Profil", "Avatar, Beschreibung und deine Zahlen", s);
      const a = back((s - .5) / .8); if (a <= 0) return;
      ctx.save(); ctx.translate(0, 20 + (1 - clamp(a, 0, 1.1)) * 90); ctx.globalAlpha *= clamp(a);
      const w = 440, h = 330, x = -w / 2, y = -h / 2;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; rr(x, y, w, h, 24); ctx.fillStyle = "#141a47"; ctx.fill(); ctx.restore();
      ctx.save(); rr(x, y, w, h, 24); ctx.clip(); const bn = ctx.createLinearGradient(x, y, x + w, y + 110); const fi = Math.floor(s / 1.8) % 3;
      const B = [[MINT, "#0a5d8f"], ["#ff7a00", "#8a1500"], [VIO, "#0f8f78"]][fi]; bn.addColorStop(0, B[0]); bn.addColorStop(1, B[1]); ctx.fillStyle = bn; ctx.fillRect(x, y, w, 100); ctx.restore();
      avatar(x + 78, y + 100, 46, FR[fi], s, "M", [MINT, BLUE]);
      txt("Mia", x + 148, y + 138, 30, MINT, { al: "left", w: 900 });
      const nw = (ctx.font = "900 30px " + FONT, ctx.measureText("Mia").width); gem(x + 148 + nw + 26, y + 136, 26, 1, -1, 0);
      rr(x + 148, y + 154, 118, 26, 13); ctx.fillStyle = hexA(GOLD, .18); ctx.fill(); ctx.strokeStyle = hexA(GOLD, .7); ctx.lineWidth = 1.5; ctx.stroke(); txt("Champion", x + 207, y + 168, 14, GOLD, { w: 800 });
      rr(x + 24, y + 196, w - 48, 40, 12); ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fill(); txt("Ich spiele am liebsten Rennspiele!", x + 38, y + 217, 15, "#d6def7", { al: "left", w: 600 });
      [["4 Std 12 Min", "Spielzeit"], ["Platz 3", "Bestenliste"], ["12", "Tage in Folge"]].forEach((q2, i) => {
        const bx = x + 24 + i * 138, by = y + 252; rr(bx, by, 128, 62, 12); ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fill(); txt(q2[0], bx + 64, by + 24, 19, GOLD, { w: 900 }); txt(q2[1], bx + 64, by + 46, 12, "#9fb0d8", { w: 600 });
      });
      ctx.restore();
      const PL = ["Avatar und Beschreibung", "Spielzeit und Platz", "Fremde Profile ansehen", "Namen in der Bestenliste antippen", "Rahmen und Titel mit Premium"];
      ctx.font = "800 16px " + FONT; const ws = PL.map(n => ctx.measureText(n).width + 30);
      [[0, 1, 2], [3, 4]].forEach((row, ri) => {
        const tot = row.reduce((x, i) => x + ws[i], 0) + (row.length - 1) * 12; let px = -tot / 2;
        row.forEach(i => {
          const k = eo((s - 2 - i * .9) / .6); const w = ws[i], cx = px + w / 2; px += w + 12; if (k <= 0) return;
          ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, 232 + ri * 46 + (1 - k) * 14); rr(-w / 2, -17, w, 34, 17); ctx.fillStyle = "rgba(10,13,43,.88)"; ctx.fill(); ctx.strokeStyle = hexA(i === 4 ? GOLD : MINT, .8); ctx.lineWidth = 1.5; ctx.stroke(); txt(PL[i], 0, 1, 16, "#fff", { w: 800 }); ctx.restore();
        });
      });
    });
  }
  // ---------- Szene 2: Bestenliste ----------
  const ROWS = [["Mia", 31200, FR[2], "Legende", MINT, BLUE, 1], ["Leon", 24800, FR[1], "Champion", ORG, "#e11d00", 1], ["Sofia", 19900, null, "", PINK, VIO, 0], ["Noah", 15100, null, "", BLUE, MINT, 0], ["Emma", 11800, null, "VIP", GOLD, ORG, 1], ["Ben", 9400, null, "", VIO, PINK, 0]];
  const fmt = sec => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h + " Std " + (m < 10 ? "0" : "") + m + " Min"; };
  function sceneBoard(s, t) {
    bg(t, [GOLD, VIO]);
    stage(() => {
      caption("Neu für alle", "Die Bestenliste", "Spielzeit, Glücksflocken und Sterne im Vergleich", s);
      const tabs = ["Spielzeit", "Glücksflocken", "Sterne"], act = Math.min(2, Math.floor(s / 2.4));
      const TX = [-110, 0, 110];
      tabs.forEach((n, i) => { const k = eo((s - .5 - i * .12) / .4); ctx.save(); ctx.globalAlpha *= k; ctx.font = "800 15px " + FONT; const w = 100; rr(TX[i] - w / 2, -118, w, 32, 16); ctx.fillStyle = i === act ? GOLD : "rgba(255,255,255,.1)"; ctx.fill(); txt(n === "Glücksflocken" ? "Flocken" : n, TX[i], -101, 15, i === act ? "#1a1300" : "#cfd8f5", { w: 800 }); ctx.restore(); });
      ROWS.forEach((r, i) => {
        const k = eo((s - 1 - i * .28) / .55); if (k <= 0) return; const y = -64 + i * 62, x = -280 + (1 - k) * 360;
        ctx.save(); ctx.globalAlpha *= k; const top = i < 3, mc = ["#ffd23f", "#cfd6e6", "#d98b4a"][i];
        rr(x, y, 560, 54, 14); ctx.fillStyle = top ? hexA(mc, .12) : "rgba(255,255,255,.06)"; ctx.fill(); if (top) { ctx.strokeStyle = hexA(mc, .5); ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x + 28, y + 27, 16, 0, 7); ctx.fillStyle = top ? mc : "rgba(255,255,255,.12)"; ctx.fill(); txt(String(i + 1), x + 28, y + 28, 16, top ? "#1a1300" : "#cfd8f5", { w: 900 });
        avatar(x + 82, y + 27, 18, r[2], s, r[0][0], [r[4], r[5]]);
        txt(r[0], x + 124, y + 20, 20, "#fff", { al: "left", w: 800 }); const nw = (ctx.font = "800 20px " + FONT, ctx.measureText(r[0]).width); if (r[6]) gem(x + 124 + nw + 18, y + 19, 20, 1, -1, 0);
        if (r[3]) txt(r[3], x + 124, y + 40, 13, GOLD, { al: "left", w: 700 });
        const v = r[1] * eo((s - 1.4 - i * .28) / 1.2) * (act === 0 ? 1 : act === 1 ? .0011 : .00025);
        txt(act === 0 ? fmt(v) : String(Math.round(v)), x + 540, y + 28, 19, top ? mc : "#d6def7", { al: "right", w: 900 });
        ctx.restore();
      });
    });
  }
  // ---------- Szene 3: Aussehen ----------
  const THEMES = [MINT, "#ff4d8d", BLUE, GOLD, VIO, ORG, "#7dffd9", "#ff6b6b", "#4ade80", "#f472b6", "#38bdf8", "#facc15", "#a78bfa", "#fb923c", "#2dd4bf"];
  function sceneLook(s, t) {
    const ci = Math.floor(s / .55) % THEMES.length, col = THEMES[ci];
    bg(t, [col, THEMES[(ci + 5) % THEMES.length]]);
    stage(() => {
      caption("Neu", "Dein Moki, dein Look", "15 Farbwelten und 10 Hintergründe", s);
      THEMES.forEach((c, i) => {
        const k = back((s - .5 - i * .06) / .5); if (k <= 0) return; const an = i / THEMES.length * Math.PI * 2 - Math.PI / 2 + s * .2, r = 205;
        ctx.save(); ctx.translate(Math.cos(an) * r, 40 + Math.sin(an) * r * .72); ctx.scale(k, k); ctx.beginPath(); ctx.arc(0, 0, i === ci ? 22 : 15, 0, 7); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = i === ci ? 24 : 6; ctx.fill(); if (i === ci) { ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); } ctx.restore();
      });
      const k = eo((s - 1) / .6); ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, 40);
      rr(-130, -78, 260, 156, 20); ctx.fillStyle = "rgba(10,13,43,.9)"; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      rr(-112, -60, 224, 22, 11); ctx.fillStyle = hexA(col, .3); ctx.fill(); rr(-112, -60, 120, 22, 11); ctx.fillStyle = col; ctx.fill();
      for (let i = 0; i < 3; i++) { rr(-112 + i * 76, -26, 70, 52, 10); ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fill(); ctx.fillStyle = hexA(col, .55); ctx.fillRect(-112 + i * 76 + 10, -14 + (i % 2) * 6, 50, 6); }
      rr(-112, 38, 224, 24, 12); ctx.fillStyle = col; ctx.fill(); txt("Spielen", 0, 51, 14, "#0a0d2b", { w: 900 }); ctx.restore();
      [["Eigene Akzentfarbe", -1, 232], ["Animierte Hintergründe", 1, 232]].forEach((q2, i) => {
        const kk = eo((s - 2.4 - i * .6) / .6); if (kk <= 0) return; ctx.save(); ctx.globalAlpha *= kk; ctx.translate(q2[1] * 220, 242); ctx.font = "800 16px " + FONT; const tw = ctx.measureText(q2[0]).width + 32;
        rr(-tw / 2, -17, tw, 34, 17); ctx.fillStyle = "rgba(10,13,43,.85)"; ctx.fill(); ctx.strokeStyle = hexA(col, .8); ctx.lineWidth = 1.5; ctx.stroke(); txt(q2[0], 0, 1, 16, "#fff", { w: 800 }); ctx.restore();
      });
    });
  }
  // ---------- Szene 4: Premium-Spiele und mehr ----------
  function sceneGames(s, t) {
    bg(t, [VIO, MINT]);
    stage(() => {
      caption("Nur mit Premium", "Exklusive Spiele", "Und Frühzugriff auf neue Spiele", s);
      const L = PREM().slice(0, 5), n = Math.max(L.length, 5);
      for (let i = 0; i < n; i++) {
        const g = L[i], k = back((s - .6 - i * .22) / .6); if (k <= 0) continue; const off = (i - (n - 1) / 2), x = off * 128, ang = off * .09, y = 60 + Math.abs(off) * 12 + Math.sin(s * 1.6 + i) * 5;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang * k); ctx.scale(k, k); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
        rr(-58, -78, 116, 156, 16); ctx.fillStyle = g && g.colors ? g.colors[0] : "#1d2260"; ctx.fill(); ctx.shadowColor = "transparent";
        const im = g && IMG.get(g.image); ctx.save(); rr(-58, -78, 116, 156, 16); ctx.clip();
        if (im) { const sc = Math.max(116 / im.width, 156 / im.height); ctx.drawImage(im, -im.width * sc / 2, -im.height * sc / 2, im.width * sc, im.height * sc); } else { const gg = ctx.createLinearGradient(-58, -78, 58, 78); gg.addColorStop(0, "#2a2f7a"); gg.addColorStop(1, "#12163c"); ctx.fillStyle = gg; ctx.fillRect(-58, -78, 116, 156); }
        const sh = ctx.createLinearGradient(0, 20, 0, 78); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.8)"); ctx.fillStyle = sh; ctx.fillRect(-58, 20, 116, 58); ctx.restore();
        if (g) txt(String(g.title || "").slice(0, 16), 0, 62, 12.5, "#fff", { w: 800 });
        gem(40, -60, 28, 1, -1, 0); rr(-58, -78, 116, 156, 16); ctx.lineWidth = 2; ctx.strokeStyle = hexA(GOLD, .7); ctx.stroke(); ctx.restore();
      }
      [["Statistik und Verlauf", -1], ["50 MB Cloud", 1], ["Wünsche an uns", 0]].forEach((q2, i) => {
        const kk = eo((s - 2.6 - i * .5) / .6); if (kk <= 0) return; ctx.save(); ctx.globalAlpha *= kk; const x = i === 2 ? 0 : q2[1] * 190, y = i === 2 ? 268 : 232; ctx.translate(x, y + (1 - kk) * 16); ctx.font = "800 16px " + FONT; const tw = ctx.measureText(q2[0]).width + 32;
        rr(-tw / 2, -17, tw, 34, 17); ctx.fillStyle = "rgba(10,13,43,.85)"; ctx.fill(); ctx.strokeStyle = hexA(VIO, .9); ctx.lineWidth = 1.5; ctx.stroke(); txt(q2[0], 0, 1, 16, "#fff", { w: 800 }); ctx.restore();
      });
    });
  }
  // ---------- Szene 5: Gewinnspiel ----------
  function flake(x, y, r, rot, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * .12); ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.moveTo(0, -r * .55); ctx.lineTo(-r * .22, -r * .78); ctx.moveTo(0, -r * .55); ctx.lineTo(r * .22, -r * .78); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }
  function sceneGive(s, t) {
    bg(t, [BLUE, GOLD]);
    stage(() => {
      caption("Gewinnspiel", "Premium gratis gewinnen", "Bis zum 24. Dezember", s);
      const steps = [["Flocken sammeln", "Spiele und sammle Glücksflocken"], ["Platz 1 holen", "Die meisten Flocken in der Bestenliste"], ["Premium gratis", "Komplett kostenlos für dich"]];
      steps.forEach((q2, i) => {
        const k = back((s - .8 - i * .6) / .6); if (k <= 0) return; const x = (i - 1) * 245, y = 60;
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; rr(-110, -105, 220, 230, 22); ctx.fillStyle = "#141a47"; ctx.fill(); ctx.restore();
        rr(-110, -105, 220, 230, 22); ctx.strokeStyle = i === 2 ? hexA(GOLD, .8) : hexA(BLUE, .5); ctx.lineWidth = 2; ctx.stroke();
        if (i === 0) { flake(0, -42, 42, s * .6, "#bfe6ff"); }
        else if (i === 1) { rr(-70, -66, 140, 44, 12); ctx.fillStyle = hexA(GOLD, .16); ctx.fill(); ctx.strokeStyle = hexA(GOLD, .7); ctx.lineWidth = 1.5; ctx.stroke(); ctx.beginPath(); ctx.arc(-46, -44, 14, 0, 7); ctx.fillStyle = GOLD; ctx.fill(); txt("1", -46, -43, 15, "#1a1300", { w: 900 }); txt("Du", 6, -44, 20, "#fff", { w: 900 }); flake(46, -44, 12, 0, "#bfe6ff"); }
        else { gem(0, -42, 70, 1, ((s * .5) % 1.6) - .3, 1); }
        txt(q2[0], 0, 34, 22, i === 2 ? GOLD : "#fff", { w: 900 });
        ctx.font = "600 14px " + FONT; const w = q2[1].split(" "); let l1 = "", l2 = ""; w.forEach(x2 => { if (ctx.measureText((l1 + " " + x2).trim()).width < 180 && !l2) l1 = (l1 + " " + x2).trim(); else l2 = (l2 + " " + x2).trim(); });
        txt(l1, 0, 66, 14, "#b9c6ea", { w: 600 }); if (l2) txt(l2, 0, 86, 14, "#b9c6ea", { w: 600 });
        ctx.restore();
        if (i < 2) { const ak = eo((s - 1.1 - i * .6) / .4); if (ak > 0) { ctx.save(); ctx.globalAlpha *= ak; ctx.translate((i - .5) * 245 + 0, 60); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(4, 0); ctx.lineTo(-8, 10); ctx.stroke(); ctx.restore(); } }
      });
      const kk = eo((s - 3.4) / .6); if (kk > 0) { ctx.save(); ctx.globalAlpha *= kk; ctx.translate(0, 258 + (1 - kk) * 14); ctx.font = "800 18px " + FONT; const tw = ctx.measureText("Wer am 24. Dezember vorne liegt, gewinnt").width + 44; rr(-tw / 2, -20, tw, 40, 20); ctx.fillStyle = "rgba(10,13,43,.88)"; ctx.fill(); ctx.strokeStyle = hexA(GOLD, .8); ctx.lineWidth = 1.5; ctx.stroke(); txt("Wer am 24. Dezember vorne liegt, gewinnt", 0, 1, 18, "#fff", { w: 800 }); ctx.restore(); }
    });
  }
  // ---------- Szene 6: Ende ----------
  function sceneEnd(s, t) {
    bg(t, [MINT, GOLD]);
    stage(() => {
      const gp = clamp(s / .9), k = eo(s / .8);
      ctx.save(); ctx.translate(0, -60); gem(0, 0, 150, gp, (s - .8) / .9); ctx.restore();
      const a = back((s - .7) / .6); if (a > 0) { ctx.save(); ctx.translate(0, 56); ctx.scale(a, a); txt("Moki Premium", 0, 0, 64, "#fff", { w: 900, sh: hexA(MINT, .6), shb: 26 }); ctx.restore(); }
      const b = eo((s - 1.5) / .6); if (b > 0) txt("Einmal 0,50 €  ·  gilt für immer", 0, 120, 26, GOLD, { w: 800, a: b });
      const c = eo((s - 2.4) / .6); if (c > 0) txt("Du findest es oben im Menü unter „Premium“", 0, 172, 20, "#b9c6ea", { w: 600, a: c });
      void k;
    });
  }
  function render(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    let sc = 0, a = 0, d = 0;
    const seq = [[0, T.BOARD, (l) => sceneOpen(l, t)], [T.BOARD, T.PROF, (l) => sceneBoard(l, t)], [T.PROF, T.PREM, (l) => sceneProfile(l, t)], [T.PREM, T.LOOK, (l) => sceneLogo(l, t)],
      [T.LOOK, T.GAMES, (l) => sceneLook(l, t)], [T.GAMES, T.GIVE, (l) => sceneGames(l, t)], [T.GIVE, T.END, (l) => sceneGive(l, t)], [T.END, DUR, (l) => sceneEnd(l, t)]];
    for (let i = 0; i < seq.length; i++) {
      if (t >= seq[i][1] && i < seq.length - 1) continue;
      sc = i; a = seq[i][0]; d = seq[i][1] - seq[i][0]; ctx.save(); ctx.globalAlpha = i === 0 ? env(t - a, d, .01, .5) : env(t - a, d, .5, i === seq.length - 1 ? 1.2 : .5); seq[i][2](t - a); ctx.restore(); break;
    }
    if (sc > 0 && sc < 7) flash(t - a, 0, .25, .3);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .8); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (t < .6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / .6})`; ctx.fillRect(0, 0, W, H); }
  }

  function finish() {
    if (ended) return; ended = true; mark();
    try { if (window.mokiStat) window.mokiStat("intro", "premium"); } catch (e) {}
    pi.classList.add("out"); blocked.forEach(el => { try { el.inert = false; } catch (e) {} });
    if (stopKeys) removeEventListener("keydown", stopKeys, true);
    removeEventListener("resize", resize);
    setTimeout(() => pi.remove(), 1000);
  }
  async function start() {
    pi = document.createElement("div"); pi.id = "pi";
    pi.setAttribute("role", "dialog"); pi.setAttribute("aria-modal", "true"); pi.setAttribute("aria-label", "Moki Premium, Einleitung");
    pi.style.cssText = "position:fixed;inset:0;z-index:2147482900;background:#05060f;transition:opacity .9s ease";
    pi.innerHTML = '<canvas aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas><p style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Neu in Moki: Bestenliste, Profil, Moki Premium mit neuen Farben und exklusive Spiele. Zum Schluss: Wer bis zum 24. Dezember die meisten Glücksflocken sammelt, bekommt Premium gratis. Das dauert etwa 50 Sekunden.</p>';
    const st = document.createElement("style"); st.textContent = "#pi.out{opacity:0;pointer-events:none}"; pi.appendChild(st);
    document.body.appendChild(pi);
    cv = pi.querySelector("canvas"); ctx = cv.getContext("2d"); resize(); addEventListener("resize", resize);
    blocked = [...document.body.children].filter(el => el !== pi && el.tagName !== "SCRIPT" && el.tagName !== "STYLE");
    blocked.forEach(el => { try { el.inert = true; } catch (e) {} });
    stopKeys = e => { e.preventDefault(); e.stopPropagation(); }; addEventListener("keydown", stopKeys, true);
    pi.addEventListener("contextmenu", e => e.preventDefault());
    await Promise.race([Promise.all(PREM().slice(0, 5).map(g => loadImg(g.image).then(i => { IMG.set(g.image, i); }))), new Promise(r => setTimeout(r, 4000))]);
    if (TEST) { window.__MOKI_PI = { render, DUR, T, finish }; render(0); return; }
    let t = 0, last = performance.now(); const hard = setTimeout(finish, (DUR + 20) * 1000);
    (function frame(now) {
      const dt = (now - last) / 1000; t += Math.min(dt, .1); last = now;
      try { render(Math.min(t, DUR)); } catch (e) { clearTimeout(hard); finish(); return; }
      if (t < DUR) requestAnimationFrame(frame); else { clearTimeout(hard); finish(); }
    })(last);
  }
  // Erst starten, wenn keine andere Einleitung, kein Erklaerfenster und kein Dialog offen ist
  const busy = () => root.classList.contains("mi-on") || !!document.querySelector("#mi, #lupd, #moki-terms, #intro.on, .modal, #ann, .ann-ov");
  let waited = 0;
  (function wait() {
    if (document.hidden || busy()) { waited++; if (waited < 4000) return void setTimeout(wait, 500); return; }
    setTimeout(() => { if (busy()) return wait(); start().catch(finish); }, 900);
  })();
})();
