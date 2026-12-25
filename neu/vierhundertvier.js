  // ---------- 404: eine kleine Welt mit Spiel. Das "o" aus dem Moki-Logo springt ueber Vieren. nf.js entscheidet, wann die Seite erscheint. ----------
  function nfTips(path) {   // Was war wohl gemeint? Seiten und Spiele mit aehnlichem Namen
    const q = norm((path.replace(/[?#].*$/, "") + "/" + path.replace(/^[^#]*/, "")).split(/[\/#]/).filter(x => x && !/^(spiel|play|g|kreation)$/i.test(x)).pop() || ""); if (q.length < 3) return [];
    const d = t => { const n = norm(t); return n === q ? 0 : n.startsWith(q) || q.startsWith(n) && n.length > 3 ? 1 : lev(q, n); }, lim = Math.max(2, Math.floor(q.length * .34));
    const pg = ["__board", "__shop", "__prem", "__fav", "__cre", ...new Set(games.map(g => g.category).filter(Boolean))].map(c => ({ c, t: label(c), v: d(label(c)) }));
    return pg.concat(games.map(g => ({ g, t: g.title, v: Math.min(d(g.title), d(g.id)) }))).filter(x => x.v <= lim).sort((a, b) => a.v - b.v).slice(0, 3);
  }
  window.MOKI_404 = function (path) {
    const el = document.createElement("div"), tips = nfTips(path), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, touch = matchMedia("(pointer:coarse)").matches; el.id = "nf"; el.className = "nx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Seite nicht gefunden");
    const lg = document.querySelector("header .logo svg"); el.innerHTML = `<canvas aria-hidden="true"></canvas><button class="nx-st" type="button" aria-label="Spiel starten und springen"></button><div class="nx-lg">${lg ? lg.outerHTML.replace(/mlg/g, "nxlg") : ""}</div><p class="nx-sc" hidden><b>0</b><span></span></p>
      <div class="nx-tx"><h1>Diese Seite gibt es nicht</h1><p class="nx-p"><span>${esc(path)}</span></p><p class="nx-h">Aber wenn du schon mal hier bist: ${touch ? "Tippe oben" : "Klick oben oder drück die Leertaste"} und spring über die Vieren.</p>
      ${tips.length ? `<div class="nx-t"><h2>Meintest du</h2>${tips.map((x, i) => `<button type="button" data-nx="${i}">${x.g ? `<img src="${esc(x.g.image || "")}" alt="">` : `<i>${catIcon(x.c)}</i>`}<span>${esc(x.t)}</span></button>`).join("")}</div>` : ""}
      <div class="nx-a"><button class="n-b go big" type="button" data-nx="home">Zur Startseite</button><button class="n-b glass big" type="button" data-nx="rnd">${ic("mix")}Zufälliges Spiel</button></div></div>`;
    const under = [...document.body.children].filter(x => x.id !== "moki-terms" && !x.inert && !/^(SCRIPT|STYLE)$/.test(x.tagName)); under.forEach(x => { x.inert = true; }); document.body.appendChild(el);
    const cv = el.querySelector("canvas"), g = cv.getContext("2d"), sc = el.querySelector(".nx-sc"), css = getComputedStyle(document.documentElement), cA = css.getPropertyValue("--accent").trim() || "#00e5a8", cB = css.getPropertyValue("--accent2").trim() || "#ffd23f";
    // Welt: x nach rechts, y nach oben ab dem Boden, Einheit unabhaengig vom Geraet
    let W = 0, k = 1, R = 1, GY = 0, st = "idle", hx = 0, y = 0, vy = 0, rot = 0, sp = 0, cam = 0, ob = [], n = 0, sq = 0, dead = 0, next = 0, t0 = performance.now(), raf = 0, best = store.get("moki-404", 0);
    const HR = 37, G = 2500, JV = 960, home = () => W / 2;
    const fit = () => { R = Math.min(devicePixelRatio || 1, 2); const w = el.clientWidth, h = el.clientHeight; GY = Math.round(h * (h < 480 ? .4 : h < 760 ? .46 : .5)); k = Math.max(.42, Math.min(1.3, GY / 330, w / 430)); W = w / k; cv.width = w * R; cv.height = h * R; el.style.setProperty("--gy", GY + "px"); if (st === "idle") reset(); };
    const reset = () => { hx = home(); y = 0; vy = 0; rot = 0; sp = 0; cam = 0; n = 0; dead = 0; ob = [{ x: hx - 104, h: 106 }, { x: hx + 104, h: 106 }]; };
    const paintSc = m => { sc.hidden = false; sc.querySelector("b").textContent = n; sc.querySelector("span").textContent = m; };
    function jump() {
      if (st === "dead") { if (performance.now() - dead < 450) return; reset(); st = "idle"; }
      if (st === "idle") { st = "run"; sp = 330; next = hx + Math.max(W * .75, 520); paintSc(best ? "Rekord " + best : "Los!"); }
      if (y < 6) { vy = JV; y = Math.max(y, 6); sq = -.16; }
    }
    function crash() { st = "dead"; dead = performance.now(); vy = 420; const neu = n > best; if (neu) { best = n; store.set("moki-404", n); } paintSc(neu ? "Neuer Rekord! Nochmal?" : best ? "Rekord " + best + ". Nochmal?" : "Nochmal?"); }
    function four(x, h, tilt) {   // die 4 im Stil des Logos: runde, dicke Striche
      const w = h * .74, lw = h * .2; g.save(); g.translate(x, 0); if (tilt) g.rotate(tilt); g.lineCap = g.lineJoin = "round"; g.lineWidth = lw;
      const p = () => { g.beginPath(); g.moveTo(w * .1, -h + lw / 2); g.lineTo(-w / 2 + lw / 2, -h * .34); g.lineTo(w / 2 - lw / 2, -h * .34); g.moveTo(w * .2, -h * .6); g.lineTo(w * .2, -lw / 2); g.stroke(); };
      g.save(); g.translate(h * .05, 0); g.strokeStyle = "#7a86d8"; p(); g.restore(); g.strokeStyle = "#f1f3ff"; p(); g.restore();
    }
    function hero() {
      const s = 1 + sq, py = -(y + HR * (1 - sq * .4)); g.save(); g.translate(hx, py); g.scale(1 - sq * .7, s); g.rotate(rot);
      const gr = g.createLinearGradient(-HR, -HR, HR, HR); gr.addColorStop(0, cA); gr.addColorStop(1, cB); g.strokeStyle = gr; g.lineWidth = 19; g.beginPath(); g.arc(0, 0, HR - 9.5, 0, 7); g.stroke();
      g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); g.moveTo(-5.5, -10); g.lineTo(11, 0); g.lineTo(-5.5, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    const hill = (off, base, amp, len, col, bottom) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, bottom); for (let x = 0; x <= W + 24; x += 24) { const a = (x + off) / len; g.lineTo(x, -base - amp * (Math.sin(a) + .5 * Math.sin(a * 2.3 + 1))); } g.lineTo(W + 24, bottom); g.fill(); };
    function draw(t) {
      const top = GY / k; g.setTransform(R * k, 0, 0, R * k, 0, GY * R); const sky = g.createLinearGradient(0, -top, 0, 0); sky.addColorStop(0, "#0a0d2b"); sky.addColorStop(.55, "#1c1f63"); sky.addColorStop(1, "#57389a"); g.fillStyle = sky; g.fillRect(0, -top, W, top + 1);
      g.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const x = ((i * 197.3 - cam * .03) % W + W) % W, yy = top * (.3 + .7 * ((i * 73.7) % 100) / 100); g.globalAlpha = .25 + .45 * Math.abs(Math.sin(t * .0008 + i * 1.7)); g.beginPath(); g.arc(x, -yy, i % 5 ? 1.1 : 1.9, 0, 7); g.fill(); } g.globalAlpha = 1;
      const mx = W * .68, my = -top * .7; g.fillStyle = "#ffe9b0"; g.beginPath(); g.arc(mx, my, 27, 0, 7); g.fill(); g.fillStyle = "#f1cf85"; [[-9, -6, 6], [8, 7, 4.5], [5, -12, 3.5]].forEach(c => { g.beginPath(); g.arc(mx + c[0], my + c[1], c[2], 0, 7); g.fill(); });
      hill(cam * .12, 62, 26, 190, "#3a2c86", 0); hill(cam * .28 + 400, 26, 17, 120, "#2a2470", 0);
      const by2 = (el.clientHeight - GY) / k; g.fillStyle = "#10153f"; g.fillRect(0, 0, W, by2 + 2); g.fillStyle = cA; g.fillRect(0, 0, W, 7); g.fillStyle = "#0b8f78"; for (let x = -((cam % 46) + 46) % 46; x < W; x += 46) { g.beginPath(); g.moveTo(x, 7); g.lineTo(x + 23, 15); g.lineTo(x + 46, 7); g.fill(); }
      ob.forEach(o => four(o.x, o.h, o.tilt || 0)); const sh = Math.max(.25, 1 - y / 260); g.fillStyle = "#05071c55"; g.beginPath(); g.ellipse(hx, 4, HR * .8 * sh, 4 * sh, 0, 0, 7); g.fill(); hero();
    }
    let last = t0;
    function loop(t) {
      if (!el.isConnected) { under.forEach(x => { x.inert = false; }); removeEventListener("resize", fit); document.removeEventListener("keydown", key, true); return; } raf = requestAnimationFrame(loop);
      const dt = Math.min(.034, (t - last) / 1000); last = t; const run = st === "run";
      if (run) { sp = Math.min(690, sp + 9 * dt); const dx = sp * dt; cam += dx; ob.forEach(o => { o.x -= dx; }); next -= dx; hx += (Math.max(HR + 26, Math.min(W * .24, 210)) - hx) * Math.min(1, dt * 1.6); rot += dx / HR;
        if (next < W + 60) { const two = n > 5 && Math.random() < .28, h = 66 + Math.random() * 26; ob.push({ x: next, h, c: 1 }); if (two) ob.push({ x: next + h * .82, h }); next += sp * (1.05 + Math.random() * .75) + (two ? 60 : 0); }
        ob.forEach(o => { if (!o.ok && o.x + o.h * .37 < hx - HR) { o.ok = 1; if (o.c) { n++; sc.querySelector("b").textContent = n; } } const w = o.h * .25, ex = Math.max(o.x - w, Math.min(hx, o.x + w)), ey = Math.min(o.h * .86, y + HR); if (st === "run" && o.x > hx - 160 && Math.hypot(hx - ex, y + HR - ey) < HR * .82 && !(o.h === 106)) { o.tilt = .22; crash(); } }); ob = ob.filter(o => o.x > -90);
      } else if (st === "idle" && !calm) { const a = (t - t0) / 1000 % 3.4; if (a < dt * 1.5 && y < 1) { vy = 520; sq = -.1; } rot *= .92; }
      else if (st === "dead") rot -= dt * 2 * Math.max(0, 1 - (t - dead) / 700);
      if (y > 0 || vy > 0) { vy -= G * dt; y += vy * dt; if (y <= 0) { y = 0; if (vy < -200) sq = Math.min(.24, -vy / 4200); vy = 0; } } sq += -sq * Math.min(1, dt * 11);
      draw(t);
    }
    const key = e => { if ((e.key === " " || e.key === "ArrowUp") && !(e.target.closest && e.target.closest("#nf .nx-tx button"))) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) jump(); } };
    const leave = f => { if (window.MOKI_LOC) { MOKI_LOC.clear(); dispatchEvent(new Event("hashchange")); under.forEach(x => { x.inert = false; }); if (f) f(); } else location.assign("/"); };
    el.querySelector(".nx-st").addEventListener("pointerdown", e => { e.preventDefault(); jump(); });
    el.addEventListener("click", e => { const b = e.target.closest("[data-nx]"); if (!b) return; e.stopPropagation(); const v = b.dataset.nx, x = tips[v]; leave(v === "home" ? null : v === "rnd" ? () => { const l = games.filter(q => q.image); spin(l[Math.floor(Math.random() * l.length)], openGame); } : () => x.g ? detail(x.g.id) : go(x.c)); });
    addEventListener("resize", fit); document.addEventListener("keydown", key, true); fit(); raf = requestAnimationFrame(loop); el.tabIndex = -1; el.focus({ preventScroll: true }); return el;
  };
