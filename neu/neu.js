// Neues Moki-Design ueber dem echten Moki-Code. Laeuft direkt nach app.js und ersetzt nur die Darstellung:
// Startseite, Seitenleiste, Suche, Spiel-Fenster, Zufallsrolle, Freunde und Chats, Tagesaufgaben.
// Spielstart, Konten, Premium, Challenge, Tester, Statistik und Fenster kommen weiter aus den bestehenden Dateien.
(function () {
  "use strict";
  const NIC = window.MOKI_NIC || {};
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ic = (n, c) => `<svg class="i ${c || ""}" viewBox="0 0 24 24" aria-hidden="true">${NIC[n] || SVG[n] || NIC.pad}</svg>`;
  const by = id => games.find(g => g.id === id);
  const desc = g => String(g.description || "").replace(" Das Nikolaus-Geschenk für alle.", "");
  const col = g => (window.MOKI_NCOL || {})[g.id] || (g.colors && g.colors[0]) || "#1d2566";
  const A = () => window.MOKI_ACC || {};
  const playing = () => document.getElementById("player");
  const CATI = { Alle: "home", __fav: "star", __board: "cup", __cre: "spark", __prem: "gem", Fahren: "car", Geschicklichkeit: "target", "Kampf & Schießen": "aim", Simulation: "build", Strategie: "flag", Sport: "ball", Abenteuer: "compass", Denken: "bulb" };
  const catIcon = c => CATI[c] ? ic(CATI[c]) : icon(CATICON[c]);
  const label = c => c === "Alle" ? "Start" : CATLABEL[c] || c;

  // ---------- Meldungen ----------
  let tT; const queue = [];
  function toast(m) {
    let t = $("#n-toast"); if (t) t.remove(); clearTimeout(tT);
    t = document.createElement("div"); t.id = "n-toast"; t.setAttribute("role", "status"); t.textContent = m; if (playing()) t.style.zIndex = 900001;
    document.body.appendChild(t); tT = setTimeout(() => t.remove(), 2800);
  }
  mtoast = toast;
  const later = m => { if (playing()) queue.push(m); else toast(m); };   // waehrend eines Spiels nicht stoeren

  // ---------- Eigene Daten: gespielte Tage, Tagesaufgaben, XP (wird mit dem Konto gesichert) ----------
  const KEY = "moki-neu";
  const blank = () => ({ xp: 0, days: [], last: {}, secs: {}, seen: [], day: 0, s: 0, o: 0, g: [], n: 0, f: 0, done: [], sm: 0 });
  let D = Object.assign(blank(), store.get(KEY, {}) || {});
  if (!D.seen.length && recent.length) D.seen = recent.slice();
  const save = () => { const trim = (o, n) => { const k = Object.keys(o); if (k.length > n) k.sort((a, b) => o[a] - o[b]).slice(0, k.length - n).forEach(x => delete o[x]); }; trim(D.last, 150); trim(D.secs, 250); D.days = D.days.slice(-400); store.set(KEY, D); };
  const roll = () => { const d = berlinDay(); if (D.day !== d) Object.assign(D, { day: d, s: 0, o: 0, g: [], n: 0, f: 0, done: [] }); };
  function tasks() {
    roll(); const d = D.day, l = [{ k: "s", t: "15 Minuten spielen", v: D.s, m: 900, xp: 20 }];
    const trio = { k: "g", t: "Drei verschiedene Spiele spielen", v: D.g.length, m: 3, xp: 20 };
    const allSeen = !D.n && games.every(g => D.seen.includes(g.id));
    l.push(allSeen ? trio : { k: "n", t: "Ein neues Spiel ausprobieren", v: D.n, m: 1, xp: 30 });
    const od = { k: "o", t: "Spiel des Tages 5 Minuten spielen", v: D.o, m: 300, xp: 15 };
    l.push([od, allSeen ? od : trio, { k: "f", t: "Ein Spiel merken", v: D.f, m: 1, xp: 10 }][d % 3]);
    return l;
  }
  const level = () => 1 + Math.floor(D.xp / 100);
  function check() {
    let ch = false;
    tasks().forEach(t => { if (t.v >= t.m && !D.done.includes(t.k)) { const l = level(); D.done.push(t.k); D.xp += t.xp; ch = true; later(level() > l ? `Aufgabe geschafft. Du bist jetzt Level ${level()}` : `Aufgabe geschafft: ${t.xp} XP`); } });
    if (ch) { save(); ring(); if (!playing()) paintToday(); }
  }
  // Streak: ein Tag zaehlt, sobald man Moki oeffnet. Mit Konto zaehlt der Server (Bestenliste), sonst nur dieses Geraet.
  let SV = store.get("moki-streak", null); const srv = () => SV && A().name && SV.n === A().name && SV.days.length && SV.days[SV.days.length - 1] >= berlinDay() - 1 ? SV : null;
  const dayset = () => new Set(srv() ? SV.days : D.days);
  let dayT = 0;
  async function checkin() {
    roll(); const d = D.day, n = A().name; if (!D.days.includes(d)) { D.days.push(d); save(); if (!playing()) paintToday(); }
    if (!n || document.hidden || Date.now() - dayT < 5000 || (SV && SV.n === n && SV.day === d)) return; dayT = Date.now();
    try { const r = await A().call("moki_day"); if (r && r.ok && A().name === n) { SV = { n, day: d, cur: r.cur, best: r.best, days: r.days }; store.set("moki-streak", SV); if (!playing()) paintToday(); if (r.new && r.cur > 1) later(`${r.cur} Tage Streak`); } } catch (e) {}
  }
  window.MOKI_BOARD_EXTRA = [{ k: "streak", n: "Streak", ic: "flame", fn: "moki_streak_board", txt: v => v + (v === 1 ? " Tag" : " Tage"), sub: "Wer ist die meisten Tage in Folge auf Moki? Ein Tag zählt, sobald du Moki angemeldet öffnest." }];
  function streak() { if (srv()) return SV.cur; const s = new Set(D.days); let d = berlinDay(), n = 0; if (!s.has(d)) d--; while (s.has(d)) { n++; d--; } return n; }
  let was = "", sess = 0, unsaved = 0;
  setInterval(() => {
    const m = /^#\/play\/([\w.-]+)/.exec(location.hash), id = playing() && m ? m[1].toLowerCase() : "";
    if (id !== was) {
      if (was) { save(); if (!id && category === "Alle") home(); if (!id) { if (queue.length) toast(queue.splice(0).pop()); poll(); } }
      was = id; sess = 0; unsaved = 0; if (id) { D.last[id] = Date.now(); poll(); }
    }
    if (!id || document.hidden) return;
    roll(); sess++; D.s++; D.secs[id] = (D.secs[id] || 0) + 1; D.last[id] = Date.now();
    const td = gameOfTheDay(); if (td && td.id === id) D.o++;
    if (sess === 30) { if (!D.g.includes(id)) D.g.push(id); if (!D.seen.includes(id)) { D.seen.push(id); D.n++; } }
    if (++unsaved >= 15) { unsaved = 0; save(); }
    check();
  }, 1000);
  addEventListener("pagehide", () => { if (was) save(); });
  { const o = recordPlay; recordPlay = function (id) { D.last[id] = Date.now(); save(); return o.apply(this, arguments); }; }
  { const o = toggleFav; toggleFav = function (id) { o(id); if (favs.has(id)) { roll(); D.f = 1; save(); check(); } toast((by(id) || {}).title + (favs.has(id) ? " gemerkt" : " entfernt")); }; }
  setFavUi = function (id) {
    const on = favs.has(id), t = (by(id) || {}).title || "";
    $$(`.fav[data-fav="${id}"]`).forEach(el => { el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); el.setAttribute("aria-label", t + (on ? " aus Favoriten entfernen" : " merken")); });
    $$(`[data-nfav="${id}"]`).forEach(el => { el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); $("span", el).textContent = on ? "Gemerkt" : "Merken"; });
  };
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 120 ? "gerade eben" : s < 3600 ? `vor ${Math.floor(s / 60)} Min.` : s < 86400 ? `vor ${Math.floor(s / 3600)} Std.` : s < 172800 ? "gestern" : `vor ${Math.floor(s / 86400)} Tagen`; };
  const dur = s => s < 60 ? "" : s < 3600 ? Math.floor(s / 60) + " Min." : Math.floor(s / 3600) + " Std." + (s % 3600 >= 60 ? " " + Math.floor(s % 3600 / 60) + " Min." : "");

  // ---------- Echte Top-Liste aus der Moki-Statistik ----------
  let TOP = store.get("moki-ss-top", null), topAt = 0;
  async function loadTop() {
    if (Date.now() - topAt < 600000) return; topAt = Date.now();
    try {
      const C = window.MOKI_CFG, r = await fetch(C.sbUrl + "/rest/v1/rpc/moki_top_games", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.sbKey, Authorization: "Bearer " + C.sbKey }, body: "{}" });
      const j = await r.json(); if (!r.ok || !j.ok) throw 0;
      const old = JSON.stringify([TOP && TOP.top, TOP && TOP.pop]); TOP = { t: Date.now(), top: j.top, pop: j.pop }; store.set("moki-ss-top", TOP);
      if (JSON.stringify([TOP.top, TOP.pop]) !== old && !playing()) home();
    } catch (e) { topAt = Date.now() - 540000; }
  }
  const topGames = () => TOP && Date.now() - TOP.t < 86400000 ? TOP.top.map(by).filter(Boolean).slice(0, 10) : [];   // aelter als ein Tag: lieber nichts zeigen

  // ---------- Bausteine ----------
  const star = g => `<span class="fav${favs.has(g.id) ? " on" : ""}" role="button" tabindex="0" data-fav="${g.id}" aria-pressed="${favs.has(g.id)}" aria-label="${esc(g.title)} ${favs.has(g.id) ? "aus Favoriten entfernen" : "merken"}">${ic("star")}</span>`;
  function nTile(g, k, o) {
    o = o || {}; const tag = g.premium ? (g.early ? "Früh" : "Premium") : g.admin ? "Admin" : g.xmas ? "Advent" : isNew(g) ? "Neu" : "";
    return `<a class="tile n-t${g.wide && !o.sq ? " wide" : ""}${k != null ? " n-pop" : ""}" href="${esc(g.url)}" data-id="${g.id}" aria-label="${esc(g.title)}" style="--c:${col(g)};--k:${Math.min(k || 0, 24)}"><span class="o">${g.image ? `<img src="${g.image}" alt="" loading="lazy" decoding="async">` : ""}<span class="name">${esc(g.title)}${g.category ? `<small><span>${esc(g.category)}</span></small>` : ""}</span></span>${ic("play", "f pl")}${tag ? `<span class="n-tag${g.admin ? " adm" : ""}">${tag}</span>` : ""}${g.category && !o.nofav ? star(g) : ""}</a>`;
  }

  // ---------- Seitenleiste ----------
  renderSide = function () {
    const used = [...new Set(games.map(g => g.category))], ext = window.MOKI_EXT_CATS || [], coll = document.body.classList.contains("side-collapsed");
    const cnt = c => { const x = window.MOKI_EXT_COUNT && window.MOKI_EXT_COUNT(c); return x != null ? x : c === "Alle" ? games.length : c === "__fav" ? favs.size : c === "__cre" ? CRE.list.length : games.filter(g => g.category === c).length; };
    const it = c => { const n = cnt(c); return `<button class="cat${c === category ? " on" : ""}" type="button" data-c="${esc(c)}"${c === category ? ' aria-current="page"' : ""} aria-label="${esc(label(c))}${n !== "" ? `, ${n} Spiele` : ""}">${catIcon(c)}<span class="lbl">${esc(label(c))}</span><span class="n">${n}</span></button>`; };
    const sx = side.scrollLeft, sy = side.scrollTop;
    side.innerHTML = ["Alle", ...ext.filter(c => c !== "__board" && c !== "__prem"), "__fav", ...ext.filter(c => c === "__board"), "__cre", ...ext.filter(c => c === "__prem")].map(it).join("") + "<h3>Kategorien</h3>" + [...CATORDER.filter(c => used.includes(c)), ...used.filter(c => c && !CATORDER.includes(c))].map(it).join("") + `<button class="cat n-tog" type="button" aria-expanded="${!coll}" aria-label="${coll ? "Seitenleiste ausklappen" : "Seitenleiste einklappen"}">${ic("panel")}<span class="lbl">Einklappen</span></button>`;
    side.scrollLeft = sx; side.scrollTop = sy;
    $$(".cat[data-c]", side).forEach(b => b.onclick = () => go(b.dataset.c));
    $(".n-tog", side).onclick = () => { const now = document.body.classList.toggle("side-collapsed"); try { localStorage.setItem("moki-side", now ? "1" : "0"); } catch (e) {} renderSide(); };
    $$(".n-bot [data-ncat]").forEach(b => b.classList.toggle("on", b.dataset.ncat === category));
  };
  function go(c) { category = c; anim = true; home(); scrollTo(0, 0); const a = $(".cat.on", side); if (a && innerWidth <= 760) side.scrollTo({ left: a.offsetLeft - side.clientWidth / 2 + a.offsetWidth / 2 }); }

  // ---------- Startseite ----------
  let heroN = 0, fil = "", sort = "pop", lastCat = category, anim = true;
  function heroes() {
    const td = gameOfTheDay(), wk = weekGame(), nw = games.filter(g => g.image && g.added && g !== td && g !== wk && !g.admin).sort((a, b) => b.added.localeCompare(a.added))[0];
    return [td && { g: td, l: "Spiel des Tages", s: "Spiel des Tages", i: "star" }, wk && { g: wk, l: "Wochenchallenge", s: "Challenge", i: "cup", ch: 1 }, nw && { g: nw, l: isNew(nw) ? "Neu bei Moki" : "Zuletzt dazugekommen", s: isNew(nw) ? "Neu bei Moki" : "Neuestes Spiel", i: "spark" }].filter(Boolean);
  }
  function heroHtmlN(ani) {
    const H = heroes(), h = H[heroN] || H[0]; if (!h) return ""; const g = h.g, s = h.ch ? chStreak() : 0;
    const date = new Date().toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "numeric", month: "long" });
    return `<div class="n-hero${g.wide ? "" : " sq"}${ani ? " ani" : ""}" style="--c:${col(g)}"><img class="art" src="${g.image}" alt=""><div class="n-htx"><div class="n-hl"><span class="n-chip">${ic(h.i)}${h.l}</span>${h.ch ? `<span id="chal-left">${chLeft()}</span>` : heroN === 0 ? `<span>${esc(date)}</span>` : ""}</div><h1>${esc(g.title)}</h1><p>${esc(h.ch ? weekTask() + (s ? ` Du hast ${s} ${s === 1 ? "Woche" : "Wochen"} in Folge geschafft.` : "") : desc(g))}</p>${h.ch ? `<div class="n-cp">${$("#n-chal .cprog") ? $("#n-chal .cprog").innerHTML : ""}</div>` : ""}<div class="n-row">${h.ch ? `<button class="n-b go big" type="button" data-ch="start">${ic("play", "f")}Starten</button>` : `<a class="n-b go big" data-id="${g.id}" data-play href="${esc(g.url)}" aria-label="${esc(g.title)}">${ic("play", "f")}Spielen</a>`}<button class="n-b glass big" type="button" data-det="${g.id}">Mehr dazu</button></div></div><div class="n-tabs">${H.map((x, n) => `<button class="n-t3" type="button" data-h="${n}" aria-pressed="${x === h}"><img src="${x.g.image}" alt=""><span>${x.s}<b>${esc(x.g.title)}</b></span></button>`).join("")}</div></div>`;
  }
  function todayHtml() {
    const T = tasks(), d = berlinDay(), wd = (d + 3) % 7, s = dayset(), n = streak(), left = 100 - D.xp % 100;
    return `<div class="n-today"><h2>Deine Aufgaben heute<span>Level ${level()}</span></h2><div class="n-week" role="img" aria-label="${n} ${n === 1 ? "Tag" : "Tage"} Streak">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((x, i) => { const ok = s.has(d - wd + i); return `<div class="${ok ? "d " : ""}${i === wd ? "now" : ""}"><i>${ok ? ic("check") : i === wd ? ic("flame") : ""}</i>${x}</div>`; }).join("")}</div><div class="n-ts">${T.map(t => { const ok = D.done.includes(t.k), v = Math.min(t.v, t.m), a = t.m >= 300 ? `${Math.floor(v / 60)} von ${t.m / 60} Min.` : t.m > 1 ? `${v} von ${t.m}` : ""; return `<div class="n-task${ok ? " done" : ""}"><div><span>${t.t}</span><span class="xp">${ok ? "Geschafft" : t.xp + " XP"}</span></div><div class="n-bar" role="progressbar" aria-label="${t.t}${a ? ", " + a : ""}" aria-valuemin="0" aria-valuenow="${v}" aria-valuemax="${t.m}"><i style="width:${ok ? 100 : v / t.m * 100}%"></i></div></div>`; }).join("")}</div><div class="n-serie">${ic("flame")}<span>${n} ${n === 1 ? "Tag" : "Tage"} Streak${A().name ? "" : `<br><span class="n-mut" style="font-weight:500">Mit Konto kommst du damit in die Bestenliste</span>`}<br><span class="n-mut" style="font-weight:500">Noch ${left} XP bis Level ${level() + 1}</span></span></div></div>`;
  }
  function paintToday() { const e = $(".n-today"); if (e) e.outerHTML = todayHtml(); }
  function contHtml() {
    const l = recent.map(by).filter(Boolean).slice(0, 4); if (!l.length) return "";
    return `<section class="n-s1"><div class="n-sh"><div><h2>Weiterspielen</h2></div></div><div class="n-cont">${l.map(g => { const p = [D.last[g.id] ? ago(D.last[g.id]) : "", dur(D.secs[g.id] || 0)].filter(Boolean); return `<a class="n-cg" href="${esc(g.url)}" data-id="${g.id}" data-play aria-label="${esc(g.title)}"><span class="im"><img src="${g.image}" alt="">${ic("play", "f")}</span><span><b>${esc(g.title)}</b>${esc(p.length ? p.join(", ") : g.category || "")}</span></a>`; }).join("")}</div></section>`;
  }
  function railHtml() {
    const l = topGames(); if (l.length < 3) return "";
    return `<section class="n-s2"><div class="n-sh"><div><h2>Diese Woche am meisten gespielt</h2></div><button class="n-ib" type="button" data-rail="-1" aria-label="Zurück blättern">${ic("back")}</button><button class="n-ib" type="button" data-rail="1" aria-label="Weiter blättern">${ic("next")}</button></div><div class="n-rail">${l.map((g, n) => `<div class="n-rk${n === 9 ? " z" : ""}" style="--n:${n}"><svg viewBox="0 0 150 100" aria-hidden="true"><text x="0" y="97">${n + 1}</text></svg>${nTile(g, null, { sq: 1 })}</div>`).join("")}</div></section>`;
  }
  const FIL = [["", "Alle", "grid"], ["neu", "Neu", "spark"], ["off", "Noch nie gespielt", "compass"]];
  const sorts = () => [["pop", TOP ? "Beliebt zuerst" : "Empfohlen"], ["new", "Neue zuerst"], ["az", "A bis Z"]];
  function list() {
    let l = category === "Alle" ? games.slice() : category === "__fav" ? [...favs].reverse().map(by).filter(Boolean) : games.filter(g => g.category === category);
    if (fil === "neu") l = l.filter(g => isNew(g)); if (fil === "off") l = l.filter(g => !D.seen.includes(g.id) && !recent.includes(g.id));
    if (sort === "az") l.sort((a, b) => a.title.localeCompare(b.title, "de"));
    else if (sort === "new") l.sort((a, b) => (b.added || "").localeCompare(a.added || ""));
    else if (TOP && category !== "__fav") { const r = new Map(TOP.pop.map((x, i) => [x, i])); l.sort((a, b) => (r.has(a.id) ? r.get(a.id) : 999) - (r.has(b.id) ? r.get(b.id) : 999)); }
    return l;
  }
  const sized = () => document.documentElement.hasAttribute("data-psz");
  const toolsHtml = () => `<div class="n-tools"><div class="n-seg" role="group" aria-label="Filter">${FIL.map(([v, t, i]) => `<button type="button" data-fil="${v}" aria-pressed="${fil === v}">${ic(i)}${t}</button>`).join("")}</div><div class="r"><div class="n-pick"><button class="n-b" type="button" data-a="menu" aria-haspopup="listbox" aria-expanded="false" aria-label="Sortieren"><span>${sorts().find(x => x[0] === sort)[1]}</span>${ic("down")}</button><div class="n-menu" role="listbox" hidden>${sorts().map(([v, t]) => `<button type="button" role="option" data-sort="${v}" aria-selected="${sort === v}">${t}${ic("check")}</button>`).join("")}</div></div>${`<button class="n-ib" type="button" data-a="size" aria-label="${D.sm ? "Große" : "Kleine"} Kacheln">${ic(D.sm ? "grid" : "dense")}</button>`}</div></div>`;
  function gridHtml(a) {
    const l = list(); if (l.length) return `<div class="grid${D.sm ? " n-sm" : ""}" id="mainGrid">${l.map((g, k) => nTile(g, a ? k : null)).join("")}</div>`;
    return category === "__fav" && !fil ? `<div class="n-empty">${ic("star")}<h3>Noch nichts gemerkt</h3><p>Tippe bei einem Spiel auf den Stern, dann findest du es hier wieder.</p><button class="n-b go" type="button" data-ncat="Alle">Spiele ansehen</button></div>`
      : `<div class="n-empty">${ic("find")}<h3>Hier passt gerade nichts</h3><p>Mit diesem Filter gibt es hier kein Spiel.</p><button class="n-b go" type="button" data-fil="">Alle zeigen</button></div>`;
  }
  const count = n => n === 1 ? "1 Spiel" : n + " Spiele";
  function paintGrid(a) { const w = $("#n-gr"); if (!w) return; w.innerHTML = gridHtml(a); const c = $("#n-cnt"); if (c) c.textContent = count(list().length); clean(); }
  const clean = () => $$("[title]", app).forEach(e => { if (!e.getAttribute("aria-label")) e.setAttribute("aria-label", e.title); e.removeAttribute("title"); });   // keine Browser-Hinweisblasen
  const creGrid = (l, st) => `<div class="grid">${l.map(creTile).join("")}${st ? studioTile() : ""}</div>`;

  home = function () {
    if (window.MOKI_LOC) MOKI_LOC.page(category);
    loadTop(); chal(); renderSide();
    if (category !== lastCat) { fil = ""; if (category === "__fav") sort = "pop"; lastCat = category; }
    if (window.MOKI_EXT_VIEW && window.MOKI_EXT_VIEW[category]) { window.MOKI_EXT_VIEW[category](); clean(); return; }
    const a = anim; anim = false; const rail = $(".n-rail"), rx = rail ? rail.scrollLeft : 0;
    if (category === "__cre") {
      const l = CRE.list;
      app.innerHTML = `<section><div class="n-sh"><div><h2>Kreationen</h2><p class="n-mut">${count(l.length)}, selbst gebaut im Moki Studio</p></div></div>${creGrid(l, true)}${l.length ? "" : `<p class="n-hint">${!CRE.loaded ? "Lade Kreationen …" : CRE.error ? "Kreationen konnten gerade nicht geladen werden." : "Hier ist noch nichts. Bau das erste Spiel im Studio."}</p>`}</section>`;
      return clean();
    }
    const main = `<section id="n-all"><div class="n-sh"><div><h2>${category === "Alle" ? "Alle Spiele" : esc(label(category))}</h2><p class="n-mut" id="n-cnt">${count(list().length)}</p></div></div>${toolsHtml()}<div id="n-gr">${gridHtml(a)}</div></section>`;
    if (category !== "Alle") { app.innerHTML = main; return clean(); }
    const call = f => { try { return window[f] ? window[f]() || "" : ""; } catch (e) { return ""; } }, pre = (window.MOKI_WRAPPED ? MOKI_WRAPPED.home() : "") + (window.MOKI_SILVESTER ? MOKI_SILVESTER.home() : "") + call("MOKI_NIK_CARD") + call("MOKI_XMAS_HOME"), apk = call("MOKI_APP_CARD"), cm = CRE.list;
    app.innerHTML = `${pre ? `<div class="n-pre">${pre}</div>` : ""}<section class="n-top" aria-label="Heute">${heroHtmlN(a)}${todayHtml()}</section>${contHtml()}${railHtml()}${main}
      <section><div class="n-sh"><div><h2>Kreationen</h2><p class="n-mut">Selbst gebaute Spiele aus dem Moki Studio</p></div>${cm.length > 5 ? `<button class="n-b" type="button" data-ncat="__cre">Alle ${cm.length} ansehen</button>` : ""}</div>${creGrid(cm.slice(0, 5), true)}</section>
      ${apk ? `<div class="n-appc">${apk}</div>` : ""}`;
    clean(); const r2 = $(".n-rail"); if (r2) r2.scrollLeft = rx;
  };

  // Wochenchallenge: challenge.js zaehlt ueber eine feste (unsichtbare) Karte, die immer da ist; die sichtbare Anzeige spiegelt sie
  function chal() {
    const g = weekGame(); if (!g) return; let c = $("#n-chal");
    if (!c) { c = document.createElement("div"); c.id = "n-chal"; c.className = "chal"; c.hidden = true; c.style.display = "none"; c.innerHTML = '<div class="cprog"><div class="cpt"><span>Fortschritt</span><b>0 %</b></div><div class="cpbar"><i style="width:0%"></i></div><small class="cpm">Spielzeit in diesem Spiel</small></div>'; document.body.appendChild(c); new MutationObserver(() => { const v = $(".n-cp"); if (v) v.innerHTML = $(".cprog", c).innerHTML.replace("— Stark!", "").replace(" Spielzeit", ""); }).observe(c, { childList: true, subtree: true }); }
    c.dataset.game = g.id;
  }

  // ---------- Fenster ----------
  let ov = null, back = null;
  function show(html, o) {
    o = o || {}; if (!ov) { back = document.activeElement; ov = document.createElement("div"); ov.className = "n-ov" + (inGame() ? " ig" : ""); document.body.appendChild(ov); document.documentElement.classList.add("n-lock"); }
    if (ov._x) { const f = ov._x; ov._x = null; f(); }
    ov._x = o.close || null; ov.innerHTML = `<div class="${o.cls || "n-box"}" role="dialog" aria-modal="true" aria-label="${esc(o.label || "Moki")}" tabindex="-1">${html}</div>`;
    const b = ov.firstChild; if (o.focus !== false) b.focus({ preventScroll: true }); return b;
  }
  function hide() { if (!ov) return; rxOff(); const o = ov; ov = null; if (o._x) o._x(); o.remove(); document.documentElement.classList.remove("n-lock"); if (inGame()) gameFocus(); else if (back && back.isConnected) back.focus({ preventScroll: true }); }
  // Top 10 mit der Maus ziehen (am Handy scrollt der Finger von allein)
  let dr = null, drEnd = 0;
  document.addEventListener("pointerdown", e => { const r = e.pointerType === "mouse" && e.button === 0 && e.target.closest(".n-rail"); if (r) dr = { r, x: e.clientX, l: r.scrollLeft, on: false }; });
  addEventListener("pointermove", e => {
    if (!dr) return; if (!e.buttons) return stopDrag(); const dx = e.clientX - dr.x;
    if (!dr.on && Math.abs(dx) > 6) { dr.on = true; dr.r.classList.add("drag"); }
    if (dr.on) dr.r.scrollLeft = dr.l - dx;
  });
  const stopDrag = () => { if (dr && dr.on) { drEnd = Date.now(); dr.r.classList.remove("drag"); } dr = null; };
  addEventListener("pointerup", stopDrag); addEventListener("pointercancel", stopDrag); addEventListener("blur", stopDrag);
  document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest(".n-rail")) e.preventDefault(); }, true);
  addEventListener("click", e => { if (Date.now() - drEnd < 80) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  const X = `<button class="n-ib n-x" type="button" data-a="close" aria-label="Schließen">${ic("x")}</button>`;
  addEventListener("hashchange", () => { if (/^#\/(play|spiel)\//.test(location.hash)) hide(); });
  // Geschenk-Links aus dem Adventskalender gehen auch nach Weihnachten: dann oeffnet sich das Spiel
  const giftLink = () => { const m = !window.MOKI_XMAS && /^#\/geschenk\/([a-z0-9-]{1,60})/i.exec(location.hash); if (!m) return; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} const g = by(m[1].toLowerCase()); if (g) detail(g.id); };
  addEventListener("moki-page", () => hide());
  addEventListener("hashchange", giftLink); document.addEventListener("DOMContentLoaded", () => setTimeout(giftLink, 300));

  function detail(id) {
    const g = by(id); if (!g) return; const f = favs.has(id), all = games.filter(x => x.category === g.category && x.image), i = all.indexOf(g);
    const sim = all.filter(x => x !== g).sort((a, b) => Math.abs(all.indexOf(a) - i) - Math.abs(all.indexOf(b) - i)).slice(0, 4), fr = S.friends.slice().sort((a, b) => b.on - a.on).slice(0, 3);
    const mine = D.secs[id] >= 60 ? `<span>${ic("clock")}${dur(D.secs[id])} gespielt</span>` : "";
    show(`${X}<div class="n-dh" style="--c:${col(g)}"><img src="${g.image || ""}" alt=""><div><h2>${esc(g.title)}</h2><p>${esc(desc(g))}</p><div class="n-facts"><span>${catIcon(g.category)}${esc(g.category || "")}</span>${mine}</div><div class="n-row"><a class="n-b go big" data-id="${id}" data-play href="${esc(g.url)}" aria-label="${esc(g.title)}">${ic("play", "f")}Spielen</a><button class="n-b glass big${f ? " on" : ""}" type="button" data-nfav="${id}" aria-pressed="${f}">${ic("star")}<span>${f ? "Gemerkt" : "Merken"}</span></button><button class="n-b glass big" type="button" data-share="${id}">${ic("share")}Teilen</button></div></div></div><div class="n-db"><div>${sim.length ? `<h3>Ähnliche Spiele</h3><div class="n-g4">${sim.map(x => nTile(x, null, { sq: 1, nofav: 1 })).join("")}</div>` : ""}</div><div><h3>Im Chat schicken</h3>${!A().name ? `<p class="n-mut" style="margin-bottom:12px">Mit einem Moki-Konto kannst du Spiele an Freunde schicken.</p><button class="n-b" type="button" data-a="login">Anmelden</button>` : fr.length ? fr.map(p => `<div class="n-fr">${av(p, 40)}<span>${esc(p.name)}</span><button class="n-b sm" type="button" data-send="${id}" data-to="${esc(p.name)}">${ic("send")}Schicken</button></div>`).join("") + (S.friends.length > 3 ? `<button class="n-b sm" type="button" data-a="friends" style="margin-top:6px">Alle Freunde</button>` : "") : `<p class="n-mut" style="margin-bottom:12px">Du hast noch keine Freunde hinzugefügt.</p><button class="n-b" type="button" data-a="friends">${ic("plus")}Freund hinzufügen</button>`}</div></div>`, { label: g.title }).scrollTop = 0;
  }

  // Zufallsrolle statt der alten Animation (gleiche Schnittstelle: Gewinner steht fest, "Spielen" oeffnet ihn)
  let rT;
  const spin = window.mokiSpin = function (pick, done) {
    clearTimeout(rT); const n = 26, mix = games.filter(g => g !== pick && g.image).sort(() => Math.random() - .5), seq = Array.from({ length: n + 3 }, (_, i) => i === n ? pick : mix[i % mix.length]);
    const d = show(`${X}<h2>Mal sehen</h2><div class="n-reel"><div class="s">${seq.map(g => `<img src="${g.image}" alt="">`).join("")}</div></div><div class="n-row" style="opacity:0;visibility:hidden"><button class="n-b go big" type="button" data-rgo>${ic("play", "f")}Spielen</button><button class="n-b big" type="button" data-a="rnd">${ic("mix")}Nochmal</button></div>`, { cls: "n-box rnd", label: "Zufälliges Spiel", close: () => clearTimeout(rT) });
    $("[data-rgo]", d).onclick = () => { hide(); done(); };
    const s = $(".s", d), end = -(n * 184 + 85), fin = () => { if (!s.isConnected) return; s.style.transform = `translateX(${end}px)`; $("h2", d).textContent = pick.title; const r = $(".n-row", d); r.style.opacity = 1; r.style.visibility = "visible"; $("[data-rgo]", d).focus({ preventScroll: true }); };
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return fin();
    s.animate([{ transform: "translateX(-85px)" }, { transform: `translateX(${end}px)` }], { duration: 2600, easing: "cubic-bezier(.12,.7,.12,1)", fill: "forwards" }); rT = setTimeout(fin, 2650);
  };
  document.addEventListener("DOMContentLoaded", () => { window.mokiSpin = spin; });

  // ---------- Suche ----------
  const norm = s => s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[^a-z0-9]/g, "");
  const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
  function find(raw, max) {
    const q = norm(raw), sc = g => { const n = norm(g.title); return n.startsWith(q) ? 0 : g.title.split(/\s+/).some(w => norm(w).startsWith(q)) ? 1 : n.includes(q) ? 2 : norm(g.category || "").startsWith(q) ? 3 : 9; };
    const l = q ? games.map((g, i) => [sc(g), i, g]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map(x => x[2]) : [];
    if (l.length || !q) return { l, fuzzy: false };
    return { l: games.map(g => [Math.min(lev(q, norm(g.title)), ...g.title.split(/\s+/).map(w => lev(q, norm(w)))), g]).sort((a, b) => a[0] - b[0]).slice(0, 3).filter(x => x[0] <= Math.max(2, q.length * .5)).map(x => x[1]), fuzzy: true };
  }
  const hits = document.getElementById("n-hits"); let hl = [], hi = 0;
  function paintHits() {
    const v = search.value.trim(); let t = "";
    if (!v) { hl = recent.map(by).filter(Boolean).slice(0, 4).map(g => ({ g })); t = "Zuletzt gespielt"; if (!hl.length) return hideHits(); }
    else {
      const r = find(v, 7), lo = v.toLowerCase(), c = CRE.list.filter(c => c.title.toLowerCase().includes(lo) || c.creator.toLowerCase().includes(lo)).slice(0, 3);
      hl = [...(r.fuzzy && c.length ? [] : r.l).map(g => ({ g })), ...c.map(c => ({ c }))]; t = !hl.length ? "Kein Spiel gefunden." : r.fuzzy && !c.length ? "Kein genauer Treffer. Meintest du:" : "";
    }
    hi = 0; hits.innerHTML = (t ? `<p>${t}</p>` : "") + hl.map((x, i) => { const im = x.g ? x.g.image : x.c.icon; return `<button class="n-hit${i ? "" : " sel"}" type="button" role="option" id="n-h${i}" aria-selected="${!i}" data-hit="${i}">${im ? `<img src="${esc(im)}" alt="">` : '<span class="n-noimg"></span>'}<span><b>${esc(x.g ? x.g.title : x.c.title)}</b><span>${esc(x.g ? x.g.category || "" : "Kreation von " + x.c.creator)}</span></span>${ic("next")}</button>`; }).join("");
    hits.hidden = false; search.setAttribute("aria-expanded", "true"); search.setAttribute("aria-activedescendant", hl.length ? "n-h0" : "");
  }
  const hideHits = () => { hits.hidden = true; search.setAttribute("aria-expanded", "false"); };
  function openHit(i) { const x = hl[i]; if (!x) return; hideHits(); search.value = ""; search.blur(); if (x.g) detail(x.g.id); else location.hash = "#/spiel/" + x.c.slug; }
  document.addEventListener("input", e => { if (e.target === search) { e.stopPropagation(); paintHits(); } }, true);   // die Seite dahinter bleibt stehen, Treffer kommen im Feld
  // Das Suchfeld liegt in der festen Kopfzeile, also im oben freigehaltenen Bereich (scroll-padding): sonst rollt der Browser bei jedem Buchstaben ein Stueck nach oben
  search.addEventListener("focus", () => { document.documentElement.style.scrollPaddingTop = "0px"; }); search.addEventListener("blur", () => { document.documentElement.style.scrollPaddingTop = ""; });
  search.addEventListener("focus", paintHits);
  search.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!hl.length) return; e.preventDefault(); hi = (hi + (e.key === "ArrowDown" ? 1 : -1) + hl.length) % hl.length; $$(".n-hit", hits).forEach((b, i) => { b.classList.toggle("sel", i === hi); b.setAttribute("aria-selected", i === hi); if (i === hi) b.scrollIntoView({ block: "nearest" }); }); search.setAttribute("aria-activedescendant", "n-h" + hi); }
    if (e.key === "Enter" && !hits.hidden) { e.preventDefault(); openHit(hi); }
    if (e.key === "Escape") { e.stopPropagation(); hideHits(); search.blur(); }
  });

  // ---------- Freunde und Chats ----------
  let S = { friends: [], inn: [], out: [], blocked: [] }, cw = null, msgs = [], mode = "", pT = 0, busy = false, first = true, forN = "";
  const nm = p => `<b class="n-nm"><span>${esc(p.name)}</span>${window.MOKI_SOCIAL ? MOKI_SOCIAL.marks(p) : ""}</b>`;
  const av = (p, s) => `<span class="n-av${p.on ? " onl" : ""}">${window.MOKI_SOCIAL ? MOKI_SOCIAL.avatar(p, s || 44) : ""}</span>`;
  const agoS = p => p.ago == null ? "" : ago(Date.now() - p.ago * 1000);
  const stat = p => p.on ? (p.game && by(p.game) ? "spielt " + by(p.game).title : "online") : p.ago == null ? "" : "zuletzt da " + agoS(p);
  const clock = z => { const d = new Date(z), n = new Date(), t = d.toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === n.toDateString() ? t : d.toLocaleDateString("de", { day: "numeric", month: "numeric" }) + " " + t; };
  const gname = id => id === "wrapped-2026" ? "Moki Wrapped" : /^silvester-/.test(id) ? "Neujahrsrakete" : (by(id) || {}).title || INH.name(id);
  const lkT = t => window.MOKI_LINK ? MOKI_LINK.plain(t) : t;   // Premium-Links in Listen und Hinweisen kurz schreiben
  const lastTxt = p => p.last ? (p.last.me ? "Du: " : "") + (p.last.g ? gname(p.last.g) + " geschickt" : lkT(p.last.t)) : "Noch keine Nachrichten";
  const ERR = { prem: "GIFs gibt es nur mit Moki Premium.", gif: "Dieses GIF ist hier nicht erlaubt.", off: "GIFs sind gerade nicht verfügbar. Bitte versuch es später erneut.", name: "Dieses Konto gibt es nicht. Prüfe die Schreibweise.", self: "Das bist du selbst.", already: "Ihr seid schon befreundet.", sent: "Deine Anfrage ist schon unterwegs.", limit: "Das war zu viel auf einmal. Versuch es später nochmal.", ban: "Dein Konto ist gerade gesperrt.", friend: "Ihr seid nicht mehr befreundet.", len: "Die Nachricht ist leer oder zu lang.", session: "Bitte melde dich neu an." };
  const MOD = { hass: "Nicht gesendet: Das ist menschenverachtend.", drohung: "Nicht gesendet: Drohungen sind hier verboten.", sex: "Nicht gesendet: Sexuelle Inhalte sind hier verboten.", beleidigung: "Nicht gesendet: Bitte schreib das ohne Beleidigung.", gewalt: "Nicht gesendet: Bitte droh niemandem.", grob: "Nicht gesendet: Bitte schreib das freundlicher.", privat: "Nicht gesendet: Telefonnummern, E-Mails und Adressen gehören nicht in den Chat.", link: "Nicht gesendet: Links zu anderen Seiten sind gesperrt.", spam: "Nicht gesendet: Das hast du gerade schon mehrmals geschickt." };
  const WHY = ["Beleidigung oder Hass", "Drohung", "Sexuelle Inhalte", "Fragt nach Fotos oder Adresse", "Spam"];
  let lockU = 0, lockT = 0; const lockTxt = u => { const d = new Date(u || lockU); return "Chat-Pause bis " + (d.toDateString() === new Date().toDateString() ? "" : "morgen, ") + d.toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" }) + " Uhr"; };
  // Systemzeile, solange der andere eine Chat-Pause hat (kommt vom Server, verschwindet von allein oder wenn sie im Panel beendet wird)
  let pLock = 0;
  const pauseHtml = (u = pLock, who = cw) => { if (u <= Date.now()) return ""; const d = new Date(u), t = (d.toDateString() === new Date().toDateString() ? "" : "morgen, ") + d.toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" }) + " Uhr"; return `<div class="n-sys" role="status"><b>${esc(who)} hat eine Chat-Pause bis ${t}</b><span>Grund: mehrere Verstöße gegen die Chat-Regeln. ${esc(who)} kann gerade nicht schreiben, aber deine Nachrichten weiter lesen.</span></div>`; };
  function setLock(u) { lockU = u && u > Date.now() ? u : 0; clearTimeout(lockT); if (lockU) lockT = setTimeout(() => setLock(0), Math.min(lockU - Date.now() + 500, 2e9)); const f = $("#n-cf"), l = $("#n-lock"); if (!f || !l) return; f.hidden = !!lockU; l.hidden = !lockU; if (lockU) { $("b", l).textContent = lockTxt(); const t = $("#n-tray"); if (t) t.hidden = true; const u = $("#n-gifs"); if (u) u.hidden = true; } }
  function modNote(t) { const e = $("#n-mod"); if (!e) return toast(t); e.innerHTML = `<span>${esc(t)}</span><button class="n-ib" type="button" data-a="modx" aria-label="Hinweis schließen">${ic("x")}</button>`; e.hidden = false; }
  const helpHtml = () => `<div class="n-help"><b>Geht es dir nicht gut?</b><p>Du musst damit nicht allein sein. Hier hört dir jemand zu, kostenlos und ohne deinen Namen:</p><p><b>116 111</b> Nummer gegen Kummer, für Kinder und Jugendliche<br><b>0800 111 0 111</b> TelefonSeelsorge, Tag und Nacht</p><p>In Österreich und der Schweiz: <b>147</b>. In akuter Gefahr: <b>112</b>.</p></div>`;
  // Warnung nur beim Empfaenger, direkt unter der Frage (je Art nur unter der neuesten)
  const ASKW = { nummer: ["Gib deine Nummer nicht weiter", "Jemand fragt nach deiner Nummer. Behalte sie für dich, auch wenn die Person nett wirkt."], ort: ["Verrate nicht, wo du wohnst", "Auch Straße, Stadt und Schule gehören nicht in den Chat. Du musst auf so eine Frage nicht antworten."] };
  const askHtml = k => `<div class="n-ask" role="alert"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z"/><path d="M12 8v5M12 16v.5"/></svg><div><b>${ASKW[k][0]}</b><p>${ASKW[k][1]}</p><button class="n-b sm" type="button" data-a="rep">Chat melden</button></div></div>`;
  const NET = "Keine Verbindung. Versuch es nochmal.";
  const badge = () => { const n = S.friends.reduce((a, f) => a + (f.mute ? 0 : f.un), 0) + S.inn.length; $$(".n-dot").forEach(b => { b.dataset.n = n > 99 ? "99+" : n || ""; b.classList.toggle("has", n > 0); b.setAttribute("aria-label", "Freunde und Chats" + (n ? `, ${n} neu` : "")); }); barSync(); };
  function cached() { const n = A().name; if (n && first && !S.friends.length && cAcc().f) { S = CH.f; labIn(); badge(); if (mode === "list") paintList(); } }
  async function poll() {
    if (!A().name && CH.n) cAcc(); cached();
    if (!A().name) { if (S.friends.length || S.inn.length) { S = { friends: [], inn: [], out: [], blocked: [] }; badge(); } first = true; return; }
    if (busy) return; busy = true; const who = A().name;
    try {
      const m = playing() && /^#\/play\/([\w-]+)/.exec(location.hash), r = await slow(A().call("moki_soc_state", { p_game: m && !MOKI_NUR_ICH(m[1]) ? m[1].toLowerCase() : null }));
      if (r && r.ok && A().name === who) {
        const same = forN === who && !first, old = same ? S : null; S = r; first = false; forN = who; cAcc().f = { friends: r.friends.map(f => Object.assign({}, f, { on: false, game: null })), inn: r.inn, out: r.out, blocked: r.blocked }; cSave(); labIn();
        if (cw) { const f = S.friends.find(x => x.name === cw); if (f) f.un = 0; }
        if (old) { S.friends.forEach(f => { const o = old.friends.find(x => x.name === f.name); if (f.un > (o ? o.un : 0) && !f.mute && f.last && !f.last.me && mode !== "list") later(`${f.name}: ${f.last.g ? gname(f.last.g) : lkT(f.last.t).slice(0, 60)}`); }); S.inn.forEach(i => { if (!old.inn.some(x => x.name === i.name) && mode !== "list") later(i.name + " möchte dein Freund sein"); }); }
        badge(); if (mode === "list") paintList(); else if (mode === "chat") paintHead();
      }
    } catch (e) {} busy = false;
  }
  setInterval(() => { if (!document.hidden) { poll(); checkin(); } }, 30000);
  setInterval(() => { if (!document.hidden && mode === "chat" && cw) fetchMsgs(); }, 4000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { poll(); checkin(); } });
  addEventListener("moki-acc", () => { ring(); if (!playing()) paintToday(); dayT = 0; checkin(); setTimeout(poll, 300); if (mode && forN && forN !== A().name) friends(); });   // nur bei anderem Konto neu aufbauen, sonst schliesst sich beim Tippen die Tastatur
  function act(fn, a) { return slow(A().call(fn, a), 15000).catch(() => ({ err: "net" })); }
  const etxt = r => r.err === "net" ? NET : ERR[r.err] || "Das hat nicht geklappt.";

  function friends() {
    cw = null; mode = "";
    if (!A().name) { show(`${X}<h2>Freunde und Chats</h2><p class="n-hint">Mit einem Moki-Konto kannst du Freunde hinzufügen, mit ihnen schreiben und ihnen Spiele schicken.</p><div class="n-row"><button class="n-b go" type="button" data-a="login">Anmelden</button><button class="n-b" type="button" data-a="signup">Konto erstellen</button></div>`, { cls: "n-drawer", label: "Freunde und Chats" }); return; }
    show(`${X}<h2>Freunde und Chats</h2><form class="n-add" id="n-addf"><input id="n-addn" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name eines Kontos" aria-label="Name eines Kontos"><button class="n-b go">Hinzufügen</button></form><p class="n-err" id="n-adde" role="status"></p><div id="n-list"></div>`, { cls: "n-drawer", label: "Freunde und Chats", close: () => { mode = ""; } });
    mode = "list"; paintList(); poll();
  }
  function paintList() {
    const w = $("#n-list"); if (!w) return; const l = S.friends, row = (n, b) => `<div class="n-fr">${av({ name: n.name || n, avatar: n.avatar }, 40)}<span>${esc(n.name || n)}</span>${b}</div>`;
    w.innerHTML = (S.inn.length ? `<h3>Anfragen</h3>${S.inn.map(n => row(n, `<button class="n-b go sm" type="button" data-ans="1" data-n="${esc(n.name)}">Annehmen</button><button class="n-ib" type="button" data-ans="0" data-n="${esc(n.name)}" aria-label="${esc(n.name)} ablehnen">${ic("x")}</button>`)).join("")}` : "")
      + (l.length ? `<h3>Freunde</h3>${l.map(p => `<button class="n-cr" type="button" data-chat="${esc(p.name)}">${av(p)}<span>${nm(p)}<small>${esc(lastTxt(p))}</small></span><span class="n-cs">${p.un && !p.mute ? `<i>${p.un}</i>` : p.mute ? "stumm" : p.on ? "online" : agoS(p)}</span></button>`).join("")}` : first ? `<p class="n-hint">Lade Freunde …</p>` : `<p class="n-hint">Noch keine Freunde. Gib oben den Moki-Namen von jemandem ein. Sobald er oder sie annimmt, könnt ihr schreiben.</p>`)
      + (S.out.length ? `<h3>Wartet auf Antwort</h3>${S.out.map(n => row(n, `<button class="n-b sm" type="button" data-soc="remove" data-n="${esc(n)}">Zurückziehen</button>`)).join("")}` : "")
      + (S.blocked.length ? `<h3>Blockiert</h3>${S.blocked.map(n => row(n, `<button class="n-b sm" type="button" data-soc="unblock" data-n="${esc(n)}">Freigeben</button>`)).join("")}` : "")
      + `<button class="n-b" type="button" style="width:100%;margin-top:22px" data-a="invite">${ic("share")}Moki-Link teilen</button>`;
  }
  const mtime = m => m.w === 2 ? "Wartet auf Netz" : m.w ? "Wird gesendet" : clock(m.z);
  const gifHtml = f => `<span class="n-gif" style="aspect-ratio:${+f.w || 1}/${+f.h || 1}"><img src="${esc(f.u)}" alt="GIF"><small>GIPHY</small></span>`;
  // Erlaubte Adressen ausserhalb von Moki werden im Chat zu Links (dieselbe Liste wie im Filter: moki_link_strip). Alles andere bleibt Text
  const EXT = ["bodenlos-spielserver.moki-spiele.workers.dev"];
  const txtHtml = t => String(t || "").split(/(\s+)/).map(w => { const m = /^(?:https:\/\/)?([a-z0-9.-]+)(\/[a-z0-9\/?=&_-]*|\?raum=[a-z0-9]{4})?([.,!?)]*)$/i.exec(w), h = m && m[1].toLowerCase().replace(/\.+$/, ""); if (!m || !EXT.includes(h)) return esc(w); const u = "https://" + h + (m[2] || ""); return `<a class="n-xl" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(w.slice(0, w.length - m[3].length))}</a>${esc(m[3])}`; }).join("");
  const lkHtml = m => { const l = m.t && window.MOKI_LINK && MOKI_LINK.split(m.t, m.me, m.me ? "" : m.n || cw); return l ? `<div class="n-ms n-pl${m.me ? " me" : ""}${m.w ? " wait" : ""}">${l.rest ? `<p>${txtHtml(l.rest)}</p>` : ""}${l.html}${mTime(m)}</div>` : ""; };
/*INHALT*/
  const fremd = INH.karte;   // Inhalte, die diese Version nicht kennt (neu/inhalt.js)
  const spiel2 = id => window.MOKI_LINK && MOKI_LINK.spiel && [...(window.MOKI_PRIVATE_GAMES || []).filter(x => x.access !== "owner"), ...(window.MOKI_XMAS_GAMES || [])].some(x => x.id === id);
  const gameCard = id => !by(id) ? spiel2(id) ? MOKI_LINK.spiel(id) : fremd(id) : `<button class="n-gc" type="button" data-det="${esc(id)}"><img src="${by(id).image}" alt=""><span><b>${esc(gname(id))}</b>Ansehen und spielen</span>${ic("play", "f")}</button>`; window.MOKI_GAME_CARD = gameCard;
  const msgHtml = m => lkHtml(m) || (m.f && gUrl(m.f.u) ? `<div class="n-ms${m.me ? " me" : ""}${m.w ? " wait" : ""}">${gifHtml(m.f)}${mTime(m)}</div>` : m.g ? `<div class="n-ms${m.me ? " me" : ""}${m.w ? " wait" : ""}">${window.MOKI_WRAPPED && m.g === MOKI_WRAPPED.id ? MOKI_WRAPPED.karte(m.me ? A().name : m.n || cw) : window.MOKI_SILVESTER && MOKI_SILVESTER.ist(m.g) ? MOKI_SILVESTER.karte(m.g, m.n || cw, m.me) : gameCard(m.g)}${mTime(m)}</div>` : !m.t ? `<div class="n-ms${m.me ? " me" : ""}">${fremd("?" + (m.i || ""))}${mTime(m)}</div>` : `<div class="n-ms${m.me ? " me" : ""}${m.w ? " wait" : ""}"><p>${txtHtml(m.t)}</p>${mTime(m)}</div>`);
  function chat(n) {
    const p = S.friends.find(f => f.name === n); if (!p) return friends(); p.un = 0; msgs = n === LAB ? [] : (cAcc().c[n] || []).slice(); loaded = false; help = false; nextGet = 0; fB = "";
    show(`<div class="n-ct"><button class="n-ib" type="button" data-a="friends" aria-label="Alle Chats">${ic("back")}</button><button class="who" type="button" data-prof="${esc(n)}" aria-label="Profil von ${esc(n)}"></button><div class="n-pick"><button class="n-ib" type="button" data-a="menu" aria-haspopup="true" aria-expanded="false" aria-label="Mehr">${ic("more")}</button><div class="n-menu" hidden></div></div><button class="n-ib" type="button" data-a="close" aria-label="Schließen">${ic("x")}</button></div><div class="n-net" id="n-net" role="status" hidden></div><div class="n-warn" id="n-warn" role="note" hidden><b>Pass auf dich auf</b><span>In diesem Chat gab es auffällige Fragen. Schick keine Fotos von dir und verrate nicht, wo du wohnst. Zeig den Chat einem Erwachsenen, wenn dir etwas komisch vorkommt.</span></div><div class="n-cm" id="n-cm" role="log"><p class="n-mut" style="text-align:center;margin:auto">Lade Chat …</p></div><div class="n-tray" id="n-tray" hidden><label class="n-ts2">${ic("find")}<input id="n-tq" type="text" autocomplete="off" spellcheck="false" placeholder="Alle Spiele durchsuchen" aria-label="Spiel zum Schicken suchen"></label><div class="n-tg" id="n-tg"></div></div><div class="n-mod" id="n-mod" role="alert" hidden></div><div class="n-paus" id="n-lock" role="status" hidden><b></b><span>Du hast mehrmals gegen die Chat-Regeln verstoßen. Lesen kannst du weiterhin.</span></div><div class="n-tray" id="n-gifs" hidden></div><form class="n-cf" id="n-cf"><button type="button" class="n-ib" data-a="tray" aria-label="Spiel schicken" aria-expanded="false">${ic("pad")}</button><button type="button" class="n-ib n-gb" data-a="gif" aria-label="GIF schicken" aria-expanded="false">GIF</button><input id="n-ci" type="text" maxlength="300" autocomplete="off" placeholder="Nachricht an ${esc(n)}" aria-label="Nachricht an ${esc(n)}"><button class="n-ib n-snd" aria-label="Senden">${ic("send")}</button></form>`, { cls: "n-drawer ch" + (n === LAB ? " labr" : ""), label: "Chat mit " + n, close: () => { cw = null; mode = ""; } });
    if (n === LAB) { if (labP === null) labP = lockU; labOpen(); } else if (labP !== null) { setLock(labP); labP = null; }
    cw = n; pLock = 0; mode = "chat"; paintHead(); badge(); coolUi(); if (msgs.length || pend(n).length) paintMsgs(true); fetchMsgs(true); flush(); if (matchMedia("(hover:hover)").matches) $("#n-ci").focus();
  }
  function paintHead() {
    const p = S.friends.find(f => f.name === cw), w = $(".n-ct .who"); if (!w) return; if (!p) { toast(ERR.friend); return friends(); }
    w.innerHTML = `${av(p, 42)}<span>${nm(p)}<small>${esc(stat(p))}</small></span>`;
    const m = $(".n-ct .n-menu"); if (m.hidden) m.innerHTML = `<button type="button" data-soc="${p.mute ? "unmute" : "mute"}" data-n="${esc(p.name)}">${p.mute ? "Stumm aufheben" : "Stummschalten"}</button><button type="button" data-ask="report">Melden</button><button type="button" data-ask="remove">Freund entfernen</button><button type="button" data-ask="block">Blockieren</button>`;
  }
  // Schlechtes Netz: Freunde und Chats liegen auch auf dem Geraet, neue Nachrichten warten in einer Schlange und werden so lange
  // wiederholt, bis sie angekommen sind. Die Kennung (id) sorgt auf dem Server dafuer, dass nichts doppelt ankommt.
  const CK = "moki-ss-chat", cBlank = n => ({ n, f: null, c: {}, q: [] }); let CH = store.get(CK, null) || cBlank("");
  const cSave = () => { try { for (const k in CH.c) CH.c[k] = CH.c[k].slice(-80); const ks = Object.keys(CH.c); if (ks.length > 25) ks.slice(0, ks.length - 25).forEach(k => delete CH.c[k]); store.set(CK, CH); } catch (e) {} };
  function cAcc() { const n = A().name || ""; if (CH.n !== n) { CH = cBlank(n); if (n) cSave(); else try { localStorage.removeItem(CK); } catch (e) {} } return CH; }
  const slow = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("zeit")), ms || 12000))]);
  const pend = n => CH.q.filter(m => m.to === n);
  let bad = 0, nextGet = 0;   // Fehlversuche in Folge, naechster erlaubter Abruf
  function netState(ok) { bad = ok ? 0 : bad + 1; const e = $("#n-net"); if (e) { e.hidden = bad < 2; e.textContent = pend(cw).some(m => !m.i) ? "Schlechtes Netz. Deine Nachricht wird automatisch gesendet, sobald es geht." : "Schlechtes Netz. Neue Nachrichten kommen, sobald es geht."; } }
  function paintMsgs(jump) {
    const c = $("#n-cm"); if (!c || !cw) return; const q = pend(cw), end = c.scrollHeight - c.scrollTop - c.clientHeight < 90, n = +c.dataset.n || 0, last = msgs.length ? msgs[msgs.length - 1].i : 0;
    c.innerHTML = msgs.length || q.length ? `<p class="n-rule">Nachrichten werden automatisch geprüft. Keine Beleidigungen, keine Adressen, keine Telefonnummern.</p>` + msgs.map((m, k) => msgHtml(m) + (ASKW[m.a] && !msgs.slice(k + 1).some(x => x.a === m.a) ? askHtml(m.a) : "")).join("") + q.map(m => msgHtml({ me: 1, t: m.t, g: m.g, f: m.f, z: m.z, w: m.i ? 0 : m.tr || qN ? 2 : 1 })).join("") + pauseHtml() + (help ? helpHtml() : "") : `<p class="n-mut" style="text-align:center;margin:auto">${loaded ? `Schreib ${esc(cw)} die erste Nachricht.<br><small>Nachrichten werden automatisch geprüft.</small>` : "Lade Chat …"}</p>` + pauseHtml();
    c.dataset.n = last; if (!jump && n && last > n && c.querySelector(".n-ms:last-of-type")) { const e = [...c.querySelectorAll(".n-ms")].pop(); e.classList.add("nw"); }
    if (jump || end) c.scrollTop = c.scrollHeight;
  }
  let fB = "", loaded = false, help = false;
  async function fetchMsgs(init) {
    const n = cw; if (n === LAB) return labTick(init); if (!n || (fB === n && !init) || (!init && Date.now() < nextGet)) return; fB = n; const from = msgs.length ? msgs[msgs.length - 1].i : 0;
    try {
      const r = await slow(A().call("moki_chat_get", { p_name: n, p_after: from })); if (cw !== n) return;
      if (r.err === "friend") { delete CH.c[n]; cSave(); toast(ERR.friend); poll(); return friends(); }
      if (r.ok) {
        const nw = r.msgs.filter(m => !msgs.some(x => x.i === m.i)), was = loaded; loaded = true; netState(true); nextGet = 0;
        if (nw.length) {
          msgs = msgs.concat(nw).sort((a, b) => a.i - b.i); const got = new Set(nw.map(m => m.c).filter(Boolean)); CH.q = CH.q.filter(m => !got.has(m.id) && !(m.i && nw.some(x => x.i === m.i)));
          CH.c[n] = msgs.map(m => ({ i: m.i, me: m.me, t: m.t, g: m.g, f: m.f || undefined, z: m.z, a: m.a || undefined, x: m.x || undefined })); cSave();
        }
        const pl = (r.plock || 0) > Date.now() ? r.plock : 0, pc = pl !== pLock; pLock = pl;
        const rc = rxSync(n, r.rx);
        if (nw.length || !was || pc) paintMsgs(!was || nw.some(m => m.me)); else if (rc) rxPaint();
        $("#n-warn").hidden = !r.warn; if (init || (r.lock || 0) !== lockU) setLock(r.lock);   // Pause kann im Admin-Panel beendet werden
      }
    } catch (e) { if (cw === n) { netState(false); nextGet = Date.now() + Math.min(12000, 1500 * bad); } } finally { if (fB === n) fB = ""; }
  }
  const newId = () => Date.now().toString(36) + "-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, "0")).join("");
  let qB = false, qT = 0, qN = 0; const waiting = {};
  // Spam-Schutz (der Server prueft dasselbe): alle 5 Sekunden eine Nachricht, nach zweimal demselben Text 3 Sekunden mehr
  let lastS = 0, coolT = 0;
  const same = m => (m.f ? "%" + m.f.i : m.g ? "#" + m.g : m.t || "").trim().toLowerCase();
  function coolLeft(to, m) { const my = (to === cw ? msgs : CH.c[to] || []).filter(x => x.me).concat(pend(to)).slice(-2), dbl = m && my.length === 2 && my.every(x => same(x) === same(m)); return Math.max(0, lastS + (dbl ? 8000 : 5000) - Date.now()); }
  // GIFs und Spiele im Chat werden grau und laufen von unten wieder mit Farbe voll, bis man wieder senden darf
  function grey(e, from, len) { const s = from + "/" + len; if (Date.now() >= from + len) { e.classList.remove("cool"); return; } if (e.dataset.s === s && e.classList.contains("cool")) return; e.dataset.s = s; e.classList.remove("cool"); void e.offsetWidth; e.style.setProperty("--cd", len + "ms"); e.style.setProperty("--ce", from - Date.now() + "ms"); e.classList.add("cool"); }
  function greyOne(b, ms) { const g = b.closest(".n-gg,.n-tg"); if (g && !g.classList.contains("cool")) { const t = Date.now(); grey(b, t, ms); setTimeout(() => b.classList.remove("cool"), ms + 30); } if (b.animate) b.animate([{ transform: "scale(1)" }, { transform: "scale(.95)" }, { transform: "scale(1)" }], 200); coolUi(); }
  function coolUi() {
    clearTimeout(coolT); ["#n-gg", "#n-tg"].forEach(q => { const e = $(q); if (e) grey(e, lastS, 5000); }); const b = $(".n-snd"), i = $("#n-ci"); if (!b) return; const ms = coolLeft(cw, { t: i ? i.value : "" }), n = Math.ceil(ms / 1000);
    if (b.dataset.c !== String(n)) { b.dataset.c = n; b.innerHTML = n ? `<b>${n}</b>` : ic("send"); b.classList.toggle("cool", !!n); b.setAttribute("aria-label", n ? `Senden, noch ${n} Sekunden warten` : "Senden"); }
    if (n) coolT = setTimeout(coolUi, 200);
  }
  document.addEventListener("input", e => { if (e.target.id === "n-ci") coolUi(); });
  function coolHit() { const b = $(".n-snd"); if (b && b.animate) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], 260); coolUi(); }
  // Ergebnis: true = angekommen, "wait" = wartet auf Netz, false = abgelehnt
  function send(to, m) {
    if (to === LAB) { lastS = Date.now(); const e = $("#n-mod"); if (e) e.hidden = true; const p = labSend("me", m); coolUi(); return p; }
    cAcc(); if (CH.q.filter(x => !x.i).length >= 40) { toast("Es warten schon viele Nachrichten. Versuch es gleich nochmal."); return Promise.resolve(false); }
    lastS = Date.now(); const x = { id: newId(), to, t: m.t || null, g: m.g || null, f: m.f || undefined, z: Date.now() }; CH.q.push(x); cSave(); if (cw === to) { help = false; const e = $("#n-mod"); if (e) e.hidden = true; paintMsgs(true); } coolUi();
    const p = new Promise(r => { waiting[x.id] = r; }); flush(); return p;
  }
  const settle = (id, v) => { if (waiting[id]) { waiting[id](v); delete waiting[id]; } };
  async function flush() {
    clearTimeout(qT); if (qB || !A().name) return; cAcc(); qB = true; const who = CH.n;
    try {
      for (;;) {
        const x = CH.q.find(m => !m.i); if (!x || A().name !== who) break;
        let r; try {
          if (x.f && !x.fv) { r = await gifFn({ act: "check", id: x.f.i }); if (r.ok) { x.fv = 1; cSave(); } }
          if (!x.f || x.fv) r = await slow(A().call("moki_chat_send", x.f ? { p_name: x.to, p_gif: x.f.i, p_cid: x.id } : { p_name: x.to, p_txt: x.t, p_game: x.g, p_cid: x.id }));
        } catch (e) { r = null; }
        if (A().name !== who || CH.n !== who) break;
        if (!r) { x.tr = (x.tr || 0) + 1; cSave(); settle(x.id, "wait"); qN++; if (cw === x.to) { netState(false); paintMsgs(); } qT = setTimeout(flush, Math.min(30000, 1500 * Math.pow(2, Math.min(qN, 5) - 1))); break; }
        qN = 0; const drop = () => { CH.q = CH.q.filter(m => m !== x); cSave(); };
        if (r.ok) { x.i = r.i; if (x.to !== cw) drop(); else cSave(); settle(x.id, true); if (cw === x.to) { netState(true); if (r.help) help = true; nextGet = 0; await fetchMsgs(true); paintMsgs(true); } continue; }
        if (r.err === "wait") { settle(x.id, "wait"); qT = setTimeout(flush, Math.min(9000, (r.ms || 1000) + 120)); break; }
        if (r.err === "limit") { settle(x.id, "wait"); if (cw === x.to) modNote("Das war sehr schnell. Der Rest wird gleich von allein gesendet."); qT = setTimeout(flush, 15000); break; }
        drop(); settle(x.id, false); const here = cw === x.to; if (here) paintMsgs();
        if (r.err === "mod") { const t = MOD[r.kind] || "Nicht gesendet."; if (here) modNote(t); else later(t); if (r.until) setLock(r.until); }
        else if (r.err === "lock") { setLock(r.until); if (!here) later(lockTxt()); } else later(etxt(r));
        const i = $("#n-ci"); if (here && x.t && i && !i.value) i.value = x.t;
      }
    } finally { qB = false; }
  }
  addEventListener("online", () => { qN = 0; nextGet = 0; flush(); poll(); if (cw) fetchMsgs(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { nextGet = 0; flush(); } });
  window.MOKI_SOFT_OFFLINE = () => !!(ov && cw);   // im Chat kein Vollbild-Hinweis, Nachrichten warten einfach
  // ---------- Testchat (nur Entwickler): der Verlauf liegt nur im Browser und ist beim Neuladen weg. Der Server prueft mit dem echten Filter (moki_lab_send) und rollt danach alles zurueck ----------
  // Der Name hat hinten ein unsichtbares Zeichen, damit er nie mit einem echten Konto "Test" verwechselt wird.
  const LAB = "Test\u200b"; let labP = null, labT = 0, lab = { m: [], i: 0, lt: 0, lm: 0, z: 0, h: {}, log: [], w: {} };
  function labIn() {
    const l = S.friends.filter(f => f.name !== LAB), x = lab.m[lab.m.length - 1];
    if (A().name && A().dev) l.unshift({ name: LAB, on: true, ago: 0, un: 0, avatar: "", frame: "", mute: !!lab.mute, last: x ? { me: x.by === "me", t: x.t || "GIF", g: x.g } : null });
    S = Object.assign({}, S, { friends: l });
  }
  const labFor = me => lab.m.filter(m => !m.w || m.by === me).map(m => ({ i: m.i, me: m.by === me, t: m.t, g: m.g, f: m.f, z: m.z, w: m.w, n: m.by === "me" ? A().name : "Test", a: m.by === me ? null : m.a, x: m.x2 }));
  let labQ = Promise.resolve();
  function labSend(by, m) {
    lab.h[by] = false; if (by === "t") lab.note = ""; const x = { i: ++lab.i, by, t: m.t, g: m.g, f: m.f, z: Date.now(), w: lab.net ? 2 : m.t ? 1 : 0 };
    lab.m.push(x); lab.m = lab.m.slice(-200); labIn(); labSync(); return lab.net || !m.t ? Promise.resolve(true) : labGo(x);
  }
  function labGo(x) { const L = lab; return labQ = labQ.then(() => labCheck(L, x)).catch(() => false); }
  async function labCheck(L, x) {
    if (lab !== L) return false; const s = z => Math.round(Date.now() - z) / 1000, by = x.by; let r;
    const st = { msgs: L.m.filter(m => !m.w && !m.x).slice(-60).map(m => ({ i: m.i, by: m.by, t: m.t, g: m.g || (m.f ? "gif" : undefined), s: s(m.z) })), log: L.log.slice(-100).map(l => ({ by: l.by, kind: l.kind, pts: l.pts, s: s(l.z) })) };
    for (let k = 0; k < 4; k++) { try { r = await slow(A().call("moki_lab_send", { p_by: by, p_txt: x.t, p_state: st }), 15000); } catch (e) { r = null; } if (!r || !r.r || r.r.err !== "wait") break; await new Promise(f => setTimeout(f, (r.r.ms || 1000) + 100)); const d = st.msgs.concat(st.log); d.forEach(m => { m.s += ((r.r.ms || 1000) + 100) / 1000; }); }
    if (lab !== L) return false; const q = r && r.ok ? r.r : {};
    if (r && r.ok) {
      r.log.forEach(l => L.log.push({ by, kind: l.kind, pts: l.pts, z: Date.now() })); const keep = new Set(r.keep); L.m.forEach(m => { if (m.by === by && !m.w && st.msgs.some(y => y.i === m.i) && !keep.has(m.i)) m.x = 1; });   // Teile einer Nummer: auf dem Server weg
      if (r.pause) L[by === "me" ? "lm" : "lt"] = r.pause; L.w[by] = !!r.warn; const p = L.log.filter(l => l.by === by && l.z > Date.now() - 864e5).reduce((n, l) => n + l.pts, 0);
      L.res = `${by === "me" ? "Du" : "Test"}: ${q.ok ? "erlaubt" : KINDS[q.kind] || "abgelehnt"}. Punkte in 24 Stunden: ${p}${r.report ? ". Würde automatisch gemeldet." : "."}`;
    }
    if (q.ok) { x.w = 0; x.a = r.ask; L.h[by] = !!q.help; labIn(); labSync(); return true; }
    L.m = L.m.filter(m => m !== x); const t = q.err === "mod" ? MOD[q.kind] || "Nicht gesendet." : r && r.err === "dev" ? "Der Testchat geht nur mit Dev-Rolle." : q.err ? etxt(q) : "Der Filter ist gerade nicht erreichbar. Versuch es nochmal."; labIn(); labSync();
    if (by === "t") { L.note = t; labPaint(); } else if (cw === LAB) modNote(t); const i = by === "me" ? (cw === LAB ? $("#n-ci") : null) : $(".n-lab .li"); if (i && !i.value) i.value = x.t; return false;
  }
  const KINDS = { hass: "gesperrt wegen Hass", drohung: "gesperrt wegen Drohung", gewalt: "gesperrt wegen Gewalt", sex: "gesperrt wegen sexueller Inhalte", beleidigung: "gesperrt wegen Beleidigung", grob: "gesperrt, zu grob", privat: "gesperrt wegen privater Daten", link: "gesperrt wegen Link", spam: "gesperrt wegen Spam" };
  function labClear() { lab = { m: [], i: lab.i, lt: 0, lm: 0, z: 0, h: {}, log: [], w: {}, mute: lab.mute }; labIn(); }
  function labTick(init) { const n = Date.now(); let c = init; ["lt", "lm"].forEach(k => { if (lab[k] && lab[k] <= n) { lab[k] = 0; c = true; } }); if (c) labSync(); }
  function labSync() {   // rechte Seite: das echte Chatfenster mit den Daten aus dem Test
    if (cw !== LAB) return; msgs = labFor("me"); loaded = true; help = !!lab.h.me; pLock = lab.lt; $("#n-warn").hidden = !lab.w.t; setLock(lab.lm);
    const e = $("#n-net"); e.hidden = !lab.net; e.textContent = "Schlechtes Netz. Deine Nachricht wird automatisch gesendet, sobald es geht."; paintMsgs(true); labPaint();
  }
  const LABB = [["lt", "Test pausieren"], ["lm", "Mich pausieren"], ["net", "Schlechtes Netz"], ["clr", "Leeren"]];
  const labFree = k => `<button class="n-b sm" type="button" data-lab="${k}">Entsperren</button>`;
  function labOpen() {   // linke Seite: dieselben Bausteine, aber aus Sicht von Test
    $("#n-lock").insertAdjacentHTML("beforeend", labFree("lm"));
    const me = A().name; ov.insertAdjacentHTML("beforeend", `<section class="n-lab" aria-label="Ansicht von Test"><div class="n-ct">${av(Object.assign({ name: me, on: true }, labMe()), 42)}<span class="lw"><b>${esc(me)}</b><small>Das sieht Test</small></span></div><div class="lt">${LABB.map(([k, t]) => `<button type="button" data-lab="${k}">${t}</button>`).join("")}<p class="lr" role="status"></p></div><div class="n-net" hidden>Schlechtes Netz. Deine Nachricht wird automatisch gesendet, sobald es geht.</div><div class="n-warn" hidden>${$("#n-warn").innerHTML}</div><div class="n-cm" role="log"></div><div class="n-tray" hidden></div><div class="n-mod" role="alert" hidden><span></span><button class="n-ib" type="button" data-lab="modx" aria-label="Hinweis schließen">${ic("x")}</button></div><div class="n-paus" hidden><b></b><span>Du hast mehrmals gegen die Chat-Regeln verstoßen. Lesen kannst du weiterhin.</span>${labFree("lt")}</div><form class="n-cf"><button type="button" class="n-ib" data-lab="tray" data-v="g" aria-label="Spiel als Test schicken">${ic("pad")}</button><button type="button" class="n-ib n-gb" data-lab="tray" data-v="f" aria-label="GIF als Test schicken">GIF</button><input class="li" type="text" maxlength="300" autocomplete="off" placeholder="Als Test schreiben" aria-label="Als Test schreiben"><button class="n-ib ls" aria-label="Als Test senden">${ic("send")}</button></form></section>`);
  }
  const labMe = () => { const p = A().p || {}; return { avatar: p.avatar || "", frame: p.frame || "" }; };
  function labPaint() {
    const L = $(".n-lab"); if (!L) return; const q = x => $(x, L), l = labFor("t"), me = A().name, c = q(".n-cm");
    c.innerHTML = (l.length ? `<p class="n-rule">Nachrichten werden automatisch geprüft. Keine Beleidigungen, keine Adressen, keine Telefonnummern.</p>` + l.map((m, k) => msgHtml(m) + (ASKW[m.a] && !l.slice(k + 1).some(x => x.a === m.a) ? askHtml(m.a).replace('data-a="rep"', 'data-lab="rep"') : "")).join("") : `<p class="n-mut" style="text-align:center;margin:auto">Schreib ${esc(me)} die erste Nachricht.<br><small>Nachrichten werden automatisch geprüft.</small></p>`) + pauseHtml(lab.lm, me) + (lab.h.t ? helpHtml() : ""); c.scrollTop = c.scrollHeight;
    q(".n-warn").hidden = !lab.w.me; q(".lr").textContent = lab.res || "Echter Filter aus der Datenbank. Der Verlauf wird nicht gespeichert."; q(".n-net").hidden = !lab.net; q(".n-mod").hidden = !lab.note; q(".n-mod span").textContent = lab.note || "";
    const p = lab.lt > Date.now(); q(".n-cf").hidden = p; q(".n-paus").hidden = !p; if (p) { q(".n-paus b").textContent = lockTxt(lab.lt); q(".n-tray").hidden = true; }
    $$(".lt [data-lab]", L).forEach(b => { const k = b.dataset.lab, on = !!lab[k]; b.setAttribute("aria-pressed", on); if (k === "lt") b.textContent = on ? "Test entsperren" : "Test pausieren"; if (k === "lm") b.textContent = on ? "Mich entsperren" : "Mich pausieren"; }); labCool();
  }
  const labLeft = m => { const my = lab.m.filter(x => x.by === "t").slice(-2), dbl = m && my.length === 2 && my.every(x => same(x) === same(m)); return Math.max(0, lab.z + (dbl ? 8000 : 5000) - Date.now()); };
  function labCool() { clearTimeout(labT); const b = $(".n-lab .ls"), i = $(".n-lab .li"); if (!b) return; const n = Math.ceil(labLeft({ t: i.value }) / 1000); b.innerHTML = n ? `<b>${n}</b>` : ic("send"); b.classList.toggle("cool", !!n); $(".n-lab .n-tray").classList.toggle("wait", !!n); if (n) labT = setTimeout(labCool, 200); }
  function labT2(m) { if (labLeft(m)) return false; lab.z = Date.now(); labSend("t", m); return true; }
  function labAct(k, v, b) {
    const t = $(".n-lab .n-tray");
    if (k === "rep") return toast("Gemeldet (nur ein Test, es wurde nichts gespeichert).");
    if (k === "modx") { lab.note = ""; return labPaint(); }
    if (k === "tray") {
      if (!t.hidden && t.dataset.v === v) { t.hidden = true; return; } t.dataset.v = v; t.hidden = false;
      const l = v === "g" ? [...new Set([...recent, ...topGames().map(g => g.id), ...games.map(g => g.id)])].map(by).filter(g => g && g.image).slice(0, 12).map(g => `<button type="button" data-lab="g" data-v="${g.id}" aria-label="${esc(g.title)} als Test schicken"><img src="${g.image}" alt=""><span>${esc(g.title)}</span></button>`) : Object.values(gHit).slice(0, 12).map(x => `<button type="button" data-lab="f" data-v="${esc(x.i)}" aria-label="GIF als Test schicken"><img src="${esc(x.u)}" alt=""></button>`);
      t.innerHTML = `<div class="n-tg">${l.join("") || '<p class="n-mut">Öffne rechts einmal die GIF-Auswahl, dann stehen die GIFs auch hier.</p>'}</div>`; return;
    }
    if (k === "g" || k === "f") { const x = gHit[v]; if (labT2(k === "g" ? { g: v } : { f: { i: x.i, u: x.u, w: x.w, h: x.h } })) t.hidden = true; return; }
    if (k === "clr") labClear(); else if (k === "lt" || k === "lm") lab[k] = lab[k] ? 0 : Date.now() + 600000; else lab[k] = !lab[k];
    if (k === "net" && !lab.net) lab.m.filter(m => m.w === 2).forEach(m => { m.w = m.t ? 1 : 0; if (m.t) labGo(m); });
    labSync();
  }
  document.addEventListener("submit", e => { if (!e.target.closest(".n-lab")) return; e.preventDefault(); const i = $(".n-lab .li"), t = i.value.trim(); if (t && !labLeft({ t })) { i.value = ""; labT2({ t }); } i.focus(); });
  document.addEventListener("input", e => { if (e.target.classList.contains("li")) labCool(); });
  // ---------- GIFs (Premium): der Browser sucht direkt bei Giphy, in Moki wird nur der Link gespeichert ----------
  let gKey = [], gT = 0, gN = 0, gTop = null; const gHit = {}, GOFF = "GIFs sind gerade nicht verfügbar. Bitte versuch es später erneut.";
  async function gifFn(b) { const C = window.MOKI_CFG || {}, r = await slow(fetch(C.sbUrl + "/functions/v1/moki-gif", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.sbKey, Authorization: "Bearer " + C.sbKey }, body: JSON.stringify(Object.assign({ token: A().token }, b)) }), 15000); if (!r.ok) throw new Error("http " + r.status); return r.json(); }
  const gUrl = u => /^https:\/\/media\d*\.giphy\.com\/[\w\-./?=&%]+$/.test(u || "");
  async function gifs() {
    const g = $("#n-gg"), q = $("#n-gq").value.trim().slice(0, 50), n = ++gN; if (!g) return; const say = t => { if (n === gN && g.isConnected) g.innerHTML = `<p class="n-mut">${t}</p>`; };
    const paint = l => { if (n !== gN || !g.isConnected) return; l.forEach(x => { gHit[x.i] = x; }); g.innerHTML = l.length ? "<div>" + l.map(x => `<button type="button" data-gif="${esc(x.i)}" aria-label="${esc(x.t || "GIF")} schicken"><img src="${esc(x.u)}" alt="" style="aspect-ratio:${x.w}/${x.h}"></button>`).join("") + "</div>" : '<p class="n-mut">Kein GIF gefunden.</p>'; g.scrollTop = 0; };
    if (!q && gTop && Date.now() - gTop.z < 600000) return paint(gTop.l); if (q.length === 1) return; say("Lade GIFs …");
    try {
      if (!gKey.length) { const r = await gifFn({ act: "key" }); if (!r.ok) return say(r.err === "prem" ? "GIFs gibt es nur mit Moki Premium." : GOFF); gKey = r.keys || [r.key]; } if (n !== gN) return;
      let r; for (let k = 0; k < gKey.length; k++) {   // Schluessel am Limit: der naechste ist dran und bleibt es
        r = await slow(fetch(`https://api.giphy.com/v1/gifs/${q ? "search" : "trending"}?api_key=${encodeURIComponent(gKey[0])}&limit=24&rating=g&bundle=messaging_non_clips${q ? "&lang=de&q=" + encodeURIComponent(q) : ""}`));
        if (![401, 403, 429].includes(r.status)) break; gKey.push(gKey.shift());
      }
      if (!r.ok) return say(GOFF);
      const l = ((await r.json()).data || []).map(d => { const f = (d.images || {}).fixed_width || {}; return { i: d.id, t: d.title, u: f.webp || f.url, w: +f.width || 200, h: +f.height || 200 }; }).filter(x => /^[A-Za-z0-9]{4,40}$/.test(x.i) && gUrl(x.u));
      if (!q) gTop = { z: Date.now(), l }; paint(l);
    } catch (e) { say(GOFF); }
  }
  function gifTray(b) {
    const t = $("#n-gifs"), o = $("#n-tray"); o.hidden = true; $('[data-a="tray"]').setAttribute("aria-expanded", "false"); t.hidden = !t.hidden; b.setAttribute("aria-expanded", !t.hidden); if (t.hidden) return;
    if (A().vip) { t.innerHTML = `<label class="n-ts2">${ic("find")}<input id="n-gq" type="text" maxlength="50" autocomplete="off" spellcheck="false" placeholder="GIFs suchen" aria-label="GIFs suchen"></label><div class="n-gg" id="n-gg"></div><p class="n-gby">Powered By <b>GIPHY</b></p>`; gifs(); coolUi(); if (matchMedia("(hover:hover)").matches) $("#n-gq").focus(); }
    else t.innerHTML = `<div class="n-gpr">${ic("gem")}<div><b>GIFs gibt es mit Moki Premium</b><span>Damit kannst du allen deinen Freunden GIFs schicken. Ansehen kann sie jeder.</span></div><button class="n-b go sm" type="button" data-a="gprem">Ansehen</button></div>`;
    const c = $("#n-cm"); c.scrollTop = c.scrollHeight;
  }
  document.addEventListener("input", e => { if (e.target.id === "n-gq") { clearTimeout(gT); gT = setTimeout(gifs, 700); } });
  document.addEventListener("keydown", e => { if (e.target.id === "n-gq" && e.key === "Enter") { e.preventDefault(); clearTimeout(gT); gifs(); } });
  function paintTray() {
    const v = $("#n-tq").value.trim(), r = v ? find(v, 200) : null, l = r ? r.l : [...new Set([...recent, ...favs, ...topGames().map(g => g.id), ...games.map(g => g.id)])].map(by).filter(g => g && g.image);
    $("#n-tg").innerHTML = (r && !l.length ? '<p class="n-mut">Kein Spiel gefunden.</p>' : "") + l.map(g => `<button type="button" data-send="${g.id}" aria-label="${esc(g.title)} schicken"><i class="tgi"><img src="${g.image}" alt="" loading="lazy"></i><span>${esc(g.title)}</span></button>`).join(""); $("#n-tg").scrollTop = 0; coolUi();
  }
  document.addEventListener("input", e => { if (e.target.id === "n-tq") paintTray(); });
  document.addEventListener("submit", async e => {
    if (e.target.id === "n-cf") { e.preventDefault(); const i = $("#n-ci"), t = i.value.trim(); if (t && coolLeft(cw, { t })) coolHit(); else if (t) { i.value = ""; send(cw, { t }); } i.focus(); }
    if (e.target.id === "n-addf") { e.preventDefault(); const i = $("#n-addn"), n = i.value.trim(), o = $("#n-adde"); if (!n) return i.focus(); o.textContent = "Moment …"; const r = await act("moki_soc_add", { p_name: n }); o.textContent = r.ok ? (r.friend ? "Ihr seid jetzt befreundet." : "Anfrage an " + n + " geschickt.") : etxt(r); if (r.ok) { i.value = ""; busy = false; poll(); } }
  });

  // ---------- Leiste im Spiel: Zurueck, Name, Chats, Merken, Vollbild ----------
  // Sie steckt in der vorhandenen Leiste jedes Spiels (gleicher Platz, gleiche Berechnung der Spielflaeche) und redet per Nachricht mit Moki.
  const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement, fsCan = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const inGame = () => playing() || document.getElementById("play");
  const unread = () => S.friends.reduce((a, f) => a + (f.mute ? 0 : f.un), 0) + S.inn.length;
  const barState = id => ({ mokiBar: 1, un: unread(), fav: favs.has(id), fs: !!fsOn() });
  function barSync() { const f = $("#player iframe"), m = /^#\/play\/([\w-]+)/.exec(location.hash); if (f && m) try { f.contentWindow.postMessage(barState(m[1].toLowerCase()), "*"); } catch (e) {} }
  window.MOKI_BAR = (html, g) => {
    const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d, font = (/@font-face\{font-family:Inter[^}]*\}/.exec($$("style").map(s => s.textContent).find(t => t.includes("font-family:Inter;src")) || "") || [""])[0];
    const padI = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + NIC.pad + "</svg>").replace(/'/g, "%27")}")`;
    const css = `${font}#bar{--b:${v("--bg", "#0a0d2b")};--p:${v("--panel2", "#1d2566")};--a:${v("--accent", "#00e5a8")};--a2:${v("--accent2", "#ffd23f")};box-sizing:border-box!important;display:flex!important;height:auto!important;min-height:0!important;padding:8px 14px!important;gap:9px!important;background:var(--b)!important;border-bottom:1px solid #ffffff14!important;box-shadow:none!important;font-family:Inter,"Segoe UI",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
#bar #moki-back{display:none!important}
#bar .mb{all:unset;box-sizing:border-box;position:relative;flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--p);color:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:filter .15s,transform .15s}#bar .mb:hover{filter:brightness(1.25)}#bar .mb:active{transform:scale(.93)}#bar .mb:focus-visible{outline:3px solid var(--a);outline-offset:2px}
#bar .mb svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#bar .mb.bk{display:flex;align-items:center;gap:10px;width:auto;padding:0 19px 0 15px;border-radius:99px;font:700 15px Inter,"Segoe UI",system-ui,sans-serif;white-space:nowrap}
#bar .mb.on{color:var(--a2)}#bar .mb.on svg{fill:currentColor}
#bar .mb i{position:absolute;right:-3px;top:-3px;display:grid;place-items:center;min-width:19px;height:19px;padding:0 5px;box-sizing:border-box;border-radius:99px;background:var(--a);color:#04201a;font:800 11.5px/1 Inter,"Segoe UI",system-ui,sans-serif;box-shadow:0 0 0 3px var(--b)}#bar .mb i:empty{display:none}
#bar #moki-gt{flex:1 1 0;margin:0 0 0 6px;font:750 16px Inter,"Segoe UI",system-ui,sans-serif;opacity:1;text-align:left}
#bar #moki-wt{flex:0 1 auto;display:block}#bar #moki-wt b{height:42px;box-sizing:border-box;padding:0 15px;border:0;background:var(--p);color:#fff;font:700 14px Inter,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}#bar #moki-wt.w b{background:#a3233f;animation:none}
#bar #tc-toggle{order:0;flex:none;height:42px;margin:0;padding:0 15px;border:0;border-radius:99px;background:var(--p);color:#fff;font-size:0}#bar #tc-toggle::after{content:"Steuerung";font:700 14px Inter,"Segoe UI",system-ui,sans-serif}
@media(max-width:620px){#bar{padding:6px 10px!important;gap:7px!important}#bar .mb,#bar .mb.bk{width:40px;height:40px;padding:0;justify-content:center}#bar .mb.bk span{display:none}#bar #moki-gt{font-size:15px;margin-left:3px}#bar #moki-wt b{height:40px;padding:0 11px;font-size:12.5px}#bar #tc-toggle{height:40px;width:40px;padding:0}#bar #tc-toggle::after{content:"";display:block;width:21px;height:21px;margin:auto;background:#fff;-webkit-mask:${padI} center/contain no-repeat;mask:${padI} center/contain no-repeat}}
@media(max-height:480px){#bar{padding:4px 10px!important}#bar .mb{width:34px;height:34px}#bar .mb.bk{width:auto;height:34px}#bar .mb svg{width:18px;height:18px}#bar #moki-wt b,#bar #tc-toggle{height:34px}}
@media(max-width:380px){#bar .mb.fs{display:none}}` + (window.MOKI_XMAS ? "#bar{position:relative;z-index:6;background:linear-gradient(180deg,#3a1022,#150a1e)!important;border-bottom:2px solid #f6c66766!important;--p:#ffffff1c}#bar #moki-gt{text-shadow:0 0 10px #f6c66777}#bar .mb.bk{background:linear-gradient(90deg,#d6263b,#c96a3f)}#bar .mb i{color:#2b1a00}" : "");
    const s = barState(g.id), bt = (a, i, l, c, x) => `<button type="button" class="mb ${c || ""}" data-mb="${a}" aria-label="${l}">${ic(i)}${x || ""}</button>`;
    const js = `(function(){var b=document.getElementById("bar"),q=function(a){return b.querySelector('[data-mb='+a+']')};b.addEventListener("click",function(e){var x=e.target.closest("[data-mb]");if(!x)return;e.preventDefault();x.blur();parent.postMessage({mokiBar:x.dataset.mb},"*")});var set=function(s){var n=s.un>99?"99+":s.un||"",f=q("fav"),u=q("fs");q("chat").querySelector("i").textContent=n;q("chat").setAttribute("aria-label","Chats"+(n?", "+n+" neu":""));f.classList.toggle("on",!!s.fav);f.setAttribute("aria-pressed",!!s.fav);if(u)u.setAttribute("aria-label",s.fs?"Vollbild beenden":"Vollbild")};addEventListener("message",function(e){if(e.source===parent&&e.data&&e.data.mokiBar===1)set(e.data)});set(${JSON.stringify(s)})})()`;
    const a = html.indexOf('<div id="bar">'), z = html.indexOf("</div>", a); if (a < 0 || z < 0) return html;
    return html.slice(0, a) + `<style>${css}</style>` + '<div id="bar">' + bt("back", "back", "Zurück zu Moki", "bk", "<span>Zurück zu Moki</span>") + html.slice(a + 14, z).replace("<b>⏱ 0:00</b>", "<b>Zeit 0:00</b>") + bt("chat", "chat", "Chats", "", "<i></i>") + bt("fav", "star", "Merken") + (fsCan ? bt("fs", "full", "Vollbild", "fs") : "") + "</div><script>" + js + "<\/script>" + html.slice(z + 6);
  };
  function fsToggle() { const e = document.documentElement; try { const r = fsOn() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (r && r.catch) r.catch(() => toast("Vollbild geht hier nicht.")); } catch (x) { toast("Vollbild geht hier nicht."); } }
  addEventListener("message", e => {
    const a = e.data && e.data.mokiBar, f = $("#player iframe"); if (typeof a !== "string" || !f || e.source !== f.contentWindow) return;
    const m = /^#\/play\/([\w-]+)/.exec(location.hash);
    if (a === "back") { hide(); closePlayer(); } else if (a === "chat") { if (ov) hide(); else friends(); } else if (a === "fs") fsToggle();
    else if (a === "fav" && m) { toggleFav(m[1].toLowerCase()); setFavUi(m[1].toLowerCase()); barSync(); }
  });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(x => document.addEventListener(x, barSync));
  { const o = closePlayer; closePlayer = function () { const was = playing(); const r = o.apply(this, arguments); if (was && fsOn() && !/^#\/play\//.test(location.hash)) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} return r; }; }
  // Escape schliesst im Spiel erst das offene Fenster, dann das Spiel
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !inGame()) return; const m = $$(".modal").pop(); if (!m && !ov) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (m) (m.close || m.remove).call(m); else { const k = $("[data-esc]", ov); k ? k.click() : hide(); }
  }, true);
  const gameFocus = () => mokiGameFocus($("#player iframe,#play iframe"));

