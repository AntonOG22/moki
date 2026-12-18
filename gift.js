// Wichtelgeschenk: Der Poster-QR-Code fuehrt auf moki?geschenk=CODE. Wer den Code mit einem Moki-Konto einloest (einmalig!), bekommt
// dauerhaft Moki Premium und den animierten Wichtel-Rahmen, den es sonst nirgends gibt. Die Pruefung laeuft auf dem Server (moki_gift_claim).
// Testen: MOKI_GIFT.demo("ok" | "used" | "code" | "login") zeigt das jeweilige Fenster ohne Server.
(function () {
  "use strict";
  const A = window.MOKI_ACC, S = () => window.MOKI_SOCIAL, KEY = "moki-gift-code";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  const put = v => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} };
  let ov = null, busy = false;
  try {
    const m = /[?&]geschenk=([\w-]{6,64})/.exec(location.search);
    if (m) { put(m[1]); const u = new URL(location.href); u.searchParams.delete("geschenk"); history.replaceState(null, "", u.pathname + (u.search || "") + u.hash); }
  } catch (e) {}
  const css = `#wgf{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:16px;background:rgba(5,8,18,.82);backdrop-filter:blur(6px);animation:wgin .3s ease}
@keyframes wgin{from{opacity:0}to{opacity:1}}
#wgf .wg-s{position:relative;width:min(460px,100%);max-height:94vh;overflow:auto;border-radius:26px;padding:34px 26px 26px;text-align:center;color:#fff;background:radial-gradient(520px 260px at 50% -10%,#ffd23f33,transparent 70%),linear-gradient(165deg,#16224d,#0a1030);border:1px solid #ffd23f77;box-shadow:0 26px 90px #000b,0 0 80px #ffd23f22}
#wgf .wg-sn{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:26px}
#wgf .wg-sn i{position:absolute;top:-10px;width:6px;height:6px;border-radius:50%;background:#fff;opacity:.8;animation:wgf 7s linear infinite}
@keyframes wgf{to{transform:translateY(520px) translateX(24px);opacity:0}}
#wgf .wg-t{position:relative;margin:0 0 6px;font-weight:900;font-size:28px;line-height:1.15;background:linear-gradient(90deg,#ffd23f,#fff3b0,#00e5a8);-webkit-background-clip:text;background-clip:text;color:transparent}
#wgf .wg-p{position:relative;margin:8px 0 0;font-size:15px;line-height:1.5;color:#cfe0ff}
#wgf .wg-av{position:relative;display:flex;justify-content:center;margin:22px 0 14px}
#wgf .wg-li{position:relative;list-style:none;margin:16px auto 4px;padding:0;max-width:330px;text-align:left;display:grid;gap:8px;font-size:14.5px;font-weight:700}
#wgf .wg-li li{display:flex;gap:10px;align-items:center;background:#ffffff12;border-radius:12px;padding:9px 12px}
#wgf .wg-li svg{flex:none;width:20px;height:20px;fill:none;stroke:#ffd23f;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#wgf .wg-b{position:relative;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px}
#wgf .wg-b button{font-weight:800;font-size:15px;font-family:inherit;padding:12px 20px;border-radius:14px;border:0;cursor:pointer;color:#fff;background:#ffffff1c}
#wgf .wg-b button.go{color:#2a1c00;background:linear-gradient(90deg,#ffd23f,#ffe98a)}
#wgf .wg-gift{position:relative;width:96px;height:96px;margin:0 auto 6px}
@media (prefers-reduced-motion:reduce){#wgf *{animation:none!important}}`;
  const GIFT = '<svg class="wg-gift" viewBox="0 0 96 96"><rect x="14" y="40" width="68" height="46" rx="6" fill="#d7263d"/><rect x="8" y="30" width="80" height="16" rx="5" fill="#ef3b52"/><rect x="42" y="30" width="12" height="56" fill="#ffd23f"/><path d="M48 30C30 8 12 18 26 30zM48 30C66 8 84 18 70 30z" fill="#ffd23f"/><circle cx="48" cy="30" r="6" fill="#e0b020"/></svg>';
  const CHK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function close() { if (ov) { ov.remove(); ov = null; } }
  function show(html) {
    close(); if (!document.getElementById("wgf-css")) { const s = document.createElement("style"); s.id = "wgf-css"; s.textContent = css; document.head.appendChild(s); }
    ov = document.createElement("div"); ov.id = "wgf";
    const sn = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 9) % 100}%;animation-delay:${-(i * 0.7) % 7}s;animation-duration:${5 + i % 4}s"></i>`).join("");
    ov.innerHTML = `<div class="wg-s" role="dialog" aria-modal="true"><div class="wg-sn">${sn}</div>${html}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-w]"); if (!a) return; const k = a.dataset.w; close();
      if (k === "in") A.auth("in"); else if (k === "up") A.auth("up"); else if (k === "equip") { if (S()) S().edit({ frame: "wichtel" }); } });
  }
  const avatarHtml = () => { try { return S().avatar({ name: A.name || "Du", frame: "wichtel" }, 112); } catch (e) { return ""; } };
  const login = () => show(`${GIFT}<h2 class="wg-t">Ein Wichtelgeschenk für dich</h2><p class="wg-p">Du hast den Geschenk-Code gescannt. Das Geschenk ist ein Moki-Premium-Konto und ein Rahmen, den es nur einmal gibt. Dafür brauchst du ein Moki-Konto.</p><div class="wg-b"><button class="go" data-w="up">Konto erstellen</button><button data-w="in">Anmelden</button></div>`);
  const ok = () => show(`<h2 class="wg-t">Frohe Weihnachten!</h2><p class="wg-p">Das Wichtelgeschenk gehört jetzt dir.</p><div class="wg-av">${avatarHtml()}</div><ul class="wg-li"><li>${CHK}Moki Premium für immer</li><li>${CHK}Dein Wichtel-Rahmen, nur für dich</li></ul><div class="wg-b"><button class="go" data-w="equip">Rahmen ansehen</button><button data-w="x">Fertig</button></div>`);
  const used = () => show(`${GIFT}<h2 class="wg-t">Schon eingelöst</h2><p class="wg-p">Dieses Wichtelgeschenk hat schon jemand bekommen. Es gibt es nur ein einziges Mal.</p><div class="wg-b"><button class="go" data-w="x">Schließen</button></div>`);
  const bad = () => show(`${GIFT}<h2 class="wg-t">Code ungültig</h2><p class="wg-p">Mit diesem Code geht das Geschenk nicht. Prüfe, ob du den ganzen QR-Code gescannt hast.</p><div class="wg-b"><button class="go" data-w="x">Schließen</button></div>`);
  async function run() {
    const code = get(); if (!code || busy) return;
    if (!A || !A.name) { if (!ov) login(); return; }
    busy = true;
    let r; try { r = await A.call("moki_gift_claim", { p_code: code }); } catch (e) { r = null; }
    busy = false;
    if (!r) return;   // Netzwerkfehler: Code bleibt gemerkt, naechster Versuch beim naechsten Besuch
    if (r.ok) { put(""); try { await A.refresh(); } catch (e) {} ok(); }
    else if (r.err === "used") { put(""); used(); }
    else if (r.err === "code") { put(""); bad(); }
  }
  addEventListener("moki-acc", () => { if (get()) setTimeout(run, 700); });
  window.MOKI_GIFT = { run, demo: k => ({ ok, used, code: bad, login }[k] || ok)() };
  const boot = () => { if (get()) setTimeout(run, 1800); };
  if (document.readyState === "complete") boot(); else addEventListener("load", boot);
})();
