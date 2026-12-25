  // ---------- Moki Shop. Muenzen, Preise und Kaeufe prueft der Server (moki_shop_state / _buy / _wear) ----------
  window.MOKI_SHOP_ON = true; window.MOKI_SHOPF = SHOPL.F;
  const SBY = Object.fromEntries(SHOPL.l.map(x => [x.id, x])), KATS = ["Fahren", "Geschicklichkeit", "Kampf & Schießen", "Simulation", "Strategie", "Sport", "Abenteuer", "Denken"], SKN = { frame: "Rahmen", bg: "Hintergrund", chat: "Chat-Farbe", title: "Titel" };
  const COIN = `<svg class="coin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="18" fill="#a86400"/><circle cx="20" cy="19" r="18" fill="#ffc22e"/><circle cx="20" cy="19" r="14.5" fill="#ffdc70"/><circle cx="20" cy="19" r="8" fill="none" stroke="#c97f00" stroke-width="5"/><path d="M18 15.200L24 19 18 22.800z" fill="#c97f00" stroke="#c97f00" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 13a13 13 0 0 1 7-6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></svg>`;
  let CO = null, coT = 0, coB = false, sTab = "alle"; const nf = n => n.toLocaleString("de-DE"), wearOf = () => (A().p && A().p.wear) || {};
  // Heute gespielt: Sekunden je Spiel (nur fuer die Anzeige, Muenzen zaehlt der Server)
  let PD = store.get("moki-ss-day", null); const pday = () => { const d = berlinDay(); if (!PD || PD.d !== d) PD = { d, s: {} }; return PD.s; };
  setInterval(() => { const m = /^#\/play\/([\w.-]+)/.exec(location.hash); if (!playing() || !m || document.hidden) return; const s = pday(), i = m[1].toLowerCase(); s[i] = (s[i] || 0) + 1; if (s[i] % 10 === 0) store.set("moki-ss-day", PD); }, 1000);
  tasks = function () {
    roll(); const s = pday(), v = Object.values(s), t = (CO && CO.day === berlinDay() && CO.tasks) || {}, kat = KATS[berlinDay() % 8], sum = l => l.reduce((a, b) => a + b, 0);
    return [{ k: "s", t: "15 Minuten spielen", v: Math.max(t.s || 0, sum(v)), m: 900, xp: 20 }, { k: "g", t: "3 verschiedene Spiele", v: Math.max(t.g || 0, v.filter(x => x >= 60).length), m: 3, xp: 20 }, { k: "k", t: `5 Minuten ${label(kat)}`, v: Math.max(t.k || 0, sum(Object.keys(s).filter(i => (by(i) || {}).category === kat).map(i => s[i]))), m: 300, xp: 15 }];
  };
  async function coLoad(quiet) {
    if (coB) return CO; coB = true; const n = A().name;
    try {
      if (n && window.MOKI_SOCIAL && MOKI_SOCIAL.flush) await MOKI_SOCIAL.flush();
      const r = await slow(A().callAnon("moki_shop_state", { p_token: A().token || null })); if (!r || !r.ok || A().name !== n) return CO;
      const old = CO; CO = Object.assign(r, { n, day: berlinDay() }); coT = Date.now(); if (A().p && r.wear) A().p.wear = r.wear;
      if (r.got && !quiet) later(`${nf(r.got)} Münzen verdient`); coPaint();
    } catch (e) {} finally { coB = false; } return CO;
  }
  window.MOKI_COINS = () => coLoad(true);   // nach einem Münzen-Link neu laden
  function coPaint() {
    if (!playing()) { renderSide(); if (category === "__shop") shopView(); else paintToday(); }
  }
  // ---------- Anzeige am Profil, in Listen und im Chat ----------
  const wT = o => { const w = o.wear || {}; return SBY[w.title] ? SBY[w.title].n : o.title; };
  { const f = cardHtml; cardHtml = function (o, r, own) { const w = o.wear || {}, h = f(Object.assign({}, o, { title: wT(o) }), r, own); return SHOPL.B[w.bg] ? h.replace(/(<div class="p-bn[^>]*>)/, "$1" + SHOPL.B[w.bg]) : h; }; }
  const chatCol = (el, me, you) => { if (!el) return; [["me", me], ["you", you]].forEach(([k, w]) => { const c = SHOPL.C[(w || {}).chat]; el.classList.toggle("c-" + k, !!c); if (c) { el.style.setProperty("--b-" + k, c[0]); el.style.setProperty("--t-" + k, c[1]); } }); };
  { const f = paintMsgs; paintMsgs = function () { const r = f.apply(this, arguments), p = S.friends.find(x => x.name === cw) || {}; chatCol($("#n-cm"), wearOf(), p.wear); return r; }; }
  { const f = labPaint; labPaint = function () { const r = f.apply(this, arguments); chatCol($(".n-lab .n-cm"), {}, wearOf()); return r; }; }
  window.MOKI_SHOPT = wT;
  let demo = false; const signed = () => demo || (CO.n && CO.n === A().name);
  // Mit Beispieldaten zeichnen, ohne die echten anzufassen (Trailer)
  function shopDemo(d, f) { const c = CO, t = sTab; CO = Object.assign({ n: A().name || "", day: berlinDay(), log: [] }, d); demo = true; sTab = "alle"; try { return f(); } finally { CO = c; demo = false; sTab = t; } }
  // ---------- Shop-Seite ----------
  const meO = w => { const p = A().p || {}; return Object.assign({ name: A().name || "Du", prem: A().prem, basic: A().basic, dev: A().dev, mod: A().mod, claude: A().claude }, p, { wear: Object.assign({}, wearOf(), w || {}) }); };
  const own = id => !!(CO && CO.own && CO.own.includes(id)), price = id => CO && CO.items ? CO.items[id] : null, worn = x => wearOf()[x.k] === x.id;
  const bub = (id, t) => { const c = SHOPL.C[id]; return `<span class="s-bub" style="background:${c[0]};color:${c[1]}">${t}</span>`; };
  function pic(x) {
    if (x.k === "frame") return SO().avatar(Object.assign(meO({ frame: x.id }), { frame: "" }), 104); if (x.k === "bg") return SHOPL.B[x.id];
    if (x.k === "chat") return `<span class="s-ch">${bub(x.id, "Spielen wir was?")}${bub(x.id, "Bin gleich da")}</span>`; return `<span class="s-ti">${noTip(SO().titleHtml(x.n))}</span>`;
  }
  const card = x => { const o = own(x.id), p = price(x.id); return `<button type="button" class="s-it ${x.k}${o ? " own" : ""}" data-shop="${x.id}" aria-label="${esc(x.n)}, ${SKN[x.k]}, ${o ? "gehört dir" : nf(p) + " Münzen"}"><span class="pv">${pic(x)}</span><span class="nm"><b>${esc(x.n)}</b><span class="ln">${o ? `<i class="ok">${worn(x) ? ic("check") + "Angelegt" : "Gehört dir"}</i>` : `<i class="pr${CO.n && CO.bal < p ? " no" : ""}">${COIN}${nf(p)}</i>`}${x.a ? "<em>Animiert</em>" : ""}</span></span></button>`; };
  const WHYT = { tag: "Moki geöffnet", aufgabe: "Tagesaufgabe geschafft", alle: "Alle Tagesaufgaben geschafft", streak: "Streak", admin: "Vom Moki-Team", link: "Geschenk-Link eingelöst" };
  const logT = l => l.w === "abzeichen" ? "Abzeichen: " + ((BBY[l.r.slice(2)] || [])[1] || "neu") : l.w === "kauf" ? "Gekauft: " + ((SBY[l.r.slice(2)] || {}).n || "") : l.w === "streak" ? `Streak: ${l.r.split(":")[1]} Tage` : WHYT[l.w] || l.w;
  function shopView() {
    if (!CO || !CO.items) { app.innerHTML = `<section class="shop"><div class="n-sh"><div><h2>Moki Shop</h2></div></div><p class="n-hint">Lade Shop …</p></section>`; coLoad(true).then(c => { if (!c && category === "__shop") app.innerHTML = `<section class="shop"><div class="n-empty"><h3>Der Shop lädt gerade nicht</h3><p>${NET}</p><button class="n-b go" type="button" data-sre>Nochmal versuchen</button></div></section>`; }); return; }
    const y = $(".s-tabs", app) ? $(".s-tabs", app).scrollLeft : 0; app.innerHTML = shopHtml(); const q = $(".s-tabs", app); if (q) q.scrollLeft = y;
  }
  function shopHtml() {
    const inn = signed(), L = SHOPL.l.filter(x => !x.ex && (price(x.id) != null || own(x.id))), mine = L.filter(x => own(x.id)), G = [["frame", "Rahmen"], ["bg", "Hintergründe"], ["chat", "Chat-Farben"], ["title", "Titel"]], T = inn ? tasks() : [], dn = inn && CO.day === berlinDay() ? CO.done : [];
    const srt = l => l.slice().sort((a, b) => (price(b.id) || 0) - (price(a.id) || 0)), grid = (k, t, l) => l.length ? `<h3 class="s-h">${t}</h3><div class="s-g ${k}">${l.map(card).join("")}</div>` : "";
    return `<section class="shop"><div class="s-top"><div class="s-hero"><div class="s-big">${COIN}<div><h2>Moki Shop</h2>${inn ? `<b>${nf(CO.bal)}</b><span>${CO.bal === 1 ? "Münze" : "Münzen"}</span>` : "<p>Sammeln, aussuchen, behalten.</p>"}</div></div>${inn ? `<p>Was du kaufst, gehört dir für immer.</p><button class="n-b glass" type="button" data-slog>Verlauf</button>` : `<button class="n-b go big" type="button" data-a="signup">Konto erstellen</button><button class="n-b glass big" type="button" data-a="login">Anmelden</button>`}<div class="s-dr">${SHOPL.F["f-drache"]}</div></div>
      <div class="s-earn"><h3>So bekommst du Münzen</h3>${T.map(t => { const ok = dn.includes(t.k), v = Math.min(t.v, t.m); return `<div class="s-er${ok ? " ok" : ""}"><span>${t.t}<small>${ok ? "Geschafft" : t.m >= 300 ? `${Math.floor(v / 60)} von ${t.m / 60} Min.` : `${v} von ${t.m}`}</small></span><i>${ok ? ic("check") : COIN}10</i></div>`; }).join("")}${inn ? `<div class="s-er${dn.includes("alle") ? " ok" : ""}"><span>Alle drei geschafft</span><i>${dn.includes("alle") ? ic("check") : COIN}10</i></div>` : `<div class="s-er"><span>3 Aufgaben am Tag</span><i>${COIN}10</i></div>`}<div class="s-er${inn && !CO.first ? " ok" : ""}"><span>Moki am Tag öffnen${CO.first ? "<small>Ab morgen</small>" : ""}</span><i>${inn && !CO.first ? ic("check") : COIN}10</i></div><div class="s-er"><span>Jedes neue Abzeichen</span><i>${COIN}25</i></div><div class="s-er"><span>Streak ab 7 Tagen</span><i>${COIN}ab 50</i></div></div></div>
      <div class="n-tools"><div class="n-seg s-tabs" role="group" aria-label="Bereiche">${[["alle", "Alles"], ...G, ...(inn ? [["mein", `Meine (${mine.length})`]] : [])].map(t => `<button type="button" data-stab="${t[0]}" aria-pressed="${sTab === t[0]}">${t[1]}</button>`).join("")}</div></div>
      ${sTab === "mein" ? (mine.length ? G.map(([k, t]) => grid(k, t, mine.filter(x => x.k === k))).join("") : `<div class="n-empty"><h3>Noch nichts gekauft</h3><p>Sammle Münzen mit den Aufgaben und such dir etwas aus.</p></div>`) : G.filter(g => sTab === "alle" || sTab === g[0]).map(([k, t]) => grid(k, t, srt(L.filter(x => x.k === k)))).join("")}</section>`;
  }
  // Einzelansicht: so sieht es am eigenen Profil aus, dann kaufen oder anlegen
  function oneHtml(id, ask) {
    const x = SBY[id];
    const look = () => { const o = meO({ [x.k]: id }), w = o.wear; if (x.k === "frame" || w.frame) o.frame = x.k === "frame" ? "" : o.frame; const bn = SO().BANNER[o.frame] || SO().BANNER.mint; return `<div class="p-bn" style="--b1:${bn[0]};--b2:${bn[1]}">${SHOPL.B[w.bg] || ""}</div><div class="p-cb"><div class="p-who">${SO().avatar(o, 112)}<div><h2>${noTip(SO().nameHtml(o))}</h2>${wT(o) ? noTip(SO().titleHtml(wT(o))) : ""}</div></div>${x.k === "chat" ? `<div class="s-ch">${bub(id, "Hallo, spielen wir was?")}${bub(id, "Ich bin gleich da")}</div>` : ""}</div>`; };
    const o = own(id), p = price(id), inn = signed(), miss = p - CO.bal; const sm = SKN[x.k] + (x.a ? ", animiert" : "");
    const tx = o ? "Gehört dir für immer." : !inn ? "Zum Kaufen brauchst du ein Moki-Konto." : ask ? `Für ${nf(p)} Münzen kaufen? Danach hast du noch ${nf(CO.bal - p)}.` : miss > 0 ? `Dir fehlen noch ${nf(miss)} Münzen. Das sind etwa ${Math.ceil(miss / 50) === 1 ? "1 Tag" : Math.ceil(miss / 50) + " Tage"} mit allen Aufgaben.` : "Einmal kaufen, für immer behalten.";
    const ac = !inn ? `<button class="n-b go big" type="button" data-a="login">Anmelden</button>` : o ? `<button class="n-b big${worn(x) ? "" : " go"}" type="button" data-sk="wear">${worn(x) ? "Ablegen" : "Anlegen"}</button>` : ask ? `<button class="n-b big" type="button" data-sk="no">Abbrechen</button><button class="n-b go big" type="button" data-sk="buy">Ja, kaufen</button>` : `<button class="n-b go big" type="button" data-sk="ask"${miss > 0 ? " disabled" : ""}>${COIN}${nf(p)}${miss > 0 ? "" : " Kaufen"}</button>`;
    return { pv: look(), sm, p: tx, ac };
  }
  function shopOpen(id) {
    const x = SBY[id]; if (!x || !CO) return; let ask = false, wait = false;
    const b = show(`${X}<div class="s-pv"></div><div class="s-in"><small></small><h2>${esc(x.n)}</h2><p></p><div class="s-ac"></div></div>`, { cls: "n-box s-one", label: x.n });
    const paint = () => { const h = oneHtml(id, ask); $(".s-pv", b).innerHTML = h.pv; $(".s-in small", b).textContent = h.sm; $(".s-in p", b).innerHTML = h.p; $(".s-ac", b).innerHTML = h.ac; };
    b.addEventListener("click", async e => {
      const k = e.target.closest("[data-sk]"); if (!k || wait) return; const w = k.dataset.sk; if (w === "ask" || w === "no") { ask = w === "ask"; paint(); const f = $(".s-ac .go", b); if (f) f.focus({ preventScroll: true }); return; }
      wait = true; k.disabled = true; k.textContent = "Moment …";
      if (w === "buy") {
        const r = await act("moki_shop_buy", { p_item: id }); ask = false; if (r.ok) { CO.bal = r.bal; CO.own = [id, ...CO.own.filter(q => q !== id)]; toast(`${x.n} gehört jetzt dir`); b.classList.add("won"); coLoad(true); coPaint(); } else { toast({ coins: "Dafür reichen deine Münzen nicht.", own: "Das gehört dir schon.", item: "Das gibt es gerade nicht zu kaufen." }[r.err] || etxt(r)); if (r.err === "own" || r.err === "coins") await coLoad(true); }
      } else await shopWear(x.k, worn(x) ? "" : id);
      wait = false; if (b.isConnected) paint();
    });
    paint();
  }
  async function shopWear(k, id) { const r = await act("moki_shop_wear", { p_kind: k, p_item: id }); if (!r.ok) { toast(etxt(r)); return false; } const w = wearOf(); Object.keys(w).forEach(q => delete w[q]); Object.assign(w, r.wear); if (A().p) A().p.wear = w; if (CO) CO.wear = w; if (category === "__shop" && !playing()) shopView(); dispatchEvent(new Event("moki-bdshow")); return true; }
  function shopLog() { show(`${X}<div class="s-log"><h2>Verlauf</h2><p>Deine letzten Buchungen</p>${CO.log.map(l => `<div class="${l.n < 0 ? "mi" : ""}"><span>${esc(logT(l))}<small>${new Date(l.z).toLocaleDateString("de-DE", { day: "numeric", month: "long" })}</small></span><b>${l.n > 0 ? "+" : "−"}${nf(Math.abs(l.n))}</b></div>`).join("")}</div>`, { cls: "n-box s-one", label: "Verlauf" }); }
  // Im Profil-Editor: gekaufte Rahmen und Titel. Waehlt man dort etwas Normales, wird das Gekaufte abgelegt
  // Auswahl im Profil: nur das Angelegte laeuft live, der Rest ist ein Standbild (sonst liefen alle grossen Animationen gleichzeitig). Unter der Maus wird es kurz lebendig.
  const still = (id, h) => POSTER[id] ? h.replace(/<canvas class="([^"]*)"[^>]*><\/canvas>/, (m, c) => `<img class="${/^sfr/.test(c) ? "sfr " : ""}ex-p" data-live="${c}" src="${POSTER[id]}" alt="">`) : h;
  document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse" || !e.target.closest) return; const b = e.target.closest("[data-swear]"), i = b && $("img[data-live]", b); if (!i) return; const c = document.createElement("canvas"); c.className = i.dataset.live; i.replaceWith(c); b.addEventListener("pointerleave", () => { if (c.isConnected && b.getAttribute("aria-pressed") !== "true") c.replaceWith(i); }, { once: true }); });
  // eigenen Rahmen und Hintergrund schon im Leerlauf vorbereiten, damit das Profil sofort fertig ist
  const vorab = () => glRuhe(() => { const w = wearOf(); [w.frame, w.bg].forEach(i => GLX[i] && GLX[i].vor()); }); setTimeout(vorab, 2500); addEventListener("moki-bdshow", vorab);
  window.MOKI_SHOPX = k => { const all = SHOPL.l.filter(x => x.k === k && own(x.id)), l = all.filter(x => !x.ex), xl = all.filter(x => x.ex), fb = l => `<div class="p-frs">${l.map(x => `<button type="button" data-swear="${x.id}" aria-pressed="${worn(x)}">${(h => worn(x) ? h : still(x.id, h))(SO().avatar(Object.assign(meO({ frame: x.id }), { frame: "" }), 62))}<span>${esc(x.n)}</span></button>`).join("")}</div>`; const bx = k === "frame" ? SHOPL.l.filter(x => x.ex && x.k === "bg" && own(x.id)) : []; return `${xl.length || bx.length ? `<h3>Exklusiv, nur für dich</h3><div class="p-exl">${xl.length ? fb(xl) : ""}${bx.map(x => `<button class="p-bgx" type="button" data-swear="${x.id}" aria-pressed="${worn(x)}">${still(x.id, SHOPL.B[x.id])}<span>${esc(x.n)}<small>Hintergrund</small></span></button>`).join("")}</div>` : ""}<h3>Aus dem Shop</h3>${l.length ? k === "frame" ? `<div class="p-frs">${l.map(x => `<button type="button" data-swear="${x.id}" aria-pressed="${worn(x)}">${SO().avatar(Object.assign(meO({ frame: x.id }), { frame: "" }), 62)}<span>${esc(x.n)}</span></button>`).join("")}</div>` : `<div class="p-chips">${l.map(x => `<button type="button" data-swear="${x.id}" aria-pressed="${worn(x)}">${esc(x.n)}</button>`).join("")}</div>` : `<button class="n-b" type="button" data-sgo>Im Shop ansehen</button>`}`; };
  document.addEventListener("click", async e => {
    const q = s => e.target.closest && e.target.closest(s), pk = q('[data-pk="frame"],[data-pk="title"]'); if (pk) { const k = pk.dataset.pk, w = wearOf(); if (w[k]) { delete w[k]; $$("[data-swear]").forEach(b => b.setAttribute("aria-pressed", false)); act("moki_shop_wear", { p_kind: k, p_item: "" }); } return; }
    const sw = q("[data-swear]"); if (sw) { const x = SBY[sw.dataset.swear]; return void await shopWear(x.k, worn(x) ? "" : x.id); }
    const c = q("[data-shop]"); if (c) return shopOpen(c.dataset.shop); const t = q("[data-stab]"); if (t) { sTab = t.dataset.stab; return shopView(); }
    if (q("[data-slog]")) return shopLog(); if (q("[data-sgo]")) { hide(); return go("__shop"); } if (q("[data-sre]")) { CO = null; shopView(); }
  }, true);
  CATLABEL.__shop = "Shop"; CATICON.__shop = "gift"; CATI.__shop = "cart";
  window.MOKI_EXT_CATS = (window.MOKI_EXT_CATS || []).filter(c => c !== "__shop").concat("__shop"); { const f = window.MOKI_EXT_COUNT; window.MOKI_EXT_COUNT = c => c === "__shop" ? "" : f ? f(c) : null; }
  window.MOKI_EXT_VIEW = Object.assign(window.MOKI_EXT_VIEW || {}, { __shop: shopView });
  { let on = false, last; setInterval(() => { const p = playing(); if (on && !p) setTimeout(coLoad, 1500); on = p; const n = A().name || ""; if (n !== last) { last = n; CO = null; coT = 0; coPaint(); setTimeout(coLoad, n ? 2500 : 0); } else if (n && !document.hidden && Date.now() - coT > 180000) { coT = Date.now(); coLoad(); } }, 1000); }