/*PROFIL*/
  INH.wenn(() => { if (mode === "list") paintList(); });
  // ---------- Klicks ----------
  const menus = () => $$(".n-menu:not([hidden])").forEach(m => { m.hidden = true; m.previousElementSibling.setAttribute("aria-expanded", "false"); });
  const ACT = {
    neuladen: b => INH.neuladen(b.dataset.inh),
    close: hide, friends, rep(b, e) { const m = $(".n-ct .n-menu"); if (m) repMenu(m); e.stopPropagation(); }, modx() { $("#n-mod").hidden = true; const i = $("#n-ci"); if (i) i.focus(); }, rnd() { document.getElementById("rnd").click(); }, login() { hide(); A().auth("in"); }, signup() { hide(); A().auth("up"); }, invite() { hide(); document.getElementById("inv").click(); }, me() { document.getElementById("acc").click(); },
    menu(b, e) { const m = b.nextElementSibling, o = m.hidden; menus(); m.hidden = !o; b.setAttribute("aria-expanded", o); if (o && e.detail === 0) $("button", m).focus(); },
    gif(b) { gifTray(b); }, gprem() { hide(); if (window.MOKI_PREMIUM) MOKI_PREMIUM.open(); },
    tray(b) { $("#n-gifs").hidden = true; $('[data-a="gif"]').setAttribute("aria-expanded", "false"); const t = $("#n-tray"); t.hidden = !t.hidden; b.setAttribute("aria-expanded", !t.hidden); if (!t.hidden) { $("#n-tq").value = ""; paintTray(); if (matchMedia("(hover:hover)").matches) $("#n-tq").focus(); } const c = $("#n-cm"); c.scrollTop = c.scrollHeight; },
    size(b) { D.sm = D.sm ? 0 : 1; save(); paintGrid(); b.innerHTML = ic(D.sm ? "grid" : "dense"); b.setAttribute("aria-label", (D.sm ? "Große" : "Kleine") + " Kacheln"); }
  };
  function repMenu(m) { m.innerHTML = `<p>Was ist passiert?</p>${WHY.map((w, i) => `<button type="button" data-soc="report" data-why="${i}" data-n="${esc(cw)}">${w}</button>`).join("")}<button type="button" data-a="nomenu">Abbrechen</button>`; m.hidden = false; m.previousElementSibling.setAttribute("aria-expanded", "true"); $("button", m).focus({ preventScroll: true }); }
  const ASK = { remove: ["Freund entfernen?", "Entfernen"], block: ["Wirklich blockieren?", "Blockieren"] };
  // auf body (vor den Klick-Listenern in app.js, aber nach dem Tester-Modus, der in der Capture-Phase laeuft)
  document.body.addEventListener("click", async e => {
    if (!e.target.closest(".search")) hideHits(); if (!e.target.closest(".n-pick")) menus();
    if (e.target === ov) return hide();
    const f = e.target.closest(".fav[data-fav]"); if (f) return;   // macht app.js
    const t = e.target.closest("a.n-t[data-id]"); if (t && by(t.dataset.id) && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); e.stopPropagation(); return detail(t.dataset.id); }
    if (e.target.closest("a[data-play]")) { if (!(e.ctrlKey || e.metaKey || e.shiftKey)) hide(); return; }   // startet ueber app.js (mit Hinweis-Fenster und Zaehlung)
    if (e.target.closest("header .logo")) { if (category !== "Alle") go("Alle"); else scrollTo({ top: 0, behavior: "smooth" }); return; }
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.a && ACT[d.a]) return ACT[d.a](b, e);
    if (d.ncat) { hide(); return go(d.ncat); }
    if (d.det) return by(d.det) ? detail(d.det) : toast("Dieser Inhalt ist hier nicht verfügbar.");
    if (d.nfav) return onFav({ dataset: { fav: d.nfav } });
    if (d.hit != null) return openHit(+d.hit);
    if (d.h != null) { heroN = +d.h; $(".n-hero").outerHTML = heroHtmlN(true); $(`[data-h="${heroN}"]`).focus({ preventScroll: true }); return; }
    if (d.rail) { const r = $(".n-rail"); return r.scrollBy({ left: d.rail * r.clientWidth * .8, behavior: "smooth" }); }
    if (d.fil != null) { fil = d.fil; $$(".n-tools [data-fil]").forEach(x => x.setAttribute("aria-pressed", x.dataset.fil === fil)); return paintGrid(true); }
    if (d.sort) { sort = d.sort; $(".n-tools .n-pick>.n-b span").textContent = sorts().find(x => x[0] === sort)[1]; $$("[data-sort]").forEach(x => x.setAttribute("aria-selected", x.dataset.sort === sort)); menus(); return paintGrid(true); }
    if (d.gif) { const x = gHit[d.gif]; if (!x || !cw) return; const w = coolLeft(cw, { f: x }); if (w) return greyOne(b, w); send(cw, { f: { i: x.i, u: x.u, w: x.w, h: x.h } }); return; }
    if (d.send) { const to = d.to || cw, w = coolLeft(to, { g: d.send }); if (w) { if (!d.to) return greyOne(b, w); const h = b.innerHTML; b.disabled = true; const z = Date.now() + w, f = () => { const n = Math.ceil((z - Date.now()) / 1000); if (!b.isConnected) return; if (n > 0) { b.textContent = "Gleich, " + n; setTimeout(f, 200); } else { b.innerHTML = h; b.disabled = false; } }; f(); return; } b.disabled = true; const ok = await send(to, { g: d.send }); if (d.to) { if (ok) { b.innerHTML = ic("check") + "Geschickt"; toast(ok === "wait" ? gname(d.send) + " wird gesendet, sobald du wieder Netz hast" : gname(d.send) + " an " + to + " geschickt"); } else b.disabled = false; } else { b.disabled = false; if (ok && $("#n-tray") && !$("#n-tray").hidden) ACT.tray($('[data-a="tray"]')); } return; }
    if (d.chat) return chat(d.chat);
    if (d.lab) return labAct(d.lab, d.v, b);
    if (d.prof === LAB) return toast("Test hat kein Profil.");
    if (d.prof) return window.MOKI_SOCIAL && MOKI_SOCIAL.profile(d.prof);
    if (d.ans) { b.disabled = true; const r = await act("moki_soc_answer", { p_name: d.n, p_ok: d.ans === "1" }); if (r.err) toast(etxt(r)); else if (d.ans === "1") toast("Du und " + d.n + " seid jetzt befreundet"); busy = false; return poll(); }
    if (d.ask) { const a = ASK[d.ask], m = b.closest(".n-menu"); if (d.ask === "report") { repMenu(m); e.stopPropagation(); return; } m.innerHTML = `<button type="button" disabled style="opacity:.8;cursor:default">${a[0]}</button><button type="button" data-soc="${d.ask}" data-n="${esc(cw)}">${a[1]}</button><button type="button" data-a="nomenu">Abbrechen</button>`; e.stopPropagation(); return; }
    if (d.a === "nomenu") { menus(); return paintHead(); }
    if (d.soc && d.n === LAB) { menus(); if (/mute/.test(d.soc)) { lab.mute = d.soc === "mute"; labIn(); if (mode === "chat") paintHead(); return toast("Test ist " + (lab.mute ? "stumm" : "nicht mehr stumm")); } if (d.soc === "report") return toast("Gemeldet (nur ein Test, es wurde nichts gespeichert)."); labClear(); toast("Chat geleert. Test bleibt in deiner Liste."); return friends(); }
    if (d.soc) {
      const n = d.n; menus(); const r = d.soc === "report" ? await act("moki_soc_report", { p_name: n, p_why: WHY[+d.why] || null }) : await act("moki_soc_set", { p_name: n, p_act: d.soc });
      if (!r.ok) return toast(etxt(r)); toast({ report: "Gemeldet. Der Chat wurde zur Prüfung gespeichert.", mute: n + " ist stumm", unmute: n + " ist nicht mehr stumm", remove: n + " entfernt", block: n + " blockiert", unblock: n + " freigegeben" }[d.soc]);
      if ((d.soc === "remove" || d.soc === "block") && cw === n) friends(); busy = false; return poll();
    }
  });
  document.addEventListener("keydown", e => {
    if (inGame() && !ov) return;
    const m = $(".n-menu:not([hidden])");
    if (m) { if (e.key === "Escape") { const o = m.previousElementSibling; menus(); o.focus(); return; } if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const l = $$("button", m), i = l.indexOf(document.activeElement); l[(i + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length].focus(); return; } }
    if (e.key === "Escape" && rxM) return rxOff();
    if (e.key === "Escape" && ov && !$(".modal,#epo,#lupd")) { const k = $("[data-esc]", ov); return k ? k.click() : hide(); }   // erst einen Schritt zurueck
    if (e.key === "Tab" && ov && !$(".modal")) { const l = $$('button:not(:disabled),a[href],input,[tabindex="0"]', ov).filter(x => x.offsetParent), a = l[0], z = l[l.length - 1]; if (!ov.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && (document.activeElement === a || document.activeElement === ov.firstChild)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    if (e.key === "/" && !ov && !$(".modal,#play") && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
  });

  // Das Netlify-Schild (gehoert zum kostenlosen Netlify-Tarif) liegt unten rechts ueber allem: das Schreibfeld rueckt darueber
  function badgePad() {
    const f = $("#n-cf"), l = $("#n-lock"), n = document.getElementById("nl-badge-frame") || document.getElementById("nl-hud-frame"), d = $(".n-drawer.ch"); if (!d || !f) return;
    let v = 0; if (n) { const a = n.getBoundingClientRect(), b = d.getBoundingClientRect(); if (a.width && a.height && a.height < 200 && a.right > b.left && a.left < b.right && a.top < b.bottom && a.bottom > b.top) v = Math.min(90, Math.round(b.bottom - a.top + 8)); }
    [f, l].forEach(e => { if (e) e.style.paddingBottom = v ? v + "px" : ""; });
  }
  setInterval(() => { if (mode === "chat") badgePad(); }, 700);
  // ---------- Handy-Tastatur ----------
  // Fenster liegen genau im sichtbaren Bereich ueber der Tastatur, und die Seite dahinter bleibt stehen, wo sie war.
  (function () {
    const mt = $('meta[name="viewport"]'), vv = window.visualViewport, root = document.documentElement; if (!vv || !(navigator.maxTouchPoints > 0 || matchMedia("(any-pointer:coarse)").matches)) return;   // auch iPad mit Tastatur oder Trackpad
    if (mt && !/interactive-widget/.test(mt.content)) mt.content += ",interactive-widget=resizes-content";   // Android: Seite wird kleiner statt zu verrutschen
    const field = e => e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/^(checkbox|radio|range|button|submit|file)$/.test(e.type), boxed = e => e.closest && e.closest(".n-ov,.modal,.advm,#moki-terms");
    const ios = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1); root.classList.toggle("n-ios", ios);
    // Damit nichts springt: Beim Antippen wird sofort die zuletzt gemessene Tastaturhoehe benutzt, und beim Schliessen bleibt das Schreibfeld
    // stehen, bis die Tastatur wirklich weg ist.
    let full = innerHeight, y = 0, on = false, w = innerWidth, raf = 0, open = false, shut = 0, till = 0, sT = 0; const KH = "moki-ss-kb"; let kh = store.get(KH, null) || {};
    const lay = () => {
      raf = 0; if (innerWidth !== w) { w = innerWidth; full = innerHeight; till = 0; } const act = field(document.activeElement), now = Date.now(); if (!act && !open) full = Math.max(full, innerHeight);
      const real = full - vv.height > 30 || vv.offsetTop > 2, guess = act && now < till && !real, kb = vv.scale < 1.05 && ((act && (real || guess)) || (!act && open && real && now - shut < 1200));
      if (kb) { const h = Math.round(guess ? kh[w] : vv.height); root.style.setProperty("--vvh", h + "px"); root.style.setProperty("--vvt", Math.round(guess ? 0 : Math.max(0, vv.offsetTop)) + "px"); } else { root.style.removeProperty("--vvh"); root.style.removeProperty("--vvt"); }
      root.classList.toggle("n-kb", kb);
      if (act && real) { clearTimeout(sT); sT = setTimeout(() => { const h = Math.round(vv.height); if (field(document.activeElement) && full - vv.height > 30 && kh[w] !== h) { kh[w] = h; store.set(KH, kh); } }, 700); }
      if (on && Math.abs(scrollY - y) > 1) scrollTo(0, y);
      if (kb && !open && act) { const c = $("#n-cm"); if (c && document.activeElement.closest(".ch")) c.scrollTop = c.scrollHeight; const e = document.activeElement, sc = e.closest(".modal,.n-box,.n-drawer:not(.ch),.p-pan"); if (sc) { const r = e.getBoundingClientRect(), v = sc.getBoundingClientRect(); if (r.bottom > v.bottom - 12 || r.top < v.top + 12) sc.scrollTop += r.top - v.top - v.height / 3; } }
      open = kb; badgePad();
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(lay); };
    document.addEventListener("focusin", e => {
      const f = e.target; if (!field(f)) return; const bx = boxed(f); if (!on && bx) { y = scrollY; on = true; }
      if (bx && ios) { f.style.opacity = "0"; setTimeout(() => { f.style.opacity = ""; }, 0); if (!open && kh[w] && kh[w] < full - 30) { till = Date.now() + 700; lay(); setTimeout(go, 720); } }   // unsichtbare Felder schiebt iOS nicht nach oben
      go();
    });
    document.addEventListener("focusout", () => { shut = Date.now(); setTimeout(() => { if (field(document.activeElement)) return; till = 0; setTimeout(() => { if (on && !field(document.activeElement)) { if (Math.abs(scrollY - y) > 1) scrollTo(0, y); on = false; } go(); }, 350); setTimeout(go, 1250); }, 0); });
    document.addEventListener("mousedown", e => { const b = e.target.closest && e.target.closest(".n-cf button,.n-tray button"); if (b && field(document.activeElement)) e.preventDefault(); });   // Knoepfe neben dem Feld schliessen die Tastatur nicht
    vv.addEventListener("resize", go); vv.addEventListener("scroll", go); addEventListener("resize", go); addEventListener("scroll", () => { if (on) go(); }, { passive: true });
  })();

  // ---------- Kopf ----------
  function ring() { const r = $(".n-acc .n-ring"); if (r) { r.style.setProperty("--p", D.xp % 100); r.dataset.l = level(); } }
  const hd = $("header"), noT = () => $$("[title]", hd).forEach(e => { if (!e.getAttribute("aria-label") || e.id === "acc") e.setAttribute("aria-label", e.title); e.removeAttribute("title"); });
  noT(); new MutationObserver(noT).observe(hd, { subtree: true, childList: true, attributes: true, attributeFilter: ["title"] });
  search.placeholder = "Spiel suchen"; new MutationObserver(() => { if (search.placeholder !== "Spiel suchen") search.placeholder = "Spiel suchen"; }).observe(search, { attributes: true, attributeFilter: ["placeholder"] });
  addEventListener("storage", e => { if (e.key === KEY) D = Object.assign(blank(), store.get(KEY, {}) || {}); });
  if (playing()) { closePlayer(true); playerFromHash(); }   // Direktlink: app.js hat das Spiel schon vor dieser Datei geoeffnet
  ring(); checkin(); home(); setTimeout(poll, 1500);
})();
