// Adressen: eine Stelle, die immer weiss (und anzeigt), wo man gerade ist.
//   Seiten: /bestenliste /shop /premium /favoriten /kreationen /fahren ...   Spiele: /spiel/<id>   Kreationen: /kreation/<slug>   App: /app
// Der uebrige Code denkt weiter in "#/play/<id>" und fragt MOKI_LOC.hash (build.py ersetzt location.hash dadurch). Alte Links mit # gehen weiter und werden umgeschrieben.
// Lokal geoeffnete Datei (file://): dort gibt es keine Pfade, die Seiten stehen dann hinter dem #.
window.MOKI_LOC = (function () {
  "use strict";
  const web = /^https?:$/.test(location.protocol), N = { Alle: "", __fav: "favoriten", __board: "bestenliste", __cre: "kreationen", __prem: "premium", __shop: "shop", __mod: "moderation" };
  const slug = c => N[c] != null ? N[c] : String(c).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const all = () => (window.MOKI_GAMES || []).concat(window.MOKI_PRIVATE_GAMES || [], window.MOKI_XMAS_GAMES || []);
  const catOf = s => Object.keys(N).concat(all().map(g => g.category).filter(Boolean)).find(c => slug(c) === s.toLowerCase());
  const isGame = id => all().some(g => g.id === id.toLowerCase());
  const pageCat = h => { const m = /^#\/([a-z0-9-]*)\/?$/i.exec(h); return m && !/^app$/i.test(m[1]) ? catOf(m[1]) : undefined; };   // "#/bestenliste" -> "__board"
  // Pfad -> "#/..."-Form
  function toHash(p) {
    p = String(p || "").replace(/[?#].*$/, ""); let m;
    if ((m = /^\/spiel\/([a-z0-9.-]{1,80})\/?$/i.exec(p))) return isGame(m[1]) ? "#/play/" + m[1].toLowerCase() : "#/spiel/" + m[1];
    if ((m = /^\/kreation\/([a-z0-9-]{1,80})\/?$/i.exec(p))) return "#/spiel/" + m[1];
    if (/^\/(app|mokihandyapp)\/?$/i.test(p)) return "#/app";
    if ((m = /^\/([a-z0-9-]+)\/?$/i.exec(p)) && catOf(m[1])) return "#/" + m[1].toLowerCase();
    return "";
  }
  // "#/..."-Form -> Adresse
  function addr(h) {
    const c = pageCat(h); if (!web) return location.pathname + location.search + (c === "Alle" ? "" : h);
    if (c !== undefined) return "/" + slug(c); let m;
    if ((m = /^#\/play\/([a-z0-9.-]+)\/?$/i.exec(h)) && isGame(m[1])) return "/spiel/" + m[1].toLowerCase();
    if ((m = /^#\/spiel\/([a-z0-9-]+)\/?$/i.exec(h))) return "/kreation/" + m[1];
    if (/^#\/app\/?$/i.test(h)) return "/app";
    return "/" + h;
  }
  const raw = () => location.hash.length > 1 ? location.hash : web ? toHash(location.pathname) : "";
  const cur = () => { const h = raw(); return h === "#/" || pageCat(h) !== undefined ? "" : h; };   // offenes Spiel usw., auf einer Seite leer
  const cat = () => { try { return category; } catch (e) { return "Alle"; } };
  const here = c => addr("#/" + slug(c));
  const at = () => web ? (/^\/(index)?$|\.html?$/i.test(location.pathname) ? "/" : location.pathname.replace(/\/$/, "")) + location.hash : location.pathname + location.search + location.hash;
  const put = (u, push) => { if (at() !== u) try { history[push ? "pushState" : "replaceState"](null, "", u); } catch (e) {} };
  const fire = () => setTimeout(() => dispatchEvent(new Event("hashchange")), 0);
  let ready = false, L;
  function show(c) { if (c === undefined || c === cat()) return; category = c; dispatchEvent(new Event("moki-page")); home(); scrollTo(0, 0); }
  function sync() { if (cur()) return; const h = raw(); show(h && h !== "#/" ? pageCat(h) : web && at() !== "/" ? undefined : "Alle"); }   // Seite an die Adresse anpassen
  function tidy() { const h = location.hash; if (h === "#/") return put(here(cat())); const c = pageCat(h); if (c !== undefined) { put(addr(h)); return show(c); } if (web && /^#\/(play|spiel|app)(\/|$)/i.test(h)) { const u = addr(h); if (u !== "/" + h) put(u); } }   // alte Form -> neue Form
  addEventListener("hashchange", () => { if (location.hash.length > 1) tidy(); else if (!web) sync(); });
  addEventListener("popstate", () => { if (web && location.hash.length < 2) { sync(); fire(); } });
  document.documentElement.classList.add("n-wait");
  document.addEventListener("DOMContentLoaded", () => { try { tidy(); sync(); } finally { ready = true; document.documentElement.classList.remove("n-wait"); } });
  return L = {
    mute: false, toHash, pageCat, cat: c => slug(c),
    get hash() { return cur(); },
    set hash(h) { if (h[0] !== "#") h = "#" + h; if (!web) { location.hash = h; return; } const c = h === "#/" ? undefined : pageCat(h); put(h === "#/" ? here(cat()) : addr(h), true); show(c); fire(); },
    clear() { put(here(cat())); },                                             // Spiel oder Fenster zu: Adresse der Seite darunter
    page(c) { if (ready && !L.mute && !cur()) put(here(c), true); },           // Seite gewechselt
    known() { return !web || !!toHash(location.pathname); }
  };
})();
