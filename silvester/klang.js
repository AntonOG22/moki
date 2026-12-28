
  // ---------- Silvester 2026: Ton ----------
  // Echte Aufnahmen: klaenge.mp3 enthaelt alle Ausschnitte hintereinander (Zeiten in klaenge.json), musik.mp3 die Musik der Mitternachtsshow.
  // Quellen und Lizenzen: silvester/ton/QUELLEN.md. Zu hoeren ist erst etwas, wenn man einmal getippt hat, das verlangen die Browser.
  const Klang = (() => {
    const klemm = NYE.klemm, hol = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    return class Klang {
      // wahl: { f: Feuerwerk an, m: Musik an }
      constructor(wahl) {
        this.wahl = wahl;
        this.an = !!(wahl.f || wahl.m);
        this.c = null;
        this.stimmen = [];
        this.zuletzt = {};
        this.letzterKnall = 0;
        this.max = matchMedia("(pointer:coarse)").matches ? 22 : 36;
      }

      wach() {
        if (!this.an) return null;
        try {
          if (!this.c) {
            const K = window.AudioContext || window.webkitAudioContext;
            if (!K) return null;
            const c = this.c = new K();
            this.laut = c.createGain();
            this.laut.gain.value = .9;
            this.grenze = c.createDynamicsCompressor();   // haelt das Finale unter der Schmerzgrenze
            this.grenze.threshold.value = -14;
            this.grenze.ratio.value = 9;
            this.grenze.attack.value = .004;
            this.grenze.release.value = .22;
            // Weicher Deckel: Was ueber 0,6 liegt, wird sanft rund statt hart abgeschnitten
            const deckel = c.createWaveShaper(), k = new Float32Array(2049);
            for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 3, a = Math.abs(x); k[i] = Math.sign(x) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); }
            deckel.curve = k;
            const vor = c.createGain();
            vor.gain.value = 1 / 3;   // die Kurve reicht bis 3
            this.grenze.connect(vor).connect(deckel).connect(this.laut).connect(c.destination);
            this.effekte = c.createGain();
            this.effekte.gain.value = .72;
            this.fw = c.createGain();   // alles vom Feuerwerk samt Echo, getrennt von der Musik schaltbar
            this.fw.gain.value = this.wahl.f ? 1 : 0;
            this.fw.connect(this.grenze);
            this.effekte.connect(this.fw);
            this.musikL = c.createGain();
            this.musikL.gain.value = this.wahl.m ? .55 : 0;
            this.musikL.connect(this.grenze);
            // Echo der Stadt: ausklingendes Rauschen, nach hinten dumpfer
            const n = Math.floor(c.sampleRate * 2.2), h = c.createBuffer(2, n, c.sampleRate);
            for (let k = 0; k < 2; k++) {
              const d = h.getChannelData(k);
              let t = 0;
              for (let i = 0; i < n; i++) { const q = i / n; t += (Math.random() * 2 - 1 - t) * (.42 - q * .36); d[i] = t * Math.pow(1 - q, 2.6) * (i < c.sampleRate * .05 ? .15 : 1); }
            }
            const hall = c.createConvolver(), hl = c.createGain();
            hall.buffer = h;
            hl.gain.value = .5;
            this.echo = c.createGain();
            this.echo.connect(hall).connect(hl).connect(this.fw);
            const laden = n => hol(TON_DATEN.klaenge).then(a => c.decodeAudioData(a, b => {
              // MP3 bekommt je nach Browser etwas Stille am Anfang. Das Klicken bei 0,2 s zeigt, wie viel
              const d = b.getChannelData(0), r = b.sampleRate;
              let i = 0;
              while (i < r * .29 && Math.abs(d[i]) < .3) i++;
              this.schub = i < r * .29 ? i / r - .2 : 0;
              this.b = b;
            }, () => {})).catch(() => { if (n < 4) setTimeout(() => laden(n + 1), 4000 * n); });   // schlechtes Netz: nochmal versuchen
            laden(1);
          }
          if (this.c.state !== "running") this.c.resume();
          return this.c.state === "running" ? this.c : null;
        } catch (e) { return null; }
      }

      // Einen Ausschnitt spielen. Es wird nie mitten im Ton abgeschnitten: Bei zu vielen Stimmen blendet die aelteste weich aus
      spiel(gruppe, o) {
        const c = this.wach();
        o = o || {};
        if (!c || !this.b) return null;
        const l = KLANG_ZEITEN[gruppe];
        let i = Math.floor(Math.random() * l.length);
        if (l.length > 1 && i === this.zuletzt[gruppe]) i = (i + 1) % l.length;
        this.zuletzt[gruppe] = i;
        const [von, dauer] = l[i], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.in || 0), tempo = o.tempo || 1;
        s.buffer = this.b;
        s.playbackRate.value = tempo;
        g.gain.value = o.laut == null ? 1 : o.laut;
        let ende = g;
        if (o.dumpf) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.dumpf; g.connect(f); ende = f; }
        if (o.seite != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = klemm(o.seite * 2 - 1, -1, 1) * .7; ende.connect(p); ende = p; }
        s.connect(g);
        ende.connect(this.effekte);
        if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; ende.connect(e); e.connect(this.echo); }
        s.start(t, von + (this.schub || 0), dauer);
        const st = { s, g, t };
        this.stimmen.push(st);
        s.onended = () => { this.stimmen = this.stimmen.filter(q => q !== st); };
        if (this.stimmen.length > this.max) {
          const a = this.stimmen.shift();
          a.g.gain.setTargetAtTime(0, c.currentTime, .12);
          try { a.s.stop(c.currentTime + .7); } catch (e) {}
        }
        return st;
      }

      pfeif(dauer, seite) {
        const z = Math.random();
        if (z < .72) this.spiel("start", { laut: .5, tempo: klemm(.95 / dauer, .75, 1.3), seite, echo: .12 });
        else this.spiel("pfeif", { laut: .3, tempo: .9 + Math.random() * .25, seite, echo: .25 });
      }

      knall(gr, effekt, seite) {
        const c = this.wach();
        if (!c) return;
        const jetzt = c.currentTime, eng = jetzt - this.letzterKnall < .06;
        this.letzterKnall = jetzt;
        const gruppe = gr > 1.02 ? "knallG" : gr > .72 ? "knallM" : "knallK";
        // Weit oben am Himmel braucht der Schall einen Moment
        this.spiel(eng && gruppe === "knallG" ? "knallM" : gruppe, { laut: klemm(.42 + gr * .4, .4, 1) * (eng ? .6 : 1), tempo: (gr > 1.02 ? .86 : .96) + Math.random() * .16, seite, echo: .3 + gr * .2, in: .03 + Math.random() * .03 });
        if (gr > .8 && !eng) this.wumms(.5 * gr);
        if ((effekt === "knister" || effekt === "glitzer") && !eng) this.spiel("knister", { laut: effekt === "knister" ? .42 : .2, tempo: .95 + Math.random() * .2, seite, in: .55, echo: .2 });
      }

      // Tiefer Druck unter den grossen Knallen, den Aufnahmen meist nicht haben
      wumms(laut) {
        const c = this.wach();
        if (!c) return;
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .02;
        o.frequency.setValueAtTime(88, t);
        o.frequency.exponentialRampToValueAtTime(32, t + .5);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(.01, laut), t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + .75);
        o.connect(g).connect(this.effekte);
        o.start(t);
        o.stop(t + .8);
      }

      knister() { this.spiel("knister", { laut: .4 }); }

      glocke(tief, laut) {
        const c = this.wach();
        if (!c) return;
        const t = c.currentTime + .01, f = tief ? 130.8 : 329.6;
        [[.5, .6, 4.5], [1, 1, 3.8], [1.19, .55, 3], [1.5, .35, 2.4], [2, .5, 2.2], [2.52, .25, 1.6], [3.01, .22, 1.2], [4.1, .14, .8]].forEach(([m, l, d]) => {
          const o = c.createOscillator(), g = c.createGain();
          o.frequency.value = f * m;
          g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(.17 * l * (laut || 1), t + .008);
          g.gain.exponentialRampToValueAtTime(.0001, t + d);
          o.connect(g);
          g.connect(this.effekte);
          g.connect(this.echo);
          o.start(t);
          o.stop(t + d + .1);
        });
      }

      // Herzschlag und Trommel im Countdown
      schlag(stark) {
        this.wumms(.35 + stark * .65);
        if (stark > .5) this.spiel("knallM", { laut: .2 + stark * .4, tempo: .62, echo: .5, dumpf: 900 });
      }

      // Rauschen, das bis Mitternacht immer hoeher steigt
      anlauf(sek) {
        const c = this.wach();
        if (!c || sek < .3) return;
        const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        s.buffer = b;
        s.loop = true;
        f.type = "bandpass";
        f.Q.value = 1.4;
        f.frequency.setValueAtTime(180, t);
        f.frequency.exponentialRampToValueAtTime(5200, t + sek);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.26, t + sek * .97);
        g.gain.linearRampToValueAtTime(0, t + sek);
        s.connect(f).connect(g).connect(this.effekte);
        s.start(t);
        s.stop(t + sek + .05);
        this.lauf = g;
      }

      // Die Musik wird erst kurz vorher entpackt und danach wieder freigegeben (sie braucht viel Speicher)
      musikLaden() {
        const c = this.wach();
        if (!c || this.m || this.mL) return;
        this.mL = true;
        hol(TON_DATEN.musik).then(a => c.decodeAudioData(a, b => { this.m = b; this.mL = false; }, () => { this.mL = false; this.keine = true; })).catch(() => { setTimeout(() => { this.mL = false; }, 3000); });
      }

      musik(ab) {   // laeuft sie schon richtig, passiert nichts
        const c = this.wach();
        if (!c) return;
        if (!this.m) { if (!this.keine) this.musikLaden(); return; }
        if (this.ms) { if (Math.abs(c.currentTime - this.mt - ab) < .2) return; this.musikAus(.1); }
        if (ab >= this.m.duration - .2) return;
        const s = c.createBufferSource(), g = c.createGain();
        s.buffer = this.m;
        g.gain.setValueAtTime(ab < .3 ? 1 : .0001, c.currentTime);
        if (ab >= .3) g.gain.linearRampToValueAtTime(1, c.currentTime + .4);
        s.connect(g).connect(this.musikL);
        s.start(0, Math.max(0, ab));
        this.ms = s;
        this.mg = g;
        this.mt = c.currentTime - ab;
      }

      musikAus(sek) {
        if (!this.ms) return;
        const c = this.c, s = this.ms;
        this.mg.gain.setTargetAtTime(0, c.currentTime, (sek || 1) / 3);
        try { s.stop(c.currentTime + (sek || 1) + .3); } catch (e) {}
        this.ms = null;
      }

      ruhe() {
        this.musikAus(.8);
        this.m = null;
        if (this.lauf) { try { this.lauf.gain.cancelScheduledValues(0); this.lauf.gain.setTargetAtTime(0, this.c.currentTime, .1); } catch (e) {} this.lauf = null; }
        this.stimmen.forEach(s => { s.g.gain.setTargetAtTime(0, this.c.currentTime, .25); });
      }

      schalten(wahl, wecken) {   // wecken nur nach einem Tippen, sonst wuerden die Klaenge schon auf der Startseite geladen
        this.wahl = wahl;
        this.an = !!(wahl.f || wahl.m);
        if (this.c) {
          this.fw.gain.setTargetAtTime(wahl.f ? 1 : 0, this.c.currentTime, .04);
          this.musikL.gain.setTargetAtTime(wahl.m ? .55 : 0, this.c.currentTime, .08);
        }
        if (this.an && wecken) this.wach();
      }
    };
  })();
