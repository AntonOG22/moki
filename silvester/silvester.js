
  // ---------- Silvester 2026: das Event ----------
  // Startseite: Buehne mit Countdown, darunter die Moki-Stadt mit den echten Freunden auf den Daechern.
  // Vollbild "Silvesternacht": Himmel, Werkstatt, Funkenjagd, Wachsgiessen, zwoelf Glockenschlaege und die Mitternachtsshow.
  // Raketen im Chat laufen als Spielkarte mit der Kennung silvester-... durch die normale Sendefunktion. Der Server muss dafuer nichts Neues koennen,
  // und es gelten alle Regeln des Chats. Freitext gibt es keinen: Der Gruss ist eine Nummer aus der Liste GRUESSE.
  {
    const TEST = location.protocol === "file:" && /[?&]silvester-test/.test(location.search);   // nur in der lokalen Datei: moki_neu.html?silvester-test, dort laesst sich die Zeit verstellen
    const NULL_UHR = Date.UTC(2026, 11, 31, 23, 0, 0), ENDE_EV = Date.UTC(2027, 0, 3, 23, 0, 0);   // Mitternacht in Deutschland
    const KEY_S = TEST ? "moki-ss-silvester" : "moki-silvester";
    const { FORMEN, FARBEN, EFFEKTE, Himmel, bildchen, stadt, sterne, wuerfel, klemm, ruhig } = NYE;

    // ---------- Stand ----------
    const leer = () => ({ z: {}, n: 0, f: {}, r: null, jb: 0, js: 0, w: null, v: -1, ton: 1, show: 0, sp: 0 });
    let st = Object.assign(leer(), store.get(KEY_S, {}) || {});
    ["z", "f"].forEach(k => { if (!st[k] || typeof st[k] !== "object") st[k] = {}; });
    const merken = () => store.set(KEY_S, st);
    addEventListener("moki-acc", () => { st = Object.assign(leer(), store.get(KEY_S, {}) || {}); ton.schalten({ f: tonAn("tf"), m: tonAn("tm") }); });
    // Ton: Feuerwerk (tf) und Musik (tm) einzeln. Wer frueher alles stumm hatte (ton 0), faengt stumm an
    const tonAn = k => st[k] == null ? !!st.ton : !!st[k];
    let versatz = 0;
    const jetzt = () => Date.now() + versatz, rest = () => NULL_UHR - jetzt(), neujahr = () => rest() <= 0;
    const ton = new Klang({ f: tonAn("tf"), m: tonAn("tm") });

    const GRUESSE = [
      "Frohes neues Jahr!",
      "Guten Rutsch!",
      "Auf ein starkes 2027!",
      "2027 spielen wir noch mehr zusammen!",
      "Danke für das Jahr mit dir!",
      "Diese Rakete ist nur für dich!"
    ];
    const VORSAETZE = [
      "Zehn neue Spiele ausprobieren",
      "Jede Wochenchallenge schaffen",
      "Eine Serie von 30 Tagen halten",
      "Öfter mit Freunden spielen",
      "Mein eigenes Spiel im Studio bauen",
      "In die Top 3 der Bestenliste kommen"
    ];
    const FIGUREN = [
      ["Stern", "Etwas, das du lange übst, klappt 2027 auf einmal.", "M50 14L61 38 87 41 67 58 73 84 50 70 27 84 33 58 13 41 39 38Z"],
      ["Herz", "Jemand, den du magst, denkt öfter an dich, als du glaubst.", "M50 82C14 58 14 24 34 22 44 21 50 30 50 36 50 30 56 21 66 22 86 24 86 58 50 82Z"],
      ["Fisch", "Du bleibst ruhig, wenn andere hektisch werden. Das bringt dich weit.", "M14 50C28 28 54 26 70 48L88 32V68L70 52C54 74 28 72 14 50Z"],
      ["Schlüssel", "2027 geht eine Tür auf, an der du bisher vorbeigelaufen bist.", "M30 34A17 17 0 1 1 30 66 17 17 0 0 1 30 34M46 46H88V64H78V55H70V62H61V55H46Z"],
      ["Krone", "Mindestens eine Bestenliste wird dieses Jahr nervös wegen dir.", "M16 74L12 30 33 50 50 20 67 50 88 30 84 74Z"],
      ["Anker", "Auf dich kann man sich verlassen. Das merken 2027 noch mehr Leute.", "M46 30V72C32 70 24 62 22 52L14 58 18 38 34 46 28 49C31 58 38 62 46 64V44H36V36H64V44H54V64C62 62 69 58 72 49L66 46 82 38 86 58 78 52C76 62 68 70 54 72V30A10 10 0 1 0 46 30Z"],
      ["Blitz", "Deine beste Idee kommt, wenn du gerade gar nicht nachdenkst.", "M58 10L22 56H46L38 90 78 40H54Z"],
      ["Baum", "Was du klein anfängst, wird bis zum nächsten Winter richtig groß.", "M50 10L74 42H64L82 68H56V88H44V68H18L36 42H26Z"],
      ["Schiff", "Du fährst irgendwohin, wo du noch nie warst.", "M46 12V52H18L50 14V52H80L88 60 76 82H24L12 60H46Z"],
      ["Katze", "Du fällst 2027 ein paar Mal und landest immer auf den Füßen.", "M24 16L38 32H62L76 16 82 52C82 74 68 84 50 84S18 74 18 52Z"],
      ["Mond", "Eine lange Nacht mit Freunden wird deine liebste Erinnerung.", "M62 12C36 16 24 42 34 64 42 82 64 88 82 76 56 74 46 40 62 12Z"],
      ["Rakete", "Es geht schneller nach oben, als du es geplant hast.", "M50 8C66 22 68 42 64 60L78 74V84L60 76H40L22 84V74L36 60C32 42 34 22 50 8Z"]
    ];

    // ---------- Raketen: Bauplan pruefen, ein- und auspacken ----------
    const LOHN = { bunt: [3, "Farbe Bunt"], moki: [6, "Form Moki"], krone: [9, "Form Krone"], jahr: [12, "Form 2027"] };
    const schlaege = () => AUFGABEN.filter(a => st.z[a[0]]).length;
    const frei = k => !LOHN[k] || schlaege() >= LOHN[k][0];
    const hat = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const plan = d => {
      d = d || {};
      return {
        f: hat(FORMEN, d.f) ? d.f : "kugel", a: hat(FARBEN, d.a) ? d.a : "gold", b: hat(FARBEN, d.b) ? d.b : "rosa",
        g: [1, 2, 3].includes(+d.g) ? +d.g : 2, e: hat(EFFEKTE, d.e) ? d.e : "klar"
      };
    };
    const packen = (d, gruss) => ["silvester", d.f, d.a, d.b, d.g, d.e, gruss].join("-");
    function auspacken(s) {
      const p = String(s).split("-");
      return { d: plan({ f: p[1], a: p[2], b: p[3], g: p[4], e: p[5] }), gruss: GRUESSE[klemm(parseInt(p[6], 10) || 0, 0, GRUESSE.length - 1)] };
    }
    const wahlFrei = k => Object.keys(k).filter(x => !LOHN[x]);
    const zufall = r => {
      const w = l => l[Math.floor(r() * l.length)], a = w(wahlFrei(FARBEN));
      return { f: w(wahlFrei(FORMEN)), a, b: w(wahlFrei(FARBEN).filter(x => x !== a)), g: 1 + Math.floor(r() * 3), e: w(Object.keys(EFFEKTE)) };
    };
    let bau = plan(st.r || { f: "palme", a: "gold", b: "orange", g: 3, e: "glitzer" });

    // ---------- Zwoelf Glockenschlaege ----------
    const AUFGABEN = [
      ["da", "Betritt die Silvesternacht", ""],
      ["zehn", "Zünde 10 Raketen", () => `${Math.min(10, st.n)} von 10`],
      ["fuenf", "Zünde fünf verschiedene Formen", () => `${Math.min(5, Object.keys(st.f).length)} von 5`],
      ["bau", "Bau deine eigene Rakete", "In der Werkstatt"],
      ["post", "Schick einem Freund eine Rakete", "Geht mit Moki-Konto"],
      ["wachs", "Gieß Wachs", "Und schau, was es dir sagt"],
      ["jagd", "Spiel eine Runde Funkenjagd", ""],
      ["kette", "Schaff in der Funkenjagd 10 Treffer in Folge", () => `Dein bester Lauf: ${st.js}`],
      ["spiel", "Spiel 5 Minuten irgendein Spiel auf Moki", () => `${Math.min(5, Math.floor(st.sp / 60))} von 5 Minuten`],
      ["vor", "Such dir einen Vorsatz für 2027 aus", "Gleich hier unten"],
      ["hundert", "Zünde 100 Raketen", () => `${Math.min(100, st.n)} von 100`],
      ["nacht", "Sei um Mitternacht dabei", "31. Dezember, 0 Uhr"]
    ];
    function geschafft(id) {
      if (st.z[id]) return;
      const vorher = schlaege();
      st.z[id] = 1;
      merken();
      const n = vorher + 1, l = Object.keys(LOHN).find(k => LOHN[k][0] === n);
      ton.glocke(true, .8);
      const t = `Glockenschlag ${n} von 12` + (l ? `. Neu für dich: ${LOHN[l][1]}` : "");
      if (welt) { sag(t); if (seite === "zwoelf") tafel(); if (l) wahlLeiste(); } else later(t);
    }
    function gezuendet(d) {
      st.n++;
      st.f[d.f] = 1;
      if (st.n % 5 === 0 || st.n < 12) merken();
      if (st.n >= 10) geschafft("zehn");
      if (Object.keys(st.f).length >= 5) geschafft("fuenf");
      if (st.n >= 100) geschafft("hundert");
    }

    // ---------- Texte und Zeit ----------
    // Grafikkarte, wenn es geht. Faellt sie spaeter aus, uebernimmt beim naechsten Oeffnen die einfache Fassung
    let GL = BUEHNE.geht();
    function buehneNeu(q, o, uv) {   // q sucht im jeweiligen Baum, uv = die Namen der Leinwaende: [Bild, Zeichen, Sterne, Stadt]
      if (GL) {
        try {
          const h = new BUEHNE.Buehne(q(uv[0]), q(uv[1]), { ...o, verloren: () => { GL = false; } });
          [uv[2], uv[3]].forEach(n => { q(n).style.display = "none"; });
          return h;
        } catch (e) { GL = false; if (TEST) console.error("Buehne:", e.message); const alt = q(uv[0]), n = alt.cloneNode(); alt.replaceWith(n); }
      }
      q(uv[1]).style.display = "none";
      return new Himmel(q(uv[0]), o);
    }
    // Turmuhr und Gaeste ausrichten. Die Freunde stehen am Ufer nebeneinander
    function ausrichten(h, q, uv, ufer, platz) {
      if (!h.uhr || !GL) { const c = stadt(q(uv[3]), { ufer }); sterne(q(uv[2])); h.uhr2 = c.uhr; }
      const u = GL ? h.uhr : h.uhr2, t = q(".y-turm"), g = u.r * (GL ? 2.1 : 2.6), n = Math.max(3, Math.floor((h.W - 16) / platz)), b = (h.W - 16) / n;
      t.style.cssText = `left:${u.x}px;top:${u.y}px;width:${g}px;height:${g}px`;
      return Array.from({ length: n }, (_, i) => ({ x: 8 + (i + .5) * b, y: h.ufer + 3 }));
    }
    const zwei = n => String(n).padStart(2, "0");
    function teile() {
      const s = Math.max(0, Math.ceil(rest() / 1000));
      return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60, alle: s };
    }
    function kurzZeit() {
      const t = teile();
      if (neujahr()) return "Frohes neues Jahr";
      return t.d ? `${t.d} ${t.d === 1 ? "Tag" : "Tage"} ${zwei(t.h)}:${zwei(t.m)}:${zwei(t.s)}` : `${zwei(t.h)}:${zwei(t.m)}:${zwei(t.s)}`;
    }
    function uhrHtml() {
      const t = teile(), l = t.d ? [[t.d, t.d === 1 ? "Tag" : "Tage"]] : [];
      l.push([zwei(t.h), "Std"], [zwei(t.m), "Min"], [zwei(t.s), "Sek"]);
      return l.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");
    }
    const berlin = () => {
      const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(jetzt())).split(":");
      return [+p[0], +p[1]];
    };
    // Turmuhr: das O aus dem Logo mit echten Zeigern
    function turmuhr() {
      const [h, m] = berlin();
      return `${GL ? "" : `<circle r="38" fill="#0a0d2b" stroke="#00e5a8" stroke-width="15"/>`}<g stroke="#fff" stroke-linecap="round"><path d="M0 0V-15" stroke-width="7" transform="rotate(${(h % 12) * 30 + m / 2})"/><path d="M0 0V-24" stroke-width="5" transform="rotate(${m * 6})"/></g>`;
    }
    const turmSvg = () => `<svg class="y-turm" viewBox="-50 -50 100 100" aria-hidden="true"><g data-zeiger>${turmuhr()}</g></svg>`;

    // ---------- Gaeste auf den Daechern: die echten Freunde, wer online ist, haelt eine Wunderkerze ----------
    const kerze = `<svg class="y-kerze" viewBox="0 0 20 34" aria-hidden="true"><path d="M10 6L5 34" stroke="#c9c4f5" stroke-width="1.6"/><g stroke="#ffd98a" stroke-width="1.5" stroke-linecap="round"><path d="M10-3V1M10 11V15M1 6H5M15 6H19M3.600-.4L6.500 2.500M13.500 9.500L16.400 12.400M3.600 12.400L6.500 9.500M13.500 2.500L16.400-.4"/></g><circle cx="10" cy="6" r="2.600" fill="#fff"/></svg>`;
    function gaesteListe() {
      const l = S.friends.filter(f => f.name !== LAB && !f.claude).slice().sort((a, b) => b.on - a.on);
      return A().name ? [{ name: A().name, avatar: (A().p || {}).avatar || "", on: true, ich: 1 }].concat(l) : l;
    }
    function gaesteHtml(orte, gr) {
      const l = gaesteListe(), mitte = orte.slice().sort((a, b) => a.x - b.x);
      return l.slice(0, mitte.length).map((f, i) => {
        const o = mitte[i];
        return `<div class="y-gast${f.on ? " on" : ""}" style="left:${o.x.toFixed(1)}px;top:${o.y.toFixed(1)}px"><div class="kopf">${window.MOKI_SOCIAL ? MOKI_SOCIAL.avatar({ name: f.name, avatar: f.avatar }, gr) : ""}${f.on ? kerze : ""}</div><span class="nam">${f.ich ? "Du" : esc(f.name)}</span></div>`;
      }).join("");
    }

    // ---------- Buehne auf der Startseite ----------
    let karte = null;
    const laeuftNoch = () => jetzt() < ENDE_EV;   // danach bleibt auf der Startseite nur der Knopf zur Show
    // Moki baut die Startseite oft neu auf (Abgleich, Suche, Freunde). Damit dabei nichts flackert, kommt dort nur ein leerer Platz hin,
    // und die fertige Buehne wird noch vor dem naechsten Bild wieder eingesetzt. Neu gebaut wird sie nur, wenn sich ihr Text aendert.
    const home_ = () => laeuftNoch() ? `<section class="y-card" data-platz></section>` : `<button type="button" class="y-home" data-nye="show"><span class="y-hb" aria-hidden="true">${bildchen({ f: "jahr", a: "gold", b: "orange", g: 3, e: "klar" })}</span><span><b>Die Neujahrsshow 2027</b>Countdown und Feuerwerk nochmal erleben</span><i>Ansehen</i></button>${TEST ? testHtml() : ""}`;
    const testHtml = () => `<div class="y-test" role="group" aria-label="Zeit zum Testen verstellen"><button type="button" data-nye="z0" aria-pressed="${!versatz}">Echte Zeit</button><button type="button" data-nye="z1">Noch 20 Sek</button><button type="button" data-nye="z2" aria-pressed="${!!versatz && neujahr() && laeuftNoch()}">Neujahr</button><button type="button" data-nye="z3" aria-pressed="${!laeuftNoch()}">Danach</button></div>`;
    const stempel = () => [neujahr(), A().name || "", st.v, !!versatz].join("|");
    function einsetzen() {
      const p = document.querySelector(".y-card[data-platz]");
      if (!p) return;
      if (karte && karte.stempel === stempel()) { p.replaceWith(karte.e); lauf(); return; }
      const n = document.createElement("div");
      n.innerHTML = buehneHtml();
      p.replaceWith(n.firstElementChild);
      aufbauen();
    }
    new MutationObserver(einsetzen).observe(app, { childList: true });
    function buehneHtml() {
      const nj = neujahr(), n = A().name;
      return `<section class="y-card" aria-label="Silvester auf Moki"><canvas data-h></canvas><canvas data-s></canvas><canvas data-z></canvas><canvas data-c></canvas>${turmSvg()}<div data-g></div><button type="button" class="y-feld" data-nye="feld" aria-label="Rakete zünden"></button>
        <div class="y-txt"><h2>${nj ? `Frohes neues Jahr${n ? ", " + esc(n) : ""}!` : "Bis Mitternacht über Moki"}</h2>${nj ? `<p>${st.v >= 0 && VORSAETZE[st.v] ? `Dein Vorsatz für 2027: ${VORSAETZE[st.v]}.` : "Willkommen in 2027."}</p>` : `<div class="y-uhrzeit" role="timer" aria-label="Zeit bis Neujahr">${uhrHtml()}</div>`}
        <div class="y-row"><button type="button" class="y-kn" data-nye="rein">Zur Silvesternacht</button>${nj ? `<button type="button" class="y-kn hell" data-nye="show">Show ansehen</button>` : ""}</div></div>
        ${TEST ? testHtml() : ""}</section>`;
    }
    function aufbauen() {
      const e = document.querySelector(".y-card");
      if (!e || e._da) return;
      e._da = 1;
      if (karte) karte.h.ende();
      const q = s => e.querySelector(s), uv = ["[data-h]", "[data-z]", "[data-s]", "[data-c]"], h = buehneNeu(q, { ufer: .87, max: 600, dpr: 1.25, ton: null, klein: true }, uv);
      if (karte && karte.sicht) { karte.sicht.disconnect(); karte.mass.disconnect(); }
      karte = { e, h, naechste: 1.2, stempel: stempel() };
      const malen = () => {
        h.groesse();
        karte.orte = ausrichten(h, q, uv, .87, 66);
        gaesteNeu();
      };
      malen();
      h.o.takt = dt => {
        karte.naechste -= dt;
        if (karte.naechste > 0 || welt) return;
        karte.naechste = ruhig() ? 7 : neujahr() ? .7 + Math.random() * .8 : 1.5 + Math.random() * 1.8;
        const schmal = h.W < 700;
        h.rakete(schmal ? .12 + Math.random() * .76 : .55 + Math.random() * .4, schmal ? .5 + Math.random() * .16 : .2 + Math.random() * .35, zufall(Math.random), { still: true, g: .8 });
      };
      const sicht = new IntersectionObserver(l => {
        if (!karte || karte.e !== e) return;
        karte.sichtbar = l[0].isIntersecting;
        lauf();
      });
      sicht.observe(e);
      const gr = new ResizeObserver(() => { if (e.isConnected && e.clientWidth && Math.abs(e.clientWidth - h.W) > 1) malen(); });
      gr.observe(e);
      Object.assign(karte, { sicht, mass: gr });
    }
    const lauf = () => { if (!karte) return; if (karte.sichtbar && karte.e.isConnected && !document.hidden && !playing() && !welt) karte.h.start(); else karte.h.stopp(); };
    function gaesteNeu() {
      const g = karte && karte.e.isConnected && karte.e.querySelector("[data-g]");
      if (!g || !karte.orte) return;
      const t = gaesteHtml(karte.orte, 34);
      if (g._t !== t) { g._t = t; g.innerHTML = t; }
      if (welt && orteW) { const w = $w("#gaeste"), n = gaesteHtml(orteW, 40); if (w._t !== n) { w._t = n; w.innerHTML = n; } }
    }

    // ---------- Vollbild ----------
    let welt = null, root = null, himmel = null, seite = "", orteW = null, form = "zufall", zurueck = null, jagd = null, show = null, sagT = 0;
    const $w = s => root.querySelector(s), $$w = s => [...root.querySelectorAll(s)];
    const ZEICHEN = {
      himmel: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.600 5.600l3.500 3.500M14.900 14.900l3.500 3.500M5.600 18.400l3.500-3.500M14.900 9.100l3.500-3.500"/>',
      bau: '<path d="M12 3c4 3 5 8 4 12H8C7 11 8 6 12 3zM8 13l-3 4v3l4-2M16 13l3 4v3l-4-2"/>',
      jagd: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
      wachs: '<path d="M12 3c-2 3-3 4-3 6a3 3 0 0 0 6 0c0-2-1-3-3-6zM8 14h8v7H8z"/>',
      zwoelf: '<circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l3.500 2"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      ton: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
      stumm: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'
    };
    const zei = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ZEICHEN[n]}</svg>`;
    const TABS = [["himmel", "Himmel"], ["bau", "Werkstatt"], ["jagd", "Jagd"], ["wachs", "Wachs"], ["zwoelf", "Zwölf"]];

    function rein(s) {
      if (welt) return s && geh(s);
      zurueck = document.activeElement;
      welt = document.createElement("div");
      welt.id = "n-nye";
      welt.tabIndex = -1;
      welt.setAttribute("role", "dialog");
      welt.setAttribute("aria-modal", "true");
      welt.setAttribute("aria-label", "Silvesternacht");
      welt.innerHTML = '<span class="ann ann-ov" style="display:none"></span>';   // andere Fenster warten solange
      root = welt.attachShadow({ mode: "open" });
      const sozial = document.getElementById("moki-social-css");
      root.innerHTML = `<style>${sozial ? sozial.textContent : ""}</style><style>${WELT_CSS}</style><style>${KARTEN_CSS}</style>
        <canvas class="voll" id="bild"></canvas><canvas class="voll" id="sterne"></canvas><canvas class="voll" id="zeichen"></canvas><canvas class="voll" id="stadt"></canvas><div class="voll" id="himmel"></div>${turmSvg()}<div id="gaeste"></div>
        <header id="kopf"><div class="rest"><b data-zeit></b><span data-unter></span></div><button type="button" class="rund" data-w="ton"></button><button type="button" class="rund" data-w="zu" aria-label="Schließen">${zei("x")}</button></header>
        <div id="inhalt"></div><nav id="tabs" role="tablist" aria-label="Silvesternacht">${TABS.map(t => `<button type="button" class="tab" role="tab" data-tab="${t[0]}">${zei(t[0])}${t[1]}</button>`).join("")}</nav>`;
      document.body.appendChild(welt);
      document.documentElement.classList.add("n-lock");
      const dazu = x => { if (jagd) jagdMalen(x); };
      dazu.an = () => !!jagd;
      himmel = buehneNeu($w, { ufer: .8, ton, dpr: 1.4, takt: weltTakt, dazu }, UVW);
      weltGroesse();
      himmel.start();
      lauf();
      ton.wach();
      tonKnopf();
      root.addEventListener("click", klick);
      root.addEventListener("pointerdown", druck);
      welt.focus({ preventScroll: true });
      geschafft("da");
      geh(s || "himmel");
      zeitZeigen();
    }
    function raus_() {
      if (!welt) return;
      jagdEnde(true);
      show = null;
      ton.c && ton.ruhe();
      himmel.ende();
      welt.remove();
      welt = root = himmel = orteW = null;
      seite = "";
      merken();
      if (!ov) document.documentElement.classList.remove("n-lock");
      if (zurueck && zurueck.isConnected) zurueck.focus({ preventScroll: true });
      heimNeu();
      lauf();
    }
    function heimNeu() {
      const e = document.querySelector(".y-card");
      if (!e || playing() || (karte && karte.e === e && karte.stempel === stempel())) return;
      e.dataset.platz = "";
      einsetzen();
    }
    const UVW = ["#bild", "#zeichen", "#sterne", "#stadt"];
    function weltGroesse() {
      himmel.groesse();
      orteW = ausrichten(himmel, $w, UVW, .8, 74);
      const g = $w("#gaeste");
      g._t = gaesteHtml(orteW, 40);
      g.innerHTML = g._t;
    }
    let grT = 0;
    addEventListener("resize", () => { clearTimeout(grT); grT = setTimeout(() => { if (welt) weltGroesse(); }, 150); });
    function sag(t) {
      if (!welt) return later(t);
      const a = $w("#sag");
      if (a) a.remove();
      clearTimeout(sagT);
      const e = document.createElement("div");
      e.id = "sag";
      e.setAttribute("role", "status");
      e.textContent = t;
      root.appendChild(e);
      sagT = setTimeout(() => e.remove(), 3000);
    }
    function tonKnopf() {
      const b = $w("[data-w=ton]");
      b.innerHTML = zei(ton.an ? "ton" : "stumm");
      b.setAttribute("aria-label", "Ton einstellen");
      b.setAttribute("aria-expanded", !!$w("#tonwahl"));
      const w = $w("#tonwahl");
      if (w) w.innerHTML = [["tf", "Feuerwerk"], ["tm", "Musik"]].map(([k, n]) => `<button type="button" role="switch" data-ton="${k}" aria-checked="${tonAn(k)}">${n}<i></i></button>`).join("");
    }
    function tonMenue(auf) {
      const w = $w("#tonwahl");
      if (w) w.remove();
      if (auf && !w) { const e = document.createElement("div"); e.id = "tonwahl"; e.setAttribute("role", "group"); e.setAttribute("aria-label", "Ton"); root.appendChild(e); }
      tonKnopf();
    }
    function zeitZeigen() {
      if (!welt) return;
      $w("[data-zeit]").textContent = kurzZeit();
      $w("[data-unter]").textContent = neujahr() ? "Willkommen in 2027" : "bis Neujahr";
    }

    function geh(s) {
      if (jagd && s !== "jagd") jagdEnde(true);
      if (show) showEnde();
      seite = s;
      $$w(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.tab === s));
      $w("#tabs").hidden = false;
      $w("#kopf .rest").hidden = false;
      const c = $w("#inhalt");
      if (s === "himmel") {
        c.innerHTML = `<div id="wahl" role="group" aria-label="Rakete auswählen"></div>`;
        wahlLeiste();
      } else {
        c.innerHTML = `<section id="tafel"></section>`;
        tafel();
      }
    }
    function wahlLeiste() {
      const w = welt && $w("#wahl");
      if (!w) return;
      const l = (st.r ? [["eigen", "Deine", plan(st.r)]] : []).concat([["zufall", "Zufall", { f: "kugel", a: "bunt", b: "bunt", g: 2, e: "klar" }]], Object.keys(FORMEN).filter(frei).map(k => [k, FORMEN[k][0], { ...plan({ f: k, a: "gold", b: "rosa" }) }]));
      const links = w.scrollLeft;
      w.innerHTML = l.map(x => `<button type="button" class="form" data-form="${x[0]}" aria-pressed="${form === x[0]}">${bildchen(x[2])}${x[1]}</button>`).join("");
      w.scrollLeft = links;
    }
    const gewaehlt = () => form === "eigen" && st.r ? plan(st.r) : form === "zufall" || !hat(FORMEN, form) ? zufall(Math.random) : { ...zufall(Math.random), f: form };

    function tafel() {
      const t = welt && $w("#tafel");
      if (!t) return;
      const oben = t.scrollTop;
      t.innerHTML = { bau: bauHtml, jagd: jagdHtml, wachs: wachsHtml, zwoelf: zwoelfHtml }[seite]();
      t.scrollTop = oben;
    }

    // ---------- Werkstatt ----------
    function bauHtml() {
      const f = k => frei(k) ? "" : " disabled", farb = (feld, k) => `<button type="button" data-set="${feld}:${k}" aria-label="${FARBEN[k][0]}${frei(k) ? "" : `, ab ${LOHN[k][0]} Glockenschlägen`}" aria-pressed="${bau[feld] === k}" style="--f:${k === "bunt" ? "conic-gradient(#ffd23f,#00e5a8,#4d9dff,#a58aff,#ff7ac6,#ff4d5e,#ffd23f)" : FARBEN[k][1]}"${f(k)}></button>`;
      return `<h2>Bau deine Rakete</h2>
        <h3>Form</h3><div class="raster">${Object.keys(FORMEN).map(k => `<button type="button" class="form" data-set="f:${k}" aria-pressed="${bau.f === k}"${f(k)}>${bildchen({ ...bau, f: k })}${frei(k) ? FORMEN[k][0] : `ab ${LOHN[k][0]}`}</button>`).join("")}</div>
        <h3>Hauptfarbe</h3><div class="farben">${Object.keys(FARBEN).map(k => farb("a", k)).join("")}</div>
        <h3>Zweite Farbe</h3><div class="farben">${Object.keys(FARBEN).map(k => farb("b", k)).join("")}</div>
        <h3>Größe</h3><div class="reihe">${["Klein", "Mittel", "Riesig"].map((n, i) => `<button type="button" class="chip" data-set="g:${i + 1}" aria-pressed="${bau.g === i + 1}">${n}</button>`).join("")}</div>
        <h3>Effekt</h3><div class="reihe">${Object.keys(EFFEKTE).map(k => `<button type="button" class="chip" data-set="e:${k}" aria-pressed="${bau.e === k}">${EFFEKTE[k]}</button>`).join("")}</div>
        <div class="knopfe"><button type="button" class="kn" data-w="probe">Zünden</button><button type="button" class="kn zwei" data-w="speichern">Speichern</button><button type="button" class="kn zwei" data-w="senden">An Freunde schicken</button></div>
        <p class="leise" style="margin-top:14px">Deine gespeicherte Rakete steigt um Mitternacht mit deinem Namen auf.${Object.keys(LOHN).some(k => !frei(k)) ? " Gesperrte Formen und Farben bekommst du für Glockenschläge." : ""}</p>`;
    }
    function setzen(s) {
      const [k, v] = s.split(":");
      if (!frei(v)) return;
      bau = plan({ ...bau, [k]: v });
      tafel();
      if (k === "f" || k === "e" || k === "g") probe();
    }
    function probe() {
      const breit = himmel.W >= 860;
      himmel.rakete(breit ? .15 + Math.random() * .38 : .25 + Math.random() * .5, breit ? .28 : .24, bau);
      gezuendet(bau);
    }
    let gruss = 0;
    const versandt = {};
    function sendenHtml() {
      const l = S.friends.filter(f => f.name !== LAB && !f.claude);
      if (!A().name) return `<h2>Rakete verschicken</h2><p class="leise" style="margin-top:10px">Mit einem Moki-Konto kannst du deinen Freunden Raketen in den Chat schicken. Anmelden kannst du dich auf der Startseite oben rechts.</p><div class="knopfe"><button type="button" class="kn zwei" data-tab="bau">Zurück zur Werkstatt</button></div>`;
      return `<h2>Rakete verschicken</h2><h3>Was soll dabei stehen?</h3><div class="reihe">${GRUESSE.map((g, i) => `<button type="button" class="chip" data-gruss="${i}" aria-pressed="${gruss === i}">${g}</button>`).join("")}</div>
        <h3>An wen?</h3>${l.length ? l.map((f, i) => `<div class="fr"><span>${window.MOKI_SOCIAL ? MOKI_SOCIAL.avatar({ name: f.name, avatar: f.avatar }, 42) : ""}</span><span>${esc(f.name)}</span><button type="button" class="kn" data-an="${esc(f.name)}"${versandt[f.name] ? " disabled" : ""}>${versandt[f.name] || "Schicken"}</button></div>`).join("") : `<p class="leise">${first ? "Deine Freunde werden noch geladen. Versuch es gleich nochmal." : "Du hast noch keine Freunde auf Moki. Unter „Freunde und Chats“ kannst du welche hinzufügen."}</p>`}
        <div class="knopfe"><button type="button" class="kn zwei" data-tab="bau">Zurück zur Werkstatt</button></div>`;
    }
    const sendenSeite = () => { seite = "senden"; $w("#inhalt").innerHTML = `<section id="tafel">${sendenHtml()}</section>`; };
    const sendenNeu = () => { if (welt && seite === "senden") { const t = $w("#tafel"), o = t.scrollTop; t.innerHTML = sendenHtml(); t.scrollTop = o; } };
    async function schicken(n) {
      const wer = A().name;
      versandt[n] = "Fliegt …";
      sendenNeu();
      const ok = await send(n, { g: packen(bau, gruss) });
      if (A().name !== wer) return;
      if (ok === false) {
        delete versandt[n];
        sag(lockU ? lockTxt() : `An ${n} konnte sie gerade nicht geschickt werden.`);
      } else {
        versandt[n] = ok === "wait" ? "Kommt gleich an" : "Angekommen";
        geschafft("post");
        setTimeout(() => { delete versandt[n]; sendenNeu(); }, 15000);
      }
      sendenNeu();
    }

    // ---------- Chatkarte ----------
    const istRakete = id => typeof id === "string" && /^silvester-[a-z0-9-]+$/.test(id);
    function chatKarte(id, von, ich) {
      const r = auspacken(id);
      return `<button type="button" class="y-chat" data-nye="karte" data-rakete="${esc(id)}" data-von="${esc(ich ? "" : von)}" aria-label="Neujahrsrakete ${ich ? "von dir" : "von " + esc(von)} zünden">${bildchen(r.d)}<b>${r.gruss}</b>${ich ? "Deine Rakete" : "Eine Rakete von " + esc(von)}<i>Zünden</i></button>`;
    }
    function karteZuenden(id, von) {
      const r = auspacken(id);
      rein("himmel");
      const los = () => { if (welt) himmel.rakete(.5, .34, { ...r.d, g: 3 }, { n: von || A().name || "", dauer: 1.3 }); };
      setTimeout(los, 350);
      setTimeout(() => { if (welt) sag(von ? `${von}: ${r.gruss}` : r.gruss); }, 1900);
    }

    // ---------- Wachsgiessen: einmal am Tag ----------
    const tag = () => new Date(jetzt()).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
    let schmilz = 0, haelt = false, neuGegossen = false;
    function wachsBild(i) {
      const f = FIGUREN[i];
      return `<svg class="wachs" viewBox="0 0 220 170" role="img" aria-label="${f ? "Dein Wachs sieht aus wie: " + f[0] : "Eine Schale mit Wasser"}"><ellipse cx="110" cy="126" rx="104" ry="36" fill="#1f2160"/><ellipse cx="110" cy="120" rx="96" ry="31" fill="#3a66c9"/><path d="M34 114q22-9 44 0M130 135q22-9 44 0M150 108q14-6 28 0" fill="none" stroke="#ffffff50" stroke-width="3" stroke-linecap="round"/>
        ${f ? `<g transform="translate(60 38)"><g class="${neuGegossen ? "figur" : ""}"><path d="${f[2]}" fill="#a84c14" stroke="#a84c14" stroke-width="13" stroke-linejoin="round" transform="translate(0 5)"/><path d="${f[2]}" fill="#ff9345" stroke="#ff9345" stroke-width="12" stroke-linejoin="round"/><path d="${f[2]}" fill="none" stroke="#ffd0a0" stroke-width="3" stroke-linejoin="round" stroke-dasharray="16 200" stroke-linecap="round"/></g></g>`
          : `<g data-loeffel><path d="M150 44L212 14" stroke="#c9c4f5" stroke-width="7" stroke-linecap="round"/><path d="M92 44H152C152 64 138 72 122 72S92 64 92 44Z" fill="#c9c4f5"/><ellipse cx="122" cy="45" rx="25" ry="${(4 + schmilz * 3).toFixed(1)}" fill="#ff9345"/></g>`}</svg>`;
    }
    function wachsHtml() {
      if (st.w && st.w.d === tag() && FIGUREN[st.w.i]) {
        const f = FIGUREN[st.w.i], l = games.filter(g => g.image && g.url), g = l.length ? l[Math.floor(wuerfel(st.w.s || 1)() * l.length)] : null;
        return `<h2>${f[0]}</h2>${wachsBild(st.w.i)}<p style="margin-top:14px;font-size:17px;font-weight:650">${f[1]}</p>${g ? `<h3>Dein Spiel fürs neue Jahr</h3><div class="fr"><span><img src="${esc(g.image)}" alt="" style="width:54px;height:54px;border-radius:14px;object-fit:cover;display:block"></span><span>${esc(g.title)}</span><button type="button" class="kn" data-spiel="${esc(g.id)}">Spielen</button></div>` : ""}<p class="leise" style="margin-top:14px">Morgen kannst du wieder gießen. Und keine Sorge, es ist nur ein Spiel.</p>`;
      }
      return `<h2>Was bringt dir 2027?</h2>${wachsBild(-1)}<p class="leise" style="margin:12px 0 16px">Halte den Knopf gedrückt, bis das Wachs geschmolzen ist. Dann gießt du es ins kalte Wasser.</p><button type="button" class="kn halten" data-halten><i></i><span>Gedrückt halten</span></button>`;
    }
    function schmelzen(dt) {
      if (seite !== "wachs" || (!haelt && schmilz <= 0)) return;
      schmilz = klemm(schmilz + (haelt ? dt / 1.9 : -dt / .8), 0, 1);
      const b = $w("[data-halten]");
      if (!b) { schmilz = 0; haelt = false; return; }
      b.style.setProperty("--p", schmilz);
      b.querySelector("span").textContent = schmilz > .7 ? "Gleich" : schmilz > .05 ? "Es schmilzt" : "Gedrückt halten";
      const e = root.querySelector("[data-loeffel] ellipse");
      if (e) e.setAttribute("ry", 4 + schmilz * 6);
      if (schmilz >= 1) {
        haelt = false;
        schmilz = 0;
        const s = Math.floor(Math.random() * 1e9), alt = st.w ? st.w.i : -1;
        let i = Math.floor(wuerfel(s ^ 77)() * FIGUREN.length);
        if (i === alt) i = (i + 1) % FIGUREN.length;
        st.w = { d: tag(), i, s };
        merken();
        neuGegossen = true;
        tafel();
        neuGegossen = false;
        ton.knister();
        geschafft("wachs");
      }
    }

    // ---------- Zwoelf ----------
    function zwoelfHtml() {
      const n = schlaege(), marken = Array.from({ length: 12 }, (_, i) => `<path d="M0-44V-33" stroke="${i < n ? "#ffd23f" : "#ffffff30"}" stroke-width="7" stroke-linecap="round" transform="rotate(${(i + 1) * 30})"/>`).join("");
      return `<h2>Zwölf Glockenschläge</h2><p class="leise" style="margin-top:8px">Jede Aufgabe ist ein Schlag. Wer alle zwölf hat, schreibt 2027 in den Himmel.</p>
        <svg class="zwoelf" viewBox="-52 -52 104 104" role="img" aria-label="${n} von 12 Schlägen"><circle r="50" fill="#1f2160"/>${marken}<text text-anchor="middle" y="9" font-size="26" font-weight="900" font-family="Unbounded,sans-serif" letter-spacing="-1.500" fill="#fff">${n}</text></svg>
        ${AUFGABEN.map((a, i) => `<div class="auf${st.z[a[0]] ? " ok" : ""}"><i>${st.z[a[0]] ? "<svg viewBox='0 0 24 24' width='16' height='16' fill='none' stroke='currentColor' stroke-width='4' stroke-linecap='round' stroke-linejoin='round' aria-label='geschafft'><path d='M5 13l5 5 9-11'/></svg>" : i + 1}</i><span>${a[1]}${!st.z[a[0]] && a[2] ? `<small>${typeof a[2] === "function" ? a[2]() : a[2]}</small>` : ""}</span></div>`).join("")}
        <h3>Das bekommst du dafür</h3>${Object.keys(LOHN).map(k => `<div class="preis${frei(k) ? "" : " zu"}">${bildchen(k === "bunt" ? { f: "kugel", a: "bunt", b: "bunt" } : { f: k, a: "gold", b: "orange" })}<span>${LOHN[k][1]}${frei(k) ? "" : `, ab ${LOHN[k][0]} Schlägen`}</span></div>`).join("")}
        <h3>Dein Vorsatz für 2027</h3><div class="reihe">${VORSAETZE.map((v, i) => `<button type="button" class="chip" data-vorsatz="${i}" aria-pressed="${st.v === i}">${v}</button>`).join("")}</div>`;
    }

    // ---------- Funkenjagd: Rakete antippen, wenn sich der Ring schliesst ----------
    const DAUER = 40;
    function jagdHtml() {
      return `<h2>Funkenjagd</h2><p style="margin-top:10px">Raketen steigen auf, und um jede zieht sich ein Ring zusammen. Tipp die Rakete an, wenn der Ring sie berührt. Am Computer geht auch die Leertaste.</p>
        <p class="leise" style="margin-top:10px">Treffer in Folge bringen bis zu fünfmal so viele Punkte. Eine Runde dauert ${DAUER} Sekunden.</p>${st.jb ? `<h3>Dein Rekord</h3><p style="font:900 34px/1 Unbounded,sans-serif;letter-spacing:-.05em">${st.jb.toLocaleString("de-DE")}</p>` : ""}
        <div class="knopfe"><button type="button" class="kn" data-w="jagd">Los geht's</button></div>`;
    }
    function jagdStart() {
      jagd = { t: -1.4, l: [], naechste: 0, p: 0, serie: 0, best: 0, treffer: 0, alle: 0, r: Math.random };
      himmel.leer();
      $w("#tabs").hidden = true;
      $w("#kopf .rest").hidden = true;
      $w("#inhalt").innerHTML = `<div id="hud"><div><b data-p>0</b>Punkte</div><div><b data-s>0</b>in Folge</div><div><b data-t>${DAUER}</b>Sekunden</div></div><div id="ruf" aria-hidden="true"></div>`;
      ruf("Bereit?");
      ton.wach();
    }
    function ruf(t, f) {
      const e = $w("#ruf");
      if (!e) return;
      e.textContent = t;
      e.style.color = f || "#fff";
      e.classList.remove("pop");
      void e.offsetWidth;
      e.classList.add("pop");
    }
    function jagdTakt(dt) {
      const j = jagd, W = himmel.W, uf = himmel.ufer;
      j.t += dt;
      if (j.t < 0) return;
      const p = Math.min(1, j.t / DAUER);
      j.naechste -= dt;
      if (j.naechste <= 0 && j.t < DAUER - 1.5) {
        j.naechste = .98 - p * .52;
        let x = 0;
        for (let k = 0; k < 8; k++) { x = 50 + j.r() * (W - 100); if (!j.l.some(o => Math.abs(o.x - x) < 84)) break; }
        const T = 1.75 - p * .6;
        j.l.push({ x, y0: uf, y1: Math.max(118, uf * .16) + j.r() * uf * .42, t: 0, T, d: zufall(j.r) });
        j.alle++;
      }
      j.l = j.l.filter(o => {
        o.t += dt;
        o.y = o.y0 + (o.y1 - o.y0) * (1 - Math.pow(1 - Math.min(1, o.t / o.T), 1.8));
        if (o.t < o.T + .22) return true;
        verfehlt(o);
        return false;
      });
      const T = $w("[data-t]");
      if (T) T.textContent = Math.max(0, Math.ceil(DAUER - j.t));
      if (j.t >= DAUER && !j.l.length) jagdEnde();
    }
    function verfehlt(o) {
      jagd.serie = 0;
      himmel.funkeln(o.x, o.y);
      const s = $w("[data-s]");
      if (s) s.textContent = 0;
    }
    function jagdTreffer(o) {
      const j = jagd, ab = Math.abs(o.t - o.T), gut = ab < .085;
      j.l = j.l.filter(x => x !== o);
      j.serie++;
      j.treffer++;
      j.best = Math.max(j.best, j.serie);
      const mal = Math.min(5, 1 + Math.floor(j.serie / 5));
      j.p += (gut ? 100 : 50) * mal;
      himmel.platzen(o.x, o.y, { ...o.d, g: gut ? 2 : 1 }, { g: .8 });
      $w("[data-p]").textContent = j.p.toLocaleString("de-DE");
      $w("[data-s]").textContent = j.serie;
      if (j.serie % 5 === 0 && j.serie <= 20) ruf(`Mal ${mal}`, "#ffd23f");
      else if (gut) ruf("Perfekt", "#00e5a8");
      if (j.serie >= 10) geschafft("kette");
    }
    function jagdTipp(x, y) {
      if (!jagd || jagd.t < 0) return;
      let b = null, best = 1e9;
      jagd.l.forEach(o => {
        const d = x == null ? 0 : Math.hypot(o.x - x, o.y - y), w = x == null ? Math.abs(o.t - o.T) : d;
        if (d < 88 && w < best) { best = w; b = o; }
      });
      if (!b) return;
      if (Math.abs(b.t - b.T) <= .23) return jagdTreffer(b);
      if (b.t > b.T * .45) { jagd.l = jagd.l.filter(o => o !== b); verfehlt(b); ruf("Zu früh", "#ff9dbb"); }
    }
    function jagdMalen(x) {
      if (!jagd) return;
      jagd.l.forEach(o => {
        const r = 19 + Math.max(0, 1 - o.t / o.T) * 62, nah = Math.abs(o.t - o.T) < .11;
        x.globalAlpha = 1;
        x.fillStyle = o.d.a === "bunt" ? "#ffd23f" : FARBEN[o.d.a][1];
        x.beginPath();
        x.arc(o.x, o.y, 15, 0, 7);
        x.fill();
        x.lineWidth = nah ? 6 : 3.5;
        x.strokeStyle = nah ? "#fff" : "#ffffffb0";
        x.beginPath();
        x.arc(o.x, o.y, r, 0, 7);
        x.stroke();
      });
    }
    function jagdEnde(ab) {
      if (!jagd) return;
      const j = jagd;
      jagd = null;
      if (!welt) return;
      $w("#tabs").hidden = false;
      $w("#kopf .rest").hidden = false;
      if (ab) return;
      const neu = j.p > st.jb;
      st.jb = Math.max(st.jb, j.p);
      st.js = Math.max(st.js, j.best);
      merken();
      geschafft("jagd");
      const s = Math.min(9, 1 + Math.floor(j.treffer / 4));
      for (let i = 0; i < s; i++) himmel.spaeter(i * .28, () => welt && himmel.rakete(.12 + Math.random() * .76, .15 + Math.random() * .3, zufall(Math.random)));
      $w("#inhalt").innerHTML = `<section id="tafel"><h2>${neu && j.p ? "Neuer Rekord" : j.p ? "Gute Runde" : "Das war noch nichts"}</h2><p style="font:900 46px/1.1 Unbounded,sans-serif;letter-spacing:-.06em;color:#ffd23f;margin-top:8px">${j.p.toLocaleString("de-DE")}</p><p style="margin-top:8px">${j.treffer} von ${j.alle} Raketen getroffen, längster Lauf: ${j.best}.${!neu && st.jb ? ` Dein Rekord steht bei ${st.jb.toLocaleString("de-DE")}.` : ""}</p><div class="knopfe"><button type="button" class="kn" data-w="jagd">Nochmal</button><button type="button" class="kn zwei" data-tab="himmel">Zum Himmel</button></div></section>`;
    }

    // ---------- Mitternachtsshow ----------
    const SHOW_LANG = SHOW.LANG;
    const showPlan = () => SHOW.plan({ h: himmel, ton, name: A().name || "", freunde: gaesteListe().filter(f => !f.ich).map(f => f.name), eigene: st.r ? plan(st.r) : null, zufall });
    // echt: laeuft mit der Uhr mit. Sonst startet der Ablauf bei "ab" Sekunden
    function showStart(echt, ab) {
      rein("himmel");
      himmel.leer();
      seite = "show";
      $w("#tabs").hidden = true;
      $w("#kopf .rest").hidden = true;
      $w("#inhalt").innerHTML = `<div id="nacht" aria-live="assertive"></div>`;
      const s0 = performance.now(), t = echt ? () => -rest() / 1000 : () => ab + (performance.now() - s0) / 1000;
      ton.musikLaden();
      show = { t, plan: showPlan(), i: 0, text: "", dabei: echt };
      wachBleiben();
      const a = t();
      while (show.i < show.plan.length && show.plan[show.i][0] < a - .5) show.i++;
    }
    function showTakt() {
      const s = show, t = s.t(), e = $w("#nacht");
      if (!e) return;
      while (s.i < s.plan.length && s.plan[s.i][0] <= t) s.plan[s.i++][1]();
      SHOW.licht(himmel, t);
      if (t >= 0) ton.musik(t);
      let text;
      if (t < 0) {
        const n = Math.ceil(-t);
        text = GL && n <= 10 ? "ab10" : "z" + n;
        if (text === "ab10") { if (text !== s.text) e.innerHTML = ""; } else if (text !== s.text) {
          const anteil = klemm(n / 60, 0, 1) * 238.8, last = n <= 10;
          e.innerHTML = `<svg class="ring" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="38" fill="#070a2466" stroke="#ffffff22" stroke-width="12"/><circle r="38" fill="none" stroke="${last ? "#ffd23f" : "#00e5a8"}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${last ? n / 10 * 238.8 : anteil} 999" transform="rotate(-90)"/><text text-anchor="middle" y="13" font-size="${n > 99 ? 26 : 36}" class="${last ? "takt" : ""}">${n}</text></svg><h2>${last ? "" : "Gleich ist es so weit"}</h2>${last ? "" : `<p class="hinweis">Helle Blitze und laute Töne</p>`}`;
        }
      } else if (t < SHOW_LANG) {
        text = t < 6 ? "leer" : t < 14 ? "froh" : t > SHOW.b(37) && t < SHOW.b(40) ? "namen" : t > SHOW.ENDE_F + 6 ? "ende" : "still";
        if (text !== s.text) e.innerHTML = { leer: "", still: "", froh: `<h2 class="ein">Frohes neues Jahr${A().name ? ", " + esc(A().name) : ""}!</h2>`, namen: gaesteListe().length ? `<h2 class="ein">${gaesteListe().length > 1 ? "Für dich und deine Freunde" : "Für dich"}</h2>` : "", ende: `<h2 class="ein">Auf ein großartiges 2027</h2>` }[text];
        if (!st.show) { st.show = 1; merken(); }
        if (s.dabei && t < 600 && !st.z.nacht) geschafft("nacht");
      } else {
        text = "schluss";
        if (text !== s.text) e.innerHTML = `<h2 class="ein">Willkommen in 2027</h2><div class="schluss ein"><button type="button" class="kn" data-w="gruessen">Freunden eine Rakete schicken</button><button type="button" class="kn zwei" data-w="nochmal">Show nochmal ansehen</button><button type="button" class="kn zwei" data-tab="himmel">Weiter feiern</button></div>`;
      }
      s.text = text;
    }
    function showEnde() {
      if (!show) return;
      show = null;
      ton.c && ton.ruhe();
      if (himmel) { himmel.leer(); Object.assign(himmel, { dunkel: 0, fenster: 0, strahlen: 0, beben: 0, blitz: 0, schwarm: null }); }
      if (sperre) { try { sperre.release(); } catch (e) {} sperre = null; }
    }
    // Der Bildschirm soll waehrend der Show nicht ausgehen
    let sperre = null;
    async function wachBleiben() { try { sperre = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch (e) {} }

    // ---------- Gemeinsamer Takt und Bedienung ----------
    function weltTakt(dt) {
      if (jagd) jagdTakt(dt);
      if (show) showTakt();
      schmelzen(dt);
    }
    function klick(e) {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const d = b.dataset;
      ton.wach();
      if (d.ton) {
        st[d.ton] = tonAn(d.ton) ? 0 : 1;
        ton.schalten({ f: tonAn("tf"), m: tonAn("tm") }, true);
        merken();
        tonKnopf();
        const n = $w(`[data-ton=${d.ton}]`);
        return n && n.focus({ preventScroll: true });
      }
      if (d.w !== "ton" && $w("#tonwahl")) tonMenue(false);
      if (d.tab) return geh(d.tab);
      if (d.form) { form = d.form; return wahlLeiste(); }
      if (d.set) return setzen(d.set);
      if (d.gruss) { gruss = +d.gruss; return sendenNeu(); }
      if (d.an) return schicken(d.an);
      if (d.vorsatz) { st.v = +d.vorsatz; merken(); tafel(); return geschafft("vor"); }
      if (d.spiel) { const g = by(d.spiel); raus_(); return g && detail(g.id); }
      ({
        zu: raus_,
        ton: () => tonMenue(true),
        probe,
        speichern: () => { st.r = { ...bau }; form = "eigen"; merken(); sag("Deine Rakete ist gespeichert."); geschafft("bau"); },
        senden: sendenSeite,
        gruessen: () => { geh("bau"); sendenSeite(); },
        jagd: jagdStart,
        nochmal: () => { showEnde(); showStart(false, -11); }
      }[d.w] || (() => {}))();
    }
    function druck(e) {
      if ($w("#tonwahl") && !e.target.closest("#tonwahl,[data-w=ton]")) { tonMenue(false); if (e.target.id === "himmel") return; }
      if (e.target.closest("[data-halten]")) { haelt = true; try { e.target.setPointerCapture(e.pointerId); } catch (x) {} ton.wach(); return; }
      if (e.target.id !== "himmel") return;
      ton.wach();
      if (jagd) return jagdTipp(e.clientX, e.clientY);
      if (show && show.t() < SHOW_LANG) return;   // waehrend der Show gehoert der Himmel der Show
      const d = seite === "bau" || seite === "senden" ? bau : gewaehlt();
      himmel.rakete(e.clientX / himmel.W, klemm(e.clientY / himmel.ufer, .08, .8), d);
      gezuendet(d);
    }
    ["pointerup", "pointercancel", "blur"].forEach(n => addEventListener(n, () => { haelt = false; }));
    addEventListener("keydown", e => {   // solange das Vollbild offen ist, bekommt die Seite dahinter keine Tasten
      if (!welt || document.querySelector("#moki-ban,#moki-terms,#n-wrap") || e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return;
      e.stopImmediatePropagation();
      const a = root.activeElement;
      if (e.key === "Escape" && $w("#tonwahl")) return tonMenue(false);
      if (e.key === "Escape") return jagd ? geh("jagd") : raus_();
      if (e.key === "Tab") {
        const l = $$w("button:not(:disabled)").filter(b => b.offsetParent), i = l.indexOf(a);
        e.preventDefault();
        if (l.length) l[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + l.length) % l.length].focus();
        return;
      }
      if ((e.key === " " || e.key === "Enter") && a && a.matches("[data-halten]")) { e.preventDefault(); haelt = true; return; }
      if (e.key === " " && jagd) { e.preventDefault(); if (!e.repeat) jagdTipp(null); return; }
      if (e.key === " " && !a && seite === "himmel") { e.preventDefault(); const d = gewaehlt(); himmel.rakete(.1 + Math.random() * .8, .15 + Math.random() * .4, d); gezuendet(d); }
    }, true);
    addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") haelt = false; }, true);

    // Zeit zum Testen verstellen (nur in der Vorschau-Datei)
    const stellen = z => { versatz = z === null ? 0 : z - Date.now(); st.show = 0; gemeldet = {}; if (!document.querySelector(".y-card") || !laeuftNoch()) home(); else heimNeu(); };
    let gemeldet = {}, sek = 0;
    document.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest("[data-nye]");
      if (!b) return;
      e.preventDefault();
      const n = b.dataset.nye;
      if (n === "rein") rein();
      else if (n === "show") showStart(false, -11);
      else if (n === "karte") karteZuenden(b.dataset.rakete, b.dataset.von);
      else if (n === "z0") stellen(null);
      else if (n === "z1") stellen(NULL_UHR - 20000);
      else if (n === "z2") stellen(NULL_UHR + 3600000);
      else if (n === "z3") stellen(ENDE_EV + 3600000);
      else if (n === "feld" && karte) {
        const r = b.getBoundingClientRect(), maus = e.clientX || e.clientY, d = gewaehlt();
        ton.wach();
        karte.h.o.ton = ton;
        karte.h.rakete(maus ? (e.clientX - r.left) / r.width : .5, klemm(maus ? (e.clientY - r.top) / (r.height * .88) : .4, .1, .7), d, { g: .9 });
        gezuendet(d);
      }
    });
    document.addEventListener("visibilitychange", () => {
      lauf();
      if (!welt) return;
      if (document.hidden) { himmel.stopp(); merken(); } else himmel.start();
    });

    // Darf die Show von allein aufgehen? Nicht im Spiel und nicht ueber wichtige Fenster
    const stoert = () => playing() || document.hidden || document.querySelector("#moki-terms,#moki-ban,#n-wrap,#wgu,#wgf,.agiftv,.n-au");
    setInterval(() => {
      const r = rest() / 1000, nj = r <= 0;
      if (karte && karte.e.isConnected && !laeuftNoch() && !playing() && !welt) { karte.sicht.disconnect(); karte.mass.disconnect(); karte.h.ende(); karte = null; home(); }   // Silvester ist vorbei: Buehne weg, Knopf hin
      else if (karte && karte.e.isConnected && karte.stempel !== stempel()) heimNeu();
      const u = document.querySelector(".y-card .y-uhrzeit");
      if (u && !document.hidden) { const h = uhrHtml(); if (u._h !== h) { u._h = h; u.innerHTML = h; } }
      zeitZeigen();
      if (++sek % 4 === 0) {
        gaesteNeu();
        lauf();
        [document.querySelector(".y-card [data-zeiger]"), welt && $w("[data-zeiger]")].forEach(z => { if (z) { const t = turmuhr(); if (z._t !== t) { z._t = t; z.innerHTML = t; } } });
        if (playing() && !document.hidden && !st.z.spiel) { st.sp++; if (st.sp >= 300) geschafft("spiel"); else if (st.sp % 15 === 0) merken(); }
      }
      if (nj ? r < -600 : r > 300) return;
      if (!nj) [[300, "Noch 5 Minuten bis 2027"], [60, "Noch 1 Minute bis 2027"]].forEach(([s, t]) => { if (r <= s && r > s - 8 && !gemeldet[s]) { gemeldet[s] = 1; if (welt) sag(t); else toast(t); } });
      if (!st.show && !show && !jagd && r <= 59.5 && !gemeldet.auf && !stoert()) { gemeldet.auf = 1; showStart(r > -SHOW_LANG, 0); if (r <= -SHOW_LANG) geschafft("nacht"); }
    }, 250);

    window.MOKI_SILVESTER = { home: home_, ist: istRakete, karte: chatKarte, rein };
    if (TEST) window.MOKI_SILVESTER.innen = () => ({ jagd, show, st, himmel, seite, ton, karte, GL });
    addEventListener("hashchange", () => { if (welt && /^#\/(play|spiel)\//.test(location.hash)) raus_(); });
    document.addEventListener("DOMContentLoaded", () => setTimeout(() => { einsetzen(); heimNeu(); }, 60));
  }
