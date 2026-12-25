const games = window.MOKI_GAMES;
// Spiele mit "from": erscheinen erst ab diesem Datum (Ortszeit), z. B. das Nikolaus-Geschenk am 6. Dezember
for (let i = games.length - 1; i >= 0; i--) { if (games[i].from && Date.now() < new Date(games[i].from + "T00:00:00").getTime()) games.splice(i, 1); }
const sites = window.MOKI_SITES || [];
const app = document.getElementById("app");
const side = document.getElementById("side");
const search = document.getElementById("q");
try { if (localStorage.getItem("moki-side") === "1") document.body.classList.add("side-collapsed"); } catch (e) {}
// Linien-Symbole (SVG) statt Emojis
const SVG = {
  alle: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  fahren: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  action: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  simulation: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  strategie: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  sport: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-1.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98 1.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  abenteuer: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  spiel: '<path d="M6 12h4M8 10v4"/><path d="M15 13h.01M18 11h.01"/><rect width="20" height="12" x="2" y="6" rx="2"/>',
  panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  crosshair: '<circle cx="12" cy="12" r="10"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-1.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98 1.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${SVG[n] || SVG.spiel}</svg>`;
const CATICON = { Alle: "alle", __fav: "star", __cre: "sparkles", Fahren: "fahren", Geschicklichkeit: "target", "Kampf & Schießen": "crosshair", Simulation: "simulation", Strategie: "strategie", Sport: "sport", Abenteuer: "abenteuer" };
const CATORDER = ["Fahren", "Geschicklichkeit", "Kampf & Schießen", "Simulation", "Strategie", "Sport", "Abenteuer"];
const CATLABEL = { Alle: "Alle", __fav: "Favoriten", __cre: "Kreationen" };

// ---- Kreationen (Spiele aus dem Studio). Wird von creations.js befüllt. ----
const CRE = window.MOKI_CRE = { list: [], loaded: false, error: false };
const studioUrl = () => (window.MOKI_CFG && window.MOKI_CFG.studioUrl) || "studio.html";
const creTile = c => `<a class="tile cre" href="#/spiel/${esc(c.slug)}" data-cre="${esc(c.slug)}" aria-label="${esc(c.title)} von ${esc(c.creator)}" title="${esc(c.title)} von ${esc(c.creator)}">${c.icon ? `<img src="${esc(c.icon)}" alt="" loading="lazy" decoding="async">` : ""}<span class="name">${esc(c.title)}<small class="by">von ${esc(c.creator)}</small></span></a>`;
const studioTile = () => `<a class="tile studio" href="${esc(studioUrl())}" aria-label="Im Studio ein eigenes Spiel bauen"><span class="stin">${icon("plus")}<b>Dein Spiel</b><small>Im Studio bauen</small></span></a>`;

// ---- Favoriten und "Zuletzt gespielt" (nur in diesem Browser gespeichert) ----
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const known = new Set(games.map(g => g.id));
let favs = new Set(store.get("moki-fav", []).filter(id => known.has(id)));
let recent = store.get("moki-recent", []).filter(id => known.has(id));
function toggleFav(id) {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  store.set("moki-fav", [...favs]);
}
function recordPlay(id) {
  if (!known.has(id)) return;
  recent = [id, ...recent.filter(x => x !== id)].slice(0, 12);
  store.set("moki-recent", recent);
}
const favBtn = g => `<span class="fav${favs.has(g.id) ? " on" : ""}" role="button" tabindex="0" data-fav="${g.id}" aria-pressed="${favs.has(g.id)}" aria-label="${esc(g.title)} ${favs.has(g.id) ? "aus Favoriten entfernen" : "zu Favoriten hinzufügen"}" title="${favs.has(g.id) ? "Aus Favoriten entfernen" : "Zu Favoriten"}">${icon("star")}</span>`;
const shareBtn = g => `<span class="shr" role="button" tabindex="0" data-share="${g.id}" aria-label="${esc(g.title)} mit Freunden teilen" title="Mit Freunden teilen">${icon("share")}</span>`;
let category = "Alle";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const tile = g => `<a class="tile${g.wide ? " wide" : ""}" href="${g.url}" data-id="${g.id}" aria-label="${esc(g.title)}" title="${esc(g.title)}" style="background:linear-gradient(135deg,${g.colors[0]},${g.colors[1]})">${g.image ? `<img src="${g.image}" alt="" loading="lazy" decoding="async">` : `<span class="em">${g.emoji}</span>`}<span class="name">${esc(g.title)}</span>${isNew(g) ? `<span class="new">NEU</span>` : ""}${g.premium ? `<span class="xbadge prm" title="${g.early ? "Frühzugang für Premium" : "Exklusiv für Premium"}">${g.early ? "Früh" : "Premium"}</span>` : g.admin ? `<span class="xbadge adm" title="Nur für Admins sichtbar">🔒 Admin</span>` : g.xmas ? `<span class="xbadge" title="Aus dem Adventskalender">🎄 Advent</span>` : ""}${g.category ? favBtn(g) + shareBtn(g) : ""}</a>`;

// ---- Spiel des Tages: wechselt jeden Tag um Mitternacht (deutsche Zeit), für alle gleich ----
function berlinDay() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}
// NEU-Schild: 7 Tage ab dem Datum "added" in games.js (Tag 0 bis Tag 6), danach automatisch weg.
function isNew(g, day = berlinDay()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(g.added || "");
  if (!m) return false;
  const age = day - Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
  return age >= 0 && age < 7;
}
function hashId(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// Feste, gemischte Reihenfolge: jedes Spiel kommt einmal pro Runde dran, zwei Tage hintereinander nie dasselbe.
function gameOfTheDay(day = berlinDay()) {
  const pool = games.filter(g => g.daily !== false && g.image).sort((a, b) => hashId(a.id) - hashId(b.id));
  return pool[day % pool.length];
}
function heroHtml() {
  const g = gameOfTheDay();
  const date = new Date().toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "numeric", month: "long" });
  return `<a class="hero${g.wide ? "" : " sq"}" href="${g.url}" data-id="${g.id}" aria-label="Spiel des Tages: ${esc(g.title)}">
    <div class="hbg" style="background-image:url(${g.image})"></div>
    <div class="htxt"><span class="chip">${icon("flame")}Spiel des Tages</span><span class="hdate">${esc(date)}</span>
      <h1>${esc(g.title)}</h1><p>${esc(g.description)}</p><span class="play">${icon("play")}Jetzt spielen</span></div>
    <img src="${g.image}" alt="">
  </a>`;
}

