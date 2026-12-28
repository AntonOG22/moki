
  // ---------- Silvester 2026: Ablauf der Mitternachtsshow ----------
  // Zeit in Sekunden ab Mitternacht. Die Musik hat 76 Schlaege pro Minute, Schlag 0 liegt bei 0,16 s, der grosse Einsatz nach der Stille genau auf Schlag 100.
  // Jeder Eintrag im Plan ist [Zeit, Funktion]. Gewuerfelt wird mit festem Startwert: Alle sehen dieselbe Show, nur die Namen sind die eigenen Freunde.
  const SHOW = (() => {
    const T0 = .16, TAKT = .78956, b = k => T0 + k * TAKT, { wuerfel, wort, FORMEN } = NYE;
    const LANG = 149, FINALE = b(100), ENDE_F = b(164);

    // Bilder fuer die Drohnen: Punkte von etwa -1 bis 1, c = Farbe
    const flaeche = (pruef, n) => { const p = []; for (let y = -1; y <= 1; y += 2 / n) for (let x = -1.3; x <= 1.3; x += 2 / n) { const c = pruef(x, y); if (c !== false) p.push({ x, y, c: c === true ? 0 : c }); } return p; };
    const herz = () => flaeche((x, y) => { const X = x * 1.15, Y = -y * 1.15 + .12, q = X * X + Y * Y - .62; return q * q * q - X * X * Y * Y * Y * .9 < 0; }, 30);
    const pad = () => flaeche((x, y) => {   // Spielecontroller mit Steuerkreuz und Knoepfen
      const k = Math.max(Math.abs(x) - .72, 0), koerper = Math.hypot(k, Math.max(Math.abs(y + .05) - .16, 0)) < .34, griff = Math.hypot((Math.abs(x) - .84) * 1.1, (y - .34) * .8) < .32; if (!koerper && !griff) return false;
      if (Math.abs(x + .6) < .08 && Math.abs(y + .08) < .24 || Math.abs(y + .08) < .08 && Math.abs(x + .6) < .24) return 1; if (Math.hypot(x - .48, y + .02) < .09 || Math.hypot(x - .74, y + .16) < .09) return 2; return 0; }, 34);
    const ringO = () => flaeche((x, y) => { const r = Math.hypot(x, y); return r > .58 && r < .98 ? (y > 0 ? 0 : 1) : x > -.16 && x < .3 && Math.abs(y) < (.3 - x) * .62 ? 2 : false; }, 32);

    function plan(o) {   // o: { h: Buehne, ton, name, freunde, eigene, zufall, gl }
      const h = o.h, r = wuerfel(20270101), P = [], an = (t, f) => P.push([t, f]), breit = h.W > 800, z = g => ({ ...o.zufall(r), g });
      const rak = (t, x, y, d, q) => { const dauer = (q && q.dauer) || .85; an(t - dauer, () => h.rakete(x, y, d, { dauer, ...q })); };   // platzt genau bei t
      const dach = () => .15 + r() * .45, G = "#ffc040", ORG = "#ff8a2b";

      // ---- Countdown ----
      for (let s = 30; s > 10; s -= s > 20 ? 2 : 1) an(-s, () => o.ton.schlag(s > 20 ? .1 : .25));
      an(-44, () => o.ton.musikLaden()); an(-10, () => o.ton.anlauf(9.6));
      for (let s = 10; s > 0; s--) an(-s, () => { o.ton.schlag(1); h.beben = .35 + (10 - s) * .035; h.zahl(String(s), s > 3 ? ["gold", "orange"] : ["rot", "gold"]); });
      for (let i = 0; i < 16; i++) { const x = .04 + i / 15 * .92; rak(2.15 + Math.abs(i - 7.5) * .13, x, .14 + r() * .34, z(i % 3 ? 2 : 3), { von: x + (.5 - x) * .15, hoch: dach(), dauer: 1.15, still: i % 4 > 0 }); }

      // ---- 0: Alles auf einmal ----
      an(0, () => { h.schrift("2027", ["gold", "orange"], .3, 3.1); h.welle(.5, .5, "#ffdf9a"); h.blitz = 1; h.beben = 1.25; o.ton.knall(1.4, "knister", .5); o.ton.wumms(1.2); for (let i = 0; i < 9; i++) h.fontaene(.06 + i * .11, 0, (i - 4) * -5, 3.4, G, "#fff0c0", { kraft: .8 + (i % 2) * .35 }); if (navigator.vibrate) try { navigator.vibrate([180, 60, 380]); } catch (e) {} });
      an(.35, () => h.welle(.5, .5, "#ff7ac6")); for (let i = 0; i < 12; i++) an(1.2 + i * TAKT * 2, () => o.ton.glocke(true, .75));
      for (let k = 5; k < 20; k += 1) { const s = k % 2 ? 1 : -1, x = .5 + s * (.12 + r() * .34); rak(b(k), x, .14 + r() * .3, z(k % 4 ? 2 : 3), { hoch: dach() }); rak(b(k), 1 - x, .14 + r() * .3, z(k % 4 ? 2 : 3), { hoch: dach(), still: true }); if (k % 4 === 0) an(b(k), () => { for (let i = 0; i < 5; i++) { h.komet(.02, 12 + i * 11, ["#00e5a8", "#ffd23f", "#ff7ac6", "#4d9dff", "#a58aff"][i], { ab: i * .07 }); h.komet(.98, -12 - i * 11, ["#00e5a8", "#ffd23f", "#ff7ac6", "#4d9dff", "#a58aff"][i], { ab: i * .07 }); } }); }

      // ---- 20 bis 40: Faecher laufen ueber die Stadt, dazu goldene Palmen ----
      for (let k = 20; k < 40; k++) {
        const n = breit ? 7 : 5, hin = (k >> 2) % 2;
        if (k % 4 < 3) an(b(k), () => { for (let i = 0; i < n; i++) { const j = hin ? n - 1 - i : i, x = .08 + j / (n - 1) * .84; h.komet(x, (j - (n - 1) / 2) * 7, ["#ffd23f", "#ff9345", "#ff4d5e", "#ff7ac6", "#a58aff", "#4d9dff", "#00e5a8"][(j + k) % 7], { ab: i * .085, hoch: .1, kraft: .85 }); } o.ton.pfeif(.9, hin); });
        else if (k < 38) for (let i = 0; i < 4; i++) rak(b(k) + i * TAKT / 4, .14 + i * .24, .2 + (i % 2) * .1, { f: "palme", a: "gold", b: "orange", g: 3, e: "klar" }, { hoch: .3, still: i % 2 > 0 });
        if (k % 8 === 0) an(b(k), () => { for (let i = 0; i < 7; i++) h.fontaene(.08 + i * .14, .02, 0, 2.6, ["#00e5a8", "#ffd23f"][i % 2], "#ffffff", { ab: Math.abs(i - 3) * .16 }); });
        if (k % 2 && k < 37) rak(b(k) + TAKT / 2, .1 + r() * .8, .1 + r() * .2, z(2), {});
      }

      // ---- 40 bis 78: Namen aus Feuer. Erst der eigene, dann die Freunde ----
      const namen = (o.name ? [o.name] : []).concat(o.freunde), paare = [["gold", "orange"], ["mint", "weiss"], ["rosa", "gold"], ["blau", "mint"], ["lila", "rosa"], ["orange", "gold"], ["rot", "orange"]], je = namen.length ? Math.max(2, Math.min(5, Math.floor(37 / namen.length))) : 0;
      namen.slice(0, 18).forEach((n, i) => { const k = 40 + i * je, d = i || !o.eigene ? z(2) : { ...o.eigene, g: 3 };
        an(b(k), () => { h.schrift(n, paare[i % paare.length], breit ? .3 : .32, je * TAKT * .98); h.beben = .5; o.ton.knall(1.1, "glitzer", .5); h.fontaene(.1, 0, 14, 1.4, G); h.fontaene(.9, 0, -14, 1.4, G); });
        for (let j = 1; j < je; j++) { rak(b(k + j) - TAKT * .35, .07 + r() * .12, .5 + r() * .14, { ...d, g: breit ? 2 : 1 }, { still: true }); rak(b(k + j) - TAKT * .35, .81 + r() * .12, .5 + r() * .14, { ...d, g: breit ? 2 : 1 }, {}); } });
      if (!namen.length) for (let k = 40; k < 78; k++) rak(b(k), .1 + r() * .8, .12 + r() * .3, z(k % 3 ? 2 : 3), { hoch: dach() });
      

      // ---- 78 bis 100: Drohnen. Danach geht in der ganzen Stadt das Licht aus ----
      an(b(78), () => h.drohnen(wort("moki", 5), { f: ["#ffd23f", "#00e5a8"], flug: 2.2, dauer: b(83) - b(78) + .5, g: 1 }));
      an(b(83), () => h.drohnen(pad(), { f: ["#a58aff", "#ffffff", "#00e5a8"], flug: 1.5, dauer: b(87) - b(83) + .5, g: .95 }));
      an(b(87), () => { h.drohnen(herz(), { f: ["#ff4d8a"], flug: 1.4, dauer: b(91) - b(87) + .5, g: .78, y: .42 }); });
      an(b(91), () => h.drohnen(ringO(), { f: ["#00e5a8", "#ffd23f", "#ffffff"], flug: 1.4, dauer: b(94.4) - b(91), g: .78, y: .42 }));
      for (let k = 80; k < 93; k += 2) { rak(b(k), .08 + r() * .1, .5 + r() * .1, { f: "weide", a: "gold", b: "weiss", g: 1, e: "glitzer" }, { still: true }); rak(b(k), .82 + r() * .1, .5 + r() * .1, { f: "weide", a: "gold", b: "weiss", g: 1, e: "glitzer" }, {}); }
      ["3", "2", "1"].forEach((n, i) => an(b(96.6 + i * 1.1), () => { h.zahl(n, ["weiss", "mint"]); o.ton.schlag(.8); }));
      an(b(94.4), () => o.ton.anlauf(FINALE - b(94.4) - .1));

      // ---- 100 bis 164: Finale. Jeder Schlag sitzt, jeder vierte ist riesig, zum Schluss wird es immer dichter ----
      an(FINALE, () => { h.blitz = .9; h.beben = 1.3; h.welle(.5, .45, "#ffffff"); h.kamuro(.5, .3, G, { g: .8 }); o.ton.wumms(1.2); if (navigator.vibrate) try { navigator.vibrate(260); } catch (e) {} });
      for (let k = 100; k < 164; k += .5) {
        const f = (k - 100) / 64, ganz = k % 1 === 0, takt = k % 4 === 0, anz = takt ? 5 : ganz ? 2 + (f > .5 ? 1 : 0) : f > .3 ? 2 : 1, gruppe = Math.floor((k - 100) / 8) % 4;
        for (let i = 0; i < anz; i++) {
          const x = takt ? .1 + i * .2 : .05 + r() * .9, y = takt ? .16 + Math.abs(i - 2) * .06 : .08 + r() * .42, d = gruppe === 1 ? { f: "palme", a: "gold", b: ["rot", "orange", "weiss"][i % 3], g: 2, e: "klar" } : gruppe === 2 ? { ...z(2), f: ["ring", "stern", "herz", "blume"][Math.floor(r() * 4)] } : z(2); d.g = takt ? 3 : ganz ? 2 + (r() < .3 + f * .4 ? 1 : 0) : 1;
          rak(b(k), x, y, d, { hoch: dach(), dauer: .7 + r() * .2, still: i > 0 });
        }
        if (takt) an(b(k), () => { h.beben = .55 + f * .4; for (let i = 0; i < 6; i++) { h.komet(.03 + i * .02, 16 + i * 9, ["#ffd23f", "#ff7ac6"][i % 2], { ab: i * .05 }); h.komet(.97 - i * .02, -16 - i * 9, ["#00e5a8", "#a58aff"][i % 2], { ab: i * .05 }); } });
        if (k % 8 === 4) an(b(k), () => { for (let i = 0; i < 9; i++) h.fontaene(.05 + i * .1125, i % 2 ? .02 : .1, (4 - i) * 5, 1.8, ["#ffd23f", "#ff7ac6", "#00e5a8"][i % 3], "#ffffff", { kraft: .9 + (k > 140 ? .3 : 0) }); });
        if (k % 16 === 12) an(b(k), () => { h.kamuro(.25 + r() * .5, .26, r() < .5 ? G : "#ffe9c4", { g: .55 }); });
      }
      for (let k = 148; k < 163.5; k += .25) rak(b(k), .04 + r() * .92, .06 + r() * .5, z(r() < .35 ? 3 : 2), { hoch: dach(), dauer: .65, still: r() < .5 });
      an(b(148), () => h.vorhang(.04, 11, G, { dicht: 1.2 }));

      // ---- 164: Der letzte Schlag. Danach rieselt nur noch Gold ----
      an(ENDE_F, () => { h.blitz = 1.1; h.beben = 1.5; h.welle(.5, .4, "#ffe9b0"); h.welle(.5, .4, G); [.5, .16, .84].forEach((x, i) => h.spaeter(i * .16, () => h.kamuro(x, .24 + i * .02, i ? ORG : G, { g: i ? .8 : 1.15 }))); o.ton.wumms(1.4); o.ton.knall(1.5, "knister", .5); });
      an(ENDE_F + 1.6, () => { h.schrift("2027", ["weiss", "gold"], .27, 2.6); }); an(ENDE_F + 7, () => { h.kamuro(.5, .26, G, { g: .9 }); });
      an(ENDE_F + 11, () => h.vorhang(.05, 9, G, { dicht: .5 })); for (let i = 0; i < 5; i++) rak(ENDE_F + 13 + i * 1.7, .15 + i * .175, .24 + (i % 2) * .08, { f: "weide", a: "gold", b: "weiss", g: 3, e: "glitzer" }, { still: i % 2 > 0 });
      return P.sort((x, y) => x[0] - y[0]);
    }

    // Licht der Stadt zu jeder Zeit: vor Mitternacht gehen die Fenster aus, im Finale tanzen sie
    function licht(h, t) {
      const k = (t - T0) / TAKT, ein = (a, e) => Math.max(0, Math.min(1, (t - a) / (e - a)));
      h.takt = Math.max(0, Math.floor(k)); h.puls = k - Math.floor(k);
      if (t < 0) { h.dunkel = ein(-10, -.6); h.fenster = 0; h.strahlen = ein(-34, -20) * (1 - ein(-5, -.4)) * .7; return; }
      if (t < b(94)) { h.dunkel = Math.max(0, 1 - t / .6); h.fenster = k < 20 ? 1 : k < 40 ? 2 : k < 78 ? 1 : 0; h.strahlen = k < 40 ? .8 : .25; h.strahlTon = Math.max(0, Math.floor(k / 8)); if (k >= 78) h.dunkel = ein(b(78), b(82)) * .55; return; }
      if (t < FINALE) { h.dunkel = .55 + .45 * ein(b(94), b(95)); h.fenster = 0; h.strahlen = 0; return; }
      if (t < ENDE_F) { h.dunkel = Math.max(0, 1 - (t - FINALE) / .5); h.fenster = Math.floor((k - 100) / 8) % 3 + 1; h.strahlen = 1; h.strahlTon = Math.floor(k / 4); return; }
      h.dunkel = 0; h.fenster = t < ENDE_F + 6 ? 1 : 0; h.strahlen = 1 - ein(ENDE_F, ENDE_F + 5);
    }
    return { plan, licht, LANG, b, FINALE, ENDE_F };
  })();
