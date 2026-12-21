// Moki: Konto-Sperre. Ein gesperrtes Konto sieht auf jeder Seite nur noch den Sperr-Bildschirm (Grund, Restzeit) und kann nichts mehr spielen.
// Die Sperre kommt aus der Datenbank (moki_ban_status) und wird beim Laden und danach regelmaessig geprueft. Zusaetzlich merkt sich der Browser sie,
// damit Abmelden, Neuladen oder ein Spielelink nicht helfen. (Wer den Browser-Speicher loescht und sich nicht anmeldet, umgeht das: Sperren gelten fuers Konto.)
(function () {
  "use strict";
  const KEY = "moki-ban", A = () => window.MOKI_ACC;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const put = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {} };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Geraete-Kennung: wird an mehreren Orten abgelegt (localStorage, Cookie, IndexedDB), damit Teil-Loeschen nicht reicht ----------
  const DK = "moki-watch-device", CK = "moki_did";
  const okId = v => typeof v === "string" && /^[\w-]{10,40}$/.test(v);
  const rdLS = () => { try { const v = localStorage.getItem(DK); return okId(v) ? v : ""; } catch (e) { return ""; } };
  const rdCk = () => { try { const m = document.cookie.match(new RegExp("(?:^|; )" + CK + "=([^;]+)")); return m && okId(m[1]) ? m[1] : ""; } catch (e) { return ""; } };
  const wrLS = v => { try { localStorage.setItem(DK, v); } catch (e) {} };
  const wrCk = v => { try { document.cookie = CK + "=" + v + "; max-age=63072000; path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {} };
  const idb = () => new Promise(res => { try { const q = indexedDB.open("moki-dev", 1); q.onupgradeneeded = () => q.result.createObjectStore("k"); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
  const rdIDB = async () => { const db = await idb(); if (!db) return ""; return new Promise(res => { try { const r = db.transaction("k").objectStore("k").get("id"); r.onsuccess = () => res(okId(r.result) ? r.result : ""); r.onerror = () => res(""); } catch (e) { res(""); } }); };
  const wrIDB = async v => { const db = await idb(); if (!db) return; try { db.transaction("k", "readwrite").objectStore("k").put(v, "id"); } catch (e) {} };
  // Beim Start: gibt es schon eine Kennung (egal wo), wird sie ueberall wieder eingetragen. So bleibt dieselbe Kennung erhalten.
  let first = rdLS() || rdCk(); if (first) { wrLS(first); wrCk(first); wrIDB(first); }
  const idList = async () => { const a = [await rdIDB(), rdCk(), rdLS()].filter(Boolean); const u = [...new Set(a)]; if (u.length) { const p = u[0]; wrLS(p); wrCk(p); wrIDB(p); } return u; };
  let el = null, tick = 0, cur = null, skew = 0, booted = false, busy = false;
  const css = `html.moki-banned,html.moki-banned body{overflow:hidden!important}
#moki-ban{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:radial-gradient(900px 520px at 50% -10%,#3a0f18,#0b0d14 70%);color:#fff;font-family:"Inter","Segoe UI",system-ui,sans-serif;text-align:center}
#moki-ban .bx{width:min(520px,100%);padding:28px 22px;border-radius:22px;background:#ffffff0d;border:1px solid #ff6b6b66;box-shadow:0 24px 80px #000a}
#moki-ban svg{width:72px;height:72px;margin-bottom:6px}
#moki-ban h1{margin:6px 0 8px;font-size:28px}
#moki-ban p{margin:0 0 14px;color:#cfd6e6;font-size:15px;line-height:1.5}
#moki-ban .rs{padding:12px 14px;border-radius:14px;background:#00000040;border:1px solid #ffffff1c;margin:0 0 14px;text-align:left;font-size:15px;word-break:break-word}
#moki-ban .rs small{display:block;color:#98a0b5;font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:3px}
#moki-ban .tm{font:800 30px/1.1 "Inter","Segoe UI",system-ui,sans-serif;color:#ffd23f;letter-spacing:.02em}
#moki-ban .tl{color:#98a0b5;font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px}`;
  const SK = '<svg viewBox="0 0 64 64" fill="none" stroke="#ff6b6b" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="24"/><path d="M15 15l34 34"/></svg>';
  const fmt = ms => { let s = Math.max(0, Math.ceil(ms / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    const p = n => String(n).padStart(2, "0"); return (d ? d + (d === 1 ? " Tag " : " Tage ") : "") + (d || h ? p(h) + ":" : "") + p(m) + ":" + p(s); };
  function lock(on) {
    const root = document.documentElement; root.classList.toggle("moki-banned", on); window.MOKI_BANNED = on;
    [...document.body.children].forEach(c => { if (c.id === "moki-ban") return; if (on) { c.setAttribute("inert", ""); c.setAttribute("data-bi", "1"); } else if (c.getAttribute("data-bi")) { c.removeAttribute("inert"); c.removeAttribute("data-bi"); } });
    if (on) { try { document.querySelectorAll("#player").forEach(p => p.remove()); document.documentElement.classList.remove("player-open"); } catch (e) {} try { if (location.hash.startsWith("#/play/")) history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  }
  function render() {
    if (!cur) return;
    if (!document.getElementById("moki-ban-css")) { const st = document.createElement("style"); st.id = "moki-ban-css"; st.textContent = css; document.head.appendChild(st); }
    if (!el || !el.isConnected) {
      el = document.createElement("div"); el.id = "moki-ban"; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Dein Konto ist gesperrt");
      el.innerHTML = `<div class="bx">${SK}<h1>${cur.dv ? "Dieses Gerät ist gesperrt" : "Du bist gesperrt"}</h1><p>${cur.dv ? "Dieses Gerät darf Moki gerade nicht benutzen." : cur.n ? "Das Konto <b>" + esc(cur.n) + "</b> darf Moki gerade nicht benutzen." : "Dieses Konto darf Moki gerade nicht benutzen."} Spielen ist nicht möglich.</p>
        <div class="rs"><small>Grund</small>${esc(cur.r || "Kein Grund angegeben")}</div>
        <div class="tl">${cur.u == null ? "Dauer" : "Noch gesperrt"}</div><div class="tm" id="mb-t">${cur.u == null ? "Dauerhaft" : ""}</div></div>`;
      document.body.appendChild(el);
    }
    lock(true); clearInterval(tick);
    const t = () => { if (!cur) return; const e = document.getElementById("mb-t"); if (cur.u == null) return; const left = cur.u - (Date.now() + skew); if (left <= 0) { clearInterval(tick); if (e) e.textContent = "00:00"; check(false); } else if (e) e.textContent = fmt(left); };
    t(); tick = setInterval(t, 1000);
  }
  function clear() { cur = null; put(null); clearInterval(tick); if (el) { el.remove(); el = null; } lock(false); }
  const rpc = (fn, body) => fetch((window.MOKI_CFG || {}).sbUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: { "Content-Type": "application/json", apikey: (window.MOKI_CFG || {}).sbKey, Authorization: "Bearer " + (window.MOKI_CFG || {}).sbKey }, body: JSON.stringify(body) }).then(r => r.ok ? r.json() : null);
  async function check(boot) {
    if (busy) return; busy = true;
    try {
      const a = A(), token = (a && a.token) || (cur && cur.t) || "";
      let w = null, dv = null;
      if (token) { try { w = await rpc("moki_ban_status", { p_token: token, p_boot: !!boot }); } catch (e) {} }
      try { dv = await rpc("moki_dev_status", { p_devs: await idList(), p_token: token, p_type: window.MOKI_DTYPE || "", p_who: (a && a.name) || "", p_boot: !!boot }); } catch (e) {}
      const b = w && w.ban ? w : dv && dv.ban ? dv : null;
      if (b) { if (b.now) skew = b.now - Date.now(); cur = { t: token, n: (a && a.name) || (cur && cur.n) || "", r: b.reason || "", u: b.until == null ? null : +b.until, dv: b === dv }; put(cur); render(); }
      else if ((!token || (w && (w.ok || w.err === "session"))) && dv && dv.ok) clear();
      else if (!token && !dv && cur && cur.u != null && cur.u <= Date.now() + skew) clear();
    } catch (e) {} finally { busy = false; }
  }
  cur = get();
  if (cur && (cur.u == null || cur.u > Date.now())) { const go = () => render(); if (document.body) go(); else addEventListener("DOMContentLoaded", go); } else if (cur) { cur = null; put(null); }
  const start = () => { if (booted) return; booted = true; check(true); };
  setTimeout(start, 300); addEventListener("moki-acc", () => { if (!booted) start(); else if (A() && A().token) check(false); });
  setInterval(() => { if (!document.hidden) check(false); }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(false); });
  new MutationObserver(() => { if (cur && (!el || !el.isConnected)) render(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.MOKI_BAN = { check: () => check(false) };
})();