function renderSide() {
  const used = [...new Set(games.map(g => g.category))];
  const cats = ["Alle", ...(window.MOKI_EXT_CATS || []), "__fav", "__cre", ...CATORDER.filter(c => used.includes(c)), ...used.filter(c => !CATORDER.includes(c))];
  const collapsed = document.body.classList.contains("side-collapsed");
  side.innerHTML = `<div class="sidehead"><h3>Kategorien</h3><button class="toggle" type="button" aria-label="${collapsed ? "Seitenleiste ausklappen" : "Seitenleiste einklappen"}" aria-expanded="${!collapsed}" title="${collapsed ? "Ausklappen" : "Einklappen"}">${icon("panel")}</button></div>` + cats.map(c => {
    const n = (window.MOKI_EXT_COUNT && window.MOKI_EXT_COUNT(c) != null) ? window.MOKI_EXT_COUNT(c) : c === "Alle" ? games.length : c === "__fav" ? favs.size : c === "__cre" ? CRE.list.length : games.filter(g => g.category === c).length;
    const label = CATLABEL[c] || c;
    return `<button class="cat ${c === category ? "on" : ""}" data-c="${esc(c)}" title="${esc(label)} (${n})" aria-label="${esc(label)}, ${n} Spiele">${icon(CATICON[c])}<span class="lbl">${esc(label)}</span><span class="n">${n}</span></button>`;
  }).join("");
  side.querySelectorAll(".cat").forEach(b => b.onclick = () => { category = b.dataset.c; home(); });
  side.querySelector(".toggle").onclick = () => {
    const now = document.body.classList.toggle("side-collapsed");
    try { localStorage.setItem("moki-side", now ? "1" : "0"); } catch (e) {}
    renderSide();
  };
}

const creMatches = q => CRE.list.filter(c => !q || c.title.toLowerCase().includes(q) || c.creator.toLowerCase().includes(q));

function homeCre(q) {
  const cm = creMatches(q);
  app.innerHTML = `<section>
    <h2>${icon("sparkles")}Kreationen</h2>
    <p class="sub">${cm.length} ${cm.length === 1 ? "Spiel" : "Spiele"} · selbstgemacht im Moki Studio</p>
    <div class="grid">${cm.map(creTile).join("")}${q ? "" : studioTile()}</div>
    ${cm.length ? "" : `<p class="empty">${!CRE.loaded ? "Lade Kreationen …" : CRE.error ? "Kreationen konnten gerade nicht geladen werden." : q ? "Kein Spiel gefunden." : "Hier ist noch nichts. Sei der Erste: Bau dein Spiel im Studio."}</p>`}
  </section>`;
}

function home() {
  const q = search.value.trim().toLowerCase();
  renderSide();
  if (window.MOKI_EXT_VIEW && window.MOKI_EXT_VIEW[category]) return window.MOKI_EXT_VIEW[category]();   // Erweiterungen, z. B. Adventskalender
  if (category === "__cre") return homeCre(q);
  const inCat = g => category === "Alle" || (category === "__fav" ? favs.has(g.id) : g.category === category);
  const list = games.filter(g => inCat(g) && g.title.toLowerCase().includes(q));
  const title = category === "Alle" ? "Alle Spiele" : (CATLABEL[category] || category);
  const rec = recent.map(id => games.find(g => g.id === id)).filter(Boolean).slice(0, 6);
  const emptyMsg = category === "__fav" && !q ? `Noch keine Favoriten. Tippe bei einem Spiel auf den Stern, dann erscheint es hier.` : "Kein Spiel gefunden.";
  const cm = category === "Alle" ? creMatches(q) : [];
  const creSec = category !== "Alle" ? "" : q
    ? (cm.length ? `<section><h2>${icon("sparkles")}Kreationen</h2><div class="grid">${cm.map(creTile).join("")}</div></section>` : "")
    : `<section>
      <h2>${icon("sparkles")}Kreationen</h2>
      <p class="sub">Selbstgemachte Spiele aus dem Moki Studio</p>
      <div class="grid">${cm.slice(0, 5).map(creTile).join("")}${studioTile()}</div>
      ${cm.length > 5 ? `<button class="btn more" data-cat="__cre" type="button">Alle ${cm.length} Kreationen ansehen</button>` : ""}
    </section>`;
  app.innerHTML = `
    ${!q && category === "Alle" ? (window.MOKI_NIK_CARD ? window.MOKI_NIK_CARD() : "") + (window.MOKI_APP_CARD ? window.MOKI_APP_CARD() : "") + (window.MOKI_XMAS_HOME ? window.MOKI_XMAS_HOME() : "") + heroHtml() + challengeHtml() : ""}
    ${!q && category === "Alle" && rec.length ? `<section>
      <h2>${icon("clock")}Zuletzt gespielt</h2>
      <div class="grid">${rec.map(tile).join("")}</div>
    </section>` : ""}
    <section>
      <h2>${esc(title)}</h2>
      <p class="sub">${list.length} ${list.length === 1 ? "Spiel" : "Spiele"}</p>
      ${list.length ? `<div class="grid" id="mainGrid">${list.map(tile).join("")}</div>` : `<p class="empty">${emptyMsg}</p>`}
    </section>
    ${creSec}
    ${!q && category === "Alle" && sites.length ? `<section>
      <h2>Weitere Seiten</h2>
      <p class="warn">${icon("alert")}<span>Achtung: Auf diesen Seiten funktionieren nicht alle Spiele. Wenn eins nicht lädt, probier ein anderes.</span></p>
      <div class="grid">${sites.map(tile).join("")}</div>
    </section>` : ""}`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-cat]");
  if (b) { category = b.dataset.cat; home(); window.scrollTo(0, 0); }
});

let qT = 0; search.addEventListener("input", () => { clearTimeout(qT); qT = setTimeout(home, 140); });   // nicht bei jedem Tastendruck alles neu bauen
{ const mq = matchMedia("(max-width:900px)"), ph = () => { search.placeholder = mq.matches ? "Suchen…" : "Spiele suchen…"; }; ph(); (mq.addEventListener ? mq.addEventListener("change", ph) : mq.addListener(ph)); }
document.title = "Moki – Spiele";

