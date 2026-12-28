
  // ---------- Silvester 2026: Himmel, Stadt und Ton ----------
  // Wird von silvester/bauen.py in das neue Design eingesetzt. Dieser Teil kennt Moki nicht, er malt und klingt nur.
  const NYE = (() => {
    const TAU = Math.PI * 2;
    const ruhig = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
    const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

    // Zufall mit Startwert: gleiche Stadt, gleiche Vorschau, gleiche Show bei allen
    const wuerfel = s => () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const FARBEN = {
      gold: ["Gold", "#ffd23f"],
      mint: ["Mint", "#00e5a8"],
      rosa: ["Rosa", "#ff7ac6"],
      rot: ["Rot", "#ff4d5e"],
      blau: ["Blau", "#4d9dff"],
      lila: ["Lila", "#a58aff"],
      orange: ["Orange", "#ff9345"],
      weiss: ["Silber", "#f4f1ff"],
      bunt: ["Bunt", ""]
    };
    const BUNT = ["#ffd23f", "#00e5a8", "#ff7ac6", "#ff4d5e", "#4d9dff", "#a58aff", "#ff9345"];

    // Punkte aus einem Schriftzug lesen, damit Raketen Woerter schreiben koennen
    const wortSpeicher = {};
    function wort(text, dicht) {
      const k = text + dicht;
      if (wortSpeicher[k]) return wortSpeicher[k];
      const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
      c.width = 420;
      c.height = 130;
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      let g = 112;
      do {
        x.font = `900 ${g}px Unbounded,Inter,sans-serif`;
        g -= 4;
      } while (x.measureText(text).width > 400 && g > 20);
      x.fillText(text, 210, 68);
      const d = x.getImageData(0, 0, 420, 130).data, p = [];
      for (let j = 0; j < 130; j += dicht) {
        for (let i = (j / dicht) % 2 ? dicht / 2 | 0 : 0; i < 420; i += dicht) {
          if (d[(j * 420 + i) * 4 + 3] > 120) p.push({ x: (i - 210) / 150, y: (j - 65) / 150, c: j > 65 ? 1 : 0, l: 1.35, h: 1 });
        }
      }
      return (wortSpeicher[k] = p);
    }

    // Jede Form gibt Richtungen zurueck: x und y bis etwa 1, c = Farbe eins oder zwei, l = Lebensdauer, t = Schweif, s = Schwere
    const FORMEN = {
      kugel: ["Kugel", (n, r) => Array.from({ length: n }, (_, i) => {
        const h = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - h * h) * (.94 + r() * .08);
        return { x: Math.cos(a) * q, y: h * (.94 + r() * .08), c: i % 3 ? 0 : 1, l: 1 };
      })],
      ring: ["Ring", (n, r) => Array.from({ length: n }, (_, i) => {
        const innen = i % 4 === 0, a = i / n * TAU * (innen ? 4 : 1), q = innen ? .34 + r() * .08 : 1;
        const x = Math.cos(a) * q, y = Math.sin(a) * q * .46;
        return { x: x * .95 - y * .3, y: x * .3 + y * .95, c: innen ? 1 : 0, l: 1.05 };
      })],
      palme: ["Palme", (n, r) => {
        const p = [];
        for (let a = 0; a < 9; a++) {
          const w = -Math.PI / 2 + (a - 4) * .43;
          for (let k = 0; k < n / 9; k++) {
            const q = .35 + k / (n / 9) * .75;
            p.push({ x: Math.cos(w + (r() - .5) * .05) * q, y: Math.sin(w) * q, c: k > n / 14 ? 1 : 0, l: 1.3, t: 2.2, s: 1.7 });
          }
        }
        return p;
      }],
      herz: ["Herz", n => Array.from({ length: n }, (_, i) => {
        const a = i / n * TAU, q = i % 4 === 0 ? .55 : 1;
        return { x: Math.pow(Math.sin(a), 3) * q, y: -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * q, c: q < 1 ? 1 : 0, l: 1.25, h: 1 };
      })],
      stern: ["Stern", n => Array.from({ length: n }, (_, i) => {
        const v = i / n * 10, e = Math.floor(v), f = v - e;
        const pkt = k => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? .42 : 1.05; return [Math.cos(a) * q, Math.sin(a) * q]; };
        const a = pkt(e), b = pkt(e + 1);
        return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, c: i % 5 ? 0 : 1, l: 1.2, h: 1 };
      })],
      spirale: ["Spirale", n => Array.from({ length: n }, (_, i) => {
        const q = Math.sqrt((i + 1) / n), a = q * 7.5 + (i % 3) * TAU / 3;
        return { x: Math.cos(a) * q, y: Math.sin(a) * q, c: i % 3 === 0 ? 1 : 0, l: 1.15 };
      })],
      weide: ["Goldregen", (n, r) => Array.from({ length: n }, (_, i) => {
        const a = i / n * TAU, q = .45 + r() * .6;
        return { x: Math.cos(a) * q, y: Math.sin(a) * q * .8 - .15, c: r() < .25 ? 1 : 0, l: 2, t: 3, s: 1.5 };
      })],
      blume: ["Blüte", n => Array.from({ length: n }, (_, i) => {
        const a = i / n * TAU, mitte = i % 6 === 0, q = mitte ? .22 : .5 + .5 * Math.abs(Math.sin(a * 2.5));
        return { x: Math.cos(a) * q, y: Math.sin(a) * q, c: mitte ? 1 : 0, l: 1.2, h: 1 };
      })],
      moki: ["Moki", () => wort("moki", 7)],
      krone: ["Krone", n => Array.from({ length: n }, (_, i) => {
        const e = [[-1, .6], [-1, -.35], [-.5, .1], [0, -.75], [.5, .1], [1, -.35], [1, .6], [-1, .6]];
        const v = i / n * 7, k = Math.floor(v), f = v - k;
        return { x: e[k][0] + (e[k + 1][0] - e[k][0]) * f, y: e[k][1] + (e[k + 1][1] - e[k][1]) * f, c: k === 6 ? 1 : 0, l: 1.3, h: 1 };
      })],
      jahr: ["2027", () => wort("2027", 7)]
    };
    const EFFEKTE = { klar: "Klar", knister: "Knistern", glitzer: "Glitzern", doppel: "Doppelt" };

    // Kleine Vorschau einer Rakete als SVG (Auswahl, Chatkarte)
    function bildchen(d, klasse) {
      const r = wuerfel(7), voll = d.f === "moki" || d.f === "jahr";
      const p = FORMEN[d.f][1](d.f === "palme" || d.f === "weide" ? 54 : 44, r), k = voll ? 30 : 38;
      const farbe = (q, i) => { const n = q.c ? d.b : d.a; return n === "bunt" ? BUNT[i % BUNT.length] : FARBEN[n][1]; };
      const teile = p.map((q, i) => {
        const x = q.x * k, y = q.y * k, f = farbe(q, i);
        if (voll) return i % 2 ? "" : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" fill="${f}"/>`;
        if (q.h) return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.3" fill="${f}"/>`;
        return `<path d="M${(x * .55).toFixed(1)} ${(y * .55).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${f}" stroke-width="2.4" stroke-linecap="round"/>`;
      }).join("");
      return `<svg class="${klasse || "y-bild"}" viewBox="-50 -50 100 100" aria-hidden="true">${teile}</svg>`;
    }

    // Weicher Lichtschein je Farbe, einmal gemalt und dann nur noch kopiert
    const scheine = {};
    function schein(f) {
      if (scheine[f]) return scheine[f];
      const c = document.createElement("canvas"), x = c.getContext("2d");
      c.width = c.height = 96;
      const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, f);
      g.addColorStop(.25, f + "66");
      g.addColorStop(1, f + "00");
      x.fillStyle = g;
      x.fillRect(0, 0, 96, 96);
      return (scheine[f] = c);
    }

    // ---------- Der Himmel: Raketen steigen, platzen und spiegeln sich im Wasser ----------
    class Himmel {
      constructor(cv, o) {
        this.cv = cv;
        this.x = cv.getContext("2d");
        this.o = o || {};
        this.funken = [];
        this.raketen = [];
        this.lichter = [];
        this.namen = [];
        this.guete = ruhig() ? .45 : 1;
        this.lang = 0;
        this.r = Math.random;
        this.an = false;
        this.groesse();
      }

      groesse() {
        const w = this.cv.clientWidth || 300, h = this.cv.clientHeight || 300;
        const d = Math.min(this.o.dpr || 1.75, devicePixelRatio || 1);
        if (this.W === w && this.H === h && this.d === d) return false;
        this.W = w;
        this.H = h;
        this.d = d;
        this.cv.width = Math.round(w * d);
        this.cv.height = Math.round(h * d);
        this.ufer = h * (this.o.ufer || .86);
        this.mass = Math.min(w * .5, h * .42);
        return true;
      }

      start() {
        if (this.an) return;
        this.an = true;
        this.zuletzt = performance.now();
        const lauf = t => {
          if (!this.an) return;
          if (!this.cv.isConnected) { this.an = false; return; }
          const dt = Math.min(.05, (t - this.zuletzt) / 1000);
          this.zuletzt = t;
          // Ruckelt es laenger, gibt es weniger Funken statt weniger Bilder
          this.lang = this.lang * .95 + dt * .05;
          if (this.lang > .026) this.guete = Math.max(.4, this.guete - .004);
          else if (this.lang < .018 && !ruhig()) this.guete = Math.min(1, this.guete + .001);
          if (this.o.takt) this.o.takt(dt, t);
          this.schritt(dt);
          this.malen(t);
          requestAnimationFrame(lauf);
        };
        requestAnimationFrame(lauf);
      }

      stopp() { this.an = false; }

      leer() {
        this.funken = [];
        this.raketen = [];
        this.lichter = [];
        this.namen = [];
      }

      // x und y als Anteil der Flaeche. n = Name, der neben der Explosion erscheint
      rakete(x, y, d, o) {
        o = o || {};
        const px = klemm(x, .04, .96) * this.W, py = klemm(y, .08, .8) * this.ufer;
        const von = px + (this.r() - .5) * this.W * .12, dauer = o.dauer || .75 + (1 - y) * .55;
        this.raketen.push({ x0: von, y0: this.ufer, x1: px, y1: py, x: von, y: this.ufer, t: 0, T: dauer, d, n: o.n || "", g: o.g || 1, still: o.still, w: this.r() * 9 });
        if (!o.still && this.o.ton) this.o.ton.pfeif(dauer, px / this.W);
      }

      farbe(d, q, i) {
        const n = q.c ? d.b : d.a;
        return n === "bunt" ? BUNT[(i * 5 + (this.r() * 2 | 0)) % BUNT.length] : FARBEN[n][1];
      }

      platzen(x, y, d, o) {
        o = o || {};
        const voll = d.f === "moki" || d.f === "jahr", gr = [0, .62, .82, 1.04][d.g || 2] * (o.g || 1);
        const R = voll ? Math.min(this.mass * gr * .72, this.W * .33) : this.mass * gr * .7, n = Math.round((voll ? 0 : [0, 90, 150, 220][d.g || 2]) * this.guete);
        const p = FORMEN[d.f][1](Math.max(24, n), this.r), sprung = voll && this.guete < .8 ? 2 : 1, drehen = !voll && p[0] && p[0].h ? (this.r() - .5) * .3 : 0;
        const grenze = this.o.max || 2400, co = Math.cos(drehen), si = Math.sin(drehen);
        for (let i = 0; i < p.length && this.funken.length < grenze; i += sprung) {
          const q = p[i], brems = q.h ? 3.1 : 2.1, v = R * brems, vx = (q.x * co - q.y * si) * v, vy = (q.x * si + q.y * co) * v;
          this.funken.push({
            x, y, vx, vy, b: brems, f: this.farbe(d, q, i), t: 0, T: (q.l || 1) * (1.25 + this.r() * .5), w: (q.t ? 2 : 2.7) * klemm(this.mass / 260, .8, 1.3),
            s: (q.s || (q.h ? .35 : 1)) * this.mass * .16, z: q.t || 1, e: d.e, k: this.r()
          });
        }
        // Kern: ein paar schnelle weisse Funken und ein Lichtschein, der den Himmel mitfaerbt
        if (!voll) for (let i = 0; i < 26 * this.guete; i++) { const a = this.r() * TAU, v = R * (1 + this.r() * 1.6); this.funken.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, b: 3.4, f: "#fffbe8", t: 0, T: .3 + this.r() * .35, w: 2, s: 10, z: 1.6, k: 1 }); }
        const lf = this.farbe(d, { c: 0 }, 0);
        this.lichter.push({ x, y, r: R * 2.3, f: lf, t: 0, T: 1.5, a: .3 }, { x, y, r: R * .8, f: "#fff3d6", t: 0, T: .3, a: .5 });
        if (d.e === "doppel" && !o.zweit) this.spaeter(.32, () => this.platzen(x, y, { ...d, a: d.b, b: d.a, g: 1 }, { zweit: 1, g: o.g }));
        if (o.n) this.namen.push({ x, y, n: o.n, t: 0, T: 2.6 });
        if (!o.still && this.o.ton) this.o.ton.knall(gr, d.e, x / this.W);
        if (this.o.platzt && !o.zweit) this.o.platzt(d, x, y);
      }

      spaeter(s, f) {
        this.warte = this.warte || [];
        this.warte.push({ s, f });
      }

      schritt(dt) {
        if (this.warte && this.warte.length) {
          this.warte.forEach(w => { w.s -= dt; });
          const jetzt = this.warte.filter(w => w.s <= 0);
          this.warte = this.warte.filter(w => w.s > 0);
          jetzt.forEach(w => w.f());
        }
        for (let i = this.raketen.length - 1; i >= 0; i--) {
          const r = this.raketen[i];
          r.t += dt;
          const p = Math.min(1, r.t / r.T), e = 1 - Math.pow(1 - p, 2.1);
          r.x = r.x0 + (r.x1 - r.x0) * e + Math.sin(r.t * 14 + r.w) * 1.5 * (1 - p);
          r.y = r.y0 + (r.y1 - r.y0) * e;
          if (this.r() < .8 * this.guete) this.funken.push({ x: r.x, y: r.y, vx: (this.r() - .5) * 16, vy: 26 + this.r() * 30, b: 1.5, f: "#ffcf8a", t: 0, T: .35 + this.r() * .3, w: 1.3, s: 20, z: 1, k: 0 });
          if (p >= 1) {
            this.raketen.splice(i, 1);
            this.platzen(r.x1, r.y1, r.d, { n: r.n, g: r.g, still: r.still });
          }
        }
        const neu = [];
        let j = 0;
        for (let i = 0; i < this.funken.length; i++) {
          const f = this.funken[i];
          f.t += dt;
          if (f.t >= f.T) {
            if (f.e === "knister" && f.k < .5 * this.guete) for (let k = 0; k < 4; k++) { const a = this.r() * TAU; neu.push({ x: f.x, y: f.y, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, b: 4, f: "#fff3c4", t: 0, T: .22 + this.r() * .16, w: 1.4, s: 10, z: 1, k: 1 }); }
            continue;
          }
          const br = Math.exp(-f.b * dt);
          f.vx *= br;
          f.vy = f.vy * br + f.s * dt * (1 + f.t);
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.y > this.ufer) continue;
          this.funken[j++] = f;
        }
        this.funken.length = j;
        if (neu.length && this.funken.length < (this.o.max || 2400)) this.funken.push(...neu);
        this.lichter = this.lichter.filter(l => (l.t += dt) < l.T);
        this.namen = this.namen.filter(l => (l.t += dt) < l.T);
      }

      malen(t) {
        const x = this.x, d = this.d;
        x.setTransform(d, 0, 0, d, 0, 0);
        x.globalCompositeOperation = "source-over";
        x.globalAlpha = 1;
        x.clearRect(0, 0, this.W, this.H);
        x.globalCompositeOperation = "lighter";
        x.lineCap = "round";
        for (const l of this.lichter) {
          x.globalAlpha = (l.a || .42) * Math.pow(1 - l.t / l.T, 1.6);
          x.drawImage(schein(l.f), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
        }
        for (const f of this.funken) {
          const p = f.t / f.T;
          let a = p < .55 ? 1 : 1 - (p - .55) / .45;
          if (f.e === "glitzer" && p > .3) a *= .25 + .75 * Math.abs(Math.sin(t * .02 + f.k * 40));
          if (a < .03) continue;
          x.globalAlpha = a;
          x.strokeStyle = f.f;
          x.lineWidth = f.w * (1 - p * .45);
          x.beginPath();
          x.moveTo(f.x, f.y);
          x.lineTo(f.x - f.vx * .075 * f.z - .01, f.y - f.vy * .075 * f.z);
          x.stroke();
          if (p < .8 && f.T > .7 && this.guete > .55) {   // leuchtender Kopf
            const g = f.w * 4.6;
            x.globalAlpha = a * .5 * Math.min(1, p * 7);   // am Anfang liegen alle uebereinander, das waere zu grell
            x.drawImage(schein(f.f), f.x - g, f.y - g, g * 2, g * 2);
          }
        }
        for (const r of this.raketen) {
          x.globalAlpha = .9;
          x.drawImage(schein("#ffd98a"), r.x - 15, r.y - 15, 30, 30);
        }
        x.globalCompositeOperation = "source-over";
        x.textAlign = "center";
        for (const n of this.namen) {
          const p = n.t / n.T, g = klemm(this.mass * .11, 17, 34);
          x.globalAlpha = p < .15 ? p / .15 : p > .65 ? (1 - p) / .35 : 1;
          x.font = `800 ${g}px Unbounded,Inter,sans-serif`;
          x.fillStyle = "#fff";
          x.shadowColor = "#070a24";
          x.shadowBlur = 12;
          const halb = x.measureText(n.n).width / 2 + 10;
          x.fillText(n.n, klemm(n.x, halb, Math.max(halb, this.W - halb)), n.y + g * .35 - p * 12);
          x.shadowBlur = 0;
        }
        if (this.o.dazu) this.o.dazu(x, t);
        // Spiegelung: der Himmel gestaucht und in Streifen verschoben
        const h = this.H - this.ufer;
        if (h > 6 && this.funken.length) {
          const st = 7, sh = h / st;
          x.globalAlpha = .5;
          for (let i = 0; i < st; i++) {
            const vers = Math.sin(t * .0022 + i * 1.7) * (1.5 + i), quelle = this.ufer - (i + 1) * sh * 3.4;
            if (quelle < 0) break;
            x.save();
            x.translate(vers, this.ufer + (i + 1) * sh);
            x.scale(1, -1);
            x.drawImage(this.cv, 0, quelle * d, this.W * d, sh * 3.4 * d, 0, 0, this.W, sh);
            x.restore();
          }
        }
        x.globalAlpha = 1;
      }
    }

    // ---------- Die Moki-Stadt: steht fest und wird nur bei neuer Groesse gemalt ----------
    function stadt(cv, o) {
      const W = cv.clientWidth || 300, H = cv.clientHeight || 300, d = Math.min(2, devicePixelRatio || 1), x = cv.getContext("2d"), r = wuerfel(2027);
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      x.setTransform(d, 0, 0, d, 0, 0);
      const ufer = H * (o.ufer || .86), U = klemm(Math.min(H * .2, W * .28), 46, 170), daecher = [];
      const haus = (px, b, h, f, licht, art) => {
        x.fillStyle = f;
        x.fillRect(px, ufer - h, b + .6, h);
        if (art === 1) { x.beginPath(); x.moveTo(px, ufer - h); x.lineTo(px + b / 2, ufer - h - b * .32); x.lineTo(px + b, ufer - h); x.fill(); }
        if (art === 2) { x.fillRect(px + b * .3, ufer - h - 9, b * .2, 10); x.fillRect(px + b * .62, ufer - h - 5, b * .14, 6); }
        if (art === 3) { x.fillRect(px + b / 2 - 1, ufer - h - b * .5, 2, b * .5); }
        const fw = 4, fh = 6, sp = 11, ze = 15;
        for (let zy = ufer - h + 11; zy < ufer - 12; zy += ze) {
          for (let zx = px + 7; zx < px + b - 8; zx += sp) {
            const w = r();
            if (w > licht) continue;
            x.fillStyle = w < licht * .12 ? "#00e5a8" : w < licht * .3 ? "#ffb36b" : "#ffdf9a";
            x.globalAlpha = .25 + r() * .55;
            x.fillRect(zx, zy, fw, fh);
            x.globalAlpha = 1;
          }
        }
      };
      // hinten: hell und dunstig, vorn: dunkel mit flachen Daechern fuer die Gaeste
      for (let px = -10; px < W;) { const b = U * (.3 + r() * .4), h = U * (.75 + r() * .95); haus(px, b, h, "#272262", .16, r() < .3 ? 3 : 0); px += b + 1; }
      for (let px = -20; px < W;) { const b = U * (.4 + r() * .45), h = U * (.5 + r() * .65); haus(px, b, h, "#191a4c", .3, r() * 4 | 0); px += b + 2; }
      const tx = W * (W > 640 ? .82 : .8), tb = U * .44, th = U * 1.62;
      const anz = Math.max(5, Math.min(9, Math.floor(W / 96))), breit = W / anz;
      for (let i = 0; i < anz; i++) {
        const b = breit * (.74 + r() * .2), h = U * (.26 + r() * .34), px = i * breit + (breit - b) / 2;
        haus(px, b, h, "#0d1038", .22, 0);
        x.fillStyle = "#1d2160";
        x.fillRect(px - 2, ufer - h - 3, b + 4, 4);
        if (Math.abs(px + b / 2 - tx) > tb * 1.25) daecher.push({ x: px + b / 2, y: ufer - h - 3 });
      }
      // Uhrturm mit dem Moki-O
      x.fillStyle = "#10133f";
      x.fillRect(tx - tb / 2, ufer - th, tb, th);
      x.fillRect(tx - tb * .62, ufer - th - 5, tb * 1.24, 7);
      x.beginPath();
      x.moveTo(tx - tb * .5, ufer - th - 5);
      x.lineTo(tx, ufer - th - tb * .95);
      x.lineTo(tx + tb * .5, ufer - th - 5);
      x.fill();
      x.fillRect(tx - 1, ufer - th - tb * 1.3, 2, tb * .5);
      x.fillStyle = "#ffdf9a";
      for (let i = 0; i < 3; i++) { x.globalAlpha = .7; x.fillRect(tx - 3, ufer - th * .52 + i * 20, 6, 11); }
      x.globalAlpha = 1;
      // Wasser
      const g = x.createLinearGradient(0, ufer, 0, H);
      g.addColorStop(0, "#1a1a55aa");
      g.addColorStop(1, "#070a24e6");
      x.fillStyle = g;
      x.fillRect(0, ufer, W, H - ufer);
      x.fillStyle = "#ffdf9a";
      for (let i = 0; i < W / 13; i++) { x.globalAlpha = .05 + r() * .15; x.fillRect(r() * W, ufer + 3 + r() * (H - ufer) * .7, 6 + r() * 20, 1.2); }
      x.globalAlpha = 1;
      return { daecher, uhr: { x: tx, y: ufer - th + tb * .52, r: tb * .43 }, ufer };
    }

    function sterne(cv) {
      const W = cv.clientWidth || 300, H = cv.clientHeight || 300, d = Math.min(2, devicePixelRatio || 1), x = cv.getContext("2d"), r = wuerfel(31);
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      x.setTransform(d, 0, 0, d, 0, 0);
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#070a24");
      g.addColorStop(.5, "#15124a");
      g.addColorStop(.8, "#4b2470");
      g.addColorStop(1, "#a3486f");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#fff";
      for (let i = 0; i < W * H / 3600; i++) {
        const y = r() * r() * H * .8;
        x.globalAlpha = .15 + r() * .6;
        x.beginPath();
        x.arc(r() * W, y, .4 + r() * .9, 0, TAU);
        x.fill();
      }
      x.globalAlpha = 1;
    }

    // Ohne WebGL2 laeuft die Show mit einfachen Raketen: Diese Effekte gibt es dann nur in klein
    const P = Himmel.prototype, NAMEN = Object.keys(FARBEN);
    const nah = f => NAMEN.find(n => FARBEN[n][1] === f) || "gold";
    P.fontaene = P.vorhang = P.welle = P.drohnen = () => {};
    P.komet = function (x, w, f, o) { if (this.r() < .3) this.rakete(x + w / 160, .3, { f: "kugel", a: nah(f), b: "weiss", g: 1, e: "klar" }, { still: true }); };
    P.kamuro = function (x, y) { this.platzen(x * this.W, y * this.ufer, { f: "weide", a: "gold", b: "gold", g: 3, e: "glitzer" }, { g: 1.7 }); };
    P.schrift = P.zahl = function (t) { this.namen.push({ x: this.W / 2, y: this.ufer * .3, n: t, t: 0, T: 2 }); };
    P.funkeln = function (x, y) { this.lichter.push({ x, y, r: 34, f: "#8a84c9", t: 0, T: .5 }); };
    P.ende = P.stopp;

    return { TAU, FARBEN, BUNT, FORMEN, EFFEKTE, Himmel, wort, bildchen, stadt, sterne, wuerfel, klemm, ruhig, schein };
  })();
