// Fruehzugriff-Hinweis: Premium-Mitglieder bekommen ein Fenster, das zeigt, welche neuen Spiele sie frueher spielen duerfen.
// Erscheint einmal pro neuem Spiele-Satz (Merker in localStorage), erst wenn kein anderes Fenster oder keine Einleitung offen ist.
(function () {
  "use strict";
  const KEY = "moki-early-seen", esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const jget = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } };
  const jset = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  let el = null, wait = 0;
  const list = () => (window.MOKI_PRIVATE_GAMES || []).filter(g => g.early && !(typeof releasedPrivate === "function" && releasedPrivate(g)));
  const css = `#epo{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(5,8,14,.78);backdrop-filter:blur(6px);animation:epoin .25s ease}
@keyframes epoin{from{opacity:0}to{opacity:1}}
#epo .ep-s{width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:22px;background:linear-gradient(160deg,#1c2433,#0f1420);border:1px solid #ffd23f55;box-shadow:0 24px 80px #000a,0 0 0 1px #00e5a822;padding:22px 20px 20px;color:#fff;font-family:"Inter","Segoe UI",system-ui,sans-serif}
#epo .ep-c{display:inline-flex;align-items:center;gap:7px;font:800 12px inherit;letter-spacing:.08em;text-transform:uppercase;color:#04201a;background:linear-gradient(90deg,#00e5a8,#ffd23f);padding:5px 11px;border-radius:999px}
#epo h2{margin:12px 0 6px;font-size:24px;line-height:1.15}
#epo p{margin:0 0 14px;color:#c9d3e6;font-size:14.5px;line-height:1.45}
#epo .ep-g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 16px}
#epo .ep-t{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:#fff;font-weight:700;font-size:12.5px;text-align:center}
#epo .ep-t i{display:block;aspect-ratio:1;border-radius:14px;background-size:cover;background-position:center;border:1px solid #ffffff22;transition:transform .15s}
#epo .ep-t:hover i{transform:scale(1.05)}
#epo .ep-b{width:100%;padding:13px;border:0;border-radius:14px;font:800 15px inherit;cursor:pointer;color:#04201a;background:linear-gradient(90deg,#00e5a8,#ffd23f)}
@media(max-width:420px){#epo .ep-g{grid-template-columns:repeat(2,1fr)}}`;
  function busy() { return !!document.querySelector("#mi, #lupd, #moki-terms, #intro.on, .modal, #ann, .ann-ov, #pi, #nkw, #player, #moki-premium-intro, .pm-ov"); }
  function show(gs) {
    if (el) return;
    if (busy()) { if (++wait < 60) setTimeout(() => check(), 4000); return; }
    if (!document.getElementById("epo-css")) { const st = document.createElement("style"); st.id = "epo-css"; st.textContent = css; document.head.appendChild(st); }
    el = document.createElement("div"); el.id = "epo"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Frühzugriff für Premium");
    const days = gs[0] && gs[0].release ? gs[0].release.split("-").reverse().slice(0, 2).join(".") + "." : "";
    el.innerHTML = `<div class="ep-s"><span class="ep-c">Premium-Frühzugriff</span><h2>${gs.length} neue Spiele nur für dich</h2><p>Als Premium-Mitglied spielst du diese Spiele einen Tag früher als alle anderen${days ? ". Ab dem " + esc(days) + " gibt es sie für jeden" : ""}. Tippe auf ein Spiel, um es gleich zu öffnen.</p>
      <div class="ep-g">${gs.map(g => `<a class="ep-t" href="#/play/${esc(g.id)}" data-ep="${esc(g.id)}"><i style="background-image:url('${String(g.image || "").replace(/'/g, "%27")}')"></i>${esc(g.title)}</a>`).join("")}</div>
      <button type="button" class="ep-b" data-ep-close>Okay, los geht's</button></div>`;
    document.body.appendChild(el);
    const seen = jget(); gs.forEach(g => { if (!seen.includes(g.id)) seen.push(g.id); }); jset(seen);
    const close = () => { if (el) { el.remove(); el = null; } };
    el.addEventListener("click", e => { if (e.target === el || e.target.closest("[data-ep-close]") || e.target.closest("[data-ep]")) close(); });
  }
  function check() {
    try {
      const A = window.MOKI_ACC; if (!A || !A.name || !(A.prem || A.admin) || el) return;
      const seen = jget(), gs = list().filter(g => !seen.includes(g.id)); if (!gs.length) return;
      if (/^#\/(spiel|geschenk|play)\//.test(location.hash)) return;
      show(list().filter(g => games_ok(g)));
    } catch (e) {}
  }
  function games_ok(g) { return !window.MOKI_PRIVATE_GAMES || true; }
  addEventListener("moki-acc", () => setTimeout(check, 2500));
  addEventListener("moki-priv", () => setTimeout(check, 2500));
  setTimeout(check, 6000);
  window.MOKI_EARLY_POPUP = () => { try { jset([]); wait = 0; check(); } catch (e) {} };
})();
