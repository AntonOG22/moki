  // ---------- 404: eine kleine Welt mit Spiel. Das "o" aus dem Moki-Logo springt ueber Vieren (Spiel: nfGame). nf.js entscheidet, wann die Seite erscheint. ----------
  function nfTips(path) {   // Was war wohl gemeint? Seiten und Spiele mit aehnlichem Namen
    const q = norm((path.replace(/[?#].*$/, "") + "/" + path.replace(/^[^#]*/, "")).split(/[\/#]/).filter(x => x && !/^(spiel|play|g|kreation)$/i.test(x)).pop() || ""); if (q.length < 3) return [];
    const d = t => { const n = norm(t); return n === q ? 0 : n.startsWith(q) || q.startsWith(n) && n.length > 3 ? 1 : lev(q, n); }, lim = Math.max(2, Math.floor(q.length * .34));
    const pg = ["__board", "__shop", "__prem", "__fav", "__cre", ...new Set(games.map(g => g.category).filter(Boolean))].map(c => ({ c, t: label(c), v: d(label(c)) }));
    return pg.concat(games.map(g => ({ g, t: g.title, v: Math.min(d(g.title), d(g.id)) }))).filter(x => x.v <= lim).sort((a, b) => a.v - b.v).slice(0, 3);
  }
  // Das Spiel. Laengen in eigenen Einheiten (der Held ist 74 breit), x zaehlt in der Welt nach rechts, y nach oben ab dem Boden.
  // step(dt) rechnet, draw(...) malt. step kommt ohne Bildschirm aus, so kann ein Test es im Zeitraffer spielen.
  const NF = { R: 37, G: 2700, GH: 1350, J: 900, J2: 800, HOLD: .2 };
  function nfGame(W0) {
    const g = { st: "idle", W: W0, x: 0, y: 0, vy: 0, sp: 0, rot: 0, sq: 0, jumps: 0, hold: false, ht: 0, buf: 0, coy: 0, safe: 0, shield: false, pts: 0, fours: 0, coins: 0, ob: [], co: [], pit: [], pu: [], pop: [], dust: [], trail: [], hit: 0, shake: 0, t: 0, next: 0, nr: 0, last: "", dusk: 0 };
    const rnd = (a, b) => a + Math.random() * (b - a), max = () => Math.min(620, 300 + g.W * .45);
    // Striche der 4 (wie im Logo rund und dick) als Strecken in der Welt, fuer Bild und Kollision dieselben
    const segs = o => { const h = o.h, w = h * .74, l = h * .1, c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), py = o.t === "roll" ? h / 2 : 0, P = (x, y) => [o.x + x * c + (y - py) * s, (o.y || 0) + py - x * s + (y - py) * c]; return [[P(w * .1, h - l), P(-w / 2 + l, h * .34)], [P(-w / 2 + l, h * .34), P(w / 2 - l, h * .34)], [P(w * .2, h * .6), P(w * .2, l)]]; };
    const dist = (px, py, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); };
    const overPit = () => g.pit.some(p => g.x > p.a + 8 && g.x < p.b - 8);
    const arc = (x, w, h, n) => { for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1; g.co.push({ x: x + q * w / 2, y: 58 + h * (1 - q * q) }); } };
    const line = (x, n, y) => { for (let i = 0; i < n; i++) g.co.push({ x: x + i * 44, y: y || 40 }); };
    // Naechstes Stueck Strecke. Neue Arten kommen nach und nach dazu
    function spawn() {
      const n = g.nr++, v = g.sp, L = [["klein", 3]]; if (n > 1) L.push(["gross", 2]); if (n > 3) L.push(["loch", 2.2]); if (n > 5) L.push(["flug", 2]); if (n > 7) L.push(["zwei", 2]); if (n > 11) L.push(["roll", 1.8]); if (n > 16) L.push(["treppe", 1.4]);
      const l = L.filter(q => q[0] !== g.last || q[0] === "klein"); let r = Math.random() * l.reduce((a, q) => a + q[1], 0), k = l[0][0]; for (const q of l) { r -= q[1]; if (r <= 0) { k = q[0]; break; } } g.last = k;
      let x = g.next, end = x; const add = (dx, h, o) => { g.ob.push(Object.assign({ x: x + dx, h, a: 0, y: 0, t: "steh", nr: n }, o)); };
      if (k === "klein") { add(0, rnd(60, 78)); if (Math.random() < .55) arc(x, v * .5, 105, 5); }
      if (k === "gross") { add(0, rnd(104, 120)); if (Math.random() < .5) arc(x, v * .46, 165, 5); }
      if (k === "zwei") { const h = rnd(58, 68); add(0, h); add(h * .86, h); end += h * .86; arc(x + h * .43, v * .55, 120, 5); }
      if (k === "treppe") { add(0, 58); add(64, 92); end += 64; arc(x + 40, v * .55, 150, 5); }
      if (k === "loch") { const b = rnd(.3, .42) * v; g.pit.push({ a: x, b: x + b, nr: n }); end += b; arc(x + b / 2, b + 40, 95, 5); }
      if (k === "flug") { add(0, rnd(64, 74), { t: "flug", y: 104, y0: 104, f: rnd(0, 6) }); line(x - 88, 5, 36); }
      if (k === "roll") add(v * .32, 72, { t: "roll", v: -v * .3 });
      if (n && n % 17 === 9 && !g.shield) g.pu.push({ x: end + v * .55, y: 74 }); else if (Math.random() < .25) line(end + v * .5, 4, 40);
      g.next = end + v * rnd(1.16 - Math.min(.2, n * .004), 1.62 - Math.min(.4, n * .008)) + (k === "roll" ? v * .35 : 0);
    }
    g.reset = () => { Object.assign(g, { st: "idle", x: 0, y: 0, vy: 0, sp: 0, rot: 0, sq: 0, jumps: 0, hold: false, buf: 0, safe: 0, shield: false, pts: 0, fours: 0, coins: 0, co: [], pit: [], pu: [], pop: [], dust: [], trail: [], hit: 0, nr: 0, last: "", dusk: 0 }); g.ob = [{ x: -106, h: 108, a: 0, y: 0, t: "steh", z: 1 }, { x: 106, h: 108, a: 0, y: 0, t: "steh", z: 1 }]; };
    g.start = () => { g.st = "run"; g.sp = 345; g.next = 720; g.ob.forEach(o => { o.z = 0; }); g.ob[0].ok = 1; g.vy = 1060; g.jumps = 1; g.sq = -.2; g.hold = false; };   // der erste Sprung geht von allein ueber die rechte 4
    g.tap = () => { g.hold = true; g.buf = .13; }; g.up = () => { g.hold = false; };
    const say = (t, x, y) => g.pop.push({ t, x, y, l: 1 }), puff = (n, x) => { for (let i = 0; i < n; i++) g.dust.push({ x: x + rnd(-16, 16), y: rnd(2, 8), vx: rnd(-90, 30), vy: rnd(20, 90), l: 1, r: rnd(4, 9) }); };
    function hurt(o) {   // getroffen: mit Schild fliegt die 4 weg, ohne ist Schluss
      if (g.shield) { g.shield = false; g.safe = 1.1; g.shake = .5; say("Schild weg!", g.x, g.y + 120); if (o) { o.dead = 1; o.vx = g.sp + 260; o.vy = 620; o.w = 9; } else { g.y = 0; g.vy = 1120; g.jumps = 1; } return; }
      g.st = "over"; g.hit = .09; g.shake = 1; g.hold = false; if (o) { o.fall = 1; g.vy = Math.max(g.vy, 380); } }
    g.step = dt => {
      g.t += dt; g.shake = Math.max(0, g.shake - dt * 3.2); g.sq -= g.sq * Math.min(1, dt * 12);
      if (g.hit > 0) { g.hit -= dt; return; } const run = g.st === "run", over = g.st === "over";
      if (run) {
        g.sp = Math.min(max(), g.sp + 5.5 * dt); g.x += g.sp * dt; g.rot += g.sp * dt / NF.R; g.safe = Math.max(0, g.safe - dt); g.dusk += (Math.floor(g.pts / 200) - g.dusk) * Math.min(1, dt * .8); while (g.next < g.x + g.W * 1.25 + 200) spawn();
        const ground = g.y <= 0 && g.vy <= 0 && !overPit(); g.coy = ground ? .08 : g.coy - dt; g.buf -= dt; if (ground) g.jumps = 0;
        if (g.buf > 0 && g.coy > 0 && g.jumps === 0) { g.vy = NF.J; g.y = Math.max(0, g.y); g.jumps = 1; g.ht = NF.HOLD; g.buf = 0; g.coy = 0; g.sq = -.2; puff(4, g.x - 12); }
        else if (g.buf > 0 && g.jumps < 2 && g.coy <= 0) { g.vy = NF.J2; g.jumps = 2; g.ht = NF.HOLD * .6; g.buf = 0; g.sq = -.16; g.trail.push({ x: g.x, y: g.y + 6, l: 1, ring: 1 }); }
      } else if (over) g.rot -= dt * 3 * Math.max(0, g.sq + .6);
      // senkrecht: wer haelt, springt hoeher
      if (g.y > 0 || g.vy > 0 || run && overPit() || g.y < 0) {
        const up = g.hold && g.ht > 0 && g.vy > 0; if (up) g.ht -= dt; g.vy -= (up ? NF.GH * .5 : NF.G) * dt; const y0 = g.y; g.y += g.vy * dt;
        if (g.y <= 0 && y0 >= 0 && !(g.st !== "idle" && overPit())) { g.y = 0; if (g.vy < -260 && !over) { g.sq = Math.min(.15, -g.vy / 7000); if (run) puff(5, g.x); } g.vy = over && g.vy < -200 ? -g.vy * .38 : 0; }
        if (run && g.y < -70) { if (g.shield) hurt(); else { g.st = "over"; g.shake = .8; g.hold = false; } } if (g.y < -400) { g.y = -400; g.vy = 0; }
        if (run && g.y > 20 && Math.floor(g.t * 30) !== g.tk) { g.tk = Math.floor(g.t * 30); g.trail.push({ x: g.x, y: g.y, l: 1 }); }
      }
      const cy = g.y + NF.R;
      g.ob.forEach(o => {
        if (o.t === "flug" && !o.fall && !o.dead) o.y = o.y0 + Math.sin(g.t * 4 + o.f) * 7; if (o.t === "roll" && !o.fall && !o.dead && run && o.x < g.x + g.W) { o.x += o.v * dt; o.a += o.v * dt / (o.h * .45); }
        if (o.dead) { o.x += o.vx * dt; o.vy -= 1700 * dt; o.y += o.vy * dt; o.a += o.w * dt; return; } if (o.fall) { o.a += (1.35 - o.a) * Math.min(1, dt * 5); return; } if (!run) return;
        if (!o.ok && o.x + o.h * .4 < g.x - NF.R) { o.ok = 1; g.fours++; g.pts += 10; say("+10", o.x, Math.max(120, o.y + o.h + 24)); }
        if (g.safe <= 0 && Math.abs(o.x - g.x) < 130 && segs(o).some(q => dist(g.x, cy, q) < NF.R - 3 + o.h * .1)) hurt(o);
      });
      if (run) { g.pit.forEach(p => { if (!p.ok && p.b < g.x - 10 && g.st === "run") { p.ok = 1; g.pts += 10; say("+10", p.b, 130); } });
        g.co = g.co.filter(c => { if (Math.hypot(c.x - g.x, c.y - cy) < NF.R + 15) { g.coins++; g.pts += 5; g.trail.push({ x: c.x, y: c.y - NF.R, l: .8, coin: 1 }); return false; } return c.x > g.x - g.W; });
        g.pu = g.pu.filter(c => { if (Math.hypot(c.x - g.x, c.y - cy) < NF.R + 24) { g.shield = true; say("Schild!", c.x, c.y + 60); return false; } return c.x > g.x - g.W; });
        g.ob = g.ob.filter(o => o.x > g.x - g.W && o.y > -500); g.pit = g.pit.filter(p => p.b > g.x - g.W); }
      const f = (l, r) => l.filter(q => (q.l -= dt * r) > 0); g.pop = f(g.pop, 1.3); g.trail = f(g.trail, 3.6); g.dust = f(g.dust, 2.4); g.dust.forEach(d => { d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 120 * dt; }); g.pop.forEach(q => { q.y += 46 * dt; });
    };
    g.segs = segs; g.reset(); return g;
  }
  // Farben des Himmels: Nacht, Morgen, Tag, Abend (alle 200 Punkte weiter)
  const NFC = [["#0a0d2b", "#1c1f63", "#57389a", "#3a2c86", "#2a2470"], ["#1f2a78", "#7a4bb5", "#ff9e8a", "#8a4aa0", "#5a3488"], ["#1c5fc4", "#3f97e8", "#a5e2f5", "#3f86c9", "#2b62a8"], ["#2b1d63", "#b03d7c", "#ffb35c", "#7c2f75", "#4d2161"]].map(l => l.map(c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16))));
  window.MOKI_404 = function (path) {
    const el = document.createElement("div"), tips = nfTips(path), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, touch = matchMedia("(pointer:coarse)").matches; el.id = "nf"; el.className = "nx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Seite nicht gefunden");
    const lg = document.querySelector("header .logo svg"); el.innerHTML = `<canvas aria-hidden="true"></canvas><button class="nx-st" type="button" aria-label="Spiel starten und springen"></button><div class="nx-lg">${lg ? lg.outerHTML.replace(/mlg/g, "nxlg") : ""}</div><div class="nx-sc" hidden><b>0</b><span></span></div><p class="nx-hi" hidden></p>
      <div class="nx-go" hidden><p></p><b></b><span></span><div><button class="n-b go big" type="button" data-nx="again">Nochmal</button><button class="n-b glass big" type="button" data-nx="home">Zur Startseite</button></div></div>
      <div class="nx-tx"><h1>Diese Seite gibt es nicht</h1><p class="nx-p"><span>${esc(path)}</span></p><p class="nx-h">Aber wenn du schon mal hier bist: ${touch ? "Tippe oben" : "Klick oben oder drück die Leertaste"} und spring über die Vieren.</p>
      ${tips.length ? `<div class="nx-t"><h2>Meintest du</h2>${tips.map((x, i) => `<button type="button" data-nx="${i}">${x.g ? `<img src="${esc(x.g.image || "")}" alt="">` : `<i>${catIcon(x.c)}</i>`}<span>${esc(x.t)}</span></button>`).join("")}</div>` : ""}
      <div class="nx-a"><button class="n-b go big" type="button" data-nx="home">Zur Startseite</button><button class="n-b glass big" type="button" data-nx="rnd">${ic("mix")}Zufälliges Spiel</button></div></div>`;
    const under = [...document.body.children].filter(x => x.id !== "moki-terms" && !x.inert && !/^(SCRIPT|STYLE)$/.test(x.tagName)); under.forEach(x => { x.inert = true; }); document.body.appendChild(el);
    const $n = q => el.querySelector(q), cv = $n("canvas"), c = cv.getContext("2d"), sc = $n(".nx-sc"), hint = $n(".nx-hi"), card = $n(".nx-go"), css = getComputedStyle(document.documentElement), cA = css.getPropertyValue("--accent").trim() || "#00e5a8", cB = css.getPropertyValue("--accent2").trim() || "#ffd23f";
    const G = nfGame(900); el._spiel = G; let R = 1, cw = 0, ch = 0, GY = 0, k = 1, W = 900, hx = 450, best = store.get("moki-404-p", 0), over = 0, shown = -1, hn = -1, z = 0, acc = 0, last = performance.now();
    const aim = p => { const y = p ? ch * (ch < 480 ? .8 : cw < 600 ? .72 : .76) : ch * (ch < 480 ? .4 : ch < 760 ? .46 : .5); return [y, Math.max(.4, Math.min(p ? 1.45 : 1.3, y / (p ? 410 : 330), cw / 440))]; };
    const view = () => { const a = aim(false), b = aim(true), e = z * z * (3 - 2 * z); GY = a[0] + (b[0] - a[0]) * e; k = a[1] + (b[1] - a[1]) * e; W = cw / k; G.W = cw / b[1]; hx = W / 2 + (Math.max(NF.R + 30, Math.min(W * .24, 230)) - W / 2) * e; };
    const fit = () => { cw = el.clientWidth; ch = el.clientHeight; R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (cw * ch))); cv.width = cw * R; cv.height = ch * R; el.style.setProperty("--gy", Math.round(aim(false)[0]) + "px"); view(); };
    const mode = () => { const s = G.st; el.classList.toggle("play", s !== "idle"); sc.hidden = s === "idle"; card.hidden = s !== "over"; if (s !== "run") hint.hidden = true; };
    function press() {
      if (G.st === "over") { if (performance.now() - over < 550) return; G.reset(); G.start(); shown = hn = -1; return mode(); }
      if (G.st === "idle") { G.start(); shown = hn = -1; return mode(); } G.tap();
    }
    function done() { over = performance.now(); const neu = G.pts > best; if (neu) { best = G.pts; store.set("moki-404-p", best); } card.querySelector("p").textContent = neu ? "Neuer Rekord!" : best ? "Rekord: " + best : ""; card.querySelector("b").textContent = G.pts; card.querySelector("span").textContent = `${G.fours} ${G.fours === 1 ? "Vier" : "Vieren"}, ${G.coins} ${G.coins === 1 ? "Münze" : "Münzen"}`; card.classList.toggle("neu", neu); mode(); }
    // ---------- Malen ----------
    const mix = (i, a) => { const n = NFC.length, d = G.dusk, f = d - Math.floor(d), p = NFC[Math.floor(d) % n][i], q = NFC[(Math.floor(d) + 1) % n][i]; return `rgba(${p.map((v, j) => Math.round(v + (q[j] - v) * f)).join()},${a == null ? 1 : a})`; }, day = () => { const d = G.dusk % 4; return Math.max(0, 1 - Math.abs(d - 2)); };
    const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
    function four(o, cam) {
      const S = G.segs(o), l = o.h * .2; c.lineCap = c.lineJoin = "round"; c.lineWidth = l; const P = (dx, dy) => { c.beginPath(); c.moveTo(S[0][0][0] - cam + dx, -S[0][0][1] + dy); c.lineTo(S[0][1][0] - cam + dx, -S[0][1][1] + dy); c.lineTo(S[1][1][0] - cam + dx, -S[1][1][1] + dy); c.moveTo(S[2][0][0] - cam + dx, -S[2][0][1] + dy); c.lineTo(S[2][1][0] - cam + dx, -S[2][1][1] + dy); c.stroke(); };
      const [m1, m2] = o.t === "flug" ? ["#ffb8c9", "#c9486f"] : o.t === "roll" ? ["#ffd9a0", "#d07a2c"] : ["#f3f5ff", "#7a86d8"];
      if (o.t === "flug") { const f = Math.sin(G.t * 18) * .5, x = o.x - cam, y = -(o.y + o.h * .66); [-1, 1].forEach(s => { c.save(); c.translate(x + s * o.h * .26, y); c.scale(s, 1); c.rotate(-.35 + f); c.fillStyle = s < 0 ? "#fff" : "#ffe3ea"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(o.h * .3, -o.h * .42, o.h * .62, -o.h * .16); c.quadraticCurveTo(o.h * .4, o.h * .06, 0, o.h * .12); c.fill(); c.restore(); }); }
      c.strokeStyle = m2; P(o.h * .05, 0); c.strokeStyle = m1; P(0, 0);
      // Gesicht auf dem Querbalken: schlaeft, bis es losgeht
      const a = S[1][0], b = S[1][1], ux = (b[0] - a[0]), uy = (b[1] - a[1]); [.24, .56].forEach(q => { const x = a[0] + ux * q - cam, y = -(a[1] + uy * q), r = o.h * .052; c.fillStyle = c.strokeStyle = "#171c4d"; if (o.z || o.fall || o.dead) { c.lineWidth = o.h * .028; c.beginPath(); if (o.z) c.arc(x, y - r * .4, r, .3, 2.84); else { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); } c.stroke(); } else { circ(x, y, r); c.fill(); c.fillStyle = "#fff"; circ(x - r * .35, y - r * .35, r * .36); c.fill(); } });
    }
    function hero(cam) {
      const x = G.x - cam, y = -(G.y + NF.R * (1 - Math.max(0, G.sq) * .5)); if (G.safe > 0 && Math.floor(G.t * 14) % 2) return; c.save(); c.translate(x, y); c.scale(1 + G.sq * .7, 1 - G.sq); c.rotate(G.rot);
      const q = c.createLinearGradient(-NF.R, -NF.R, NF.R, NF.R); q.addColorStop(0, cA); q.addColorStop(1, cB); c.fillStyle = "#10153f"; circ(0, 0, 22); c.fill(); c.strokeStyle = q; c.lineWidth = 18; circ(0, 0, NF.R - 9); c.stroke(); c.strokeStyle = "#ffffff66"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, NF.R - 6, -2.6, -1.7); c.stroke();
      c.fillStyle = c.strokeStyle = "#fff"; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); c.moveTo(-5.5, -9.5); c.lineTo(10.5, 0); c.lineTo(-5.5, 9.5); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (G.shield) { c.strokeStyle = "#8be9ff"; c.fillStyle = "#8be9ff2e"; c.lineWidth = 3.5; circ(x, y, NF.R + 11 + Math.sin(G.t * 6) * 1.5); c.fill(); c.stroke(); }
    }
    const coin = (x, y, r, f) => { const s = Math.abs(Math.cos(f)) * .85 + .15; c.save(); c.translate(x, y); c.scale(s, 1); c.fillStyle = "#e08a10"; circ(0, 1.6, r); c.fill(); c.fillStyle = "#ffcf3a"; circ(0, 0, r); c.fill(); c.fillStyle = "#fff3b8"; circ(0, 0, r * .66); c.fill(); c.fillStyle = "#e08a10"; c.beginPath(); c.moveTo(-r * .2, -r * .34); c.lineTo(r * .38, 0); c.lineTo(-r * .2, r * .34); c.fill(); c.restore(); };
    const hill = (off, b, a, len, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-10, 2); for (let x = -10; x <= W + 26; x += 18) { const q = (x + off) / len; c.lineTo(x, -b - a * (Math.sin(q) + .5 * Math.sin(q * 2.3 + 1))); } c.lineTo(W + 26, 2); c.fill(); };
    function draw() {
      const cam = G.x - hx, top = GY / k, deep = (ch - GY) / k, s = calm ? 0 : G.shake * G.shake * 9; c.setTransform(R * k, 0, 0, R * k, Math.sin(G.t * 90) * s * R, (GY + Math.cos(G.t * 77) * s) * R); const D = day();
      const sky = c.createLinearGradient(0, -top, 0, 0); sky.addColorStop(0, mix(0)); sky.addColorStop(.55, mix(1)); sky.addColorStop(1, mix(2)); c.fillStyle = sky; c.fillRect(-20, -top - 20, W + 40, top + 22);
      c.fillStyle = "#fff"; for (let i = 0; i < 48 && D < .95; i++) { const x = ((i * 197.3 - cam * .03) % W + W) % W; c.globalAlpha = (1 - D) * (.25 + .45 * Math.abs(Math.sin(G.t * .8 + i * 1.7))); circ(x, -top * (.26 + .72 * ((i * 73.7) % 100) / 100), i % 5 ? 1.1 : 1.9); c.fill(); } c.globalAlpha = 1;
      const mx = W * .68, my = -top * .72; c.fillStyle = D > .5 ? "#fff2a8" : "#ffe9b0"; circ(mx, my, 27 + D * 6); c.fill(); if (D < .5) { c.fillStyle = "#f1cf85"; [[-9, -6, 6], [8, 7, 4.5], [5, -12, 3.5]].forEach(q => { circ(mx + q[0], my + q[1], q[2]); c.fill(); }); }
      c.fillStyle = `rgba(255,255,255,${.07 + D * .5})`; for (let i = 0; i < 5; i++) { const L = Math.max(W, 760) + 300, x = ((i * L / 5 + i * 23 - cam * .07) % L + L) % L - 150, y = -top * (.5 + (i * 37 % 40) / 100); c.beginPath(); c.arc(x, y, 17, 0, 7); c.arc(x + 24, y - 9, 22, 0, 7); c.arc(x + 50, y, 16, 0, 7); c.rect(x, y, 50, 17); c.fill(); }
      hill(cam * .12, 70, 28, 190, mix(3)); hill(cam * .26 + 400, 34, 18, 120, mix(4)); const L = W + 240; for (let i = 0; i < 8; i++) { const x = ((i * 223 + i * i * 31 - cam * .5) % L + L) % L - 120, h = 46 + i * 29 % 40; c.fillStyle = mix(4); c.fillRect(x - 3, -16, 6, 18); c.fillStyle = D > .4 ? "#1d8f79" : "#1b3d70"; c.beginPath(); c.moveTo(x, -h - 14); c.quadraticCurveTo(x + 24, -h * .45, x + 21, -13); c.quadraticCurveTo(x, -7, x - 21, -13); c.quadraticCurveTo(x - 24, -h * .45, x, -h - 14); c.fill(); }
      // Boden mit Loechern
      const seg = []; let a = cam - 30; G.pit.slice().sort((p, q) => p.a - q.a).forEach(p => { if (p.b > cam - 30 && p.a < cam + W + 30) { seg.push([a, p.a]); a = p.b; } }); seg.push([a, cam + W + 30]);
      c.fillStyle = "#10153f"; c.fillRect(-20, 0, W + 40, deep + 20); if (seg.length > 1) { const q = c.createLinearGradient(0, 0, 0, Math.min(210, deep)); q.addColorStop(0, mix(2)); q.addColorStop(.16, "#2a1f6b"); q.addColorStop(.55, "#0b0e30"); q.addColorStop(1, "#10153f"); c.fillStyle = q; c.fillRect(-20, 0, W + 40, Math.min(210, deep)); } if (G.y < 0 && G.y > -230) { c.globalAlpha = Math.min(1, (G.y + 230) / 110); hero(cam); c.globalAlpha = 1; }
      seg.forEach(([p, q]) => { const x = p - cam, w = q - p; if (w <= 0) return; c.save(); c.beginPath(); c.rect(x, -1, w, deep + 20); c.clip(); c.fillStyle = "#10153f"; c.fillRect(x, 0, w, deep + 20); c.fillStyle = "#18205a"; for (let i = Math.floor(p / 74); i * 74 < q; i++) { const r = Math.abs(i * 7919 % 13); c.beginPath(); c.ellipse(i * 74 + r * 4 - cam, 34 + r * 7, 9 + r * .8, 5 + r * .3, 0, 0, 7); c.fill(); } c.fillStyle = "#0b8f78"; for (let i = Math.floor(p / 46); i * 46 < q; i++) { const u = i * 46 - cam; c.beginPath(); c.moveTo(u, 7); c.lineTo(u + 23, 16); c.lineTo(u + 46, 7); c.fill(); } c.fillStyle = "#232c78"; if (p > cam - 30) c.fillRect(x, 8, 5, 130); if (q < cam + W + 30) c.fillRect(x + w - 5, 8, 5, 130); c.fillStyle = cA; c.fillRect(x, 0, w, 8); c.restore(); });
      G.trail.forEach(q => { const x = q.x - cam, y = -(q.y + NF.R); c.globalAlpha = q.l * (q.coin || q.ring ? .8 : .2); if (q.coin || q.ring) { c.strokeStyle = q.coin ? "#ffe58a" : "#fff"; c.lineWidth = 3 * q.l; if (q.ring) { c.beginPath(); c.ellipse(x, -q.y, 20 + (1 - q.l) * 34, 6 + (1 - q.l) * 7, 0, 0, 7); } else circ(x, y, 14 + (1 - q.l) * 22); c.stroke(); } else { c.fillStyle = cA; circ(x, y, NF.R * (.45 + q.l * .45)); c.fill(); } }); c.globalAlpha = 1;
      if (G.y >= 0) { const h = Math.max(.25, 1 - G.y / 260); c.fillStyle = "#05071c55"; c.beginPath(); c.ellipse(hx, 4, NF.R * .8 * h, 4 * h, 0, 0, 7); c.fill(); }
      G.co.forEach(q => { const x = q.x - cam; if (x > -30 && x < W + 30) coin(x, -q.y - Math.sin(G.t * 3 + q.x * .02) * 3, 15, G.t * 3 + q.x * .01); });
      G.pu.forEach(q => { const x = q.x - cam, y = -q.y - Math.sin(G.t * 3) * 5; c.fillStyle = "#8be9ff33"; c.strokeStyle = "#8be9ff"; c.lineWidth = 3; circ(x, y, 25); c.fill(); c.stroke(); c.fillStyle = "#dff8ff"; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 12, y - 9); c.quadraticCurveTo(x + 12, y + 8, x, y + 15); c.quadraticCurveTo(x - 12, y + 8, x - 12, y - 9); c.closePath(); c.fill(); });
      G.ob.forEach(o => { const x = o.x - cam; if (x > -140 && x < W + 140) four(o, cam); }); if (G.y >= 0) hero(cam);
      G.dust.forEach(d => { c.globalAlpha = d.l * .4; c.fillStyle = "#dfe5ff"; circ(d.x - cam, -d.y, d.r * (1.4 - d.l * .5)); c.fill(); });
      c.textAlign = "center"; c.font = '800 21px Inter,"Segoe UI",system-ui,sans-serif'; G.pop.forEach(q => { c.globalAlpha = Math.min(1, q.l * 2); c.lineWidth = 5; c.strokeStyle = "#0a0d2bcc"; c.lineJoin = "round"; const x = Math.max(50, q.x - cam); c.strokeText(q.t, x, -q.y); c.fillStyle = q.t[0] === "+" ? "#fff" : "#a9f0ff"; c.fillText(q.t, x, -q.y); }); c.globalAlpha = 1;
    }
    const HI = touch ? ["Tippen: springen", "Länger halten: höher springen", "In der Luft nochmal tippen: Doppelsprung"] : ["Leertaste oder Klick: springen", "Länger halten: höher springen", "In der Luft nochmal: Doppelsprung"];
    function loop(t) {
      if (!el.isConnected) { under.forEach(x => { x.inert = false; }); removeEventListener("resize", fit); removeEventListener("blur", G.up); document.removeEventListener("keydown", key, true); document.removeEventListener("keyup", keyUp, true); return; } requestAnimationFrame(loop);
      const dt = Math.min(.05, (t - last) / 1000); last = t; const was = G.st; z = Math.max(0, Math.min(1, z + (G.st === "idle" ? -1 : 1) * dt * (calm ? 60 : 1.7))); view();
      if (G.st === "idle" && !calm && G.y <= 0 && G.t % 3 < dt) { G.vy = 430; G.sq = -.1; } acc += dt; while (acc > 1 / 120) { G.step(1 / 120); acc -= 1 / 120; }
      if (was === "run" && G.st === "over") done(); if (G.st === "run") { if (G.pts !== shown) { shown = G.pts; sc.querySelector("b").textContent = shown; sc.querySelector("span").textContent = best ? "Rekord " + best : ""; } const h = G.nr && G.x > 330 ? Math.min(3, Math.floor((G.x - 330) / 1150)) : -1; if (h !== hn) { hn = h; hint.hidden = h < 0 || h > 2; hint.textContent = HI[h] || ""; } }
      draw();
    }
    const btn = e => e.target.closest && e.target.closest("#nf .nx-tx button,#nf .nx-go button"), isK = e => e.key === " " || e.key === "ArrowUp" || e.key === "w";
    const key = e => { if (isK(e) && !btn(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } }, keyUp = e => { if (isK(e)) G.up(); };
    const leave = f => { if (window.MOKI_LOC) { MOKI_LOC.clear(); dispatchEvent(new Event("hashchange")); under.forEach(x => { x.inert = false; }); if (f) f(); } else location.assign("/"); };
    const stage = $n(".nx-st"); stage.addEventListener("pointerdown", e => { e.preventDefault(); press(); }); ["pointerup", "pointercancel", "pointerleave"].forEach(x => stage.addEventListener(x, G.up)); el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("click", e => { const b = e.target.closest("[data-nx]"); if (!b) return; e.stopPropagation(); const v = b.dataset.nx, x = tips[v]; if (v === "again") { over = 0; b.blur(); return press(); } leave(v === "home" ? null : v === "rnd" ? () => { const l = games.filter(q => q.image); spin(l[Math.floor(Math.random() * l.length)], openGame); } : () => x.g ? detail(x.g.id) : go(x.c)); });
    addEventListener("resize", fit); addEventListener("blur", G.up); document.addEventListener("keydown", key, true); document.addEventListener("keyup", keyUp, true); fit(); requestAnimationFrame(loop); el.tabIndex = -1; el.focus({ preventScroll: true }); return el;
  };