// Popup-Warnung vor Spielen mit "warning" in games.js
function warnDialog(g) {
  const o = document.createElement("div");
  o.className = "modal";
  o.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h3>${icon("alert")}Experimentell</h3><p>${esc(g.warning)}</p>
    <div class="acts"><button class="btn" data-a="no">Abbrechen</button><a class="btn go" href="${g.url}">Trotzdem öffnen</a></div></div>`;
  const close = () => o.remove();
  o.addEventListener("click", e => { if (e.target === o || e.target.dataset.a === "no") close(); });
  addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); removeEventListener("keydown", k); } });
  document.body.appendChild(o);
  o.querySelector(".go").addEventListener("click", () => recordPlay(g.id));
  o.querySelector(".go").focus();
}
function setFavUi(id) {
  const on = favs.has(id);
  document.querySelectorAll(`.fav[data-fav="${id}"]`).forEach(el => {
    el.classList.toggle("on", on);
    el.setAttribute("aria-pressed", on);
    const t = (games.find(g => g.id === id) || {}).title || "";
    el.setAttribute("aria-label", t + (on ? " aus Favoriten entfernen" : " zu Favoriten hinzufügen"));
    el.title = on ? "Aus Favoriten entfernen" : "Zu Favoriten";
  });
}
function onFav(el) {
  const id = el.dataset.fav;
  toggleFav(id);
  setFavUi(id);
  renderSide();
  if (category === "__fav") home();   // Spiel verschwindet aus der Favoriten-Ansicht
}
function openGame(g) {   // Popup bei Warnung, sonst direkt öffnen
  if (g.warning) return warnDialog(g);
  recordPlay(g.id);
  location.href = g.url;
}
document.addEventListener("click", e => {
  const sh = e.target.closest("[data-share]");
  if (sh) { e.preventDefault(); e.stopPropagation(); shareGame(sh.dataset.share); return; }
  const ch = e.target.closest("[data-ch]");
  if (ch) { e.preventDefault(); onChallenge(ch.dataset.ch); return; }
  const f = e.target.closest(".fav");
  if (f) { e.preventDefault(); e.stopPropagation(); onFav(f); return; }
  const t = e.target.closest("a[data-id]");
  if (!t) return;
  const g = [...games, ...sites].find(x => x.id === t.dataset.id);
  if (!g) return;
  if (g.warning && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); warnDialog(g); return; }
  recordPlay(g.id);
});
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("fav")) { e.preventDefault(); onFav(e.target); }
  if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("shr")) { e.preventDefault(); shareGame(e.target.dataset.share); }
});
// Zufälliges Spiel
const rnd = document.getElementById("rnd");
if (rnd) rnd.addEventListener("click", () => {
  const pool = games.filter(g => g.id !== (recent[0] || ""));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (window.mokiSpin) window.mokiSpin(pick, () => openGame(pick)); else openGame(pick);   // Animation in randomspin.js
});
// Zurück-Taste des Browsers: Liste "Zuletzt gespielt" neu laden
addEventListener("pageshow", e => { if (e.persisted) { recent = store.get("moki-recent", []).filter(id => known.has(id)); home(); } });

// ====================================================================
// Freunde einladen (Teilen) und Wochenchallenge
// ====================================================================
const mokiBase = () => ((window.MOKI_CFG && window.MOKI_CFG.mokiUrl) || location.href.split("#")[0]).replace(/\/?$/, "/");
const gameLink = id => { const n = window.MOKI_INVITE && window.MOKI_ACC && MOKI_ACC.name; return mokiBase() + "#/g/" + id + (n ? "/" + encodeURIComponent(n) : ""); };   // angemeldet: Name dahinter, der Freund sieht, von wem der Link ist
function mtoast(msg) {
  const t = document.createElement("div"); t.className = "mtoast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.classList.add("out"), 2200); setTimeout(() => t.remove(), 2700);
}
function copyText(txt) {
  const ok = () => mtoast("Link kopiert");
  const fb = () => { const x = document.createElement("textarea"); x.value = txt; x.style.position = "fixed"; x.style.opacity = "0"; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); ok(); } catch (e) { mtoast("Kopieren nicht möglich"); } x.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
}
// Allgemeiner Teilen-Dialog: { head, title, image, text, url }
const MOKI_ICON_SVG = '<svg viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="mig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00e5a8"/><stop offset="1" stop-color="#ffd23f"/></linearGradient></defs><rect width="128" height="128" rx="30" fill="#0a0d2b"/><circle cx="64" cy="64" r="34" fill="none" stroke="url(#mig)" stroke-width="20"/><path d="M55 49L79 64L55 79Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></svg>';
function shareDialog(o) {
  const msg = o.text + " " + o.url;
  const enc = encodeURIComponent;
  const el = document.createElement("div"); el.className = "modal";
  el.innerHTML = `<div class="box shbox" role="dialog" aria-modal="true" aria-label="${esc(o.head)}">
    <h3>${icon("share")}${esc(o.head)}</h3>
    <div class="shgame">${o.svg ? `<span class="shicon">${o.svg}</span>` : o.image ? `<img src="${esc(o.image)}" alt="">` : ""}<div><b>${esc(o.title)}</b><span>${esc(o.sub || "")}</span></div></div>
    <p class="shmsg">${esc(o.text)}</p>
    <div class="shlink"><input type="text" readonly value="${esc(o.url)}" aria-label="Link"><button class="btn go" data-a="copy" type="button">${icon("link")}Kopieren</button></div>
    <div class="shbtns">
      <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(msg)}">WhatsApp</a>
      <a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(o.url)}&text=${enc(o.text)}">Telegram</a>
      <a class="btn" href="mailto:?subject=${enc(o.title)}&body=${enc(msg)}">E-Mail</a>
      ${navigator.share ? `<button class="btn" data-a="native" type="button">Weitere …</button>` : ""}
    </div>
    <div class="acts"><button class="btn" data-a="no" type="button">Schließen</button></div></div>`;
  const close = () => { el.remove(); removeEventListener("keydown", onKey); };
  const onKey = e => { if (e.key === "Escape") close(); };
  addEventListener("keydown", onKey);
  el.addEventListener("click", e => {
    if (e.target === el || e.target.closest("[data-a=no]")) return close();
    if (e.target.closest("[data-a=copy]")) copyText(o.url);
    if (e.target.closest("[data-a=native]")) navigator.share({ title: o.title, text: o.text, url: o.url }).catch(() => {});
  });
  document.body.appendChild(el);
  el.querySelector("[data-a=copy]").focus();
  return el;
}
function shareGame(id) {
  const g = games.find(x => x.id === id); if (!g) return;
  shareDialog({ head: "Mit Freunden spielen", title: g.title, sub: g.category, image: g.image, text: `Komm, wir zocken ${g.title} auf Moki. Läuft direkt im Browser, ohne Werbung.`, url: gameLink(g.id) });
}
const inv = document.getElementById("inv");
if (inv) inv.addEventListener("click", () => shareDialog({ head: "Freunde einladen", title: "Moki", sub: games.length + " Spiele", svg: MOKI_ICON_SVG, text: `Ich spiele auf Moki: ${games.length} Spiele direkt im Browser, ohne Werbung.`, url: mokiBase() }));
// Eingehender Link #/g/<id>: Einladung anzeigen
function handleInvite() {
  const m = /^#\/g\/([a-z0-9-]{1,60})(?:\/([^\/]{0,120}))?\/?$/i.exec(location.hash); if (!m) return;
  const clear = () => history.replaceState(null, "", location.pathname + location.search);
  const g = games.find(x => x.id === m[1].toLowerCase());
  if (!g) return clear();
  if (window.MOKI_INVITE) { let n = ""; try { n = decodeURIComponent(m[2] || ""); } catch (e) {} return MOKI_INVITE(g, n, clear); }   // neues Design
  const el = document.createElement("div"); el.className = "modal";
  el.innerHTML = `<div class="box shbox" role="dialog" aria-modal="true"><h3>${icon("share")}Ein Freund hat dir ein Spiel geschickt</h3>
    <div class="shgame big">${g.image ? `<img src="${esc(g.image)}" alt="">` : ""}<div><b>${esc(g.title)}</b><span>${esc(g.category || "")}</span></div></div>
    <p class="shmsg">${esc(g.description)}</p>
    <div class="acts"><button class="btn" data-a="no" type="button">Alle Spiele ansehen</button><a class="btn go" data-a="go" href="${g.url}">${icon("play")}Jetzt spielen</a></div></div>`;
  const close = () => { el.remove(); clear(); };
  el.addEventListener("click", e => {
    if (e.target === el || e.target.closest("[data-a=no]")) return close();
    if (e.target.closest("[data-a=go]")) { e.preventDefault(); clear(); openGame(g); }
  });
  document.body.appendChild(el); el.querySelector("[data-a=go]").focus();
}
addEventListener("hashchange", handleInvite);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", handleInvite); else handleInvite();

// ---- Wochenchallenge: jede Woche (Montag bis Sonntag, deutsche Zeit) ein Spiel mit einer Aufgabe ----
const CHALLENGES = [
  "Knack deinen eigenen Rekord.", "Spiel drei Runden hintereinander, ohne aufzugeben.", "Schaff eine Runde ohne einen einzigen Fehler.",
  "Hol dir einen neuen persönlichen Bestwert.", "Spiel eine Runde mit nur einer Hand.", "Fordere einen Freund heraus und schlag seinen Wert.",
  "Spiel so lange, bis du dein bestes Ergebnis geknackt hast.", "Übertriff deinen letzten Versuch, auch wenn es nur knapp ist.",
  "Schaff deine beste Runde, die du bisher hattest.", "Spiel zehn Minuten am Stück und merk dir deinen besten Wert."
];
const weekIdx = (d = berlinDay()) => Math.floor((d + 3) / 7);   // Montag-Wochen (1.1.1970 war ein Donnerstag)
function weekGame(w = weekIdx()) {
  const mon = new Date((w * 7 - 3) * 864e5).toISOString().slice(0, 10);   // Spiele mit "chFrom" kommen erst ab dieser Woche dran, damit eine laufende Challenge nicht wechselt
  const pool = games.filter(g => g.daily !== false && g.image && !(g.chFrom > mon)).sort((a, b) => hashId(a.id + "w") - hashId(b.id + "w"));
  return pool[w % pool.length];
}
const weekTask = (w = weekIdx()) => CHALLENGES[(w * 7 + 3) % CHALLENGES.length];
const chDone = () => store.get("moki-chal", {});
function chStreak() {   // zusammenhängende erledigte Wochen bis jetzt (laufende Woche zählt nur, wenn erledigt)
  const d = chDone(); let w = weekIdx(), n = 0;
  if (!d[w]) w--;
  while (d[w]) { n++; w--; }
  return n;
}
function chLeft() {
  const parts = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const h = +parts.find(p => p.type === "hour").value % 24, mi = +parts.find(p => p.type === "minute").value;
  const mins = ((weekIdx() + 1) * 7 - 3 - berlinDay()) * 1440 - (h * 60 + mi);
  const dd = Math.floor(mins / 1440), hh = Math.floor((mins % 1440) / 60), mm = mins % 60;
  return dd > 0 ? `noch ${dd} ${dd === 1 ? "Tag" : "Tage"} ${hh} Std.` : hh > 0 ? `noch ${hh} Std. ${mm} Min.` : `noch ${mm} Min.`;
}
function challengeHtml() {
  const g = weekGame(), w = weekIdx(), done = !!chDone()[w], s = chStreak();
  if (!g) return "";
  return `<section class="chal${done ? " done" : ""}" data-game="${g.id}" aria-label="Wochenchallenge">
    <div class="cimg">${g.image ? `<img src="${g.image}" alt="">` : ""}</div>
    <div class="ctxt"><span class="chip">${icon("trophy")}Wochenchallenge</span><span class="cleft" id="chal-left">${chLeft()}</span>
      <h2>${esc(g.title)}</h2><p>${esc(weekTask(w))}</p>
      <small>${s ? `${icon("flame")} Serie: ${s} ${s === 1 ? "Woche" : "Wochen"} in Folge. ` : ""}Moki zählt deine Spielzeit in diesem Spiel. Der Balken zeigt, wie weit du bist.</small></div>
    <div class="cact"><button class="btn go" data-ch="start" type="button">${icon("play")}Challenge starten</button>
      <div class="cprog" aria-live="polite"><div class="cpt"><span>Fortschritt</span><b>0 %</b></div><div class="cpbar"><i style="width:0%"></i></div><small class="cpm">Spielzeit in diesem Spiel</small></div>
      <button class="btn" data-ch="invite" type="button">${icon("share")}Freund herausfordern</button></div></section>`;
}
function onChallenge(act) {
  const g = weekGame(), w = weekIdx();
  if (act === "start") return openGame(g);
  if (act === "done") { const d = chDone(); d[w] ? delete d[w] : d[w] = 1; store.set("moki-chal", d); home(); if (d[w]) mtoast("Challenge geschafft. Stark!"); return; }
  if (act === "invite") shareDialog({ head: "Freund herausfordern", title: g.title, sub: "Wochenchallenge", image: g.image, text: `Ich fordere dich heraus: ${weekTask(w)} Spiel ${g.title} auf Moki.`, url: gameLink(g.id) });
}
setInterval(() => { const el = document.getElementById("chal-left"); if (el) el.textContent = chLeft(); }, 60000);


home();   // erster Aufbau erst hier, damit alle Funktionen oben bereit sind

// ---- Eingebaute Spiele (Launcher-Huellen): Hash "#/play/<id>" oeffnet das Spiel im Vollbild-Player ----
// ---- Private Spiele (nur Admins oder per Adventskalender freigeschaltet) ----
function releasedPrivate(pg) {   // ab dem Veroeffentlichungstag (deutsche Zeit) fuer alle
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(pg.release || ""); if (!m) return false;
  return berlinDay() >= Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
}
function privateOk(id) {
  { const p = (window.MOKI_PRIVATE_GAMES || []).find(x => x.id === id); if (p && p.access === "frei") return "public"; if (p && p.access === "weg") return ""; }
  try { const pg = (window.MOKI_PRIVATE_GAMES || []).find(p => p.id === id); if (pg && pg.access !== "owner" && releasedPrivate(pg)) return "public"; } catch (e) {}
  try { const pg0 = (window.MOKI_PRIVATE_GAMES || []).find(q => q.id === id); if (pg0 && pg0.access === "owner") return window.MOKI_ACC && window.MOKI_ACC.owner ? "admin" : ""; } catch (e) {}   // nur der Besitzer: auch kein Adventskalender, kein Geschenk, keine Freigabe per Datum
  try { const pgp = (window.MOKI_PRIVATE_GAMES || []).find(q => q.id === id); if (pgp && (pgp.access === "premium" || pgp.early)) { if (window.MOKI_ACC && (window.MOKI_ACC.prem || window.MOKI_ACC.owner)) return "premium"; return ""; } } catch (e) {}   // Premium: exklusiv oder Frühzugang (nach dem Veröffentlichungstag für alle)
  try { if (window.MOKI_ACC && window.MOKI_ACC.admin) return "admin"; } catch (e) {}
  try { if (window.MOKI_GIFT_OK === id) return "gift"; if (window.MOKI_XMAS_PRIVATE_OK && window.MOKI_XMAS_PRIVATE_OK(id)) return "xmas"; } catch (e) {}
  return "";
}
function applyPrivate(neu) {
  let changed = !!neu && JSON.stringify(games.map(g => g.id)) !== applyPrivate.alt;
  (window.MOKI_PRIVATE_GAMES || []).forEach(pg => {
    let ok = privateOk(pg.id); if (ok === "gift") ok = "";   // ein Geschenk erlaubt nur das Spielen, es kommt nicht in die Liste
    const i = games.findIndex(x => x.id === pg.id), flags = { admin: ok === "admin", xmas: ok === "xmas", premium: ok === "premium", early: ok === "premium" && !!pg.early };
    if (ok && i < 0) { games.push(Object.assign({ colors: ["#2b2b2b", "#8b0000"] }, pg, flags)); known.add(pg.id); changed = true; }
    else if (ok && i >= 0) { const g = games[i]; if (!!g.admin !== flags.admin || !!g.xmas !== flags.xmas || !!g.premium !== flags.premium) { g.admin = flags.admin; g.xmas = flags.xmas; g.premium = flags.premium; g.early = flags.early; changed = true; } }
    else if (!ok && i >= 0) { games.splice(i, 1); changed = true; }
  });
  applyPrivate.alt = JSON.stringify(games.map(g => g.id));
  if (changed) { try { renderSide(); } catch (e) {} try { home(); } catch (e) {} }
}
// Wer darf die Spiele vom Server (moki_launcher) spielen? Das stellt Anton im Admin-Panel ein: nur ich ("owner"), Premium ("premium") oder alle ("frei").
// Fehlt eines in der Antwort, ist es fuer dieses Konto unsichtbar ("weg"). Spiele, die gar nicht in der Seite stehen, bringen Name und Bild mit.
let meineVon = null; window.MOKI_NUR_ICH = id => (window.MOKI_PRIVATE_GAMES || []).some(p => p.id === String(id).toLowerCase() && p.access === "owner");   // solche Spiele tauchen nirgends bei anderen auf
function meineSpiele() {
  const A = window.MOKI_ACC, wer = A && A.name || ""; if (!A || meineVon === wer) return; meineVon = wer;
  A.callAnon("moki_meine", { p_token: A.token || null }).then(r => {
    if (!r || !r.ok) return void (meineVon = null); if ((A.name || "") !== wer) return;
    const PG = MOKI_PRIVATE_GAMES, da = {}, setz = (p, acc) => { if (p.access === acc) return; p.access = acc; const i = games.findIndex(x => x.id === p.id); if (i >= 0) games.splice(i, 1); };
    (r.spiele || []).forEach(g => {
      const acc = { ich: "owner", premium: "premium", alle: "frei" }[g.art]; da[g.id] = 1; let p = PG.find(x => x.id === g.id);
      if (!p) { if (!g.image) return; PG.push(p = Object.assign({}, g, { url: "#/play/" + g.id })); }
      setz(p, acc); if (g.art === "alle" && g.seit) p.added = g.seit;
    });
    PG.forEach(p => { if (/^(owner|premium|frei)$/.test(p.access || "") && !da[p.id] && !(window.MOKI_LAUNCH || {})[p.id]) setz(p, "weg"); });
    applyPrivate(true); if (location.hash.startsWith("#/play/") && !document.getElementById("player")) playerFromHash();
  }).catch(() => { meineVon = null; });
}
setTimeout(meineSpiele, 1200);
addEventListener("moki-acc", () => { try { meineSpiele(); applyPrivate(); if (location.hash.startsWith("#/play/") && !document.getElementById("player")) playerFromHash(); } catch (e) {} });
addEventListener("moki-priv", () => { applyPrivate(); if (location.hash.startsWith("#/play/")) playerFromHash(); });
// Fuer "Wer ist da?" (watch.js): zwingt WebGL-Leinwaende, ihren Inhalt zu behalten (sonst beim Lesen von aussen
// schwarz), und traegt sich selbst in jede verschachtelte Spiel-Ebene weiter (ueber den eigenen <script>-Text,
// per document.currentScript - kein Spielinhalt wird dabei irgendwohin geschickt, nur fuers Admin-Bild nutzbar).
function mokiCanvasPatch(w) {
  var SELF = (document.currentScript && document.currentScript.outerHTML) || "";
  if (!w || w.__mokiPatched) return; try { w.__mokiPatched = true; w.__MOKI_SNIP = SELF; } catch (e) { return; }
  // WICHTIG: kein Eingriff mehr in getContext/preserveDrawingBuffer (das hat bei manchen Geraeten, v.a. Safari/iPad,
  // dazu gefuehrt, dass Spiele ihren WebGL-Kontext nicht bekamen: "GLctx undefined"). Stattdessen wird die Leinwand
  // direkt nach dem Zeichnen eines Bildes gelesen (innerhalb von requestAnimationFrame ist der Inhalt noch da).
  var want = 0, wantW = 0, waiters = [];
  // Nur lesen, wenn die Leinwand wirklich gezeichnet ist. Ein Spiel hat oft mehrere rAF-Funktionen pro Bild; liegt die Lesung
  // vor der Zeichen-Funktion, ist der WebGL-Inhalt noch leer (schwarz). Dann beim naechsten Aufruf nochmal versuchen.
  var tries = 0;
  // Spiele, die ihr Bild nicht ueber requestAnimationFrame zeichnen (oder nur bei Bedarf), loesen den Wrapper nie aus:
  // dann liest ein eigener rAF-Aufruf die Leinwand (im rAF-Moment ist der WebGL-Inhalt des letzten Bildes noch da).
  function kick() {
    if (!want) return;
    var rf = (raf0 && raf0.__moki && raf0.__orig) || raf0 || w.requestAnimationFrame;
    try { rf.call(w, function () { if (want) { want = 0; try { grab(); } catch (e) {} } if (want) kick(); }); } catch (e) {}
  }
  function grab() {
    var out = mokiFromCanvas(wantW);
    if (!out && waiters.length && ++tries < 40) { want = 1; return; }
    tries = 0; var ws = waiters; waiters = []; ws.forEach(function (r) { r(out); });
  }
  var raf0 = w.requestAnimationFrame;
  try {
    if (raf0 && !raf0.__moki) {
      var rafW = function (cb) { return raf0.call(w, function (t) { try { return cb(t); } finally { if (want) { want = 0; try { grab(); } catch (e) {} } } }); };
      rafW.__moki = true; rafW.__orig = raf0; w.requestAnimationFrame = rafW;
    }
  } catch (e) {}
  // Manche Spiele (z.B. Flash ueber Ruffle) zeichnen in einer Leinwand IM Shadow-DOM - die findet querySelector nicht.
  // Die Shadow-Wurzeln werden nur alle 2 s neu gesucht (querySelectorAll("*") ist auf grossen Seiten teuer).
  var shRoots = [], shAt = 0;
  function allCanvases() {
    var acc = [].slice.call(w.document.querySelectorAll("canvas")), now = Date.now();
    if (now - shAt > 2000) {
      shAt = now; shRoots = [];
      (function scan(root, depth) {
        if (depth > 4) return;
        [].forEach.call(root.querySelectorAll("*"), function (e) { if (e.shadowRoot) { shRoots.push(e.shadowRoot); scan(e.shadowRoot, depth + 1); } });
      })(w.document, 0);
    }
    shRoots.forEach(function (r) { try { [].push.apply(acc, r.querySelectorAll("canvas")); } catch (e) {} });
    return acc;
  }
  function mokiFromCanvas(maxW) {
    maxW = maxW > 320 ? Math.min(maxW, 1280) : 320; var big = maxW > 320, lim = big ? 90000 : 45000;
    try {
      var all = allCanvases().filter(function (c) { return c.width > 2 && c.height > 2; });
      if (!all.length) return null;
      all.sort(function (a, b) { return b.width * b.height - a.width * a.height; });   // die groesste Leinwand ist meist das eigentliche Spiel
      var cv = all[0], k = Math.min(1, maxW / cv.width);   // immer klein verkleinern (max. 320 Pixel breit), sonst wird das Bild zu gross fuer die Datenbank
      var out = w.document.createElement("canvas"); out.width = Math.max(2, Math.round(cv.width * k)); out.height = Math.max(2, Math.round(cv.height * k));
      var ctx = out.getContext("2d"); ctx.drawImage(cv, 0, 0, out.width, out.height);
      if (blank(out)) return null;   // leere/einfarbige Leinwand (z.B. noch nicht gezeichnet) - lieber andere Methode versuchen
      var url = "", q = big ? [.7, .55, .42, .3, .2] : [.5, .38, .28, .2];
      for (var i = 0; i < q.length; i++) { url = out.toDataURL("image/jpeg", q[i]); if (url.length < lim) break; }
      return url.length < lim * 1.3 ? url : null;
    } catch (e) { return null; }
  }
  var bcv = null;
  function blank(cv) {   // grob pruefen, ob die Leinwand faktisch leer ist (nur eine Farbe). Nur ein winziges Abbild lesen (billig), nicht die ganze Flaeche.
    try {
      if (!bcv) { bcv = w.document.createElement("canvas"); bcv.width = 16; bcv.height = 10; }
      var x = bcv.getContext("2d", { willReadFrequently: true }); x.clearRect(0, 0, 16, 10); x.drawImage(cv, 0, 0, 16, 10);
      var d = x.getImageData(0, 0, 16, 10).data, f0 = d[0], f1 = d[1], f2 = d[2], mx = 0;
      for (var i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - f0) > 3 || Math.abs(d[i + 1] - f1) > 3 || Math.abs(d[i + 2] - f2) > 3) return false; }
      return true;
    } catch (e) { return false; }
  }
  function mokiLoadH2C() {   // manche Spiele sind nicht Canvas, sondern normales HTML/CSS (z.B. Flappy Bird) -
    if (w.__mokiH2C) return w.__mokiH2C;                                // dafuer html2canvas direkt in dieser Ebene laden
    return w.__mokiH2C = new Promise(function (res) {
      try {
        if (w.html2canvas) return res(w.html2canvas);
        var s = w.document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
        s.onload = function () { res(w.html2canvas); }; s.onerror = function () { w.__mokiH2C = null; res(null); };
        w.document.head.appendChild(s);
        setTimeout(function () { if (!w.html2canvas) { w.__mokiH2C = null; res(null); } }, 6000);   // haengt das Laden, spaeter nochmal versuchen
      } catch (e) { res(null); }
    });
  }
  try {
    w.__mokiSnap = function (maxW) {
      return new Promise(function (res) {
        if (!allCanvases().length) return res(null);          // kein Canvas-Spiel: gleich die andere Methode
        wantW = maxW; want = 1; waiters.push(res); kick();
        setTimeout(function () { var i = waiters.indexOf(res); if (i >= 0) { waiters.splice(i, 1); if (!waiters.length) { want = 0; tries = 0; } res(null); } }, 900);
      }).then(function (byCanvas) {
      if (byCanvas) return byCanvas;
      // Es gibt eine echte Spiel-Leinwand, sie liess sich nur gerade nicht lesen: nichts senden (html2canvas bildet WebGL nur als Schwarzbild ab)
      try { if (allCanvases().some(function (c) { return c.width >= 200 && c.height >= 150; })) return null; } catch (e) {}
      return mokiLoadH2C().then(function (h2c) {
        if (!h2c) return null;
        try {
          return h2c(w.document.body, { logging: false, backgroundColor: "#111", scale: Math.max(.08, (maxW > 420 ? Math.min(maxW, 1280) : 420) / w.innerWidth), x: w.scrollX, y: w.scrollY, width: w.innerWidth, height: w.innerHeight, windowWidth: w.innerWidth, windowHeight: w.innerHeight, useCORS: true, ignoreElements: function (el) { return el.tagName === "IFRAME"; } })
            .then(function (cv) { try { return blank(cv) ? null : cv.toDataURL("image/jpeg", .5); } catch (e) { return null; } });   // einfarbiges Bild (z.B. Spiel-Menue, das html2canvas nicht abbilden kann) lieber gar nicht senden
        } catch (e) { return null; }
      }).catch(function () { return null; });
      });
    };
  } catch (e) {}
  try {
    var ifp = w.HTMLIFrameElement.prototype, d = Object.getOwnPropertyDescriptor(ifp, "srcdoc");
    if (d && d.set && !d.set.__mokiWrapped) {
      var set0 = d.set, wrapped = function (html) {
        try { html = String(html).replace(/<head[^>]*>/i, m => m + w.__MOKI_SNIP); } catch (e) {}
        return set0.call(this, html);
      };
      wrapped.__mokiWrapped = true;
      Object.defineProperty(ifp, "srcdoc", Object.assign({}, d, { set: wrapped }));
    }
  } catch (e) {}
}
const MOKI_SNIP = "<script>(" + mokiCanvasPatch.toString() + ")(window);<\/script>";
// Premium-Spiele (und Fruehzugriff vor dem Freigabetag) stecken nicht in der Seite: der Server gibt sie nur an Konten mit Premium heraus.
function serverGame(id) { const p = (window.MOKI_PRIVATE_GAMES || []).find(x => x.id === id); return !!p && (/^(owner|premium|frei|weg)$/.test(p.access || "") || (!!p.early && !(window.MOKI_LAUNCH || {})[id])); }
function fetchLocked(id) {
  if (openPlayer._pl === id) return; openPlayer._pl = id;
  const A = window.MOKI_ACC, done = m => { openPlayer._pl = ""; if (m) { if (location.hash === "#/play/" + id) history.replaceState(null, "", location.pathname + location.search); try { mtoast(m); } catch (e) {} } };
  if (!A) { openPlayer._pl = ""; return; }
  try { mtoast("Spiel wird geladen ..."); } catch (e) {}
  A.callAnon("moki_launch", { p_token: A.token || null, p_id: id }).then(r => {
    if (r && r.ok && r.html) { done(); if (location.hash.toLowerCase() === "#/play/" + id) openPlayer(id, r.html); return; }
    done(r && r.err === "prem" ? "Dieses Spiel gibt es nur mit Moki Premium." : r && r.err === "session" ? "Bitte melde dich neu an." : r && r.err === "ban" ? "Dein Konto ist gesperrt." : "Das Spiel konnte nicht geladen werden.");
    if (r && r.err === "prem") { try { A.refresh(); } catch (e) {} if (window.MOKI_PREMIUM) MOKI_PREMIUM.open(); }
  }).catch(() => done("Keine Verbindung. Versuch es nochmal."));
}
function openPlayer(id, given) {
  if (window.MOKI_BANNED) return;   // gesperrtes Konto: nichts starten
  if ((window.MOKI_PRIVATE_GAMES || []).some(p => p.id === id) && !privateOk(id)) return;   // gesperrt (bleibt gesperrt, bis ein Admin angemeldet ist)
  if (!given && serverGame(id)) return fetchLocked(id);
  let html = given || (window.MOKI_LAUNCH || {})[id], gm = null;
  if (html) {   // Spielname ganz links in der Leiste neben "Back to Moki"
    gm = games.find(g => g.id === id) || (window.MOKI_XMAS_GAMES || []).find(g => g.id === id) || (window.MOKI_PRIVATE_GAMES || []).find(g => g.id === id);
    if (gm && html.includes('<div id="bar">')) {
      html = html.replace('<div id="bar">', () => '<div id="bar"><span id="moki-gt">' + esc(gm.title) + '</span>')
        .replace("</head>", () => "<style>#bar{justify-content:space-between!important;align-items:center!important;gap:12px}#moki-gt{color:#fff;font:800 15px 'Segoe UI',system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;opacity:.92}#moki-back{flex:none}html,body{overflow:hidden!important;overscroll-behavior:none}body{position:fixed!important;top:0!important;left:0!important;right:0!important;bottom:0!important;height:auto!important}#bar{position:relative;z-index:5;flex:0 0 auto!important;min-height:36px}" + (window.MOKI_XMAS_BARCSS || "") + "</style><script>(function(){var z=function(){try{scrollTo(0,0);var e=document.scrollingElement;if(e){e.scrollTop=0;e.scrollLeft=0}}catch(x){}};addEventListener(\"scroll\",z,true);addEventListener(\"resize\",z);if(window.visualViewport)visualViewport.addEventListener(\"scroll\",z);addEventListener(\"load\",z);setInterval(z,1500)})()<\/script></head>");
    }
    html = html.replace(/<head[^>]*>/i, m => m + MOKI_SNIP);
    try { if (window.MOKI_PREMIUM && MOKI_PREMIUM.active()) html = MOKI_PREMIUM.bar(html); } catch (e) {}
    try { if (window.MOKI_BAR && gm) html = MOKI_BAR(html, gm); } catch (e) {}   // neues Design: eigene Leiste im Spiel
  }
  if (!html && (window.MOKI_LAUNCH_URL || {})[id] && openPlayer._busy === id) return;   // laedt schon: Adresse nicht anfassen
  if (!html && (window.MOKI_LAUNCH_URL || {})[id]) {   // grosses Spiel: erst beim Start als Datei laden (bleibt danach im Browser-Cache)
    openPlayer._busy = id;
    try { mtoast("Spiel wird geladen ..."); } catch (e) {}
    fetch(MOKI_LAUNCH_URL[id]).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { window.MOKI_LAUNCH[id] = t; if (openPlayer._busy === id) openPlayer._busy = 0; if (location.hash.toLowerCase().replace(/\/$/, "") === "#/play/" + id) openPlayer(id); }).catch(() => { openPlayer._busy = 0; if (location.hash.toLowerCase().replace(/\/$/, "") === "#/play/" + id) history.replaceState(null, "", location.pathname + location.search); try { mtoast("Laden fehlgeschlagen, bitte nochmal versuchen"); } catch (e) {} });
    return;
  }
  if (!html) { if (location.hash.startsWith("#/play/")) history.replaceState(null, "", location.pathname + location.search); return; }
  closePlayer(true);
  const el = document.createElement("div"); el.id = "player"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Spiel");
  el.innerHTML = `<iframe title="Spiel" allow="autoplay *; fullscreen *; gamepad *; pointer-lock *; clipboard-write *"></iframe>`;
  el.querySelector("iframe").srcdoc = html;
  document.body.appendChild(el);
  document.documentElement.classList.add("player-open");
  // Tastatur: der Fokus soll im Spiel liegen (auch im verschachtelten Launcher-Frame), sonst kommen Tasten dort nie an
  (function () {
    let n = 0; const focusDeep = () => { mokiGameFocus(el.querySelector("iframe")); };
    const t = setInterval(() => { if (!el.isConnected || ++n > 40) return clearInterval(t); const a = document.activeElement; if (!a || a === document.body || a === el.querySelector("iframe")) focusDeep(); }, 500);
    el.addEventListener("pointerdown", () => { clearInterval(t); setTimeout(focusDeep, 0); }, true);
  })();
  if (gm && gm.splash) {   // beim direkten Aufruf per Link sind die Skripte evtl. noch nicht ganz geladen: kurz warten
    let tries = 0; const t = setInterval(() => { if (!el.isConnected || ++tries > 60) return clearInterval(t); if (window.MOKI_SPLASH) { clearInterval(t); moniSplash(el, gm.splash); } }, 50);
  }
}
// Moki-Original: Logo-Animation vor dem Spiel (wie bei den Spielen aus dem Moki Studio), das Spiel laedt dahinter schon
function moniSplash(el, o) {
  const sp = document.createElement("div"); sp.className = "splash orig";
  sp.setAttribute("aria-label", o.tag + (o.by ? ", " + o.by : ""));
  sp.innerHTML = `<canvas class="fxc" aria-hidden="true"></canvas><div class="flash go" aria-hidden="true"></div>
    <section class="st boom on"><i class="wave w1"></i><i class="wave w2"></i><i class="wave w3"></i>
    <div class="biglogo">${MOKI_SPLASH.LOGO("osl" + Date.now().toString(36))}</div><p class="btag otag">${esc(o.tag)}</p>${o.by ? `<p class="btag by">${esc(o.by)}</p>` : ""}</section>`;
  el.appendChild(sp);
  let done = false;
  const finish = () => { if (done) return; done = true; sp.classList.add("out"); setTimeout(() => { sp.remove(); const f = el.querySelector("iframe"); if (f) f.focus(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 50 : 900); };
  sp.addEventListener("click", finish);
  MOKI_SPLASH.burst(sp.querySelector(".fxc"), () => done || !el.isConnected);
  setTimeout(finish, matchMedia("(prefers-reduced-motion: reduce)").matches ? 1400 : 3900);
}
// Tastatur ins Spiel lenken. Hat das Spiel den Fokus schon, passiert nichts: jedes unnoetige Umschalten sieht fuer das Spiel
// wie "Fenster verlassen" aus, und Spiele wie Subway Surfers gehen dann sofort in Pause.
function mokiGameFocus(fr) {
  try {
    const l = fr.contentWindow, a = l.document.activeElement, f = l.document.querySelector("iframe#game, iframe#f, iframe"), g = f && f.contentWindow;
    if (!g) { if (!l.document.hasFocus()) l.focus(); return; }                    // Spiel laeuft direkt in der Huelle
    if (l.document.hasFocus() && a && a !== l.document.body && a !== f) return;    // jemand bedient gerade die Leiste
    let on = false; try { on = g.document.hasFocus(); } catch (e) { on = l.document.hasFocus() && a === f; }
    if (!on) g.focus();
  } catch (e) {}
}
function closePlayer(silent) {
  const el = document.getElementById("player");
  if (el) el.remove();
  document.documentElement.classList.remove("player-open");
  if (!silent && location.hash.startsWith("#/play/")) history.replaceState(null, "", location.pathname + location.search);
}
function playerFromHash() {
  const m = /^#\/play\/([a-z0-9-]{1,60})\/?$/i.exec(location.hash);
  if (m) openPlayer(m[1].toLowerCase()); else closePlayer(true);
}
addEventListener("hashchange", playerFromHash);
addEventListener("message", e => { if (e.data === "moki-close") closePlayer(); });
addEventListener("keydown", e => { if (e.key === "Escape" && document.getElementById("player")) closePlayer(); });
playerFromHash();

// Seitenleiste: nur am Computer (Maus) scrollt das Mausrad die Leiste fuer sich. Auf Touch-Geraeten scrollt die ganze Seite ganz normal.
(function () {
  const side = document.getElementById("side"); if (!side) return;
  const mouse = () => matchMedia("(min-width:901px) and (hover:hover) and (pointer:fine)").matches;
  side.addEventListener("wheel", e => { if (!mouse() || e.ctrlKey) return; const max = side.scrollHeight - side.clientHeight; if (max <= 0) return; e.preventDefault(); side.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : 1); }, { passive: false });
})();

// Private Spiele, die schon veroeffentlicht sind, gleich beim Start in die Liste
try { applyPrivate(); } catch (e) {}

// Suche: Kopfzeile bekommt "searching", solange das Suchfeld Fokus hat
(function () {
  const q = document.getElementById("q"), hd = document.querySelector("header"); if (!q || !hd) return;
  q.addEventListener("focus", () => hd.classList.add("searching"));
  q.addEventListener("blur", () => hd.classList.remove("searching"));
  q.addEventListener("keydown", e => { if (e.key === "Escape") q.blur(); });
})();

// Hoehe der Kopfzeile merken, damit die Kategorie-Leiste auf dem Handy direkt darunter klebt
(function () {
  const hd = document.querySelector("header"); if (!hd) return;
  const set = () => document.documentElement.style.setProperty("--hh", hd.offsetHeight + "px");
  set(); addEventListener("resize", set); if (window.ResizeObserver) new ResizeObserver(set).observe(hd);
})();
