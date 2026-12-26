// Gate-Dienst: Admin-Bereich (Codes erstellen) + Code-Eingabe für die Spiele-Proxys.
// Keine Abhängigkeiten, Node 18+.
//
// Umgebungsvariablen:
//   ADMIN_PASSWORD      Passwort für den Admin-Bereich
//   SESSION_SECRET      gemeinsames Geheimnis mit den Proxys (signiert Zugangs-Tokens)
//   SUPABASE_URL        z. B. https://xxxx.supabase.co
//   SUPABASE_KEY        anon/publishable Key (Zugriff nur über die gate_* Funktionen)
//   DB_SECRET           Admin-Geheimnis der gate_* Datenbankfunktionen
//   POKI_URL, CRAZY_URL Adressen der beiden Proxys
//   MOKI_URL            (optional) Adresse von Moki, für die Links in der Moki-Verwaltung
const http = require("http");
const crypto = require("crypto");

// Laeuft das Panel als Cloudflare Worker (worker.mjs)? Dort gibt es keinen dauerhaft laufenden Prozess: keine Zeitgeber, keine Live-Bilder.
const CF = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
const every = (f, ms) => (CF ? { unref() {} } : setInterval(f, ms));
const PORT = process.env.PORT || 8090;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_KEY || "";
const DB_SECRET = process.env.DB_SECRET || "";
// SESSION_SECRET ist freiwillig: ohne ihn wird er aus den beiden anderen geheimen Werten abgeleitet
const SECRET = process.env.SESSION_SECRET || (ADMIN_PASSWORD && DB_SECRET ? crypto.createHash("sha256").update("moki-session|" + DB_SECRET + "|" + ADMIN_PASSWORD).digest("hex") : "");
const SITES = {
  poki: { name: "Poki", url: (process.env.POKI_URL || "").replace(/\/$/, "") },
  crazygames: { name: "CrazyGames", url: (process.env.CRAZY_URL || "").replace(/\/$/, "") },
};
const MOKI_URL = (process.env.MOKI_URL || "https://mokiorg.netlify.app").replace(/\/$/, "");
const configured = ADMIN_PASSWORD && SECRET && SB_URL && SB_KEY && DB_SECRET;

// ---------- Tokens ----------
function mac(body, purpose) {
  return crypto.createHmac("sha256", purpose ? SECRET + "|" + purpose : SECRET).update(body).digest("base64url");
}
function sign(payload, purpose) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return body + "." + mac(body, purpose);
}
function verify(token, purpose) {
  if (!token) return null;
  const [body, m] = String(token).split(".");
  if (!body || !m) return null;
  const a = Buffer.from(m), b = Buffer.from(mac(body, purpose));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p && p.exp > Date.now() ? p : null;
  } catch { return null; }
}
function getCookie(req, name) {
  for (const c of (req.headers.cookie || "").split(/;\s*/)) {
    const i = c.indexOf("=");
    if (i > 0 && c.slice(0, i) === name) return c.slice(i + 1);
  }
  return "";
}
const isHttps = (req) => req.headers["x-forwarded-proto"] === "https";
function cookie(req, name, value, maxAgeSec) {
  return `${name}=${value}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Strict${isHttps(req) ? "; Secure" : ""}`;
}

// ---------- Rate-Limit (pro IP, im Speicher) ----------
const buckets = new Map();
function clientIp(req) {
  if (CF) return String(req.headers["cf-connecting-ip"] || "");
  return String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
}
function tooMany(req, bucket, max = 6, windowMs = 15 * 60 * 1000) {
  const k = bucket + ":" + clientIp(req);
  const now = Date.now();
  const e = buckets.get(k);
  return !!e && e.reset > now && e.n >= max;
}
function fail(req, bucket, windowMs = 15 * 60 * 1000) {
  const k = bucket + ":" + clientIp(req);
  const now = Date.now();
  const e = buckets.get(k);
  if (!e || e.reset <= now) buckets.set(k, { n: 1, reset: now + windowMs });
  else e.n++;
}
every(() => { const n = Date.now(); for (const [k, v] of buckets) if (v.reset <= n) buckets.delete(k); }, 60000).unref();

// ---------- Datenbank (Supabase RPC) ----------
async function rpc(fn, args) {
  const headers = { apikey: SB_KEY, "content-type": "application/json" };
  if (SB_KEY.startsWith("eyJ")) headers.authorization = "Bearer " + SB_KEY;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: "POST", headers, body: JSON.stringify(args), signal: AbortSignal.timeout(12000),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: HTTP ${r.status} ${t.slice(0, 160)}`);
  return t ? JSON.parse(t) : null;
}

// ---------- Hilfen ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  let c = "";
  for (let i = 0; i < 8; i++) c += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return c;
}
const fmtCode = (c) => c.slice(0, 4) + "-" + c.slice(4);
const normCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const dtf = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium" });
function fmtDur(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [h && h + " Std", m && m + " Min", (s || (!h && !m)) && s + " Sek"].filter(Boolean).join(" ");
}
function readForm(req) {
  return new Promise((resolve) => {
    let d = "";
    req.on("data", (c) => { d += c; if (d.length > 20000) req.destroy(); });
    req.on("end", () => resolve(Object.fromEntries(new URLSearchParams(d))));
    req.on("error", () => resolve({}));
  });
}
function send(res, status, html, headers = {}) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...headers });
  res.end(html);
}
function redirect(res, loc, headers = {}) {
  res.writeHead(302, { location: loc, "cache-control": "no-store", ...headers });
  res.end();
}

const LOGO = `<svg class="logo" viewBox="-14 -20 392 170" aria-hidden="true"><defs><linearGradient id="nlg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="362" y2="0"><stop offset="0" stop-color="#00e5a8"/><stop offset="1" stop-color="#ffd23f"/></linearGradient></defs><g fill="none" stroke="url(#nlg)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">
<path d="M12 120V70C12 52 22 44 38 44S64 52 64 70V120"/>
<path d="M64 70C64 52 74 44 90 44S116 52 116 70V120"/>
<circle cx="192" cy="82" r="38"/>
<path d="M268 12V120"/><path d="M268 90L304 48"/><path d="M286 74L310 120"/>
<path d="M350 44V120"/>
</g>
<circle cx="350" cy="6" r="14" fill="url(#nlg)"/>
<path d="M183 66L207 82L183 98Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></svg>`;
const CSS = `
:root{color-scheme:dark;--bg:#0a0d15;--card:rgba(255,255,255,.045);--line:rgba(255,255,255,.09);--text:#e9ecf5;--mut:#98a0b5;--acc:#7c9cff;--bad:#ff6b6b;--ok:#5fd18a;--mint:#00e5a8;--sun:#ffd23f;--brand:linear-gradient(90deg,#00e5a8,#ffd23f)}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(900px 520px at 6% -8%,#16304a66,transparent 60%),radial-gradient(800px 480px at 100% 0%,#3a2a5a44,transparent 60%),var(--bg);background-attachment:fixed;color:var(--text);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:16px;min-height:100vh;-webkit-font-smoothing:antialiased}
main{max-width:1180px;margin:0 auto;animation:pgin .35s ease both}
@keyframes pgin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
h1{font-size:1.7rem;font-weight:800;letter-spacing:-.01em;margin:.1em 0 .5em}h2{font-size:1.05rem;font-weight:700;margin:0 0 .7em}
a{color:#9db4ff}
.nav{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 22px;padding:10px 14px;border-radius:18px;background:var(--card);border:1px solid var(--line);backdrop-filter:blur(8px);position:sticky;top:10px;z-index:30}
.nav .brand{display:flex;align-items:center;gap:10px;text-decoration:none}.nav .logo{height:28px;width:auto}
.nav .sub{font:800 .66rem/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;padding:5px 8px;border-radius:999px;background:var(--brand);color:#06231c}
.nav .tabs{display:flex;gap:4px;flex:1;flex-wrap:wrap}
.nav .t{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:12px;color:var(--mut);text-decoration:none;font-weight:600;font-size:.92rem;transition:background .15s,color .15s}
.nav .t:hover{background:#ffffff10;color:var(--text)}.nav .t[aria-current=page]{background:#ffffff18;color:#fff;box-shadow:inset 0 -2px 0 var(--mint)}
.nav .live{width:8px;height:8px;border-radius:50%;background:#34d399;animation:npu 2s infinite}
@keyframes npu{0%{box-shadow:0 0 0 0 #34d39988}70%{box-shadow:0 0 0 7px #34d39900}100%{box-shadow:0 0 0 0 #34d39900}}
.nvn{min-width:20px;padding:1px 6px;border-radius:99px;background:var(--bad);color:#2a0a0a;font-size:.75rem;text-align:center}.nvn[hidden]{display:none}
.cr{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:10px}.cr h2{margin:0}.cr time{margin-left:auto}
.ms{max-height:340px;overflow:auto;padding:12px;border-radius:14px;background:#0004;margin:10px 0 14px}.ms p{margin:0 0 8px;max-width:86%;width:fit-content;padding:8px 13px;border-radius:14px;background:#ffffff12;overflow-wrap:anywhere}.ms p.g{background:#ff6b6b26;margin-left:auto}.ms small{display:block;color:var(--mut);font-size:.72rem}
.lk{padding:12px 0;border-top:1px solid var(--line)}.lk .cr{margin:0}.lk:first-of-type{border:0;padding-top:0}
.ca{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.ca form{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.ca select{width:auto}
.nav form{margin:0}.nav button{width:auto;padding:8px 14px}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px}.top form{display:none}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:-4px 0 18px}.chips a{padding:7px 14px;border-radius:999px;background:var(--card);border:1px solid var(--line);color:var(--text);text-decoration:none;font-size:.85rem;font-weight:600;transition:background .15s,border-color .15s}.chips a:hover{background:#ffffff1a;border-color:#00e5a888}
html{scroll-behavior:smooth}.card{scroll-margin-top:84px}
.card{background:linear-gradient(180deg,#ffffff0a,#ffffff04);border:1px solid var(--line);border-radius:18px;padding:18px;margin-bottom:18px;box-shadow:0 8px 30px #0003}
input,button,select,textarea{font:inherit;border-radius:11px;border:1px solid var(--line);background:#ffffff0a;color:var(--text);padding:10px 13px;transition:border-color .15s,box-shadow .15s,background .15s,transform .1s}
input,textarea,select{width:100%;color-scheme:dark}
input[type=checkbox],input[type=radio]{width:auto;padding:0;accent-color:#00e5a8}
details summary{cursor:pointer;padding:4px 0}details[open]{margin-top:6px}
input:focus,textarea:focus,select:focus{outline:none;border-color:var(--mint);box-shadow:0 0 0 3px #00e5a826;background:#ffffff10}
button{background:var(--brand);color:#06231c;border:0;font-weight:700;cursor:pointer}
button:hover{filter:brightness(1.08)}button:active{transform:scale(.97)}
button.sec{background:#ffffff0d;color:var(--text);border:1px solid var(--line)}button.sec:hover{background:#ffffff1c;filter:none}
button.bad{background:linear-gradient(90deg,#ff6b6b,#ffb35c);color:#2a0a0a}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:end}.row>div{flex:1;min-width:90px}label{display:block;color:var(--mut);font-size:.8rem;font-weight:600;letter-spacing:.02em;margin-bottom:5px}
.err{color:#ff8e8e;background:#ff6b6b14;border:1px solid #ff6b6b44;border-radius:12px;padding:10px 14px;margin:.6em 0}
.okbox{border:1px solid #00e5a866;background:linear-gradient(90deg,#00e5a814,#ffd23f10);border-radius:16px;padding:14px 16px;margin-bottom:18px}
.code{font:700 1.4rem ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em}.mut{color:var(--mut)}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:middle;font-size:.92rem}
th{color:var(--mut);font-weight:600;font-size:.72rem;text-transform:uppercase;letter-spacing:.08em}tbody tr{transition:background .12s}tbody tr:hover{background:#ffffff08}tbody tr:last-child td{border-bottom:0}
td form{display:inline}
.tag{display:inline-block;padding:3px 10px;border-radius:99px;font-size:.78rem;font-weight:600;border:1px solid var(--line);background:#ffffff08}
.t-ok{color:var(--ok);border-color:#5fd18a66;background:#5fd18a14}.t-bad{color:var(--bad);border-color:#ff6b6b66;background:#ff6b6b14}
.scroll{overflow-x:auto}
a.btn{display:block;text-align:center;text-decoration:none;background:var(--brand);color:#06231c;font-weight:700;border-radius:12px;padding:13px;margin:8px 0;transition:filter .15s,transform .1s}
a.btn:hover{filter:brightness(1.08)}a.btn.sec{background:#ffffff0d;color:var(--text);border:1px solid var(--line)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:12px 0 18px}
.kpi{position:relative;background:#ffffff08;border:1px solid var(--line);border-radius:14px;padding:12px 14px;overflow:hidden}
.kpi::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--brand)}
.kpi b{display:block;font-size:1.5rem;font-weight:800;line-height:1.2}.kpi span{color:var(--mut);font-size:.8rem}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-top:18px}
.bar{display:block;height:7px;border-radius:5px;background:var(--brand);margin:3px 0 9px}
.hours{display:flex;align-items:flex-end;gap:3px;height:90px;margin-top:8px}.hours i{flex:1;background:linear-gradient(0deg,#00e5a8,#ffd23f);border-radius:4px 4px 0 0;min-height:2px;opacity:.9}
.hl{display:flex;justify-content:space-between;color:var(--mut);font-size:.75rem}td.n,th.n{text-align:right;white-space:nowrap}
.login{max-width:420px;margin:9vh auto 0;text-align:center}.login .logo{height:46px;width:auto;margin:0 auto 6px;display:block}
.login .card{text-align:left;margin-top:18px;padding:22px}.login h1{font-size:1.2rem;margin:.4em 0;text-align:center;color:var(--mut);font-weight:600}
.login button{width:100%;padding:12px}
@media (max-width:640px){.nav{position:static}.nav .tabs{order:3;flex-basis:100%}h1{font-size:1.4rem}}
`;
const NAVTITLES = { "Zugangscodes": "/", "Moki-Spiele": "/moki", "Wer ist da?": "/moki/watch", "Chat-Meldungen": "/moki/chat", "Spiel-Meldungen": "/moki/meldungen", "Geschenk-Links": "/moki/links", "Spiele": "/moki/spiele", "Moderatoren": "/moki/mods" };
const navHtml = (title) => `<nav class="nav"><a class="brand" href="/">${LOGO}<span class="sub">Admin</span></a><div class="tabs">
  <a class="t" href="/"${NAVTITLES[title] === "/" ? ' aria-current="page"' : ""}>Zugangscodes</a>
  <a class="t" href="/moki"${NAVTITLES[title] === "/moki" ? ' aria-current="page"' : ""}>Moki</a>
  <a class="t" href="/moki/watch"${NAVTITLES[title] === "/moki/watch" ? ' aria-current="page"' : ""}><i class="live"></i>Wer ist da?</a>
  <a class="t" href="/moki/chat"${NAVTITLES[title] === "/moki/chat" ? ' aria-current="page"' : ""}>Chat-Meldungen<b id="nv-chat" class="nvn" hidden></b></a>
  <a class="t" href="/moki/meldungen"${NAVTITLES[title] === "/moki/meldungen" ? ' aria-current="page"' : ""}>Spiel-Meldungen<b id="nv-spiel" class="nvn" hidden></b></a>
  <a class="t" href="/moki/links"${NAVTITLES[title] === "/moki/links" ? ' aria-current="page"' : ""}>Geschenk-Links</a>
  <a class="t" href="/moki/spiele"${NAVTITLES[title] === "/moki/spiele" ? ' aria-current="page"' : ""}>Spiele</a>
  <a class="t" href="/moki/mods"${NAVTITLES[title] === "/moki/mods" ? ' aria-current="page"' : ""}>Moderatoren</a></div>
  <script>fetch("/moki/chat/count").then(function(r){return r.ok?r.json():null}).then(function(d){if(d)[["nv-chat",d.n],["nv-spiel",d.s]].forEach(function(x){var e=document.getElementById(x[0]);if(x[1]&&e){e.textContent=x[1];e.hidden=false}})}).catch(function(){})</script>
  <form method="post" action="/logout"><button class="sec">Abmelden</button></form></nav>`;
const shell = (title, body, extraHead = "") =>
  `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style>${extraHead}</head><body><main>${NAVTITLES[title] ? navHtml(title) : ""}${body}</main></body></html>`;

// ---------- Seiten ----------
function loginPage(err) {
  return shell("Admin", `<div class="login">${LOGO}<h1>Admin-Bereich</h1><div class="card"><form method="post" action="/login">
    <label for="pw">Passwort</label><input id="pw" name="password" type="password" autocomplete="current-password" autofocus required>
    ${err ? `<div class="err">${esc(err)}</div>` : ""}<p style="margin-bottom:0"><button>Anmelden</button></p></form></div></div>`);
}

function status(c) {
  const now = Date.now();
  if (c.revoked) return { t: "Gesperrt", cls: "t-bad", detail: "" };
  if (!c.redeemed_at) return { t: "Unbenutzt", cls: "", detail: "" };
  const exp = Date.parse(c.expires_at);
  if (exp > now) {
    const left = Math.ceil((exp - now) / 1000);
    return { t: "Aktiv", cls: "t-ok", detail: `bis ${dtf.format(exp)} (noch ${fmtDur(left)})` };
  }
  return { t: "Abgelaufen", cls: "", detail: dtf.format(exp) };
}

const REQUEST_OPTIONS = [[300, "5 Minuten"], [900, "15 Minuten"], [1800, "30 Minuten"], [3600, "1 Stunde"], [7200, "2 Stunden"]];
const ago = (t) => {
  const s = Math.max(0, Math.floor((Date.now() - Date.parse(t)) / 1000));
  return s < 60 ? "gerade eben" : s < 3600 ? `vor ${Math.floor(s / 60)} Min` : `vor ${Math.floor(s / 3600)} Std`;
};

async function adminPage(newCodes, err) {
  const [list, reqs] = await Promise.all([
    rpc("gate_list", { p_admin: DB_SECRET }),
    rpc("gate_requests", { p_admin: DB_SECRET }),
  ]);
  const reqRows = reqs.map((r) => `<tr><td>${esc(r.name || "(ohne Name)")}</td><td>${esc((SITES[r.site] || {}).name || "")}</td>
      <td><b>${esc(fmtDur(r.seconds))}</b></td><td class="mut">${esc(ago(r.created_at))}</td>
      <td><form method="post" action="/decide"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="approve" value="1"><button>Freigeben</button></form>
      <form method="post" action="/decide"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="approve" value="0"><button class="sec">Ablehnen</button></form></td></tr>`).join("");
  const reqCard = reqs.length
    ? `<div class="card" style="border-color:var(--acc)"><h2>Anfragen (${reqs.length})</h2><div class="scroll"><table><thead><tr><th>Name</th><th>Seite</th><th>Gewünscht</th><th></th><th></th></tr></thead><tbody>${reqRows}</tbody></table></div></div>`
    : "";
  const rows = list.map((c) => {
    const s = status(c);
    const canRevoke = !c.revoked && (!c.redeemed_at || Date.parse(c.expires_at) > Date.now());
    return `<tr><td class="code" style="font-size:1rem">${c.code.length === 8 ? esc(fmtCode(c.code)) : "Anfrage"}</td><td>${esc(c.label || "")}</td>
      <td>${esc(fmtDur(c.duration_seconds))}</td>
      <td><span class="tag ${s.cls}">${s.t}</span><div class="mut">${esc(s.detail)}</div></td>
      <td>${canRevoke ? `<form method="post" action="/revoke"><input type="hidden" name="id" value="${esc(c.id)}"><button class="sec">Sperren</button></form>` : ""}
      <form method="post" action="/delete"><input type="hidden" name="id" value="${esc(c.id)}"><button class="sec">Löschen</button></form></td></tr>`;
  }).join("");
  const fresh = newCodes.length
    ? `<div class="okbox"><b>Neue Codes</b> (einmalig einlösbar):${newCodes.map((c) => `<div class="code">${esc(fmtCode(c))}</div>`).join("")}</div>` : "";
  const links = Object.values(SITES).filter((s) => s.url).map((s) => `<a href="${esc(s.url)}" class="mut">${esc(s.name)}</a>`).join(" · ");
  return shell("Zugangscodes", `
    <div class="top"><h1>Zugangscodes</h1></div>
    ${fresh}${err ? `<div class="err">${esc(err)}</div>` : ""}${reqCard}
    <div class="card"><h2>Neuen Code erstellen</h2>
      <form method="post" action="/create"><div class="row">
        <div><label for="h">Stunden</label><input id="h" name="h" type="number" min="0" max="999" value="0"></div>
        <div><label for="m">Minuten</label><input id="m" name="m" type="number" min="0" max="59" value="30"></div>
        <div><label for="s">Sekunden</label><input id="s" name="s" type="number" min="0" max="59" value="0"></div>
        <div><label for="n">Anzahl</label><input id="n" name="n" type="number" min="1" max="10" value="1"></div>
        <div style="flex:2"><label for="l">Notiz (optional)</label><input id="l" name="label" maxlength="60" placeholder="z. B. für Max"></div>
        <div style="flex:0"><button>Erstellen</button></div></div></form>
      <p class="mut">Die Zeit läuft ab dem Moment, in dem der Code eingelöst wird.</p></div>
    <div class="card"><h2>Codes</h2><div class="scroll"><table><thead><tr><th>Code</th><th>Notiz</th><th>Dauer</th><th>Status</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5" class="mut">Noch keine Codes.</td></tr>`}</tbody></table></div></div>
    <p class="mut">${links}</p>
    <script>setInterval(function(){var a=document.activeElement;if(!a||a.tagName!=='INPUT')location.reload()},15000)</script>`);
}

// ---------- Moki-Verwaltung: selbstgemachte Spiele löschen, Geräte sperren ----------
async function mokiPage(msg, err, showLinux) {
  const [list, bans] = await Promise.all([
    rpc("moki_admin_list", { p_admin: DB_SECRET }),
    rpc("moki_admin_bans", { p_admin: DB_SECRET }),
  ]);
  const hid = (id, act) => `<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="act" value="${act}">`;
  const rows = list.map((c) => {
    const pub = c.status === "published";
    return `<tr>
      <td><b>${esc(c.title)}</b><div class="mut">${esc(c.description || "")}</div>${pub ? `<a class="mut" href="${esc(MOKI_URL)}/#/spiel/${esc(c.slug)}" target="_blank" rel="noopener">Ansehen</a>` : ""}</td>
      <td>${esc(c.creator)}<div class="mut">Gerät ${esc(c.owner)} · ${c.owner_games} Spiele</div>${c.banned ? `<span class="tag t-bad">gesperrt</span>` : ""}</td>
      <td><span class="tag ${pub ? "t-ok" : ""}">${pub ? "Veröffentlicht" : "Entwurf"}</span><div class="mut">${esc(dtf.format(Date.parse(c.created_at)))}</div></td>
      <td>
        ${pub ? `<form method="post" action="/moki/act">${hid(c.id, "unpublish")}<button class="sec">Zurückziehen</button></form>` : ""}
        <form method="post" action="/moki/act" onsubmit="return confirm('Dieses Spiel endgültig löschen?')">${hid(c.id, "delete")}<button class="bad">Löschen</button></form>
        ${c.banned ? "" : `<details><summary class="mut">Gerät sperren</summary><form method="post" action="/moki/act" onsubmit="return confirm('Dieses Gerät sperren? Es kann dann keine Spiele mehr speichern oder veröffentlichen.')">
          ${hid(c.id, "ban")}<label for="r${esc(c.id)}">Grund (optional)</label><input id="r${esc(c.id)}" name="reason" maxlength="200">
          <label><input type="checkbox" name="del" value="1" checked style="width:auto"> Alle Spiele dieses Geräts löschen</label><button class="bad">Sperren</button></form></details>`}
      </td></tr>`;
  }).join("");
  const banRows = bans.map((b) => `<tr><td>${esc(b.creator || "(ohne Name)")}<div class="mut">Gerät ${esc(b.owner)}</div></td>
      <td>${esc(b.reason || "")}</td><td class="mut">${esc(dtf.format(Date.parse(b.banned_at)))}</td><td>${b.games} Spiele</td>
      <td><form method="post" action="/moki/act">${hid(b.id, "unban")}<button class="sec">Entsperren</button></form></td></tr>`).join("");
  const testerHtml = (await gateSection()) + (await banSection()) + (await premiumSection()) + (await statsSection(showLinux)) + (await announcementsSection()) + (await testerSection());
  return shell("Moki-Spiele", `
    <div class="top"><h1>Moki</h1></div>
    <div class="chips"><a href="#zugang">Geräte-Zugang</a><a href="#ban">Sperren</a><a href="#prem">Premium</a><a href="#stat">📊 Statistik</a><a href="#ann">📣 Ankündigungen</a><a href="#test">🧪 Tester</a><a href="#spiele">🎮 Spiele (${list.length})</a><a href="#bans">⛔ Gesperrt (${bans.length})</a></div>
    ${testerHtml}
    ${msg ? `<div class="okbox">${esc(msg)}</div>` : ""}${err ? `<div class="err">${esc(err)}</div>` : ""}
    <div class="card" id="spiele"><h2>Selbstgemachte Spiele (${list.length})</h2><div class="scroll"><table><thead><tr><th>Spiel</th><th>Ersteller</th><th>Status</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="mut">Noch keine Spiele.</td></tr>`}</tbody></table></div></div>
    <div class="card" id="bans"><h2>Gesperrte Geräte (${bans.length})</h2><div class="scroll"><table><thead><tr><th>Ersteller</th><th>Grund</th><th>Seit</th><th>Spiele</th><th></th></tr></thead>
      <tbody>${banRows || `<tr><td colspan="5" class="mut">Keine gesperrten Geräte.</td></tr>`}</tbody></table></div>
      <p class="mut">Ein Gerät ist der Schlüssel im Browser. Wer den Browser-Speicher löscht, bekommt einen neuen Schlüssel. Die Sperre ist also nicht wasserdicht.</p></div>`);
}

// ---------- "Wer ist gerade da?": Live-Anwesenheit auf Moki (moki_watch_*, meldet sich alle 5s von selbst). ----------
// Zeigt Geraetetyp, Namen (falls angemeldet oder Tester) und die aktuelle Seite/das Spiel, dazu ein kleines Bild
// der Moki-Oberflaeche. Das Bild zeigt NUR den Seitenrahmen - der Inhalt von Spielen (Iframe, meist eine
// Unity-Zeichenflaeche) kann von aussen nicht gelesen werden und bleibt deshalb leer, solange gespielt wird.
// Auf Moki steht dauerhaft der Hinweis "Anton schaut zu", damit niemand unbemerkt beobachtet wird.
function watchPage() {
  return shell("Wer ist da?", `
    ${CF ? `<div class="card mut">Live-Bilder und Live-Nachrichten gehen hier nicht. Die Liste, wer gerade online ist, funktioniert.</div>` : ""}
    <div class="wd">
    <div class="kp">
      <div class="k"><i class="kd on"></i><b id="kon">0</b><span>online</span></div>
      <div class="k"><i class="kd pl"></i><b id="kpl">0</b><span>spielen</span></div>
      <div class="k"><i class="kd off"></i><b id="kof">0</b><span>offline</span></div>
      <span id="wload" class="pill ok"${CF ? " hidden" : ""}>Server: ruhig</span>
    </div>
    <div id="wbar">
      <div class="grp"><span id="wmode" class="pill">Alle normal</span><button type="button" id="wreset" class="sec" style="display:none">Zurück auf Normal</button></div>
      <div class="grp"><button type="button" id="wq" class="sw sec" title="Mehrere Bildschirme gleichzeitig wie im Video-Call, du wählst welche">▦ Multi-Ansicht</button><button type="button" id="woff" class="sw sec">Offline-Geräte anzeigen</button><button type="button" id="wlx" class="sw sec">Linux-Geräte einblenden</button></div>
      <div class="grp"><span class="glabel">Neu laden</span><button type="button" id="wrl" class="sec" title="Lädt die Moki-Seite bei allen Geräten neu, die schon die neue Version haben">↻ Alle</button><button type="button" id="wrli" class="sec" title="Nur bei Geräten, die gerade kein Spiel spielen; die anderen laden neu, sobald sie das Spiel verlassen">↻ Nur wer nicht spielt</button></div>
    </div>
    <div class="grp" style="margin:4px 0 10px"><button type="button" id="wdb" class="sec" title="Geräte sperren, auch offline">Geräte sperren</button><span class="mut" id="wdbn"></span></div>
    <p class="note">Live-Bilder direkt über Render. Auf Moki steht dazu immer sichtbar: „Anton schaut zu“. <span id="wstat"></span></p>
    <div id="wquad"><div class="qbar"><button type="button" id="qpick" class="qb">Geräte wählen <i id="qcnt"></i></button><span id="qinfo"></span><button type="button" id="qx" class="qb" title="Schließen (Esc)">✕ Schließen</button><div id="qlist"></div></div><div id="qgrid"></div></div>
    <div id="wbig"><div class="bh"><b id="bname"></b><span id="bfps" class="pill">–</span><label class="mut">Bilder/s <select id="bsel"><option>5</option><option>10</option><option selected>15</option><option>20</option><option>30</option></select></label><button type="button" id="brb" class="sec" style="margin-left:auto">↻ Bild neu</button><button type="button" id="brp" class="sec" style="margin-left:0">⟳ Seite neu</button><button type="button" id="bclose" class="sec" style="margin-left:0">Schließen ✕</button></div><div class="bi"><img id="bimg" alt=""><div class="spin"></div><div class="perr"></div><div class="bn"></div></div></div>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="mgb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00e5a8"/><stop offset="1" stop-color="#ffd23f"/></linearGradient><linearGradient id="mgr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#ffb35c"/></linearGradient></defs></svg>
    <div id="wcards" class="watchgrid"><p class="mut">Lade…</p></div>
    <div id="wchat" role="dialog" aria-label="Nachricht schreiben"><div class="ch"><span class="chi"><svg class="ci" viewBox="0 0 24 24"><path d="M5 3h14a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3h-6.2L8 21.6v-4.1H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="url(#mgb)"/><circle cx="8" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="12" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="16" cy="10.2" r="1.5" fill="#0d1233"/></svg></span><span class="ct"></span><button type="button" class="cx" title="Schließen">✕</button></div><div class="cl"></div><div class="cn">Gerät gerade nicht online. Die Nachricht wird zugestellt, sobald es wieder da ist.</div><form class="cf" autocomplete="off"><input type="text" maxlength="300" placeholder="Nachricht an dieses Gerät …" aria-label="Nachricht"><button type="submit" class="cs">Senden</button></form></div>
    <div id="dbm" hidden><div class="dbx" role="dialog" aria-label="Geräte sperren"><div class="dbh"><b>Geräte sperren</b><button type="button" id="dbc" class="sec">Schließen</button></div>
      <p class="mut dbt">Die Sperre gilt für das Gerät, auch wenn es gerade offline ist: Sobald es wieder auf Moki kommt, sieht es nur noch den Sperr-Bildschirm. Konten, die auf dem Gerät benutzt wurden, werden mitgesperrt.</p>
      <form id="dbf" class="dbform"><div id="dbsel" class="dbsel">Kein Gerät gewählt. Wähle unten eins aus.</div>
        <div class="dbr"><label>Grund<select id="dbr"><option>Regelverstoß</option><option>Schummeln</option><option>Beleidigung</option><option>Spam</option><option>Sonstiges</option></select></label>
        <label>Zusatz (optional)<input id="dbe" maxlength="150" placeholder="z. B. 3. Verwarnung"></label></div>
        <div class="dbr"><label>Dauer<select id="dbd"><option value="3600">1 Stunde</option><option value="86400">1 Tag</option><option value="259200">3 Tage</option><option value="604800">7 Tage</option><option value="2592000">30 Tage</option><option value="perm">Dauerhaft</option></select></label>
        <label>Wann<select id="dbw"><option value="now">Ab jetzt</option><option value="next">Erst beim nächsten Besuch</option></select></label></div>
        <button type="submit" id="dbs" class="bad" disabled>Gerät sperren</button><span id="dbm2" class="mut"></span></form>
      <div class="dbh2"><b>Aktive Sperren</b></div><div id="dbb" class="dbl"></div>
      <div class="dbh2"><b>Alle Geräte</b><input id="dbq" type="search" placeholder="Suchen (Name, Gerät, Konto)"></div><div id="dbl" class="dbl"></div></div></div>
    <div id="wtoast"></div>
    </div>
    <style>
      .wd{--glass:rgba(255,255,255,.045);--edge:rgba(255,255,255,.09);--mint:#00e5a8;--sun:#ffd23f}
      #dbm{position:fixed;inset:0;z-index:60;background:rgba(5,8,14,.8);display:grid;place-items:center;padding:14px}#dbm[hidden]{display:none}
      .dbx{width:min(720px,100%);max-height:92vh;overflow:auto;background:#10141f;border:1px solid var(--edge);border-radius:18px;padding:16px 16px 20px}
      .dbh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}.dbh2{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 8px}.dbt{margin:0 0 10px;font-size:13px}
      .dbform{display:grid;gap:10px;padding:12px;border:1px solid var(--edge);border-radius:14px;background:var(--glass)}.dbr{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dbr label{display:grid;gap:4px;font-size:12px;color:#98a0b5}
      .dbx select,.dbx input{font:inherit;padding:9px 10px;border-radius:10px;border:1px solid var(--edge);background:#0b0e16;color:#e9ecf5;width:100%}.dbh2 input{max-width:260px}
      .dbsel{padding:10px 12px;border-radius:10px;background:#0b0e16;border:1px dashed var(--edge);font-size:14px}
      .dbl{display:grid;gap:6px}.dbi{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:12px;background:var(--glass);border:1px solid var(--edge);font-size:13.5px}
      .dbi small{display:block;color:#98a0b5}.dbi .dot{width:9px;height:9px;border-radius:50%;background:#555;display:inline-block;margin-right:6px}.dbi .dot.on{background:#00e5a8}
      .dbi.dbn{border-color:#ff6b6b66}.dbi button{white-space:nowrap}
      .wh{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}
      .brand{display:flex;align-items:center;gap:12px}.brand .logo{height:34px;width:auto}
      .brand .sub{font:800 .7rem/1 system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:linear-gradient(90deg,#00e5a8,#ffd23f);color:#06231c}
      .wh form{margin:0}.wh button{width:auto;padding:8px 14px}
      .kp{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
      .kp .k{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:14px;background:var(--glass);border:1px solid var(--edge);backdrop-filter:blur(6px)}
      .kp .k b{font-size:1.25rem;line-height:1}.kp .k span{color:var(--mut);font-size:.82rem}
      .kd{width:9px;height:9px;border-radius:50%;background:#6b7280;display:inline-block}
      .kd.on{background:#34d399;box-shadow:0 0 0 0 #34d39966;animation:wpu 2s infinite}.kd.pl{background:#7c9cff}.kd.off{background:#6b7280}
      @keyframes wpu{0%{box-shadow:0 0 0 0 #34d39966}70%{box-shadow:0 0 0 7px #34d39900}100%{box-shadow:0 0 0 0 #34d39900}}
      .kp .back{margin-left:auto;color:var(--mut);text-decoration:none;font-size:.85rem}.kp .back:hover{color:var(--text)}
      .pill{display:inline-block;padding:5px 12px;border-radius:999px;background:var(--glass);border:1px solid var(--edge);font-size:.8rem}
      .pill.ok{color:#5fd18a}.pill.warn{color:#f5c542;border-color:#f5c54266}.pill.bad{color:#ff6b6b;border-color:#ff6b6b66}.pill.focus{color:#9db4ff;border-color:#7c9cff88;background:#7c9cff18}
      #wbar{display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-radius:16px;background:var(--glass);border:1px solid var(--edge);margin-bottom:10px}
      #wbar .grp{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
      #wbar .grp+.grp{padding-left:16px;border-left:1px solid var(--edge)}
      #wbar button{width:auto;font:inherit;font-size:.82rem;font-weight:600;padding:7px 12px;border-radius:10px;border:1px solid var(--edge);background:#ffffff0d;color:var(--text);cursor:pointer;transition:background .15s,border-color .15s,transform .1s}
      #wbar button:hover{background:#ffffff1c}#wbar button:active{transform:scale(.97)}
      #wbar .glabel{color:var(--mut);font-size:.78rem;text-transform:uppercase;letter-spacing:.08em}
      #wbar button.sw.act{background:linear-gradient(90deg,#00e5a826,#ffd23f26);border-color:#00e5a888}
      .note{color:var(--mut);font-size:.82rem;margin:0 2px 14px}
      .watchgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px}
      .watchgrid>p.mut{grid-column:1/-1;text-align:center;padding:60px 10px;color:var(--mut);font-size:.95rem;border:1px dashed var(--edge);border-radius:18px}
      .wcard{background:linear-gradient(180deg,#ffffff0a,#ffffff04);border:1px solid var(--edge);border-radius:18px;padding:10px;overflow:hidden;transition:border-color .2s,transform .2s,box-shadow .2s,opacity .3s;animation:wup .35s ease both}
      @keyframes wup{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      .wcard:hover{border-color:#ffffff30;transform:translateY(-2px);box-shadow:0 10px 30px #0008}
      .wcard.fo{border-color:#7c9cff;box-shadow:0 0 0 1px #7c9cff,0 0 28px #7c9cff40}
      .wcard.pz{opacity:.6}
      .pv{position:relative;border-radius:12px;overflow:hidden;background:#06080e;aspect-ratio:16/10;cursor:zoom-in}
      .pv img{width:100%;height:100%;object-fit:contain;display:block}
      @keyframes wfi{from{opacity:.4}to{opacity:1}}
      .pz .pv img{filter:grayscale(1) brightness(.6)}
      .pv .ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--mut);font-size:.8rem;text-align:center;padding:6px}
      .pv::after{content:"";position:absolute;left:0;right:0;bottom:0;height:42%;background:linear-gradient(transparent,#000a);pointer-events:none;z-index:1}
      .pgt{position:absolute;left:10px;right:10px;bottom:8px;z-index:2;font-weight:700;font-size:.9rem;text-shadow:0 1px 6px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
      .bdg{position:absolute;left:8px;top:8px;z-index:4;padding:3px 9px;border-radius:999px;background:#000b;color:#fff;font-size:.72rem;display:none;backdrop-filter:blur(4px)}
      .perr{position:absolute;left:8px;right:8px;top:8px;z-index:5;padding:6px 10px;border-radius:10px;background:#7a1020e6;color:#fff;font-size:.78rem;font-weight:600;display:none;pointer-events:none;line-height:1.3}
      #wbig .perr{top:64px;font-size:1rem;left:16px;right:16px}
      .spin{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#0009;z-index:2}
      .spin::before{content:"";width:34px;height:34px;border-radius:50%;border:4px solid #fff3;border-top-color:var(--mint);animation:wsp .8s linear infinite}
      .spin.on{display:flex}
      @keyframes wsp{to{transform:rotate(360deg)}}
      .cb{padding:10px 4px 2px}
      .cb .r1{display:flex;align-items:center;gap:8px}
      .dot{width:9px;height:9px;border-radius:50%;flex:none;background:#34d399}
      [data-k=lost] .dot{background:#f5c542;animation:wpu 1.2s infinite}[data-k=off] .dot{background:#6b7280}[data-k=bg] .dot{background:#7c9cff}[data-k=admin] .dot{background:#ff6b6b}
      .wcard .nm{flex:1;min-width:0;text-align:left;background:none;border:0;padding:0;font:inherit;font-weight:700;font-size:1rem;color:inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:auto}
      .wcard .nm.unk{color:#f5c542}
      .wcard .ag{color:var(--mut);font-size:.74rem;white-space:nowrap}
      .cb .dt{color:var(--mut);font-size:.8rem;margin-top:3px}
      .cb .pg{display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;background:#ffffff0d;border:1px solid var(--edge);font-size:.78rem;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
      .ctl select,.ctl button{font:inherit;font-size:.78rem;font-weight:600;padding:6px 9px;border-radius:10px;border:1px solid var(--edge);background:#ffffff0a;color:var(--text);cursor:pointer;width:auto;transition:background .15s}
      .ctl select{color-scheme:dark}.ctl button:hover,.ctl select:hover{background:#ffffff1a}
      .ctl button.on{border-color:#7c9cff;color:#9db4ff;background:#7c9cff1c}.ctl .vb{margin-left:auto}
      .bn{position:absolute;inset:0;display:none;align-items:center;justify-content:center;text-align:center;padding:12px;overflow:hidden;color:#eaf0ff;z-index:3}
      .bn.on{display:flex}
      .bn.k-off{background:radial-gradient(120% 90% at 20% 0%,#1b2a52 0%,#121a33 55%,#0c1224 100%)}
      .bn.ov{background:rgba(9,13,28,.78);backdrop-filter:blur(3px)}
      .bn .bx{position:relative;max-width:92%}
      .bn .ic{width:46px;height:46px;margin:0 auto 6px;fill:none;stroke:url(#mgb);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;animation:wfl 3.2s ease-in-out infinite}
      .bn.k-admin .ic{stroke:url(#mgr)}
      .bn .bm{font:800 .72rem/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;background:linear-gradient(90deg,#00e5a8,#ffd23f);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:4px}
      .bn .bt{font:800 1.25rem/1.15 system-ui,sans-serif}
      .bn .bs{font-size:.74rem;color:#aab6d8;margin-top:5px;line-height:1.35}
      .bn.k-lost .bt::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:wdt 1.4s steps(4,end) infinite}
      .bn.k-off::before,.bn.k-off::after{content:"";position:absolute;border-radius:50%;background:radial-gradient(circle,#00e5a822,#00e5a800 70%)}
      .bn.k-off::before{width:140px;height:140px;left:-30px;bottom:-50px}.bn.k-off::after{width:110px;height:110px;right:-20px;top:-30px;background:radial-gradient(circle,#ffd23f22,#ffd23f00 70%)}
      #wbig .bn .ic{width:84px;height:84px}#wbig .bn .bt{font-size:2.2rem}#wbig .bn .bs{font-size:1rem}
      @keyframes wfl{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes wdt{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
      #wquad{position:fixed;inset:0;z-index:60;background:radial-gradient(1200px 700px at 50% 0,#10183a,#05070c 70%);display:none;flex-direction:column}
      #wquad .qbar{position:relative;flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:8px 12px;z-index:3}
      #wquad .qbar #qinfo{flex:1;color:#8e9bc4;font:600 .78rem system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #wquad .qb{width:auto;font:700 .85rem system-ui,sans-serif;color:#fff;padding:7px 14px;border-radius:999px;border:1px solid #ffffff26;background:#ffffff12;cursor:pointer;display:inline-flex;gap:8px;align-items:center}
      #wquad .qb:hover{background:#ffffff22}
      #wquad .qb i{font-style:normal;font-size:.72rem;padding:1px 7px;border-radius:999px;background:linear-gradient(90deg,#00e5a8,#ffd23f);color:#04201a}
      #wquad #qlist{position:absolute;left:12px;top:100%;margin-top:4px;min-width:250px;max-width:min(340px,92vw);max-height:62vh;overflow:auto;padding:8px;border-radius:16px;background:#0d1230f2;border:1px solid #ffffff22;box-shadow:0 18px 50px #000b;display:none}
      #wquad #qlist.on{display:block}
      #wquad .qa{display:flex;gap:8px;margin:0 0 6px}#wquad .qa button{flex:1;font:700 .74rem system-ui,sans-serif;color:#cfe;padding:6px;border-radius:9px;border:1px solid #ffffff22;background:#ffffff0d;cursor:pointer}
      #wquad .qi{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer;color:#e8ecff;font:600 .88rem system-ui,sans-serif;user-select:none}
      #wquad .qi:hover{background:#ffffff12}
      #wquad .qi .bx{flex:none;width:18px;height:18px;border-radius:6px;border:2px solid #ffffff55;display:grid;place-items:center;font-size:.7rem;color:#04201a}
      #wquad .qi.on .bx{background:linear-gradient(135deg,#00e5a8,#ffd23f);border-color:transparent}
      #wquad .qi .nm2{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #wquad .qi small{color:#8e9bc4;font-weight:600}
      #wquad .qe{padding:16px;color:#8e9bc4;font:600 .85rem system-ui,sans-serif;text-align:center}
      #qgrid{flex:1;min-height:0;display:grid;gap:8px;padding:0 10px 10px;justify-content:center;align-content:center}
      #qgrid .qt{position:relative;min-width:0;min-height:0;border-radius:14px;overflow:hidden;background:#06080e;border:1px solid #ffffff1a;box-shadow:0 8px 24px #0008;cursor:zoom-in;transition:border-color .2s}
      #qgrid .qt:hover{border-color:#00e5a8aa}
      #qgrid .qt img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:none}
      #qgrid .qt .qw{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8e9bc4;font:600 .8rem system-ui,sans-serif}
      #qgrid .qt .qn{position:absolute;left:8px;bottom:8px;z-index:2;max-width:calc(100% - 16px);padding:3px 10px;border-radius:999px;background:#000c;color:#fff;font:700 clamp(.66rem,1.1vw,.9rem) system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #qgrid .qt .qn b{font-weight:800;margin-left:6px;color:#00e5a8}
      #qgrid .qt.off{opacity:.45;filter:grayscale(.8)}
      #wbig{position:fixed;inset:0;background:#05070c;display:none;flex-direction:column;z-index:70}
      #wbig .bh{display:flex;gap:12px;align-items:center;padding:12px 16px;flex-wrap:wrap;background:linear-gradient(#000c,#0000);position:relative;z-index:6}
      #wbig .bh b{font-size:1rem}#wbig .bh button{width:auto;margin-left:auto;padding:8px 14px}
      #wbig .bi{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
      #wbig .bi img{width:100%;height:100%;object-fit:contain}
      #wbig select{font:inherit;background:#ffffff10;color:var(--text);border:1px solid var(--edge);border-radius:8px;padding:3px 8px;color-scheme:dark}
      #wchat{position:fixed;right:16px;bottom:16px;width:min(380px,calc(100vw - 32px));max-height:min(540px,calc(100vh - 32px));display:none;flex-direction:column;border-radius:20px;background:linear-gradient(180deg,#171e45f4,#0e1330f8);border:1px solid #ffffff2a;box-shadow:0 24px 70px #000b,0 0 40px #00e5a822;backdrop-filter:blur(10px);z-index:70;overflow:hidden}
      #wchat.on{display:flex;animation:wup .25s ease both}
      #wchat .ch{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #ffffff18;background:linear-gradient(90deg,#00e5a814,#ffd23f10)}
      #wchat .ct{font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #wchat .cx{width:auto;padding:4px 10px;border-radius:9px;border:1px solid var(--edge);background:#ffffff0d;color:var(--text);cursor:pointer;font:inherit}
      #wchat .cl{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;min-height:170px}
      #wchat .cm{max-width:84%;padding:8px 12px;border-radius:16px;font-size:.92rem;line-height:1.35;word-break:break-word;animation:wup .2s ease both}
      #wchat .cm small{display:block;font-size:.66rem;opacity:.62;margin-top:3px}
      #wchat .cm.me{align-self:flex-end;background:linear-gradient(90deg,#00e5a8,#7be08a);color:#04201a;border-bottom-right-radius:5px}
      #wchat .cm.th{align-self:flex-start;background:#ffffff14;border:1px solid #ffffff1c;border-bottom-left-radius:5px}
      #wchat .ce{color:var(--mut);font-size:.85rem;text-align:center;margin:auto;padding:10px;line-height:1.4}
      #wchat .cn{padding:0 14px 6px;font-size:.74rem;color:#f5c542;display:none}
      #wchat.gone .cn{display:block}
      #wchat .cf{display:flex;gap:8px;padding:10px;border-top:1px solid #ffffff18}
      #wchat input{flex:1;min-width:0;font:inherit;padding:9px 12px;border-radius:12px;border:1px solid var(--edge);background:#ffffff0d;color:var(--text);width:auto}
      #wchat .cs{width:auto;padding:9px 16px;border:0;border-radius:12px;font:inherit;font-weight:800;color:#06231c;cursor:pointer;background:linear-gradient(90deg,#00e5a8,#ffd23f)}
      .ctl2{margin-top:8px}.ctl2 button.chb{position:relative;width:100%;font:inherit;font-size:.88rem;font-weight:700;padding:9px 10px;border-radius:10px;border:1px solid #00e5a855;background:linear-gradient(90deg,#00e5a81a,#ffd23f14);color:var(--text);cursor:pointer;transition:background .15s}
      .ctl2 button.chb:hover{background:linear-gradient(90deg,#00e5a833,#ffd23f26)}
      .ci{width:1.7em;height:1.7em;vertical-align:-.45em;margin-right:8px;filter:drop-shadow(0 0 6px #00e5a855)}
      #wchat .chi{display:grid;place-items:center}#wchat .chi .ci{width:30px;height:30px;margin:0}
      .cbd{display:none;margin-left:8px;min-width:20px;padding:1px 6px;border-radius:999px;background:#ff4d6d;color:#fff;font-style:normal;font-size:.72rem;font-weight:800;animation:wpu 1.6s infinite}
      .wcard.hasu{border-color:#ff6b9a;box-shadow:0 0 0 1px #ff6b9a88,0 0 26px #ff6b9a30}
      #wtoast{position:fixed;left:16px;bottom:16px;z-index:80;display:none;max-width:min(360px,calc(100vw - 32px));padding:12px 16px;border-radius:14px;background:#171e45;border:1px solid #ff6b9a88;box-shadow:0 14px 40px #000a;cursor:pointer;font-size:.9rem}
      #wtoast.on{display:block;animation:wup .25s ease both}#wtoast b{display:block;margin-bottom:2px}
      @media (max-width:640px){#wbar .grp+.grp{padding-left:0;border-left:0}.kp .back{margin-left:0}.watchgrid{grid-template-columns:1fr}}
    </style>
    <script>(function(){
      // Die Seite animiert <main> (transform bleibt danach stehen): dann waere "fixed" relativ zu <main> und das Vollbild sitzt zu tief. Darum direkt an <body> haengen.
      ['wquad', 'wbig', 'wchat', 'wtoast'].forEach(function(i){ var e = document.getElementById(i); if (e && e.parentNode !== document.body) document.body.appendChild(e); });
      var big = document.getElementById('wbig'), bimg = document.getElementById('bimg'), bspin = big.querySelector('.spin'), bname = document.getElementById('bname'), bfps = document.getElementById('bfps'), bsel = document.getElementById('bsel');
      var box = document.getElementById('wcards'), stat = document.getElementById('wstat'), wmode = document.getElementById('wmode'), wload = document.getElementById('wload'), wreset = document.getElementById('wreset');
      var showLx = false, showOff = false, adminDown = false, sseDown = false, lastList = [], fails = 0, cards = {}, last = {}, cnt = {}, fpsNow = {}, st = { focus: '', fps: 10, level: 0 }, bigId = '', prev = null, bigLast = 0, bigCnt = 0;
      function ago(iso){ var s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); return s < 2 ? 'gerade eben' : s + ' Sek. her'; }
      function nameOf(d){ return (d && (d.alias || d.who)) || 'Unbekannt'; }
      function ctl(focus, fps){
        return fetch('/moki/watch/ctl', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: 'focus=' + encodeURIComponent(focus) + '&fps=' + fps })
          .then(function(r){ return r.json(); }).then(function(s){ applyState(s); }).catch(function(){ stat.textContent = '⚠ Einstellung nicht übernommen'; });
      }
      function applyState(s){
        st = s;
        var fc = s.focus && cards[s.focus] ? nameOf(cards[s.focus]._d) : (s.focus ? 'ein Gerät' : '');
        wmode.textContent = s.focus ? 'Fokus: ' + fc + ' · ' + s.fps + ' Bilder/s – alle anderen pausiert' : 'Alle normal (bis 10 Bilder/s)';
        wmode.className = 'pill' + (s.focus ? ' focus' : '');
        wreset.style.display = s.focus ? '' : 'none';
        var lv = s.level | 0;
        wload.textContent = lv === 0 ? 'Render: ruhig' : 'Render: gedrosselt (Stufe ' + lv + ' von 3)' + (s.lag > 80 ? ' – hohe Last' : '');
        wload.className = 'pill ' + (lv === 0 ? 'ok' : lv < 3 ? 'warn' : 'bad');
        wload.title = 'Verzögerung ' + s.lag + ' ms · Speicher ' + s.rss + ' MB · Eingang ' + s.kbps + ' KB/s · Geräte ' + s.n;
        Object.keys(cards).forEach(function(id){
          var c = cards[id], fo = s.focus === id, pz = !!s.focus && !fo;
          c.classList.toggle('fo', fo); c.classList.toggle('pz', pz);
          var sel = c.querySelector('select'); if (sel && document.activeElement !== sel) sel.value = fo ? String(s.fps) : 'auto';
          var fb = c.querySelector('.fb'); fb.classList.toggle('on', fo); fb.textContent = fo ? '🎯 Fokus aus' : '🎯 Fokus';
        });
      }
      wreset.onclick = function(){ ctl('', 10); };
      function reloadAll(mode){
        if (mode === 'all' && !confirm('Wirklich bei ALLEN die Seite neu laden? Wer gerade spielt, verliert den Spielstand, falls das Spiel ihn nicht speichert.')) return;
        fetch('/moki/watch/reload', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: 'mode=' + mode })
          .then(function(r){ if (!r.ok) throw 0; return r.json(); })
          .then(function(j){ stat.textContent = '✔ Neu-Laden gesendet (' + (mode === 'idle' ? 'nur wer nicht spielt' : 'alle') + '). Geräte mit der neuen Version laden innerhalb weniger Sekunden neu.'; setTimeout(function(){ if (/✔/.test(stat.textContent)) stat.textContent = ''; }, 8000); })
          .catch(function(){ stat.textContent = '⚠ Neu-Laden konnte nicht gesendet werden'; });
      }
      document.getElementById('wrl').onclick = function(){ reloadAll('all'); };
      document.getElementById('wrli').onclick = function(){ reloadAll('idle'); };
      function devReload(id, mode, silent){
        if (mode === 'page' && !silent && !confirm('Seite bei diesem Gerät neu laden? Ein laufendes Spiel startet dann neu.')) return;
        fetch('/moki/watch/devreload', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: 'd=' + encodeURIComponent(id) + '&mode=' + mode })
          .then(function(r){ if (!r.ok) throw 0; if (silent) return; stat.textContent = mode === 'page' ? '✔ Seite wird bei dem Gerät neu geladen …' : '✔ Bild wird neu gestartet …'; setTimeout(function(){ if (/✔/.test(stat.textContent)) stat.textContent = ''; }, 5000); })
          .catch(function(){ if (!silent) stat.textContent = '⚠ Konnte nicht gesendet werden'; });
        try { startES(); } catch (e) {}      // eigene Live-Verbindung gleich mit frisch aufbauen
        if (!silent) bspin.classList.add('on');
      }
      var heal = {};   // je Geraet: wie oft automatisch neu gestartet, wann zuletzt
      function problemOf(id, d, kind, paused){
        if (kind || paused) return '';
        var g = (d.page || '').indexOf('Spielt') === 0, dg = (st.dg || {})[id], age = last[id] ? Date.now() - last[id] : 1e9;
        if (dg === 'game') return 'Das Gerät kann das Spiel nicht abbilden (Spiel lädt nicht, ist noch nicht gestartet oder blockiert die Aufnahme).';
        if (dg === 'ui') return 'Das Gerät kann die Oberfläche nicht abbilden (Bild-Bibliothek lädt nicht – Internet oder Blocker?).';
        if (dg === 'relay') return 'Das Gerät erreicht Render nicht (Internet schwach oder Dienst startet gerade).';
        if ((BLK[id] || 0) >= 6) return 'Das Bild bleibt schwarz – Spiel lädt noch oder ist hängen geblieben. Probiere „Seite neu“.';
        if (age > (g ? 6000 : 12000) && (g || age < 1e9 || (d.online !== false))) return 'Seit ' + (age > 1e8 ? 'dem Start' : Math.round(age / 1000) + ' s') + ' kommt kein Bild an.';
        return '';
      }
      // ---------- Multi-Ansicht (wie ein Video-Call): beliebig viele Geraete, je mehr, desto kleiner; Auswahl frei, nur Name und Bilder/s ----------
      var quad = document.getElementById('wquad'), qgrid = document.getElementById('qgrid'), qlist = document.getElementById('qlist'), qopen = false, qsel = {}, qt = {}, qkey = '', qls = 'moki-quad-sel';
      try { var sv = JSON.parse(localStorage.getItem(qls) || 'null'); if (sv && typeof sv === 'object') qsel = sv; } catch (e) {}
      function qSave(){ try { localStorage.setItem(qls, JSON.stringify(qsel)); } catch (e) {} }
      function qDevs(){
        var ids = Object.keys(cards);
        ids.sort(function(a, b){ var da = cards[a]._d, db = cards[b]._d, oa = da.online === false ? 1 : 0, ob = db.online === false ? 1 : 0; if (oa !== ob) return oa - ob; var ga = (da.page || '').indexOf('Spielt') === 0 ? 0 : 1, gb = (db.page || '').indexOf('Spielt') === 0 ? 0 : 1; if (ga !== gb) return ga - gb; return nameOf(da).localeCompare(nameOf(db)); });
        return ids;
      }
      function qChosen(ds){ return ds.filter(function(id){ return qsel[id] === 1 && cards[id]._d.online !== false; }); }
      function qLayout(n){      // Spalten so waehlen, dass die Kacheln (16:10) moeglichst gross werden
        var W = qgrid.clientWidth - 20, H = qgrid.clientHeight - 10, best = 1, bs = 0;
        for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), w = (W - 8 * (c - 1)) / c, h = (H - 8 * (r - 1)) / r, sz = Math.min(w, h * 1.6); if (sz > bs) { bs = sz; best = c; } }
        var rows = Math.ceil(n / best), tw = Math.floor(Math.min((W - 8 * (best - 1)) / best, ((H - 8 * (rows - 1)) / rows) * 1.6));
        qgrid.style.gridTemplateColumns = 'repeat(' + best + ',' + Math.max(60, tw) + 'px)';
        qgrid.style.gridAutoRows = Math.max(40, Math.floor(tw / 1.6)) + 'px';
      }
      function qUpdate(){
        var ds = qDevs(), key = ds.map(function(id){ return id + (qsel[id] ? '+' : '-') + (cards[id]._d.online === false ? 'o' : '') + nameOf(cards[id]._d); }).join('|');
        var on = qChosen(ds);
        if (key !== qkey) {
          qkey = key;
          qlist.innerHTML = '<div class="qa"><button type="button" data-a="all">Alle</button><button type="button" data-a="none">Keine</button></div>' + (ds.length ? ds.map(function(id){ var d = cards[id]._d, off = d.online === false;
            return '<div class="qi' + (qsel[id] ? ' on' : '') + '" data-id="' + id + '"><span class="bx">' + (qsel[id] ? '✓' : '') + '</span><span class="nm2">' + nameOf(d).replace(/[<>&"]/g, '') + '</span><small>' + (off ? 'offline' : (d.game ? d.game.replace(/[<>&"]/g, '') : '')) + '</small></div>'; }).join('') : '<div class="qe">Keine Geräte</div>');
          document.getElementById('qcnt').textContent = on.length;
        }
        // Kacheln anlegen/entfernen
        Object.keys(qt).forEach(function(id){ if (on.indexOf(id) < 0) { qt[id].remove(); delete qt[id]; } });
        on.forEach(function(id){
          if (!qt[id]) {
            var t = document.createElement('div'); t.className = 'qt'; t.innerHTML = '<div class="qw">Warte auf Bild …</div><img alt=""><span class="qn"></span>'; t.onclick = function(){ openBig(id); };
            var src = cards[id].querySelector('.pv img'); if (src && src.src) { var im0 = t.querySelector('img'); setImg(im0, src.src, id); im0.style.display = 'block'; t.querySelector('.qw').style.display = 'none'; }
            qt[id] = t;
          }
          var nm = qt[id].querySelector('.qn'), txt = nameOf(cards[id]._d), fp = fpsNow[id] || 0;
          nm.innerHTML = ''; nm.appendChild(document.createTextNode(txt)); var b = document.createElement('b'); b.textContent = fp + ' B/s'; nm.appendChild(b);
        });
        // Reihenfolge wie in der Liste
        on.forEach(function(id, i){ if (qgrid.children[i] !== qt[id]) qgrid.insertBefore(qt[id], qgrid.children[i] || null); });
        qLayout(Math.max(1, on.length));
        document.getElementById('qinfo').textContent = on.length ? '' : 'Wähle oben Geräte aus';
      }
      qlist.onclick = function(e){
        e.stopPropagation();   // sonst schliesst der Klick-Handler der Ansicht die Liste, weil der angeklickte Knopf beim Neuaufbau schon weg ist
        var a = e.target.closest && e.target.closest('[data-a]'), it = e.target.closest && e.target.closest('.qi');
        if (a) { qDevs().forEach(function(id){ if (a.getAttribute('data-a') === 'all') qsel[id] = 1; else delete qsel[id]; }); }
        else if (it) { var id = it.getAttribute('data-id'); if (qsel[id]) delete qsel[id]; else qsel[id] = 1; }
        else return;
        qSave(); qkey = ''; qUpdate();
      };
      document.getElementById('qpick').onclick = function(e){ e.stopPropagation(); qlist.classList.toggle('on'); };
      quad.addEventListener('click', function(e){ if (!qlist.contains(e.target) && e.target.id !== 'qpick' && !e.target.closest('#qpick')) qlist.classList.remove('on'); });
      function qOpen(){
        qopen = true; quad.style.display = 'flex'; qkey = '';
        if (!Object.keys(qsel).length) qDevs().forEach(function(id){ if (cards[id]._d.online !== false) qsel[id] = 1; });   // erster Start: alle, die online sind
        if (st.focus) ctl('', 10);       // Fokus aus: sonst pausieren alle anderen Geraete
        qUpdate();
      }
      function qClose(){ qopen = false; quad.style.display = 'none'; qlist.classList.remove('on'); Object.keys(qt).forEach(function(id){ qt[id].remove(); delete qt[id]; }); }
      document.getElementById('wq').onclick = qOpen;
      document.getElementById('qx').onclick = qClose;
      addEventListener('resize', function(){ if (qopen) qUpdate(); });
      addEventListener('keydown', function(e){ if (e.key === 'Escape' && qopen && !bigId) { if (qlist.classList.contains('on')) qlist.classList.remove('on'); else qClose(); } });
      function openBig(id){
        var c = cards[id]; if (!c) return;
        prev = { focus: st.focus, fps: st.fps };
        bigId = id; bigLast = 0; bigCnt = 0;
        bname.textContent = nameOf(c._d) + ' – ' + (c._d.page || '') + (c._d.game ? ': ' + c._d.game : '');
        var im = c.querySelector('img'); bimg.src = im ? im.src : ''; bspin.classList.add('on');
        big.style.display = 'flex';
        ctl(id, +bsel.value);
      }
      function closeBig(){
        if (!bigId) return; bigId = ''; big.querySelector('.bn')._k = null; big.style.display = 'none'; bimg.removeAttribute('src');
        var p = prev || { focus: '', fps: 10 }; prev = null;
        ctl(p.focus, p.fps);      // vorheriger Zustand zurueck: alle anderen senden wieder
      }
      document.getElementById('bclose').onclick = closeBig;
      document.getElementById('brb').onclick = function(){ if (bigId) devReload(bigId, 'img'); };
      document.getElementById('brp').onclick = function(){ if (bigId) devReload(bigId, 'page'); };
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeBig(); });
      bsel.onchange = function(){ if (bigId) ctl(bigId, +bsel.value); };
      // ---- Chat mit einem Geraet ----
      var chatId = '', thread = {}, unread = {}, cp = document.getElementById('wchat'), clist = cp.querySelector('.cl'), cin = cp.querySelector('input'), ctit = cp.querySelector('.ct'), toastEl = document.getElementById('wtoast'), toastT = 0, ac = null;
      function hhmm(t){ var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
      function ping(){ try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.value = .0001; o.connect(g); g.connect(ac.destination); var t = ac.currentTime; g.gain.exponentialRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.start(t); o.frequency.setValueAtTime(1175, t + .12); o.stop(t + .4); } catch (e) {} }
      function chatRender(){
        clist.innerHTML = '';
        var arr = thread[chatId] || [];
        if (!arr.length) { var e = document.createElement('div'); e.className = 'ce'; e.textContent = 'Schreib eine Nachricht. Sie erscheint sofort auf dem Bildschirm des Geräts, und die Antwort kommt hier an.'; clist.appendChild(e); }
        arr.forEach(function(m){ var b = document.createElement('div'); b.className = 'cm ' + (m.f === 'a' ? 'me' : 'th'); var x = document.createElement('span'); x.textContent = m.x; var tm = document.createElement('small'); tm.textContent = hhmm(m.t); b.appendChild(x); b.appendChild(tm); clist.appendChild(b); });
        clist.scrollTop = clist.scrollHeight;
      }
      function updBadges(){
        Object.keys(cards).forEach(function(id){ var c = cards[id], u = unread[id] || 0, b = c.querySelector('.cbd'); b.textContent = u; b.style.display = u ? 'inline-block' : 'none'; c.classList.toggle('hasu', !!u); });
      }
      function chatState(){
        if (!chatId) return;
        var c = cards[chatId]; if (c) ctit.textContent = nameOf(c._d) + ' · ' + (c._d.device_type || '');
        cp.classList.toggle('gone', !c || (c._d && c._d.online === false));
      }
      function toast(id, m){
        var c = cards[id]; toastEl.innerHTML = ''; var b = document.createElement('b'); b.innerHTML = '<svg class="ci" viewBox="0 0 24 24"><path d="M5 3h14a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3h-6.2L8 21.6v-4.1H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="url(#mgb)"/><circle cx="8" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="12" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="16" cy="10.2" r="1.5" fill="#0d1233"/></svg>'; b.appendChild(document.createTextNode((c ? nameOf(c._d) : 'Gerät') + ' antwortet')); var t = document.createElement('span'); t.textContent = m.x; toastEl.appendChild(b); toastEl.appendChild(t);
        toastEl.onclick = function(){ toastEl.classList.remove('on'); openChat(id); };
        toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function(){ toastEl.classList.remove('on'); }, 9000);
      }
      function chatAdd(id, m){
        var a = thread[id] || (thread[id] = []);
        if (a.some(function(x){ return x.n === m.n; })) return;
        a.push(m); a.sort(function(x, y){ return x.n - y.n; });
        if (chatId === id) chatRender();
        if (m.f === 'u' && chatId !== id) { unread[id] = (unread[id] || 0) + 1; ping(); toast(id, m); }
        else if (m.f === 'u') ping();
        updBadges();
      }
      function openChat(id){
        chatId = id; unread[id] = 0; toastEl.classList.remove('on'); cp.classList.add('on'); chatState(); chatRender(); updBadges();
        fetch('/moki/watch/msgs?d=' + encodeURIComponent(id), { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : []; }).then(function(l){ if (chatId === id) { thread[id] = l; chatRender(); } }).catch(function(){});
        setTimeout(function(){ cin.focus(); }, 50);
      }
      function closeChat(){ chatId = ''; cp.classList.remove('on'); }
      cp.querySelector('.cx').onclick = closeChat;
      cp.querySelector('form').onsubmit = function(e){
        e.preventDefault();
        var x = cin.value.trim(), id = chatId; if (!x || !id) return; cin.value = '';
        fetch('/moki/watch/msg', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: 'd=' + encodeURIComponent(id) + '&x=' + encodeURIComponent(x) })
          .then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(m){ chatAdd(id, m); })
          .catch(function(){ cin.value = x; stat.textContent = '⚠ Nachricht konnte nicht gesendet werden'; setTimeout(function(){ if (/Nachricht konnte/.test(stat.textContent)) stat.textContent = ''; }, 4000); });
      };
      var bcb = document.createElement('button'); bcb.type = 'button'; bcb.innerHTML = '<svg class="ci" viewBox="0 0 24 24"><path d="M5 3h14a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3h-6.2L8 21.6v-4.1H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="url(#mgb)"/><circle cx="8" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="12" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="16" cy="10.2" r="1.5" fill="#0d1233"/></svg>Chat'; bcb.onclick = function(){ if (bigId) openChat(bigId); };
      big.querySelector('.bh').insertBefore(bcb, document.getElementById('bclose'));
      setInterval(chatState, 1000);
      var ICON = {
        off: '<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z"/><path d="M15 3.5h3.5L15 7h3.5"/>',
        wifi: '<path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.7 12.6a10 10 0 0 1 12.6 0"/><path d="M9 16.1a5 5 0 0 1 6 0"/><circle cx="12" cy="19.6" r="1.1"/><path d="M3.5 3.5l17 17"/>',
        tab: '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="M3 9.2h18"/><path d="M8.5 14.5h7"/>'
      };
      function devIcon(t){ t = t || ''; return /iPhone|Handy/.test(t) ? '📱' : /iPad|Tablet/.test(t) ? '📲' : /Mac|Windows|Linux/.test(t) ? '🖥️' : '💻'; }
      function dur(sec){ sec = Math.max(0, Math.round(sec)); if (sec < 60) return sec + ' Sek.'; if (sec < 3600) return Math.round(sec / 60) + ' Min.'; var h = Math.floor(sec / 3600); return h + ' Std. ' + Math.round((sec % 3600) / 60) + ' Min.'; }
      function ageOf(d){ return (d.age_s || 0) + (Date.now() - (d._f || Date.now())) / 1000; }
      function kindOf(id, d){
        if (adminDown) return 'admin';
        if (d.online === false) return 'off';
        if (ageOf(d) > 10 && !(last[id] && Date.now() - last[id] < 4000)) return 'lost';
        if (/Hintergrund/.test(d.page || '') && !(last[id] && Date.now() - last[id] < 4000)) return 'bg';   // kommen noch Live-Bilder, ist der Tab sichtbar (Text kann veraltet sein)
        return '';
      }
      function setBanner(el, kind, d, big){
        var key = kind + '|' + (kind === 'off' ? Math.floor(ageOf(d) / 5) : '');
        if (el._k === key) return; el._k = key;
        if (!kind) { el.className = 'bn'; el.innerHTML = ''; return; }
        var ic = kind === 'off' ? ICON.off : kind === 'tab' || kind === 'bg' ? ICON.tab : ICON.wifi, t, sub, where = (d && d.page ? d.page + (d.game ? ': ' + d.game : '') : '');
        if (kind === 'admin') { t = 'Deine Verbindung ist weg'; sub = 'Keine Verbindung zu Render. Die Übertragung pausiert, ich versuche es weiter …'; }
        else if (kind === 'off') { t = 'Offline'; sub = (d.page === 'Verlässt die Seite' ? 'Hat Moki verlassen' : 'zuletzt gesehen vor ' + dur(ageOf(d))) + (where && d.page !== 'Verlässt die Seite' ? ' · ' + where : ''); }
        else if (kind === 'lost') { t = 'Verbindung unterbrochen'; sub = 'Das Gerät meldet sich gerade nicht (Netz weg oder Seite eingefroren). Warte auf Signal …'; }
        else { t = 'Tab im Hintergrund'; sub = 'Solange Moki nicht im Vordergrund ist, kommen keine Bilder.'; }
        el.className = 'bn on k-' + kind + (kind === 'off' ? '' : ' ov');
        el.innerHTML = '<div class="bx"><svg class="ic" viewBox="0 0 24 24">' + ic + '</svg><div class="bm">moki</div><div class="bt"></div><div class="bs"></div></div>';
        el.querySelector('.bt').textContent = t; el.querySelector('.bs').textContent = sub;
      }
      function render(all){
        lastList = all;
        var isLx = function(d){ return /^Linux/.test(d.device_type || ''); };
        var lxN = all.filter(isLx).length;
        document.getElementById('wlx').textContent = showLx ? 'Linux-Geräte ausblenden (' + lxN + ')' : 'Linux-Geräte einblenden (' + lxN + ')';
        all = all.filter(function(d){ return showLx || !isLx(d); });
        var kOn = all.filter(function(d){ return d.online !== false; }), kPl = kOn.filter(function(d){ return /^Spielt/.test(d.page || ''); });
        document.getElementById('kon').textContent = kOn.length; document.getElementById('kpl').textContent = kPl.length; document.getElementById('kof').textContent = all.length - kOn.length;
        document.getElementById('woff').classList.toggle('act', showOff); document.getElementById('wlx').classList.toggle('act', showLx);
        var offN = all.filter(function(d){ return d.online === false; }).length;
        document.getElementById('woff').textContent = showOff ? 'Offline-Geräte ausblenden (' + offN + ')' : 'Offline-Geräte anzeigen (' + offN + ')';
        var list = all.filter(function(d){ return d.online !== false || showOff; });
        var seen = {};
        if (!list.length) { box.innerHTML = '<p class="mut" id="wnone">' + (offN && !showOff ? 'Gerade ist niemand online. ' + offN + ' Gerät(e) sind offline – oben auf „Offline-Geräte anzeigen“ klicken.' : 'Gerade ist niemand auf Moki.') + '</p>'; cards = {}; return; }
        var none = document.getElementById('wnone'); if (none) none.remove(); var ld = box.querySelector('p.mut'); if (ld) ld.remove();
        list.forEach(function(d){
          seen[d.device_id] = 1;
          var c = cards[d.device_id], id = d.device_id;
          if (!c) {
            c = cards[id] = document.createElement('div'); c.className = 'wcard';
            c.innerHTML = '<div class="pv"><div class="ph">Warte auf Bild …</div><span class="bdg"></span><div class="perr"></div><div class="spin"></div><div class="bn"></div><div class="pgt"></div></div><div class="cb"><div class="r1"><i class="dot"></i><button type="button" class="nm"></button><span class="ag"></span></div><div class="dt"></div><div class="pg"></div></div>'
              + '<div class="ctl"><select title="Bilder pro Sekunde: stellt dieses Gerät in den Fokus, alle anderen pausieren"><option value="auto">Auto</option><option>1</option><option>2</option><option>5</option><option>10</option><option>15</option><option>20</option><option>30</option></select><button type="button" class="fb">🎯 Fokus</button><button type="button" class="vb">⛶ Vollbild</button><button type="button" class="rb" title="Bild bei diesem Gerät neu starten, falls es hängt oder nichts lädt">↻ Bild neu</button></div><div class="ctl2"><button type="button" class="chb"><svg class="ci" viewBox="0 0 24 24"><path d="M5 3h14a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3h-6.2L8 21.6v-4.1H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="url(#mgb)"/><circle cx="8" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="12" cy="10.2" r="1.5" fill="#0d1233"/><circle cx="16" cy="10.2" r="1.5" fill="#0d1233"/></svg>Nachricht schreiben<i class="cbd"></i></button></div>';
            box.appendChild(c);
            c.querySelector('.nm').onclick = function(){
              var d0 = c._d, cur = d0.alias || d0.who || '';
              var n = prompt('Name für dieses Gerät (leer lassen = Namen entfernen):', cur);
              if (n === null) return;
              fetch('/moki/watch/name', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'device=' + encodeURIComponent(d0.device_id) + '&name=' + encodeURIComponent(n) }).then(function(){ tick(); });
            };
            c.querySelector('.pv').onclick = function(){ openBig(id); };
            c.querySelector('.vb').onclick = function(){ openBig(id); };
            c.querySelector('.rb').onclick = function(){ devReload(id, 'img'); };
            c.querySelector('.chb').onclick = function(){ openChat(id); };
            (function(){ var bb = document.createElement('button'); bb.type = 'button'; bb.className = 'sec'; bb.textContent = 'Sperren'; bb.style.cssText = 'margin-top:6px;width:100%'; bb.onclick = function(ev){ ev.stopPropagation(); openBan(c._d); }; c.querySelector('.cb').appendChild(bb); })();
            c.querySelector('.fb').onclick = function(){ if (st.focus === id) ctl('', 10); else ctl(id, 10); };
            c.querySelector('select').onchange = function(){ var v = this.value; if (v === 'auto') { if (st.focus === id) ctl('', 10); } else ctl(id, +v); };
            applyState(st);
          }
          c._d = d;
          var pv = c.querySelector('.pv'), im = pv.querySelector('img');
          if (d.img && !(last[id] && Date.now() - last[id] < 3000)) {
            if (!im) { im = document.createElement('img'); im.alt = ''; pv.replaceChild(im, pv.querySelector('.ph')); }
            if (im.getAttribute('data-at') !== d.img_at) { setImg(im, d.img, id); im.setAttribute('data-at', d.img_at); }
          }
          var nmEl = c.querySelector('.nm'), nm = d.alias || d.who;
          nmEl.textContent = nm ? nm + (d.alias && d.who && d.alias !== d.who ? ' (' + d.who + ')' : '') : 'Unbekannt – benennen ✎';
          nmEl.className = nm ? 'nm' : 'nm unk';
          c.querySelector('.dt').textContent = devIcon(d.device_type) + ' ' + (d.device_type || '');
          var pgTxt = (d.page || '') + (d.game ? ': ' + d.game : ''), pgEl = c.querySelector('.pg'); pgEl.textContent = pgTxt; pgEl.style.display = pgTxt ? '' : 'none';
          c.querySelector('.pgt').textContent = d.game || (d.page || '');
          c.querySelector('.ag').textContent = d.online === false ? 'zuletzt gesehen vor ' + dur(ageOf(d)) : ago(d.updated_at) + (fpsNow[id] ? ' · ' + fpsNow[id] + ' Bilder/s' : '');
          c.querySelector('.ctl').style.display = d.online === false ? 'none' : ''; c.querySelector('.ctl2').style.display = d.online === false ? 'none' : '';
        });
        updBadges();
        Object.keys(cards).forEach(function(k){ if (!seen[k]) { cards[k].remove(); delete cards[k]; delete last[k]; if (bigId === k) closeBig(); if (st.focus === k) ctl('', 10); } });
        applyState(st);
      }
      var dbSel = null, dbAll = [];
      function H(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
      function dbName(d){ return (d.alias || d.who || (d.accs && d.accs[0]) || 'Unbekannt') + ' · ' + (d.type || d.device_type || 'Gerät'); }
      function dbShow(){ var o = document.getElementById('dbm'); o.hidden = false; dbLoad(); }
      function dbPick(d){ dbSel = d; document.getElementById('dbsel').innerHTML = '<b>' + H(dbName(d)) + '</b><small class="mut"> Kennung ' + H(d.device_id.slice(0, 6)) + '…' + (d.accs && d.accs.length ? ' · Konten: ' + H(d.accs.join(', ')) : '') + '</small>'; document.getElementById('dbs').disabled = false; document.getElementById('dbm2').textContent = ''; }
      function openBan(d){ dbShow(); dbPick(d); }
      function dbLoad(){
        fetch('/moki/devban/list', { cache: 'no-store' }).then(function(r){ if (r.status === 401) { location.href = '/'; throw 0; } return r.json(); }).then(function(j){
          dbAll = j.devices || []; var bs = j.bans || [];
          document.getElementById('dbb').innerHTML = bs.length ? bs.map(function(b){ return '<div class="dbi dbn"><div><b>' + H(b.label || b.device_id.slice(0, 8)) + '</b><small>' + H(b.reason) + ' · ' + (b.started ? (b.until ? 'bis ' + new Date(b.until).toLocaleString('de-DE') : 'dauerhaft') : 'wartet auf den nächsten Besuch') + '</small></div><button type="button" class="sec" data-un="' + H(b.device_id) + '">Aufheben</button></div>'; }).join('') : '<p class="mut">Keine aktive Sperre.</p>';
          dbList();
        }).catch(function(e){ if (e !== 0) document.getElementById('dbl').innerHTML = '<p class="mut">Geräteliste lässt sich gerade nicht laden.</p>'; });
      }
      function dbList(){
        var q = document.getElementById('dbq').value.trim().toLowerCase();
        var l = dbAll.filter(function(d){ return !q || (dbName(d) + ' ' + (d.accs || []).join(' ')).toLowerCase().indexOf(q) >= 0; }).slice(0, 150);
        document.getElementById('dbl').innerHTML = l.length ? l.map(function(d, i){ return '<div class="dbi' + (d.banned ? ' dbn' : '') + '"><div><span class="dot' + (d.online ? ' on' : '') + '"></span><b>' + H(dbName(d)) + '</b><small>' + (d.online ? 'online' : 'zuletzt ' + new Date(d.last_ms).toLocaleString('de-DE')) + (d.accs && d.accs.length ? ' · ' + H(d.accs.join(', ')) : '') + '</small></div>' + (d.banned ? '<span class="pill">gesperrt</span>' : '<button type="button" class="sec" data-pk="' + H(d.device_id) + '">Auswählen</button>') + '</div>'; }).join('') : '<p class="mut">Keine Geräte gefunden.</p>';
      }
      document.body.appendChild(document.getElementById('dbm'));
      document.getElementById('wdb').onclick = dbShow;
      document.getElementById('dbc').onclick = function(){ document.getElementById('dbm').hidden = true; };
      document.getElementById('dbq').oninput = dbList;
      document.getElementById('dbm').addEventListener('click', function(e){
        var t = e.target; if (t.id === 'dbm') { t.hidden = true; return; }
        var pk = t.getAttribute && t.getAttribute('data-pk'), un = t.getAttribute && t.getAttribute('data-un');
        if (pk) { var d = dbAll.filter(function(x){ return x.device_id === pk; })[0]; if (d) dbPick(d); }
        if (un && confirm('Sperre für dieses Gerät aufheben?')) fetch('/moki/devban', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: 'act=unban&device=' + encodeURIComponent(un) }).then(function(){ dbLoad(); });
      });
      document.getElementById('dbf').onsubmit = function(e){
        e.preventDefault(); if (!dbSel) return;
        if (!confirm('Dieses Gerät wirklich sperren?\\n' + dbName(dbSel))) return;
        var body = 'act=ban&device=' + encodeURIComponent(dbSel.device_id) + '&label=' + encodeURIComponent(dbName(dbSel)) + '&reason=' + encodeURIComponent(document.getElementById('dbr').value) + '&extra=' + encodeURIComponent(document.getElementById('dbe').value) + '&secs=' + document.getElementById('dbd').value + '&when=' + document.getElementById('dbw').value;
        fetch('/moki/devban', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-mw-admin': '1' }, body: body }).then(function(r){ return r.json(); }).then(function(j){
          document.getElementById('dbm2').textContent = j.ok ? ' Gesperrt.' : j.err === 'protected' ? ' Dieses Gerät gehört zu Anton oder einem Dev-Konto und lässt sich nicht sperren.' : ' Das hat nicht geklappt.';
          if (j.ok) { dbSel = null; document.getElementById('dbs').disabled = true; document.getElementById('dbsel').textContent = 'Kein Gerät gewählt. Wähle unten eins aus.'; dbLoad(); }
        }).catch(function(){ document.getElementById('dbm2').textContent = ' Das hat nicht geklappt.'; });
      };
      function tick(){
        fetch('/moki/watch/data', { cache: 'no-store' }).then(function(r){
          if (r.status === 401) { location.href = '/'; throw 0; }
          if (!r.ok) throw new Error('x'); return r.json();
        }).then(function(l){ fails = 0; if (!/✔/.test(stat.textContent)) stat.textContent = ''; var t = Date.now(); l.forEach(function(d){ d._f = t; }); render(l); })
        .catch(function(e){ if (e === 0) return; if (e && e.message === 'x') { stat.textContent = '⚠ Moki-Datenbank antwortet gerade nicht, zeige letzten Stand …'; return; } fails++; stat.textContent = '⚠ Verbindung gestört (' + fails + '), zeige letzten Stand …'; });
      }
      // Bild erst laden, dann tauschen (kein Flackern/Leerbild); waehrend eines Ladens zaehlt nur das neueste Bild
      var BLK = {}, bcv = document.createElement('canvas'); bcv.width = 24; bcv.height = 15;
      function darkCheck(t, id){      // Bild fast komplett schwarz? Mehrere in Folge = Meldung
        if (!id) return;
        try {
          var x = bcv.getContext('2d', { willReadFrequently: true }); x.drawImage(t, 0, 0, 24, 15);
          var d = x.getImageData(0, 0, 24, 15).data, mx = 0; for (var i = 0; i < d.length; i += 4) { var v = d[i] + d[i + 1] + d[i + 2]; if (v > mx) mx = v; }
          BLK[id] = mx < 36 ? (BLK[id] || 0) + 1 : 0;
        } catch (e) {}
      }
      function setImg(el, src, id){
        if (el._pend) { el._next = src; el._nid = id; return; }
        el._pend = 1; var t = new Image();
        t.onload = t.onerror = function(ev){ if (ev && ev.type === 'load') { el.src = src; darkCheck(t, id); } el._pend = 0; if (el._next) { var n = el._next; el._next = null; setImg(el, n, el._nid); } };
        t.src = src;
      }
      // Anti-Lag beim Zuschauen: Bilder kommen im Netz ungleichmaessig (Schuebe/Pausen). Statt sie sofort zu zeigen, werden sie kurz
      // gepuffert und im gleichmaessigen Takt abgespielt: etwas mehr Verzoegerung, dafuer ruckelfrei. Staut sich der Puffer, holt er auf.
      function playImg(el, src, id){
        var now = Date.now(), q = el._q || (el._q = []);
        if (now - (el._la || 0) > 1500) { el._primed = 0; q.length = 0; }
        if (el._la) { var d = Math.min(500, now - el._la); el._iv = el._iv ? el._iv * 0.85 + d * 0.15 : d; }
        el._la = now; q.push(src); if (q.length > 8) q.splice(0, q.length - 3);
        if (!el._pt) pump(el, id);
      }
      function pump(el, id){
        el._pt = 0; var q = el._q; if (!q || !q.length) return;
        if (!el._primed && q.length < 2) { el._primed = 1; el._pt = setTimeout(function(){ pump(el, id); }, 140); return; }
        el._primed = 1;
        var src = q.shift(); setImg(el, src, id);
        var iv = Math.max(25, Math.min(350, el._iv || 100)); if (q.length > 3) iv *= 0.6; else if (q.length === 0) iv *= 1.1;
        el._pt = setTimeout(function(){ pump(el, id); }, iv);
      }
      // Empfangsbestaetigung fuer die Fluss-Steuerung des Servers (siehe winOf)
      var vid = '', lastN = 0, ackN = 0, ackBusy = false, ackT = 0;
      function sendAck(){
        if (!vid || ackBusy || lastN === ackN) return;
        ackBusy = true; var n = lastN;
        fetch('/moki/watch/ack?v=' + vid + '&n=' + n, { method: 'POST', headers: { 'x-mw-admin': '1' }, cache: 'no-store' })
          .then(function(){ ackN = n; }).catch(function(){}).then(function(){ ackBusy = false; if (lastN !== ackN) sendAck(); });
      }
      setInterval(sendAck, 120);
      var es = null, lastEv = Date.now();
      function startES(){${CF ? " return;" : ""}
      try {
        if (es) { try { es.close(); } catch (e) {} }
        lastEv = Date.now();
        es = new EventSource('/moki/watch/live'); vid = ''; lastN = 0; ackN = 0;
        es.addEventListener('hello', function(m){ try { vid = JSON.parse(m.data).v; } catch (e) {} });
        es.onmessage = function(m){
          lastEv = Date.now();
          var f; try { f = JSON.parse(m.data); } catch (e) { return; }
          if (f.n) { lastN = f.n; if (lastN - ackN >= 2) sendAck(); }
          last[f.id] = Date.now(); cnt[f.id] = (cnt[f.id] || 0) + 1;
          if (f.id === bigId) { playImg(bimg, f.img, f.id); bigLast = Date.now(); bigCnt++; }
          if (qopen && qt[f.id]) { var qim = qt[f.id].querySelector('img'); playImg(qim, f.img, f.id); qim.style.display = 'block'; var qw = qt[f.id].querySelector('.qw'); if (qw) qw.style.display = 'none'; }
          var c = cards[f.id]; if (!c) return;
          var pv = c.querySelector('.pv'), im = pv.querySelector('img');
          if (!im) { im = document.createElement('img'); im.alt = ''; pv.replaceChild(im, pv.querySelector('.ph')); }
          playImg(im, f.img, f.id); im.setAttribute('data-at', 'live');
        };
        es.onopen = function(){ sseDown = false; }; es.onerror = function(){ sseDown = true; };
        es.addEventListener('st', function(m){ lastEv = Date.now(); try { applyState(JSON.parse(m.data)); } catch (e) {} });
        es.addEventListener('msg', function(m){ try { var j = JSON.parse(m.data); chatAdd(j.d, { n: j.n, f: j.f, t: j.t, x: j.x }); } catch (e) {} });
      } catch (e) {}
      }
      startES();
      // Verbindung ohne Lebenszeichen (haengende/halb tote Leitung) oder Tab wieder sichtbar: neu verbinden
      setInterval(function(){ if (Date.now() - lastEv > 8000) { sseDown = ${!CF}; startES(); } }, 3000);
      document.addEventListener('visibilitychange', function(){ if (!document.hidden && Date.now() - lastEv > 3000) startES(); });
      addEventListener('online', function(){ startES(); });
      // Banner (offline / Verbindung unterbrochen / Tab im Hintergrund / eigene Verbindung weg), Ladesymbol, "pausiert"-Hinweis
      function refreshState(){
        adminDown = navigator.onLine === false || sseDown || fails >= 2;
        var now = Date.now();
        Object.keys(cards).forEach(function(id){
          var c = cards[id], d = c._d, paused = !!st.focus && st.focus !== id, kind = kindOf(id, d);
          setBanner(c.querySelector('.bn'), kind, d); c.setAttribute('data-k', kind || 'on'); c.querySelector('.pgt').style.display = kind ? 'none' : '';
          var game = (d.page || '').indexOf('Spielt') === 0, stale = !last[id] || now - last[id] > (game ? 2500 : 5000);
          c.querySelector('.spin').classList.toggle('on', !paused && stale && !kind);
          var bd = c.querySelector('.bdg');
          if (kind) bd.style.display = 'none';
          else if (paused) { bd.style.display = 'block'; bd.textContent = '⏸ pausiert'; }
          else if (st.focus === id) { bd.style.display = 'block'; bd.textContent = '🎯 ' + (fpsNow[id] || 0) + ' / ' + st.fps + ' Bilder/s'; }
          else bd.style.display = 'none';
        });
        Object.keys(cards).forEach(function(id){
          var c = cards[id], d = c._d, kind = kindOf(id, d), paused = !!st.focus && st.focus !== id;
          var msg = d.online === false ? '' : problemOf(id, d, kind, paused), pe = c.querySelector('.perr');
          pe.textContent = msg; pe.style.display = msg ? 'block' : 'none';
          // automatisch helfen: Bild beim Geraet neu starten (hoechstens alle 20 s, 3 Versuche), danach nur noch die Meldung
          var h = heal[id] || (heal[id] = { n: 0, at: 0 });
          if (!msg) { if (last[id] && Date.now() - last[id] < 3000) h.n = 0; }
          else if (h.n < 3 && Date.now() - h.at > 20000 && !adminDown) { h.n++; h.at = Date.now(); devReload(id, 'img', true); }
          if (id === bigId) { var bp = big.querySelector('.perr'); bp.textContent = msg ? msg + (h.n >= 3 ? ' Automatische Versuche erschöpft – „Seite neu“ probieren.' : ' Starte automatisch neu …') : ''; bp.style.display = msg ? 'block' : 'none'; }
        });
        if (bigId && cards[bigId]) { var bd2 = cards[bigId]._d, bk = kindOf(bigId, bd2); setBanner(big.querySelector('.bn'), bk, bd2, true); bspin.classList.toggle('on', !bk && (!bigLast || now - bigLast > 2500)); }
        else bspin.classList.toggle('on', false);
        if (adminDown) stat.textContent = '⚠ Deine Verbindung zu Render ist weg – die Bilder pausieren, bis sie wieder da ist.';
        else if (/Deine Verbindung/.test(stat.textContent)) stat.textContent = '';
      }
      setInterval(function(){ refreshState(); if (qopen) qUpdate(); }, 500);
      addEventListener('online', refreshState); addEventListener('offline', refreshState);
      document.getElementById('woff').onclick = function(){ showOff = !showOff; render(lastList); };
      document.getElementById('wlx').onclick = function(){ showLx = !showLx; render(lastList); };
      setInterval(function(){
        fpsNow = {}; Object.keys(cnt).forEach(function(k){ fpsNow[k] = Math.round(cnt[k] / 2 * 10) / 10; }); cnt = {};
        if (bigId) { bfps.textContent = Math.round(bigCnt / 2 * 10) / 10 + ' Bilder/s'; bigCnt = 0; }
      }, 2000);
      tick(); setInterval(tick, 5000);
    })()</script>`);
}

// ---------- Statistik: Aufrufe, Besuche, gespielte Spiele und Spielzeit (anonyme Tageszaehler aus moki_stats_daily) ----------
const berlinDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(d);
const fmtShort = (sec) => { sec = Math.round(Number(sec) || 0); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? `${h} Std ${m} Min` : m ? `${m} Min ${sec % 60} Sek` : `${sec} Sek`; };
async function statsSection(showLinux) {
  let rows;
  try { rows = await rpc("moki_admin_stats", { p_admin: DB_SECRET, p_days: 14 }); }
  catch (e) { return `<div class="card"><h2>Statistik</h2><div class="err">Statistik nicht erreichbar: ${esc(e.message)}</div></div>`; }
  // Linux-Geräte werden auf Moki getrennt gezählt (Messwert + "_lx"). Standard: ausgeblendet, per Schalter dazurechnen.
  const lxRows = rows.filter((r) => /_lx$/.test(r.metric)), lxViews = lxRows.filter((r) => r.metric === "view_lx").reduce((a, r) => a + Number(r.n), 0);
  rows = showLinux ? rows.map((r) => (/_lx$/.test(r.metric) ? { ...r, metric: r.metric.replace(/_lx$/, "") } : r)) : rows.filter((r) => !/_lx$/.test(r.metric));
  const days = []; for (let i = 0; i < 14; i++) days.push(berlinDate(new Date(Date.now() - i * 86400000)));
  const today = days[0], week = days[6];
  const on = (metric, day) => rows.filter((r) => r.metric === metric && r.day === day).reduce((a, r) => a + Number(r.n), 0);
  const byKey = (metric, from) => { const m = new Map(); for (const r of rows) if (r.metric === metric && r.day >= from) m.set(r.key, (m.get(r.key) || 0) + Number(r.n)); return m; };
  const sorted = (m) => [...m].sort((a, b) => b[1] - a[1]);
  const kpi = (v, label) => `<div class="kpi"><b>${v}</b><span>${label}</span></div>`;
  const t = (m) => on(m, today);
  const kpis = kpi(t("view"), "Aufrufe heute") + kpi(t("session"), "Besuche heute") + kpi(t("newvisitor"), "Neue Besucher") + kpi(t("play"), "Spiele gestartet") + kpi(fmtShort(t("secs")), "Spielzeit gesamt") + kpi(t("intro"), "Einleitung gesehen") + kpi(t("random"), "Zufall-Klicks") + kpi(t("share"), "Geteilt");
  const dayRows = days.map((d) => `<tr><td>${esc(d === today ? "Heute" : d.split("-").reverse().join("."))}</td><td class="n">${on("view", d)}</td><td class="n">${on("session", d)}</td><td class="n">${on("newvisitor", d)}</td><td class="n">${on("play", d)}</td><td class="n">${esc(fmtShort(on("secs", d)))}</td></tr>`).join("");
  const p7 = byKey("play", week), s7 = byKey("secs", week), p1 = byKey("play", today), s1 = byKey("secs", today);
  const gameRows = sorted(p7).slice(0, 20).map(([g, n]) => { const sec = s7.get(g) || 0; return `<tr><td><b>${esc(g)}</b></td><td class="n">${p1.get(g) || 0}</td><td class="n">${esc(fmtShort(s1.get(g) || 0))}</td><td class="n">${n}</td><td class="n">${esc(fmtShort(sec))}</td><td class="n">${esc(fmtShort(Math.round(sec / n)))}</td></tr>`; }).join("");
  const list = (title, m) => { const a = sorted(m).slice(0, 8), max = Math.max(1, ...a.map((x) => x[1])); return `<div><h2>${title}</h2>${a.map(([k, v]) => `<div class="mut">${esc(k)} · ${v}</div><span class="bar" style="width:${Math.max(3, Math.round(v / max * 100))}%"></span>`).join("") || `<div class="mut">Noch keine Daten.</div>`}</div>`; };
  const hv = byKey("hour", week), hmax = Math.max(1, ...hv.values());
  const hours = Array.from({ length: 24 }, (_, i) => { const h = String(i).padStart(2, "0"), v = hv.get(h) || 0; return `<i style="height:${Math.max(2, Math.round(v / hmax * 100))}%" title="${h} Uhr: ${v}"></i>`; }).join("");
  return `<div class="card" id="stat"><h2>Statistik</h2><p style="margin:0 0 8px"><a class="btn sec" style="display:inline-block;padding:8px 14px;margin:0" href="/moki?linux=${showLinux ? 0 : 1}">${showLinux ? "Linux-Geräte ausblenden" : "Linux-Geräte einblenden"}</a> <span class="mut">${showLinux ? "Linux-Aufrufe sind in den Zahlen enthalten." : lxViews ? `Ohne ${lxViews} Linux-Aufrufe (14 Tage).` : "Linux-Aufrufe sind ausgeblendet."}</span></p><p class="mut">Anonyme Tageszähler ohne Personendaten, Tag nach deutscher Zeit. Die Spielzeit zählt nur, solange ein Spiel in Moki offen und der Tab sichtbar ist.</p>
    <div class="kpis">${kpis}</div>
    <h2>Letzte 14 Tage</h2><div class="scroll"><table><thead><tr><th>Tag</th><th class="n">Aufrufe</th><th class="n">Besuche</th><th class="n">Neu</th><th class="n">Spiele</th><th class="n">Spielzeit</th></tr></thead><tbody>${dayRows}</tbody></table></div>
    <h2 style="margin-top:16px">Top-Spiele (nach Starts in 7 Tagen)</h2><div class="scroll"><table><thead><tr><th>Spiel</th><th class="n">Heute</th><th class="n">Zeit heute</th><th class="n">7 Tage</th><th class="n">Zeit 7 Tage</th><th class="n">Ø je Start</th></tr></thead><tbody>${gameRows || `<tr><td colspan="6" class="mut">Noch keine Daten.</td></tr>`}</tbody></table></div>
    <div class="cols">${list("Geräte (7 Tage)", byKey("device", week))}${list("Kategorien (7 Tage)", byKey("cat", week))}${list("Herkunft (7 Tage)", byKey("ref", week))}</div>
    <h2 style="margin-top:16px">Uhrzeiten der Besuche (7 Tage)</h2><div class="hours">${hours}</div><div class="hl"><span>0</span><span>6</span><span>12</span><span>18</span><span>23 Uhr</span></div></div>`;
}

// ---------- Tester-Programm: Bewerbungen, Tester, Meldungen, bestaetigte Spiele ----------
const TESTER_CHECKS = { laedt: "Spiel lädt", start: "Startbildschirm erscheint", steuerung: "Steuerung funktioniert", fluessig: "Läuft flüssig", kein_fehler: "Kein Absturz / keine Fehlermeldung" };
async function testerSection() {
  const o = await rpc("moki_admin_tester_overview", { p_admin: DB_SECRET });
  const dt = (t) => esc(dtf.format(Date.parse(t)));
  const apps = (o.applications || []).map((a) => `<tr><td>${esc(a.name)}</td><td class="mut">Gerät ${esc(a.device)} · ${dt(a.created_at)}</td>
    <td><form method="post" action="/moki/act"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="act" value="app_accept"><button>Annehmen</button></form>
    <form method="post" action="/moki/act" onsubmit="return confirm('Bewerbung ablehnen? Das Gerät ist dann 48 Stunden gesperrt.')"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="act" value="app_reject"><button class="bad">Ablehnen</button></form></td></tr>`).join("");
  const testers = (o.testers || []).map((t) => `<tr><td>${esc(t.name || "(ohne Name)")}</td><td class="mut">Gerät ${esc(t.device)} · seit ${dt(t.accepted_at)} · ${t.reports} Meldungen</td>
    <td><form method="post" action="/moki/act" onsubmit="return confirm('Tester-Rang wirklich entziehen?')"><input type="hidden" name="id" value="${esc(t.device)}"><input type="hidden" name="act" value="revoke"><button class="bad">Rang entziehen</button></form></td></tr>`).join("");
  const reports = (o.reports || []).map((r) => {
    const checks = Object.entries(TESTER_CHECKS).map(([k, label]) => `<li>${r.checklist && r.checklist[k] ? "✔" : "✘"} ${esc(label)}</li>`).join("");
    const shot = r.screenshot && /^data:image\//.test(r.screenshot) ? `<a href="${esc(r.screenshot)}" target="_blank" rel="noopener"><img src="${esc(r.screenshot)}" alt="Screenshot" style="max-width:260px;border-radius:8px;display:block;margin:6px 0"></a>` : "";
    return `<tr><td><b>${esc(r.game_id)}</b><div class="mut">von ${esc(r.tester_name || "?")} · Gerät ${esc(r.device)} · ${dt(r.created_at)}</div></td>
      <td><ul style="margin:4px 0;padding-left:18px">${checks}</ul>${r.message ? `<div>${esc(r.message)}</div>` : ""}${shot}
      ${r.has_error ? `<span class="tag t-bad">Fehler gemeldet</span>` : `<span class="tag t-ok">ohne Fehler</span>`}</td>
      <td><form method="post" action="/moki/act">${`<input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="act" value="report_ok">`}<button>Funktioniert (bestätigen)</button></form>
      <form method="post" action="/moki/act"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="act" value="report_bad"><button class="sec">Nicht bestätigt</button></form></td></tr>`;
  }).join("");
  const confirmed = (o.confirmed || []).map((g) => `<tr><td><b>${esc(g)}</b></td><td><form method="post" action="/moki/act"><input type="hidden" name="id" value="${esc(g)}"><input type="hidden" name="act" value="unconfirm"><button class="sec">Als ungetestet zurücksetzen</button></form></td></tr>`).join("");
  const claims = (o.claims || []).map((c) => `<tr><td><b>${esc(c.game_id)}</b></td><td class="mut">Gerät ${esc(c.device)} prüft gerade</td><td><form method="post" action="/moki/act"><input type="hidden" name="id" value="${esc(c.game_id)}"><input type="hidden" name="act" value="release"><button class="sec">Prüfung freigeben</button></form></td></tr>`).join("");
  const none = (t) => `<tr><td colspan="3" class="mut">${t}</td></tr>`;
  return `<div class="card" id="test" style="border-color:var(--acc)"><h2>Tester-Bewerbungen (${(o.applications || []).length})</h2><div class="scroll"><table><tbody>${apps || none("Keine offenen Bewerbungen.")}</tbody></table></div></div>
    <div class="card"><h2>Meldungen zur Prüfung (${(o.reports || []).length})</h2><div class="scroll"><table><tbody>${reports || none("Keine offenen Meldungen.")}</tbody></table></div></div>
    <div class="card"><h2>Tester (${(o.testers || []).length})</h2><div class="scroll"><table><tbody>${testers || none("Noch keine Tester.")}</tbody></table></div></div>
    <div class="card"><h2>Bestätigt getestet (${(o.confirmed || []).length})</h2><div class="scroll"><table><tbody>${confirmed || none("Noch kein Spiel bestätigt.")}</tbody></table></div></div>
    <div class="card"><h2>Gerade in Prüfung (${(o.claims || []).length})</h2><div class="scroll"><table><tbody>${claims || none("Keine laufenden Prüfungen.")}</tbody></table></div></div>`;
}

// ---------- Konten sperren: Konto, Grund, Dauer, ab jetzt oder erst beim naechsten Besuch ----------
const GATE_TYPES = ["Windows-PC", "Mac", "Linux-PC", "iPad", "iPhone", "Android-Handy", "Android-Tablet", "Unbekanntes Gerät"];
async function gateSection() {
  let g; try { g = await rpc("moki_admin_gate_get", { p_admin: DB_SECRET }); } catch (e) { return `<div class="card" id="zugang"><h2>Geräte-Zugang</h2><p class="mut">Konnte nicht geladen werden. Wurde die Datenbank-Datei supabase/2026-12-geraete-zugang.sql ausgeführt?</p></div>`; }
  const on = new Set((g && g.types) || []);
  const boxes = GATE_TYPES.map((t, i) => `<label style="display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line,#ffffff1a);border-radius:10px;margin:0"><input type="checkbox" name="t_${i}" value="${esc(t)}"${on.has(t) ? " checked" : ""} style="width:auto"> ${esc(t)}</label>`).join("");
  return `<div class="card" id="zugang"><h2>Geräte-Zugang (${on.size} Art${on.size === 1 ? "" : "en"} nur mit Anmeldung)</h2>
    <p class="mut">Angehakte Geräte-Arten bekommen Moki nicht sofort geliefert. Sie sehen zuerst einen Anmelde-Bildschirm. Nur wer sich mit einem bestehenden Moki-Konto anmeldet (Registrieren geht dort nicht), darf auf die Seite. Bei allen anderen Geräten ändert sich nichts. Die Einstellung gilt, sobald die neue Seite hochgeladen ist, und nach dem Speichern sofort.</p>
    <form method="post" action="/moki/gate"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px">${boxes}</div>
      <label for="gt-m" style="margin-top:10px">Hinweis auf dem Anmelde-Bildschirm (optional)</label><input id="gt-m" name="msg" maxlength="200" value="${esc((g && g.msg) || "")}" placeholder="z. B. Moki ist auf diesem Gerät gerade nur mit Konto freigegeben.">
      <div style="margin-top:10px"><button>Speichern</button></div></form>
    <p class="mut">Die Geräte-Art wird am User-Agent des Browsers erkannt, das kann man fälschen. Ein iPad im Desktop-Modus zählt als iPad. Du selbst kommst immer mit deinem Konto durch.</p></div>`;
}
async function banSection() {
  let d; try { d = await rpc("moki_admin_ban_list", { p_admin: DB_SECRET }); } catch (e) { return `<div class="card" id="ban"><h2>Konten sperren</h2><p class="mut">Konnte nicht geladen werden. Wurde die Datei supabase/2026-12-ban.sql in Supabase ausgeführt?</p></div>`; }
  const dur = (s) => s == null ? "dauerhaft" : s >= 86400 ? Math.round(s / 86400) + " Tag(e)" : s >= 3600 ? Math.round(s / 3600) + " Std" : Math.round(s / 60) + " Min";
  const rows = (d.bans || []).map((b) => `<tr><td><b>${esc(b.name)}</b><div class="mut">${esc(b.reason || "")}</div></td>
    <td>${b.started ? `<span class="tag t-bad">aktiv</span>` : `<span class="tag">wartet auf nächsten Besuch</span>`}<div class="mut">${dur(b.secs)}${b.until ? " · bis " + esc(dtf.format(Date.parse(b.until))) : ""}</div></td>
    <td><form method="post" action="/moki/ban"><input type="hidden" name="act" value="unban"><input type="hidden" name="name" value="${esc(b.name)}"><button class="sec">Aufheben</button></form></td></tr>`).join("");
  const reasons = ["Schummeln oder Cheaten", "Beleidigung oder Mobbing", "Spam", "Unpassender Name oder Profil", "Betrug oder Missbrauch von Premium", "Sonstiges"].map((r) => `<option>${esc(r)}</option>`).join("");
  const durs = [["3600", "1 Stunde"], ["86400", "1 Tag"], ["259200", "3 Tage"], ["604800", "7 Tage"], ["2592000", "30 Tage"], ["perm", "Dauerhaft"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  return `<div class="card" id="ban" style="border-color:#ff6b6b"><h2>Konten sperren (${(d.bans || []).length} aktiv)</h2>
    <p class="mut">Ein gesperrtes Konto sieht auf Moki nur noch den Sperr-Bildschirm mit Grund und Restzeit und kann nichts mehr spielen. „Ab jetzt“ greift in Sekunden, auch wenn die Person gerade spielt. „Beim nächsten Besuch“ greift erst, wenn sie Moki das nächste Mal öffnet; die Dauer beginnt dann.</p>
    <form method="post" action="/moki/ban" onsubmit="return confirm('Dieses Konto wirklich sperren?')"><input type="hidden" name="act" value="ban">
      <div class="row"><div><label for="bn-n">Konto</label><input id="bn-n" name="name" list="bn-l" maxlength="20" required autocomplete="off" placeholder="Kontoname wählen oder tippen"><datalist id="bn-l">${(d.accounts || []).map((n) => `<option value="${esc(n)}">`).join("")}</datalist></div>
      <div><label for="bn-r">Grund</label><select id="bn-r" name="reason">${reasons}</select></div>
      <div><label for="bn-d">Dauer</label><select id="bn-d" name="secs">${durs}</select></div></div>
      <label for="bn-x" style="margin-top:8px">Zusatz zum Grund (optional, sieht die Person)</label><input id="bn-x" name="extra" maxlength="150">
      <div style="margin:10px 0"><label><input type="radio" name="when" value="now" checked style="width:auto"> Ab jetzt</label> &nbsp; <label><input type="radio" name="when" value="next" style="width:auto"> Erst beim nächsten Besuch</label></div>
      <button class="bad">Konto sperren</button></form>
    <div class="scroll" style="margin-top:14px"><table><tbody>${rows || `<tr><td class="mut">Keine aktiven Sperren.</td></tr>`}</tbody></table></div>
    <p class="mut">Gesperrt werden Konten, nicht Geräte. Anton und Dev-Konten lassen sich nicht sperren.</p></div>`;
}

// ---------- Chat-Meldungen (neues Moki-Design): gemeldete Chats und automatisch erkannte Verstoesse ----------
const CHAT_KIND = { hass: "Hass", drohung: "Drohung", gewalt: "Gewalt", grob: "Grob", sex: "Sexuelle Inhalte", beleidigung: "Beleidigung", privat: "Private Daten", link: "Link", spam: "Spam" };
async function chatPage(msg, err, all) {
  let list; try { list = await rpc("moki_admin_reports", { p_admin: DB_SECRET }); } catch (e) { return shell("Chat-Meldungen", `<h1>Chat-Meldungen</h1><div class="err">Die Meldungen konnten nicht geladen werden. Bitte gleich nochmal versuchen.</div>`); }
  list = Array.isArray(list) ? list : [];
  let locks = null; try { locks = await rpc("moki_admin_locks", { p_admin: DB_SECRET }); } catch (e) {}
  const left = (t) => { const m = Math.max(1, Math.ceil((Date.parse(t) - Date.now()) / 60000)); return m < 60 ? m + " Min" : Math.floor(m / 60) + " Std " + (m % 60) + " Min"; };
  const lockCard = `<div class="card" id="pausen"><h2>Gerade in Chat-Pause${Array.isArray(locks) ? " (" + locks.length + ")" : ""}</h2>${!Array.isArray(locks) ? '<p class="mut">Konnte nicht geladen werden.</p>' : !locks.length ? '<p class="mut" style="margin:0">Niemand hat gerade eine Chat-Pause.</p>' : locks.map((l) => `<div class="lk"><div class="cr"><b>${esc(l.name)}</b><span class="tag t-bad">noch ${left(l.bis)}</span><span class="mut">bis ${esc(dtf.format(Date.parse(l.bis)))} · ${l.warum === "meldungen" ? "von mehreren Leuten gemeldet" : esc(CHAT_KIND[l.warum] || l.warum || "")}</span>
      <form method="post" action="/moki/chat" style="margin-left:auto"><input type="hidden" name="name" value="${esc(l.name)}"><button name="act" value="endpause">Pause beenden</button></form></div>${(l.msgs || []).length ? `<details><summary class="mut">Blockierte Nachrichten (${l.msgs.length})</summary><div class="ms">${l.msgs.map((m) => `<p><small>${esc(dtf.format(Date.parse(m.z)))} · ${esc(CHAT_KIND[m.art] || m.art)}</small>${esc(m.t)}</p>`).join("")}</div></details>` : ""}</div>`).join("")}</div>`;
  const open = list.filter((r) => !r.done), show = all ? list : open;
  const durs = [["3600", "1 Stunde"], ["86400", "1 Tag"], ["604800", "7 Tage"], ["2592000", "30 Tage"], ["perm", "Dauerhaft"]].map(([v, l]) => `<option value="${v}"${v === "86400" ? " selected" : ""}>${l}</option>`).join("");
  const card = (r) => {
    const h = `<input type="hidden" name="id" value="${esc(r.id)}">`, blocked = (r.msgs || []).some((m) => m.art);
    return `<div class="card" id="r${esc(r.id)}"${r.done ? ' style="opacity:.7"' : r.auto ? ' style="border-color:#ffd23f88"' : ""}><div class="cr"><h2>${esc(r.ueber)}</h2><span class="tag${r.done ? " t-ok" : " t-bad"}">${r.done ? "erledigt" : "offen"}</span><span class="tag">${r.auto ? "automatisch erkannt" : "gemeldet von " + esc(r.von)}</span>${r.pause ? `<span class="tag t-bad">Chat-Pause bis ${esc(dtf.format(Date.parse(r.pause)))}</span>` : ""}<time class="mut">${esc(dtf.format(Date.parse(r.z)))}</time></div>
      <div><b>Grund:</b> ${esc(r.warum || "Kein Grund angegeben")}</div>
      ${blocked ? `<p class="mut" style="margin:8px 0 0">Diese Nachrichten wurden blockiert, der Empfänger hat sie nie gesehen.</p>` : ""}
      <div class="ms">${(r.msgs || []).map((m) => `<p class="${m.von === "gemeldet" ? "g" : ""}"><small>${m.von === "gemeldet" ? esc(r.ueber) : r.auto ? "Gegenüber" : esc(r.von)} · ${esc(dtf.format(Date.parse(m.z)))}${m.art ? " · " + esc(CHAT_KIND[m.art] || m.art) : ""}</small>${m.g ? "Spiel geschickt: " + esc(m.g) : esc(m.t)}</p>`).join("") || `<span class="mut">Keine Nachrichten im Chat.</span>`}</div>
      <div class="ca">${r.done ? "" : `<form method="post" action="/moki/chat">${h}<button name="act" value="done">Erledigt</button></form>`}${r.pause ? `<form method="post" action="/moki/chat">${h}<button class="sec" name="act" value="unlock">Chat-Pause aufheben</button></form>` : ""}
      <form method="post" action="/moki/chat" onsubmit="return confirm('Dieses Konto wirklich komplett sperren?')">${h}<input type="hidden" name="name" value="${esc(r.ueber)}"><select name="secs" aria-label="Dauer der Sperre">${durs}</select><button class="bad" name="act" value="ban">Konto sperren</button></form></div></div>`;
  };
  return shell("Chat-Meldungen", `<h1>Chat-Meldungen</h1>${msg ? `<div class="okbox">${esc(msg)}</div>` : ""}${err ? `<div class="err">${esc(err)}</div>` : ""}
    <p class="mut">Hier landen Chats, die jemand gemeldet hat, und Konten, die der Filter mehrmals erwischt hat. Rot hinterlegt ist, was die gemeldete Person geschrieben hat.</p>
    ${lockCard}
    <div class="chips"><a href="/moki/chat"${all ? "" : ' style="border-color:#00e5a888"'}>Offen (${open.length})</a><a href="/moki/chat?all=1"${all ? ' style="border-color:#00e5a888"' : ""}>Alle (${list.length})</a></div>
    ${show.map(card).join("") || `<div class="card mut">${all ? "Noch keine Meldungen." : "Keine offenen Meldungen."}</div>`}`);
}

// ---------- Spiel-Meldungen: kommen aus dem Melden-Knopf im Spiel. Antworten landen beim Nutzer im Chat des offiziellen Moki-Kontos ----------
const SM_ART = { laden: "Lädt nicht", haengt: "Hängt oder stürzt ab", steuerung: "Steuerung geht nicht", ton: "Problem mit dem Ton", stand: "Spielstand ist weg", belohnung: "Belohnung kommt nicht", inhalt: "Unpassender Inhalt", anderes: "Etwas anderes" };
const SM_ST = { neu: ["neu", "t-bad"], arbeit: ["in Arbeit", ""], fertig: ["erledigt", "t-ok"] };
const SM_VOR = [["Behoben", "Das Problem bei {s} ist behoben. Lade das Spiel einmal neu, dann sollte alles gehen. Danke fürs Melden!"], ["Wir sind dran", "Wir haben das Problem bei {s} gefunden und arbeiten daran. Das kann ein bisschen dauern."], ["Bei uns geht es", "Wir haben {s} ausprobiert und bei uns lief es. Falls es bei dir weiter nicht geht, melde es bitte nochmal und schreib dazu, wann genau es passiert."], ["Spiel entfernt", "Wir haben {s} von Moki genommen, weil es nicht richtig lief. Danke fürs Melden!"]];
const SM_CSS = `<style>.sm h2{font-size:1.2rem}.sm .pr{margin:0;font-size:1.02rem}.sm .pr b{color:var(--sun)}.sm .ge{margin:6px 0 0;font-size:.86rem}.sm blockquote{margin:12px 0 0;padding:11px 16px;border-radius:14px;background:#ffffff0d;white-space:pre-wrap;overflow-wrap:anywhere}
.sm .ms p{white-space:pre-wrap;background:#00e5a81f;margin-left:auto}.sm .ms p.au{background:#ffffff0d;color:var(--mut)}.sm textarea{min-height:92px;resize:vertical;line-height:1.5}.sm .vo{display:flex;flex-wrap:wrap;gap:7px;margin:14px 0 9px}.sm .vo button{padding:7px 14px;border-radius:99px;background:#ffffff0f;color:var(--text);border:1px solid var(--line);font-size:.87rem;font-weight:650}.sm .vo button:hover{background:#ffffff22;filter:none}.sm .ak{display:flex;flex-wrap:wrap;gap:10px;margin-top:11px}</style>`;
async function meldungenPage(q) {
  const alle = q.get("all") === "1"; let d; try { d = await rpc("moki_admin_meldungen", { p_admin: DB_SECRET, p_alle: alle }); } catch (e) { return shell("Spiel-Meldungen", `<h1>Spiel-Meldungen</h1><div class="err">Die Meldungen konnten nicht geladen werden. Bitte gleich nochmal versuchen.</div>`); }
  const l = d.l || [], zeit = (t) => esc(dtf.format(Date.parse(t)).replace(/:\d\d$/, ""));
  const karte = (r) => { const st = SM_ST[r.status] || SM_ST.neu, fertig = r.status === "fertig", ant = (r.post || []).some((x) => !x.auto);
    return `<div class="card sm" id="m${esc(r.id)}"${fertig ? ' style="opacity:.75"' : r.status === "neu" ? ' style="border-color:#ffd23f88"' : ""}><div class="cr"><h2>${esc(r.titel)}</h2><span class="tag ${st[1]}">${st[0]}</span>${r.gleich ? `<span class="tag t-bad">${r.gleich === 1 ? "noch 1 Person meldet" : "noch " + esc(r.gleich) + " Leute melden"} dieses Spiel</span>` : ""}<time class="mut">${zeit(r.z)}</time></div>
      <p class="pr"><b>${esc(SM_ART[r.art] || r.art)}</b>${r.was ? ": " + esc(r.was) : ""}</p><p class="mut ge">Gemeldet von <strong>${esc(r.name)}</strong>${r.geraet ? " · " + esc(r.geraet) : ""} · Kennung ${esc(r.game)}</p>
      ${r.txt ? `<blockquote>${esc(r.txt)}</blockquote>` : ""}
      <div class="ms">${(r.post || []).map((x) => `<p class="${x.auto ? "au" : ""}"><small>${x.auto ? "Automatisch" : "Du als Moki"} · ${zeit(x.z)}${x.auto ? "" : x.seen ? " · gelesen" : " · noch nicht gelesen"}</small>${esc(x.t)}</p>`).join("")}</div>
      <form method="post" action="/moki/meldungen"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="all" value="${alle ? 1 : ""}"><div class="vo">${SM_VOR.map(([n, t]) => `<button type="button" data-vor="${esc(t.replace("{s}", () => r.titel))}">${n}</button>`).join("")}</div>
      <textarea name="txt" maxlength="1000" placeholder="Antwort an ${esc(r.name)}. Sie kommt vom offiziellen Moki-Konto." aria-label="Antwort an ${esc(r.name)}"></textarea>
      <div class="ak"><button name="act" value="antwort">${ant ? "Noch eine Antwort senden" : "Antworten"}</button>${fertig ? `<button class="sec" name="act" value="offen">Wieder öffnen</button>` : `<button class="sec" name="act" value="antwortfertig">Antworten und erledigt</button><button class="sec" name="act" value="fertig">Ohne Antwort erledigt</button>`}</div></form></div>`; };
  return shell("Spiel-Meldungen", `<h1>Spiel-Meldungen</h1>${q.get("msg") ? `<div class="okbox">${esc(q.get("msg"))}</div>` : ""}${q.get("err") ? `<div class="err">${esc(q.get("err"))}</div>` : ""}
    <p class="mut">Hier landet alles, was Leute über den Melden-Knopf im Spiel schicken. Deine Antwort sehen sie in ihren Chats beim offiziellen Moki-Konto. Zurückschreiben können sie dort nicht.</p>
    <div class="chips"><a href="/moki/meldungen"${alle ? "" : ' style="border-color:#00e5a888"'}>Offen (${esc(d.offen)})</a><a href="/moki/meldungen?all=1"${alle ? ' style="border-color:#00e5a888"' : ""}>Alle (${esc(d.alle)})</a></div>
    ${l.map(karte).join("") || `<div class="card mut">${alle ? "Noch keine Meldungen." : "Keine offenen Meldungen."}</div>`}
    <script>(function(){document.addEventListener("click",function(e){var b=e.target.closest("[data-vor]");if(b){var t=b.closest("form").querySelector("textarea");t.value=b.dataset.vor;t.focus();return}
    b=e.target.closest("button[value=antwort],button[value=antwortfertig]");if(b){t=b.closest("form").querySelector("textarea");if(!t.value.trim()){e.preventDefault();t.focus();t.placeholder="Schreib zuerst eine Antwort."}}});
    document.addEventListener("submit",function(e){if(e.defaultPrevented)return;if(e.target.dataset.ab){e.preventDefault();return}e.target.dataset.ab=1});if(/[?&](msg|err)=/.test(location.search))history.replaceState(null,"",location.pathname+(/all=1/.test(location.search)?"?all=1":""))})()</script>`, SM_CSS);
}

// ---------- Moki Premium: Kaufanfragen genehmigen oder ablehnen, Mitglieder, Spiele-Wuensche ----------
async function premiumSection() {
  let d; try { d = await rpc("moki_admin_prem_list", { p_admin: DB_SECRET }); } catch (e) { return `<div class="card" id="prem"><h2>Premium</h2><p class="mut">Konnte nicht geladen werden.</p></div>`; }
  const f = (act, id, label, cls, extra) => `<form method="post" action="/moki/prem" style="display:inline"><input type="hidden" name="act" value="${act}"><input type="hidden" name="id" value="${esc(id)}">${extra || ""}<button class="${cls}">${label}</button></form>`;
  const pend = (d.pending || []).map((q) => `<tr><td><b>${esc(q.name)}</b><div class="mut">Konto seit ${esc(dtf.format(Date.parse(q.since)))} · ${Math.round((q.secs || 0) / 60)} Min Spielzeit</div></td>
    <td class="mut">angefragt ${esc(dtf.format(Date.parse(q.at)))}<div><b>0,50 €</b></div></td>
    <td>${f("approve", q.id, " Genehmigen", "", "")}${f("reject", q.id, " Ablehnen (24 Std Pause)", "bad", "")}</td></tr>`).join("");
  const mem = (d.members || []).map((m) => `<tr><td><b>${esc(m.name)}</b>${m.dev ? ` <span class="tag t-ok">DEV</span>` : ""}</td><td class="mut">seit ${m.at ? esc(dtf.format(Date.parse(m.at))) : "?"}<div>${m.until ? "läuft bis " + esc(dtf.format(Date.parse(m.until))) : "für immer"}</div></td>
    <td><form method="post" action="/moki/prem" style="display:inline" onsubmit="return confirm('${m.dev ? "Dev-Rang" : "Dev-Rang"} ändern?')"><input type="hidden" name="act" value="${m.dev ? "devoff" : "devon"}"><input type="hidden" name="name" value="${esc(m.name)}"><button class="sec">${m.dev ? "Dev entziehen" : "Dev vergeben"}</button></form>
    <form method="post" action="/moki/prem" style="display:inline" onsubmit="return confirm('Premium von diesem Konto entziehen?')"><input type="hidden" name="act" value="revoke"><input type="hidden" name="name" value="${esc(m.name)}"><button class="bad">Entziehen</button></form></td></tr>`).join("");
  const rec = (d.recent || []).map((r) => `<tr><td>${esc(r.name)}</td><td><span class="tag ${r.status === "approved" ? "t-ok" : "t-bad"}">${r.status === "approved" ? "genehmigt" : "abgelehnt"}</span></td><td class="mut">${r.at ? esc(dtf.format(Date.parse(r.at))) : ""}</td></tr>`).join("");
  const wish = (d.wishes || []).map((w) => `<tr><td><b>${esc(w.name)}</b> <span class="mut">${esc(dtf.format(Date.parse(w.at)))}</span><div style="white-space:pre-wrap">${esc(w.txt)}</div></td>
    <td>${w.done ? `<span class="tag t-ok">erledigt</span>` : f("wdone", w.id, "Erledigt", "sec", "")}${f("wdel", w.id, "Löschen", "bad", "")}</td></tr>`).join("");
  return `<div class="card" id="prem" style="border-color:#ffd23f"><h2>Premium-Anfragen (${(d.pending || []).length})</h2>
    <p class="mut">Jeder Kauf geht als Anfrage hierher. Genehmigst du, bekommt das Konto sofort Premium. Lehnst du ab, kann der Nutzer erst nach 24 Stunden eine neue Anfrage senden.</p>
    <div class="scroll"><table><tbody>${pend || `<tr><td class="mut">Keine offenen Anfragen.</td></tr>`}</tbody></table></div>
    <form method="post" action="/moki/prem" style="margin-top:12px"><input type="hidden" name="act" value="grant"><div class="row"><div><label for="pg-n">Premium direkt vergeben (Kontoname)</label><input id="pg-n" name="name" maxlength="20" placeholder="Name"></div></div><p><button class="sec">Premium vergeben</button></p></form>
    <form method="post" action="/moki/prem" style="margin-top:8px"><input type="hidden" name="act" value="devon"><div class="row"><div><label for="pd-n">Dev-Rang vergeben (Kontoname, gibt auch Premium)</label><input id="pd-n" name="name" maxlength="20" placeholder="Name"></div></div><p><button class="sec">Dev-Rang vergeben</button></p></form></div>
    <div class="card"><h2>Premium-Mitglieder (${(d.members || []).length})</h2><div class="scroll"><table><tbody>${mem || `<tr><td class="mut">Noch keine Mitglieder.</td></tr>`}</tbody></table></div>
      ${rec ? `<h3 style="margin-top:16px">Zuletzt entschieden</h3><div class="scroll"><table><tbody>${rec}</tbody></table></div>` : ""}</div>
    <div class="card"><h2>Spiele-Wünsche (${(d.wishes || []).filter((w) => !w.done).length} offen)</h2><div class="scroll"><table><tbody>${wish || `<tr><td class="mut">Noch keine Wünsche.</td></tr>`}</tbody></table></div></div>`;
}

// ---------- Moderatoren: ernennen, entfernen und jede ihrer Aktionen sehen. Was ein Moderator darf, prueft die Datenbank (moki_mod_tun) ----------
const MOD_TAT = { login: "Freigabe geholt", pw_falsch: "Falsches Passwort bei der Freigabe", meldung_ok: "Meldung erledigt", meldung_frei: "Chat-Pause aufgehoben", pause_aus: "Chat-Pause beendet", tester_ja: "Tester angenommen", tester_nein: "Bewerbung abgelehnt", tester_weg: "Tester-Rang entzogen", test_ja: "Test bestätigt", test_nein: "Test nicht bestätigt", test_zurueck: "Bestätigung zurückgesetzt", test_freigeben: "Test freigegeben", spiel_zurueck: "Spiel zurückgezogen", spiel_weg: "Spiel gelöscht", macher_zu: "Vom Bauen ausgeschlossen", macher_auf: "Bauen wieder erlaubt", konto_zu: "Konto gesperrt", konto_auf: "Konto entsperrt", mod_an: "Zum Moderator gemacht", mod_aus: "Moderator entfernt", spiel_wieder: "Aus dem Papierkorb geholt" };
const MOD_HART = new Set(["spiel_weg", "macher_zu", "konto_zu", "tester_weg", "pw_falsch"]);
const MOD_CSS = `<style>.md{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:15px 0;border-top:1px solid var(--line)}.md:first-of-type{border-top:0}.md .i{flex:1 1 220px;min-width:0}.md .i b{display:block;font-size:1.05rem}.md .i small{color:var(--mut)}.md form{margin:0}.md a.btn{margin:0;padding:10px 16px;background:#ffffff12;color:var(--text);border:1px solid var(--line)}.lg{display:grid;grid-template-columns:120px minmax(90px,150px) minmax(0,1fr) auto;gap:4px 16px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}.lg:first-of-type{border-top:0}.lg time{color:var(--mut);font-size:.88rem}.lg .w{overflow-wrap:anywhere}.lg .w small{display:block;color:var(--mut)}.lg .hart{color:#ffb3c0}.lg form{margin:0}
.nm{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.nm button{padding:9px 16px;border-radius:99px;background:#ffffff0f;color:var(--text);border:1px solid var(--line);font-weight:650}.nm button:hover{background:#ffffff22;filter:none}.nm button[hidden]{display:none}@media(max-width:640px){.lg{grid-template-columns:1fr auto}.lg .w{grid-column:1/-1}}</style>`;
async function modsPage(q) {
  const nur = String(q.get("name") || "").slice(0, 20); let d; try { d = await rpc("moki_admin_mods", { p_admin: DB_SECRET, p_name: nur || null }); } catch (e) { return shell("Moderatoren", `<h1>Moderatoren</h1><div class="err">Die Moderatoren konnten nicht geladen werden. Bitte gleich nochmal versuchen.</div>`); }
  const zeit = (t) => esc(dtf.format(Date.parse(t)).replace(/:\d\d$/, "")), dauer = (s) => s % 86400 === 0 ? s / 86400 + (s === 86400 ? " Tag" : " Tage") : s % 3600 === 0 ? s / 3600 + (s === 3600 ? " Stunde" : " Stunden") : Math.round(s / 60) + " Min", mods = d.mods || [], log = d.log || [];
  const setz = (n, on, t, c) => `<form method="post" action="/moki/mods"><input type="hidden" name="name" value="${esc(n)}"><button class="${c}" name="act" value="${on ? "an" : "aus"}" data-sure="${on ? esc(n) + " wirklich ernennen?" : "Wirklich entfernen?"}">${t}</button></form>`;
  const info = (k) => { const i = k.info || {}; return [i.von && "von " + i.von, i.tester && "Tester: " + i.tester, i.secs && "für " + dauer(+i.secs), i.grund && "Grund: " + i.grund, i.geloescht && i.geloescht + (i.geloescht === 1 ? " Spiel" : " Spiele") + " gelöscht"].filter(Boolean).join(", "); };
  return shell("Moderatoren", `<h1>Moderatoren</h1>${q.get("msg") ? `<div class="okbox">${esc(q.get("msg"))}</div>` : ""}${q.get("err") ? `<div class="err">${esc(q.get("err"))}</div>` : ""}
    <div class="card"><h2>Dein Team (${mods.length})</h2><p class="mut">Moderatoren sehen auf Moki die Seite „Moderation“: Chat-Meldungen, Tester, selbst gebaute Spiele und Konto-Sperren bis 7 Tage. Premium bekommen sie dadurch nicht.</p>
      ${mods.map((m) => `<div class="md"><div class="i"><b>${esc(m.name)}</b><small>seit ${m.seit ? zeit(m.seit) : "?"} · ${m.n === 1 ? "1 Aktion" : m.n + " Aktionen"}${m.zuletzt ? " · zuletzt " + zeit(m.zuletzt) : ""}</small></div>${m.drin ? '<span class="tag t-ok">gerade freigeschaltet</span>' : ""}<a class="btn" href="/moki/mods?name=${encodeURIComponent(m.name)}#log">Protokoll</a>${setz(m.name, false, "Entfernen", "bad")}</div>`).join("") || '<p class="mut" style="margin:0">Noch niemand. Unten kannst du jemanden ernennen.</p>'}</div>
    <div class="card"><h2>Moderator ernennen</h2><label for="ms">Konto suchen</label><input id="ms" type="search" placeholder="Name" autocomplete="off"><form method="post" action="/moki/mods" class="nm" id="ml"><input type="hidden" name="act" value="an">${(d.namen || []).map((n) => `<button name="name" value="${esc(n)}" data-sure="${esc(n)} ernennen?">${esc(n)}</button>`).join("")}</form></div>
    <div class="card" id="log"><h2>Protokoll${nur ? " von " + esc(nur) : ""}</h2>${nur ? '<p style="margin-top:0"><a href="/moki/mods#log">Alle anzeigen</a></p>' : '<p class="mut">Jede Aktion mit Name und Uhrzeit. Moderatoren können hier nichts ändern oder löschen.</p>'}
      ${log.map((k) => { const x = info(k); return `<div class="lg"><time>${zeit(k.z)}</time><b>${esc(k.name)}</b><div class="w"><span class="${MOD_HART.has(k.act) ? "hart" : ""}">${esc(MOD_TAT[k.act] || k.act)}</span>${k.ziel ? `: <strong>${esc(k.ziel)}</strong>` : ""}${x ? `<small>${esc(x)}</small>` : ""}</div>${k.papier ? `<form method="post" action="/moki/mods"><input type="hidden" name="id" value="${esc(k.id)}"><button class="sec" name="act" value="zurueck">Zurückholen</button></form>` : k.zurueck ? '<span class="tag t-ok">zurückgeholt</span>' : "<span></span>"}</div>`; }).join("") || '<p class="mut" style="margin:0">Noch keine Einträge.</p>'}</div>
    <script>(function(){var s=document.getElementById("ms"),l=[].slice.call(document.querySelectorAll("#ml button"));s.addEventListener("input",function(){var q=s.value.trim().toLowerCase();l.forEach(function(b){b.hidden=b.value.toLowerCase().indexOf(q)<0})});
    document.addEventListener("click",function(e){var b=e.target.closest("button[data-sure]");if(!b||b.dataset.ok)return;e.preventDefault();var o=b.textContent;b.dataset.ok=1;b.textContent=b.dataset.sure;setTimeout(function(){delete b.dataset.ok;b.textContent=o},4000)});if(/[?&](msg|err)=/.test(location.search))history.replaceState(null,"",location.pathname)})()</script>`, MOD_CSS);
}
// ---------- Spiele: wer darf die Spiele spielen, die auf dem Server liegen (Tabelle moki_launcher)? Gilt sofort, ohne neue Moki-Version ----------
const SP_ART = { ich: ["Nur ich", "Nur dein Konto sieht und startet es."], premium: ["Premium", "Alle mit Moki Premium können es spielen."], alle: ["Alle", "Jeder kann es spielen, auch ohne Konto."] };
const SP_CSS = `<style>.sp{display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px;padding:18px 0;border-top:1px solid var(--line)}.sp:first-of-type{border-top:0}.sp .bi{width:104px;height:60px;border-radius:14px;object-fit:cover;flex:none;background:linear-gradient(135deg,#1d2a7a,#0f6d62);display:grid;place-items:center;font-size:1.5rem;font-weight:800}
.sp .i{flex:1 1 220px;min-width:0}.sp .i b{display:block;font-size:1.08rem}.sp .i small{color:var(--mut);font-size:.88rem}.sg{display:inline-flex;gap:4px;padding:5px;border-radius:99px;background:#0005;margin:0}.sg button{padding:10px 20px;border-radius:99px;background:none;color:var(--text);font-weight:700}.sg button:hover{background:#ffffff1a;filter:none}.sg button[aria-pressed=true]{background:var(--mint);color:#06231c}.sg button:focus-visible{outline:3px solid #fff;outline-offset:2px}@media(max-width:560px){.sg{width:100%}.sg button{flex:1;padding:12px 4px}}</style>`;
async function spielePage(q) {
  let L; try { L = await rpc("moki_admin_spiele", { p_admin: DB_SECRET }); } catch (e) { return shell("Spiele", `<h1>Spiele</h1><div class="err">Die Spiele konnten nicht geladen werden. Bitte gleich nochmal versuchen.</div>`); }
  const seit = (d) => d.split("-").reverse().map(Number).join(".");
  const row = (g) => `<div class="sp">${/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(g.bild || "") ? `<img class="bi" src="${g.bild}" alt="">` : `<span class="bi" aria-hidden="true">${esc(String(g.titel).slice(0, 1))}</span>`}<div class="i"><b>${esc(g.titel)}</b><small>${SP_ART[g.art][1]}${g.art === "alle" && g.ab ? " Seit " + esc(seit(g.ab)) + "." : ""}</small></div>
    <form method="post" action="/moki/spiele" class="sg" role="group" aria-label="Wer darf ${esc(g.titel)} spielen?"><input type="hidden" name="id" value="${esc(g.id)}">${Object.keys(SP_ART).map((a) => `<button name="art" value="${a}" aria-pressed="${g.art === a}">${SP_ART[a][0]}</button>`).join("")}</form></div>`;
  return shell("Spiele", `<h1>Spiele</h1>${q.get("msg") ? `<div class="okbox">${esc(q.get("msg"))}</div>` : ""}${q.get("err") ? `<div class="err">${esc(q.get("err"))}</div>` : ""}
    <div class="card"><h2>Wer darf spielen?</h2><p class="mut">Gilt sofort. Wer Moki schon offen hat, sieht es nach dem Neuladen.</p>${(L || []).map(row).join("") || '<p class="mut" style="margin:0">Noch keine Spiele auf dem Server.</p>'}</div>
    <script>if(location.search)history.replaceState(null,"",location.pathname)</script>`, SP_CSS);
}
// ---------- Geschenk-Links: Einmal-Links fuer Premium Basic, Moki Premium auf Zeit und Muenzen (einloesen: /#/p/CODE in Moki) ----------
const PL_URL = "https://mokiorg.netlify.app/#/p/", PL_NAME = { basic: "Premium Basic", premium: "Moki Premium", coins: "Münzen" }, PL_UNIT = { coin: ["", ""], day: ["Tag", "Tage"], week: ["Woche", "Wochen"], month: ["Monat", "Monate"], year: ["Jahr", "Jahre"] };
const PL_GEM = { basic: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4l9 18H23z" fill="#eaf2ff"/><path d="M32 4l-9 18H13z" fill="#b4d0ff"/><path d="M32 4l19 18H41z" fill="#86abff"/><path d="M13 22h10l9 38z" fill="#7c9dff"/><path d="M23 22h18l-9 38z" fill="#5b78f2"/><path d="M41 22h10L32 60z" fill="#6f55dd"/><path d="M32 4l19 18-19 38-19-38z" fill="none" stroke="#e6ecff" stroke-width="3" stroke-linejoin="round"/></svg>',
  premium: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 12h28l-8 13H26z" fill="#eafff9"/><path d="M18 12l8 13H4z" fill="#7dffd9"/><path d="M46 12l14 13H38z" fill="#00d9a0"/><path d="M4 25h22l6 33z" fill="#00c493"/><path d="M26 25h12l-6 33z" fill="#009a78"/><path d="M38 25h22L32 58z" fill="#00ad87"/><path d="M18 12h28l14 13-28 33L4 25z" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round"/></svg>',
  coins: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21.5" r="17.5" fill="#a86400"/><circle cx="20" cy="19" r="17.5" fill="#ffc22e"/><circle cx="20" cy="19" r="14" fill="#ffdc70"/><circle cx="20" cy="19" r="8" fill="none" stroke="#c97f00" stroke-width="5"/><path d="M18 15.2L24 19l-6 3.8z" fill="#c97f00" stroke="#c97f00" stroke-width="1.5" stroke-linejoin="round"/></svg>' };
const PL_CSS = `<style>.pf{display:grid;gap:22px}.pf fieldset{border:0;margin:0;padding:0;min-width:0}.pf legend{padding:0;margin-bottom:9px;font-weight:700}
.pt{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.pt label,.pch label{margin:0;color:var(--text);cursor:pointer;letter-spacing:0}.pf input[type=radio]{position:absolute;opacity:0;pointer-events:none}
.pt span{display:grid;grid-template-columns:52px 1fr;gap:4px 14px;align-items:center;height:100%;padding:16px;border-radius:18px;border:2px solid var(--line);background:#ffffff08;transition:border-color .15s,background .15s}.pt svg{grid-row:span 2;width:52px;height:52px}.pt b{font-size:1.05rem;align-self:end}.pt small{font-size:.85rem;font-weight:500;color:var(--mut);align-self:start;line-height:1.4}
.pt input:checked+span{border-color:var(--mint);background:#00e5a814}.pt .b input:checked+span{border-color:#7aa2ff;background:#7aa2ff1c}.pt .m input:checked+span{border-color:#ffc22e;background:#ffc22e1a}.pf [hidden]{display:none}.pch input[type=number].big{width:150px;font-size:1.05rem}.pt input:focus-visible+span,.pch input:focus-visible+span{outline:3px solid #fff;outline-offset:2px}
.pch{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pch span,.pch button{display:inline-block;padding:9px 15px;border-radius:99px;border:1px solid var(--line);background:#ffffff0a;color:var(--text);font-size:.9rem;font-weight:650}.pch button:hover{background:#ffffff1c;filter:none}.pch input:checked+span{background:var(--mint);border-color:var(--mint);color:#06231c}.pch input[type=number]{width:92px;border-radius:99px;text-align:center;font-weight:700}
.pgo{display:flex;flex-wrap:wrap;align-items:center;gap:14px}.pgo button{padding:13px 26px;font-size:1rem}.pgo p{margin:0;color:var(--mut)}
.pn{display:grid;gap:10px}.pl{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:14px 0;border-top:1px solid var(--line)}.pl:first-child{border-top:0}.pl svg{width:34px;height:34px;flex:none}.pl .i{flex:1 1 230px;min-width:0}.pl .i b{display:block}.pl .i small{display:block;color:var(--mut);overflow-wrap:anywhere}.pl code{flex:1 1 280px;min-width:0;padding:10px 14px;border-radius:12px;background:#0004;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.86rem;user-select:all}.pl form{display:inline}.pl .off{opacity:.5}
.okbox .pl{border-color:#00e5a833}.okbox h2{margin-bottom:4px}</style>`;
async function linksPage(q) {
  let d; try { d = await rpc("moki_admin_links", { p_admin: DB_SECRET }); } catch (e) { return shell("Geschenk-Links", `<h1>Geschenk-Links</h1><div class="err">Die Links konnten nicht geladen werden. Bitte gleich nochmal versuchen.</div>`); }
  const L = d.links || [], fmt = (t) => esc(dtf.format(Date.parse(t)).replace(/:\d\d$/, "")), len = (l) => l.tier === "coins" ? "" : l.n + " " + PL_UNIT[l.unit][l.n === 1 ? 0 : 1] + " ", nam = (l) => l.tier === "coins" ? l.n.toLocaleString("de-DE") + (l.n === 1 ? " Münze" : " Münzen") : PL_NAME[l.tier];
  const ST = { open: ["offen", "t-ok"], used: ["eingelöst", ""], revoked: ["zurückgezogen", "t-bad"], expired: ["abgelaufen", "t-bad"] };
  const act = (l, a, t, c) => `<form method="post" action="/moki/links"><input type="hidden" name="code" value="${esc(l.code)}"><button class="${c}" name="act" value="${a}"${a === "revoke" ? ` data-sure="Wirklich zurückziehen?"` : ""}>${t}</button></form>`;
  const copy = (t, l) => `<button type="button" class="sec" data-copy="${esc(t)}">${l}</button>`;
  const row = (l, big) => `<div class="pl"><span class="${l.state === "open" ? "" : "off"}">${PL_GEM[l.tier]}</span><div class="i"><b>${len(l)}${nam(l)}</b><small>${l.state === "used" ? `eingelöst von <strong>${esc(l.name || "gelöschtes Konto")}</strong> am ${fmt(l.used)}` : `erstellt ${fmt(l.at)}${l.exp ? " · einlösbar bis " + fmt(l.exp) : ""}`}${l.note ? " · Notiz: " + esc(l.note) : ""}</small></div>
    ${l.state === "open" ? `<code>${PL_URL}${esc(l.code)}</code>${copy(PL_URL + l.code, "Kopieren")}${big ? "" : act(l, "revoke", "Zurückziehen", "bad")}` : `<span class="tag ${ST[l.state][1]}">${ST[l.state][0]}</span>${act(l, "delete", "Aus der Liste", "sec")}`}</div>`;
  const fresh = Math.max(0, Math.min(25, +q.get("neu") || 0)), nw = L.filter((l) => l.state === "open").slice(0, fresh), all = q.get("all") === "1", open = L.filter((l) => l.state === "open"), show = all ? L : open;
  const unit = Object.keys(PL_UNIT).filter((u) => u !== "coin").map((u) => `<label><input type="radio" name="unit" value="${u}"${u === "month" ? " checked" : ""}><span>${PL_UNIT[u][1]}</span></label>`).join("");
  const quick = [[1, "week"], [1, "month"], [3, "month"], [6, "month"], [1, "year"]].map(([n, u]) => `<button type="button" data-q="${n},${u}">${n} ${PL_UNIT[u][n === 1 ? 0 : 1]}</button>`).join("");
  const subs = (d.subs || []).map((m) => `<div class="pl">${PL_GEM[m.tier]}<div class="i"><b>${esc(m.name)}</b><small>${PL_NAME[m.tier]}, läuft bis ${fmt(m.until)}</small></div><form method="post" action="/moki/links"><input type="hidden" name="name" value="${esc(m.name)}"><input type="hidden" name="tier" value="${m.tier}"><button class="bad" name="act" value="end" data-sure="Wirklich beenden?">Jetzt beenden</button></form></div>`).join("");
  return shell("Geschenk-Links", `<h1>Geschenk-Links</h1>${q.get("msg") ? `<div class="okbox">${esc(q.get("msg"))}</div>` : ""}${q.get("err") ? `<div class="err">${esc(q.get("err"))}</div>` : ""}
    ${nw.length ? `<div class="okbox"><h2>${nw.length === 1 ? "Dein neuer Link" : nw.length + " neue Links"}</h2><p class="mut" style="margin:0">Schick ihn im Moki-Chat, dort wird daraus eine Geschenk-Karte. Jeder Link geht genau einmal.</p>${nw.map((l) => row(l, 1)).join("")}${nw.length > 1 ? copy(nw.map((l) => PL_URL + l.code).join("\n"), "Alle kopieren") : ""}</div>` : ""}
    <div class="card"><h2>Neuen Link erstellen</h2><form method="post" action="/moki/links" class="pf" id="pf">
      <fieldset><legend>Was soll verschenkt werden?</legend><div class="pt"><label class="b"><input type="radio" name="tier" value="basic" checked><span>${PL_GEM.basic}<b>Premium Basic</b><small>Animierte Rahmen, Namensfarben, Titel, Farbwelten, Hintergründe, GIFs im Chat und eigenes Abzeichen</small></span></label>
        <label><input type="radio" name="tier" value="premium"><span>${PL_GEM.premium}<b>Moki Premium</b><small>Alles: dazu exklusive Spiele, Frühzugriff, Statistik, Wünsche und 50 MB</small></span></label>
        <label class="m"><input type="radio" name="tier" value="coins"${q.get("art") === "coins" ? " checked" : ""}><span>${PL_GEM.coins}<b>Münzen</b><small>Für den Moki Shop: Rahmen, Hintergründe, Chat-Farben und Titel</small></span></label></div></fieldset>
      <fieldset id="fc" hidden><legend>Wie viele Münzen?</legend><div class="pch" style="margin-bottom:10px">${[100, 250, 500, 800, 1500, 3000].map((x) => `<button type="button" data-c="${x}">${x.toLocaleString("de-DE")}</button>`).join("")}</div><div class="pch"><input class="big" type="number" name="coins" min="1" max="1000000" value="500" aria-label="Münzen"></div></fieldset>
      <fieldset id="fz"><legend>Wie lange?</legend><div class="pch" style="margin-bottom:10px">${quick}</div><div class="pch"><input type="number" name="n" min="1" max="999" value="1" required aria-label="Anzahl">${unit}</div></fieldset>
      <div class="row"><div><label for="pl-c">Anzahl Links</label><input id="pl-c" type="number" name="count" min="1" max="25" value="1" required></div><div><label for="pl-v">Einlösbar für (Tage)</label><input id="pl-v" type="number" name="valid" min="1" max="365" placeholder="ohne Ende"></div><div style="flex:2 1 220px"><label for="pl-n">Notiz, nur für dich</label><input id="pl-n" name="note" maxlength="60" placeholder="Zum Beispiel: Geschenk für Leon"></div></div>
      <div class="pgo"><button name="act" value="make">Link erstellen</button><p id="ps" aria-live="polite"></p></div></form></div>
    <div class="card"><h2>Links</h2><div class="chips" style="margin:0 0 8px"><a href="/moki/links"${all ? "" : ' style="border-color:#00e5a888"'}>Offen (${open.length})</a><a href="/moki/links?all=1"${all ? ' style="border-color:#00e5a888"' : ""}>Alle (${L.length})</a></div>${show.map((l) => row(l)).join("") || `<p class="mut" style="margin:0">${all ? "Noch keine Links erstellt." : "Keine offenen Links."}</p>`}</div>
    <div class="card"><h2>Laufende Abos (${(d.subs || []).length})</h2><p class="mut">Nur Premium auf Zeit. Gekauftes Premium gilt weiter für immer und steht unter Moki.</p>${subs || '<p class="mut" style="margin:0">Gerade läuft keins.</p>'}</div>
    <script>(function(){var f=document.getElementById("pf"),s=document.getElementById("ps"),U=${JSON.stringify(PL_UNIT)};
    function say(){var m=f.tier.value==="coins",k=Math.floor(+f.coins.value||0);document.getElementById("fc").hidden=!m;document.getElementById("fz").hidden=m;f.coins.disabled=!m;f.n.disabled=m;if(m){var z=+f.count.value||1;s.textContent=k?(z>1?z+" Links für je ":"1 Link für ")+k.toLocaleString("de-DE")+(k===1?" Münze":" Münzen"):"";return}var n=+f.n.value||0,u=f.unit.value,c=+f.count.value||1;s.textContent=n?(c>1?c+" Links für je ":"1 Link für ")+n+" "+U[u][n===1?0:1]+" "+(f.tier.value==="basic"?"Premium Basic":"Moki Premium"):""}
    f.addEventListener("input",say);say();document.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.c){f.coins.value=b.dataset.c;say()}if(b.dataset.q){var q=b.dataset.q.split(",");f.n.value=q[0];f.unit.value=q[1];say()}
    if(b.dataset.copy){var t=b.textContent;navigator.clipboard.writeText(b.dataset.copy).then(function(){b.textContent="Kopiert"},function(){b.textContent="Bitte von Hand kopieren"});setTimeout(function(){b.textContent=t},1800)}
    if(b.dataset.sure&&!b.dataset.ok){e.preventDefault();var o=b.textContent;b.dataset.ok=1;b.textContent=b.dataset.sure;setTimeout(function(){delete b.dataset.ok;b.textContent=o},4000)}});
    if(/[?&]neu=/.test(location.search))history.replaceState(null,"",location.pathname)})()</script>`, PL_CSS);
}

// ---------- Ankuendigungen fuer Moki (Popup beim naechsten Oeffnen) ----------
async function announcementsSection() {
  const list = await rpc("moki_admin_announcements", { p_admin: DB_SECRET });
  const rows = (list || []).map((a) => `<tr><td>${a.emoji ? esc(a.emoji) + " " : ""}<b>${esc(a.title)}</b><div class="mut" style="white-space:pre-wrap">${esc(a.body)}</div>${a.link_url ? `<div class="mut">Link: ${esc(a.link_label || "Mehr")} → ${esc(a.link_url)}</div>` : ""}</td>
    <td class="mut">${esc(dtf.format(Date.parse(a.created_at)))}</td>
    <td>${a.active ? `<span class="tag t-ok">aktiv</span>` : `<span class="tag">aus</span>`}</td>
    <td><form method="post" action="/moki/ann"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="act" value="${a.active ? "off" : "on"}"><button class="sec">${a.active ? "Ausschalten" : "Einschalten"}</button></form>
    <form method="post" action="/moki/ann" onsubmit="return confirm('Ankündigung löschen?')"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="act" value="delete"><button class="bad">Löschen</button></form></td></tr>`).join("");
  return `<div class="card" id="ann" style="border-color:var(--gold, #ffd23f)"><h2>Ankündigungen</h2>
    <p class="mut">Erscheinen als Popup, wenn jemand Moki das nächste Mal öffnet. Der Schließen-Knopf wird nach 3 Sekunden freigegeben.</p>
    <form method="post" action="/moki/ann"><input type="hidden" name="act" value="create">
      <div class="row"><div style="flex:0 0 90px"><label for="an-e">Symbol</label><input id="an-e" name="emoji" maxlength="8" placeholder="🎉"></div>
      <div><label for="an-t">Überschrift</label><input id="an-t" name="title" maxlength="80" required placeholder="z. B. Neues Update ist da"></div></div>
      <label for="an-b">Text</label><textarea id="an-b" name="body" maxlength="600" rows="4" required style="width:100%;font:inherit;border-radius:8px;border:1px solid var(--line);background:#14151a;color:var(--text);padding:10px 12px"></textarea>
      <div class="row"><div><label for="an-l">Link-Text (optional)</label><input id="an-l" name="link_label" maxlength="40" placeholder="z. B. Jetzt spielen"></div>
      <div><label for="an-u">Link-Adresse (optional)</label><input id="an-u" name="link_url" maxlength="300" placeholder="https://… oder #/play/…"></div></div>
      <p><button>Ankündigung veröffentlichen</button></p></form>
    <div class="scroll"><table><tbody>${rows || `<tr><td class="mut">Noch keine Ankündigungen.</td></tr>`}</tbody></table></div></div>`;
}

// ---------- Sperrseiten im Weltraum-Design ----------
const LOCK_CSS = `
@property --a{syntax:'<angle>';initial-value:0deg;inherits:false}
:root{color-scheme:dark;--mint:#00e5a8;--gold:#ffd23f;--vio:#7c3aed;--text:#eaf1ff;--mut:#8fa0c4;--bad:#ff5d73}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{color:var(--text);font:16px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif;overflow-x:hidden;
 background:radial-gradient(1200px 700px at 12% 8%,rgba(124,58,237,.38),transparent 60%),
  radial-gradient(900px 650px at 92% 88%,rgba(0,229,168,.20),transparent 60%),
  radial-gradient(700px 500px at 72% 12%,rgba(255,210,63,.10),transparent 60%),#05060f;background-attachment:fixed}
#stars{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.shoot{position:fixed;top:-10px;left:0;width:140px;height:2px;z-index:0;pointer-events:none;opacity:0;
 background:linear-gradient(90deg,transparent,#fff);transform:rotate(35deg);filter:drop-shadow(0 0 6px #9fd8ff);animation:shoot 9s linear infinite}
.shoot:nth-of-type(2){animation-delay:3.5s;top:12vh;left:40vw}.shoot:nth-of-type(3){animation-delay:6.2s;top:4vh;left:75vw}
@keyframes shoot{0%{opacity:0;transform:translate(0,0) rotate(35deg)}4%{opacity:1}14%{opacity:0;transform:translate(-420px,300px) rotate(35deg)}100%{opacity:0}}
.planet{position:fixed;right:-70px;bottom:-60px;width:260px;height:260px;border-radius:50%;z-index:0;pointer-events:none;
 background:radial-gradient(circle at 32% 30%,#9ff7da 0,#00e5a8 22%,#5b34c9 62%,#1b0f45 100%);
 box-shadow:0 0 70px rgba(0,229,168,.35),inset -30px -30px 60px rgba(0,0,0,.55);animation:float 9s ease-in-out infinite}
.planet:before{content:"";position:absolute;left:-45%;top:38%;width:190%;height:24%;border-radius:50%;
 border:6px solid rgba(255,210,63,.55);border-left-color:rgba(255,210,63,.15);transform:rotate(-18deg);box-shadow:0 0 18px rgba(255,210,63,.35)}
.moon{position:fixed;left:7vw;top:62vh;width:46px;height:46px;border-radius:50%;z-index:0;pointer-events:none;
 background:radial-gradient(circle at 35% 30%,#fff 0,#c9d3f5 40%,#5d6aa0 100%);box-shadow:0 0 24px rgba(160,190,255,.4);animation:float 7s ease-in-out infinite reverse}
@keyframes float{50%{transform:translateY(-18px) rotate(3deg)}}
.lock-wrap{position:relative;z-index:1;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:84px 16px 40px}
.panel{width:100%;max-width:470px;border-radius:24px;padding:30px 26px 26px;border:1.5px solid transparent;
 background:linear-gradient(rgba(9,12,28,.82),rgba(9,12,28,.82)) padding-box,
  conic-gradient(from var(--a),var(--mint),var(--vio),var(--gold),var(--mint)) border-box;
 -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);animation:spin 7s linear infinite,rise .8s ease both;
 box-shadow:0 20px 70px rgba(0,0,0,.6),0 0 60px rgba(124,58,237,.25)}
@keyframes spin{to{--a:360deg}}@keyframes rise{from{opacity:0;transform:translateY(24px) scale(.97)}}
.hero{text-align:center;margin-bottom:20px}
.lockring{position:relative;width:92px;height:92px;margin:0 auto 14px;display:grid;place-items:center}
.lockring i{position:absolute;inset:0;border-radius:50%;border:2px solid var(--bad);opacity:0;animation:pulse 2.6s ease-out infinite}
.lockring i:nth-child(2){animation-delay:.85s}.lockring i:nth-child(3){animation-delay:1.7s}
@keyframes pulse{0%{transform:scale(.55);opacity:.8}100%{transform:scale(1.35);opacity:0}}
.lockring svg{position:relative;width:46px;height:46px;filter:drop-shadow(0 0 10px rgba(255,93,115,.8))}
.chip{display:inline-flex;align-items:center;gap:8px;padding:4px 12px;border-radius:99px;font-size:.74rem;letter-spacing:.18em;font-weight:700;
 text-transform:uppercase;color:#ffd0d6;background:rgba(255,93,115,.12);border:1px solid rgba(255,93,115,.45)}
.chip b{width:8px;height:8px;border-radius:50%;background:var(--bad);box-shadow:0 0 10px var(--bad);animation:blink 1.4s infinite}
@keyframes blink{50%{opacity:.25}}
h1.t{margin:14px 0 6px;font-size:clamp(1.55rem,6vw,2rem);font-weight:900;letter-spacing:.1em;text-transform:uppercase;line-height:1.15;
 background:linear-gradient(90deg,var(--mint),#9db8ff,var(--gold),#9db8ff,var(--mint));background-size:200% 100%;background-repeat:repeat-x;-webkit-background-clip:text;background-clip:text;
 -webkit-text-fill-color:transparent;animation:shine 6s linear infinite}
@keyframes shine{to{background-position:-200% 0}}
.sub{margin:0;color:var(--mut);font-size:.95rem}
label{display:block;color:var(--mut);font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;margin:0 0 6px}
input,select{width:100%;font:inherit;color:var(--text);background:rgba(255,255,255,.05);border:1px solid rgba(143,160,196,.35);border-radius:14px;padding:12px 14px;outline:none;
 transition:border-color .2s,box-shadow .2s}
input:focus,select:focus{border-color:var(--mint);box-shadow:0 0 0 3px rgba(0,229,168,.18),0 0 22px rgba(0,229,168,.3)}
select option{background:#0b0d1e}
input.codein{text-align:center;font:800 1.7rem ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.28em;text-transform:uppercase;padding:14px 10px;text-indent:.28em}
input.codein::placeholder{color:rgba(143,160,196,.35)}
button{font:inherit;cursor:pointer;border:0;border-radius:14px;padding:14px 18px;font-weight:800;letter-spacing:.04em;transition:transform .15s,box-shadow .2s,opacity .2s}
button.go{width:100%;margin-top:14px;color:#04201a;background:linear-gradient(90deg,var(--mint),var(--gold),var(--mint));background-size:200% 100%;background-repeat:repeat-x;
 box-shadow:0 8px 28px rgba(0,229,168,.35);animation:shine 5s linear infinite}
button.go:hover{transform:translateY(-2px) scale(1.01);box-shadow:0 12px 36px rgba(0,229,168,.55)}
button.go:active{transform:scale(.98)}
button.ghost{color:var(--text);background:rgba(255,255,255,.06);border:1px solid rgba(143,160,196,.4);padding:12px 16px}
button.ghost:hover{background:rgba(255,255,255,.12);transform:translateY(-1px)}
.or{display:flex;align-items:center;gap:12px;margin:22px 0 14px;color:var(--mut);font-size:.74rem;letter-spacing:.2em;text-transform:uppercase}
.or:before,.or:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(143,160,196,.45),transparent)}
.req{display:grid;grid-template-columns:1fr 1.4fr;gap:10px}.req .full{grid-column:1/-1}
.hint{margin:0 0 12px;color:var(--mut);font-size:.88rem}
.err{margin:12px 0 0;padding:10px 12px;border-radius:12px;color:#ffd0d6;background:rgba(255,93,115,.12);border:1px solid rgba(255,93,115,.45);font-size:.92rem}
.radar{position:relative;width:150px;height:150px;margin:6px auto 14px}
.radar i{position:absolute;inset:0;border-radius:50%;border:2px solid var(--mint);opacity:0;animation:ping 3s ease-out infinite}
.radar i:nth-child(2){animation-delay:1s}.radar i:nth-child(3){animation-delay:2s}
@keyframes ping{0%{transform:scale(.15);opacity:.9}100%{transform:scale(1);opacity:0}}
.radar em{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:var(--gold);box-shadow:0 0 22px var(--gold),0 0 50px rgba(255,210,63,.5)}
.dots:after{content:"";animation:dots 1.6s steps(4) infinite}
@keyframes dots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.center{text-align:center}
a.cancel{color:var(--mut);font-size:.9rem}
@media (max-width:520px){.req{grid-template-columns:1fr}.planet{width:190px;height:190px;right:-70px;bottom:-70px}.moon{display:none}.panel{padding:24px 18px 20px}}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
const STARS_JS = `(function(){var c=document.getElementById('stars');if(!c||!c.getContext)return;var x=c.getContext('2d'),w,h,d=Math.min(devicePixelRatio||1,2),S=[],N=170,
reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function rs(){w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0)}
function n(r){return{x:Math.random()*2-1,y:Math.random()*2-1,z:r?Math.random():1,c:Math.random()}}
function f(){x.clearRect(0,0,w,h);var cx=w/2,cy=h/2,m=Math.max(w,h)/2;
for(var i=0;i<S.length;i++){var s=S[i];if(!reduce)s.z-=.0011;if(s.z<=.02){S[i]=n(false);continue}
var px=cx+s.x/s.z*m*.22,py=cy+s.y/s.z*m*.22;if(px<-5||px>w+5||py<-5||py>h+5){S[i]=n(false);continue}
x.globalAlpha=Math.min(1,(1-s.z)*1.5+.12);x.fillStyle=s.c>.88?'#ffd23f':s.c>.65?'#00e5a8':'#cfe3ff';
x.beginPath();x.arc(px,py,(1-s.z)*2.1+.3,0,6.2832);x.fill()}
if(!reduce)requestAnimationFrame(f)}
rs();for(var i=0;i<N;i++)S.push(n(true));addEventListener('resize',rs);f()})();`;

// Back-Button zu Moki (wird nur auf den Sperrseiten angezeigt)
const MOKI_BACK = `<!-- Moki: Back-Button -->
<a id="moki-back" href="https://mokiorg.netlify.app">&larr; Back to Moki</a>
<style>
  #moki-back {
    position: fixed; top: 12px; right: 12px; z-index: 2147483647;
    padding: 9px 16px; border-radius: 999px;
    background: linear-gradient(90deg, #00e5a8, #ffd23f);
    color: #04201a; font: 800 14px "Segoe UI", system-ui, sans-serif;
    text-decoration: none; box-shadow: 0 3px 12px rgba(0, 0, 0, .5); opacity: .92;
  }
  #moki-back:hover { opacity: 1; transform: scale(1.05); }
</style>`;

const LOCK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="#ff8fa0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" fill="rgba(255,93,115,.18)"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3" fill="#ff8fa0"/><path d="M12 16.5v1.8"/></svg>`;

const lockShell = (title, inner) =>
  `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><style>${LOCK_CSS}</style></head><body>
<canvas id="stars"></canvas><i class="shoot"></i><i class="shoot"></i><i class="shoot"></i><div class="planet"></div><div class="moon"></div>
${MOKI_BACK}
<div class="lock-wrap"><main class="panel">${inner}</main></div><script>${STARS_JS}</script></body></html>`;

function codePage(site, err) {
  const s = SITES[site];
  return lockShell("Zugang gesperrt", `
    <div class="hero">
      <div class="lockring"><i></i><i></i><i></i>${LOCK_ICON}</div>
      <span class="chip"><b></b>${s ? esc(s.name) + " · " : ""}Gesperrt</span>
      <h1 class="t">Zugang gesperrt</h1>
      <p class="sub">Gib deinen Zugangscode ein, um die Seite zu öffnen.</p>
    </div>
    <form method="post" action="/redeem">
      <input type="hidden" name="site" value="${esc(site || "")}">
      <label for="c">Zugangscode</label>
      <input class="codein" id="c" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12" autofocus required>
      ${err ? `<div class="err">${esc(err)}</div>` : ""}
      <button class="go">Freischalten</button>
    </form>
    <div class="or">oder</div>
    <p class="hint">Du hast keinen Code? Wähle eine Zeit und frage sie an. Sobald sie freigegeben wird, kommst du rein.</p>
    <form method="post" action="/request" class="req">
      <input type="hidden" name="site" value="${esc(site || "")}">
      <div><label for="sec">Wie lange?</label><select id="sec" name="seconds">
        ${REQUEST_OPTIONS.map(([v, t]) => `<option value="${v}"${v === 1800 ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div><label for="nm">Dein Name</label><input id="nm" name="name" maxlength="40" placeholder="Name"></div>
      <button class="ghost full">Zeit anfragen</button>
    </form>`);
}

function waitPage(site) {
  const back = "/go" + (site ? "?site=" + esc(site) : "");
  return lockShell("Anfrage gesendet", `
    <div class="hero center">
      <div class="radar"><i></i><i></i><i></i><em></em></div>
      <h1 class="t">Anfrage gesendet</h1>
      <p class="sub" id="msg"><span class="dots">Warte auf Freigabe</span></p>
    </div>
    <p class="hint center">Diese Seite bitte offen lassen. Sobald es freigegeben ist, geht es automatisch weiter.</p>
    <p class="center"><a class="cancel" href="${back}">Abbrechen</a></p>
    <script>(function(){var t=setInterval(function(){fetch('/wait/status',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
      if(d.status==='granted'||d.status==='claimed'||d.status==='none'){clearInterval(t);location.href='${back}'}
      else if(d.status==='denied'){clearInterval(t);document.getElementById('msg').textContent='Deine Anfrage wurde abgelehnt.'}
    }).catch(function(){})},3000)})()</script>`);
}

function chooserPage(exp) {
  const links = Object.entries(SITES).filter(([, s]) => s.url).map(([k, s]) => `<a class="btn" href="/go?site=${k}">${esc(s.name)}</a>`).join("");
  return shell("Freigeschaltet", `<h1>Freigeschaltet</h1><div class="card"><p>Dein Zugang gilt bis <b>${esc(dtf.format(exp))}</b>.</p>${links}</div>`);
}

// ---------- Server ----------
// ---------- Live-Relay fuer "Wer ist da?": Bilder nur im Arbeitsspeicher, nie auf Platte/DB, nach 30 s weg ----------
// Steuerung: Das Board setzt "Fokus" (nur ein Geraet sendet, mit bis zu 30 Bildern/s) oder laesst alles auf "normal".
// Jedes Geraet fragt seine erlaubte Rate (Bilder/s, 0 = pausiert) ueber /moki/ctl und in der Antwort auf jedes Bild (x-mw) ab.
// Schutz: misst die Verzoegerung der Ereignisschleife, den Speicher und den Eingangsverkehr. Wird es eng, sinken alle Raten stufenweise.
const FR = new Map();           // geraet -> { buf, seq, at }
let FRSEQ = 0, VIEWERS = 0, FRTOTAL = { n: 0, t: Date.now() };
const FR_CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-expose-headers": "x-mw, x-mw-w", "access-control-max-age": "600" };
const FPS_OK = [1, 2, 5, 10, 15, 20, 30];
const CTL = { focus: "", fps: 10 };
let LATESTV = 0;             // hoechste Moki-Version (Bau-Zeitstempel), die ein Geraet gemeldet hat; aeltere zeigen das Popup "veraltet"
const DIAG = new Map();     // geraet -> { e: "game"|"ui"|"relay", at }  Fehler, die das Geraet beim Aufnehmen/Senden meldet
const DEVCMD = new Map();   // geraet -> { id, mode: "img"|"page" }  Befehl nur fuer ein Geraet
const RELOAD = { id: Date.now(), mode: "all" };   // Befehl "Seite neu laden": Geraete merken sich die ID beim ersten Abruf und laden bei Aenderung neu
const DEV_RE = /^[a-f0-9]{6,40}$|^mem-[a-z0-9]{6,40}$/;
const LEVEL_F = [1, 0.5, 0.25, 0.1];
let LEVEL = 0, LAG = 0, RSS = 0, INBYTES = 0, INBR = 0, badRun = 0, calmRun = 0, cool = 0;
every(() => { const now = Date.now(); for (const [k, v] of FR) if (now - v.at > 30000) FR.delete(k); if (CTL.focus && !FR.has(CTL.focus) && VIEWERS < 1) { CTL.focus = ""; CTL.fps = 10; } }, 5000).unref();
let lastTick = Date.now(), tickN = 0;
every(() => {
  const now = Date.now(); LAG = LAG * 0.7 + Math.max(0, now - lastTick - 200) * 0.3; lastTick = now;
  if (++tickN % 5 === 0) { INBR = INBYTES; INBYTES = 0; RSS = process.memoryUsage().rss / 1048576; }
  const bad = LAG > 80 || RSS > 380 || INBR > 3000000;
  if (cool > 0) cool--;
  if (bad) { calmRun = 0; if (++badRun >= 2 && LEVEL < 3 && cool === 0) { LEVEL++; badRun = 0; cool = 8; } }
  else { badRun = 0; if (++calmRun >= 50 && LEVEL > 0) { LEVEL--; calmRun = 0; cool = 8; } }
}, 200).unref();
function rateFor(dev) {
  if (VIEWERS < 1) return 0;
  let b;
  if (CTL.focus) b = dev === CTL.focus ? CTL.fps : 0;
  else b = Math.min(10, Math.max(1, Math.floor(60 / Math.max(1, FR.size + (FR.has(dev) ? 0 : 1)))));
  if (!b) return 0;
  return Math.max(1, Math.floor(b * LEVEL_F[LEVEL]));
}
const diagNow = () => { const o = {}, now = Date.now(); for (const [k, v] of DIAG) { if (now - v.at < 8000) o[k] = v.e; else DIAG.delete(k); } return o; };
const ctlState = () => ({ dg: diagNow(), focus: CTL.focus, fps: CTL.fps, level: LEVEL, lag: Math.round(LAG), rss: Math.round(RSS), kbps: Math.round(INBR / 1024), n: FR.size });
const widFor = (dev) => (CTL.focus === dev ? (LEVEL >= 3 ? 320 : LEVEL === 2 ? 480 : LEVEL === 1 ? 720 : 960) : 320);
function ctlGet(req, res, url) {
  const dev = url.searchParams.get("d") || "";
  if (!DEV_RE.test(dev)) { res.writeHead(400, FR_CORS); return res.end(); }
  res.writeHead(200, { ...FR_CORS, "content-type": "application/json", "cache-control": "no-store" });
  const dc = DEVCMD.get(dev), ee = url.searchParams.get("e") || "";
  const vv = Math.floor(Number(url.searchParams.get("v")) || 0);
  if (vv > LATESTV && vv < Date.now() / 1000 + 600) LATESTV = vv;
  if (ee === "game" || ee === "ui" || ee === "relay") DIAG.set(dev, { e: ee, at: Date.now() }); else if (DIAG.has(dev)) DIAG.delete(dev);
  res.end(JSON.stringify({ r: rateFor(dev), w: widFor(dev), x: RELOAD.id, xm: RELOAD.mode, xd: dc ? dc.id : 0, xdm: dc ? dc.mode : "", lv: LATESTV }));
}
function takeFrame(req, res, url) {
  const dev = url.searchParams.get("d") || "";
  const rate = DEV_RE.test(dev) ? rateFor(dev) : 0;
  const hdr = { ...FR_CORS, "x-mw": String(rate), "x-mw-w": String(DEV_RE.test(dev) ? widFor(dev) : 320) };
  const bad = (code) => { res.writeHead(code, hdr); res.end(); };
  if (!DEV_RE.test(dev)) return bad(400);
  if (!/^image\/jpeg\b/i.test(req.headers["content-type"] || "")) return bad(415);
  if (rate < 1) return bad(204);                              // pausiert oder niemand schaut zu: nichts annehmen
  const now = Date.now();
  if (now - FRTOTAL.t > 1000) FRTOTAL = { n: 0, t: now };
  if (++FRTOTAL.n > 400) return bad(429);                    // global max. 400 Bilder/s
  const old = FR.get(dev);
  if (old && now - old.at < 1000 / (rate * 1.7)) return bad(429);   // nicht schneller als erlaubt
  if (!old && FR.size >= 200) return bad(503);
  const len = Number(req.headers["content-length"] || 0);
  const MAXB = CTL.focus === dev ? 260000 : 90000;
  if (len > MAXB) return bad(413);
  const chunks = []; let got = 0, dead = false;
  const t = setTimeout(() => { dead = true; req.destroy(); }, 3000);
  req.on("data", (c) => { got += c.length; if (got > MAXB) { dead = true; clearTimeout(t); req.destroy(); } else chunks.push(c); });
  req.on("error", () => clearTimeout(t));
  req.on("end", () => {
    clearTimeout(t); if (dead) return;
    const buf = Buffer.concat(chunks);
    if (buf.length < 200 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff || buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) return bad(400);
    INBYTES += buf.length;
    FR.set(dev, { buf, seq: ++FRSEQ, at: Date.now() });
    for (const v of LIVE) { try { pushFrames(v); } catch (e) {} }
    res.writeHead(204, hdr); res.end();
  });
}
const LIVE = new Set();   // offene Dashboard-Verbindungen; Bilder gehen sofort raus, nicht erst im 100-ms-Takt
// Fluss-Steuerung je Zuschauer: Das Dashboard bestaetigt empfangene Bilder (ack). Es sind nie mehr Bytes unterwegs, als die Leitung
// in ca. 0,4 s schafft (aus den Bestaetigungen geschaetzt). So staut sich bei schlechtem Internet nichts auf (kein Hinterherhinken,
// keine Schuebe); es kommen dann weniger, aber gleichmaessig aktuelle Bilder. Die Bildqualitaet bleibt gleich.
function winOf(v) { return Math.max(70000, Math.min(450000, (v.rate || 600000) * 0.4)); }
function pushFrames(v) {
  if (v.res.writableNeedDrain) return;
  const now = Date.now();
  if (v.acking && v.pend.length && now - v.ackAt > 4000) { v.pend.length = 0; }       // keine Bestaetigung mehr: nicht festhaengen
  for (const [k, f] of FR) if (v.sent.get(k) !== f.seq) {
    if (v.acking) { let inflight = 0; for (const p of v.pend) inflight += p.b; if (v.pend.length && inflight + f.buf.length > winOf(v)) return; }   // Fenster voll: das neueste Bild kommt spaeter
    v.sent.set(k, f.seq); const nn = ++v.wr;
    if (v.acking) { v.pend.push({ n: nn, b: f.buf.length, t: now }); if (v.pend.length > 60) v.pend.shift(); }
    v.res.write("data: " + JSON.stringify({ id: k, at: f.at, n: nn, img: "data:image/jpeg;base64," + f.buf.toString("base64") }) + "\n\n");
  }
}
function liveStream(req, res) {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no", "x-content-type-options": "nosniff" });
  VIEWERS++; const sent = new Map(); let n = 0, lastG = MSGG; const me = { res, sent, vid: crypto.randomBytes(8).toString("hex"), wr: 0, pend: [], acking: false, ackAt: 0, rate: 0 }; LIVE.add(me);
  res.write("event: hello\ndata: " + JSON.stringify({ v: me.vid }) + "\n\n");
  const iv = setInterval(() => {
    if (res.writableNeedDrain) return;
    for (const m of MSGLOG) if (m.g > lastG) { lastG = m.g; res.write("event: msg\ndata: " + JSON.stringify(m) + "\n\n"); }
    pushFrames(me);
    if (++n % 10 === 0) res.write("event: st\ndata: " + JSON.stringify(ctlState()) + "\n\n");
  }, 100);
  const ka = setInterval(() => { if (!res.writableNeedDrain) res.write(": ka\n\n"); }, 15000);
  req.on("close", () => { LIVE.delete(me); clearInterval(iv); clearInterval(ka); VIEWERS = Math.max(0, VIEWERS - 1); });
}

// ---------- Chat: Admin <-> Geraet. Nur im Arbeitsspeicher (max. 60 Nachrichten je Geraet, nach 12 h Ruhe weg) ----------
// Nur der Admin eroeffnet ein Gespraech. Das Geraet darf erst antworten, wenn es eine Nachricht vom Admin bekommen hat (Schutz vor Spam).
const MSG = new Map();          // geraet -> { list: [{ n, f: "a"|"u", t, x }], n, at, rl: [] }
const MSGLOG = []; let MSGG = 0;
const MSG_CORS = { ...FR_CORS, "access-control-allow-headers": "content-type" };
const cleanMsg = (t) => String(t || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
function msgAdd(dev, f, text) {
  let e = MSG.get(dev);
  if (!e) { if (MSG.size >= 300) return null; e = { list: [], n: 0, at: 0, rl: [] }; MSG.set(dev, e); }
  const m = { n: ++e.n, f, t: Date.now(), x: text };
  e.list.push(m); if (e.list.length > 60) e.list.shift(); e.at = m.t;
  MSGLOG.push({ g: ++MSGG, d: dev, ...m }); if (MSGLOG.length > 200) MSGLOG.shift();
  return m;
}
every(() => { const now = Date.now(); for (const [k, v] of MSG) if (now - v.at > 12 * 3600e3) MSG.delete(k); }, 60000).unref();
function msgGet(req, res, url) {
  const dev = url.searchParams.get("d") || "";
  if (!DEV_RE.test(dev)) { res.writeHead(400, MSG_CORS); return res.end(); }
  const s = Number(url.searchParams.get("s")) || 0, e = MSG.get(dev);
  res.writeHead(200, { ...MSG_CORS, "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify({ n: e ? e.n : 0, m: e ? e.list.filter((m) => m.n > s) : [] }));
}
function msgPost(req, res, url) {
  const dev = url.searchParams.get("d") || "";
  const bad = (code) => { res.writeHead(code, MSG_CORS); res.end(); };
  if (!DEV_RE.test(dev)) return bad(400);
  const e = MSG.get(dev);
  if (!e || !e.list.some((m) => m.f === "a")) return bad(403);          // Gespraech muss vom Admin kommen
  if (url.searchParams.get("end") === "1") {                              // Geraet beendet das Gespraech: Verlauf weg, nur ein Hinweis fuer den Admin bleibt
    e.list = []; e.rl = [];
    msgAdd(dev, "u", "Chat beendet");
    res.writeHead(200, { ...MSG_CORS, "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify({ n: e.n }));
  }
  const now = Date.now(); e.rl = e.rl.filter((t) => now - t < 20000);
  if (e.rl.length >= 8) return bad(429);
  let d = "", dead = false;
  const t = setTimeout(() => { dead = true; req.destroy(); }, 3000);
  req.on("data", (c) => { d += c; if (d.length > 2000) { dead = true; clearTimeout(t); req.destroy(); } });
  req.on("error", () => clearTimeout(t));
  req.on("end", () => {
    clearTimeout(t); if (dead) return;
    let x = ""; try { x = cleanMsg(JSON.parse(d).x); } catch (err) { return bad(400); }
    if (!x) return bad(400);
    e.rl.push(now);
    const m = msgAdd(dev, "u", x);
    res.writeHead(200, { ...MSG_CORS, "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ n: m ? m.n : 0 }));
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/healthz") { res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" }); return res.end("ok"); }
    if (!configured) return send(res, 503, shell("Nicht konfiguriert", "<h1>Gesperrt</h1><p>Dienst ist nicht konfiguriert.</p>"));
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    const admin = !!verify(getCookie(req, "ga"), "admin");

    if (p === "/moki/frame") {
      if (req.method === "OPTIONS") { res.writeHead(204, FR_CORS); return res.end(); }
      if (req.method === "POST") return takeFrame(req, res, url);
    }
    if (p === "/moki/msg") {
      if (req.method === "OPTIONS") { res.writeHead(204, MSG_CORS); return res.end(); }
      if (req.method === "GET") return msgGet(req, res, url);
      if (req.method === "POST") return msgPost(req, res, url);
    }
    if (p === "/moki/watch/msg" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401); return res.end(); }
      const f = await readForm(req), dev = String(f.d || ""), x = cleanMsg(f.x);
      if (!DEV_RE.test(dev) || !x) { res.writeHead(400); return res.end(); }
      const m = msgAdd(dev, "a", x);
      if (!m) { res.writeHead(503); return res.end(); }
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(m));
    }
    if (p === "/moki/watch/ack" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401); return res.end(); }
      const vid = url.searchParams.get("v") || "", nn = Number(url.searchParams.get("n")) || 0;
      let hit = null; for (const v of LIVE) if (v.vid === vid) { hit = v; break; }
      if (hit) {
        const now = Date.now(); hit.acking = true; hit.ackAt = now;
        let bytes = 0, t0 = now; const rest = [];
        for (const q of hit.pend) { if (q.n <= nn) { bytes += q.b; if (q.t < t0) t0 = q.t; } else rest.push(q); }
        hit.pend = rest;
        if (bytes > 0) { const r = bytes / Math.max(0.06, (now - t0) / 1000); hit.rate = hit.rate ? hit.rate * 0.7 + r * 0.3 : r; }
        pushFrames(hit);       // Fenster wieder frei: gleich das neueste Bild nachschicken
      }
      res.writeHead(204, { "cache-control": "no-store" }); return res.end();
    }
    if (p === "/moki/watch/msgs" && req.method === "GET") {
      if (!admin) { res.writeHead(401); return res.end(); }
      const dev = url.searchParams.get("d") || "", e = DEV_RE.test(dev) ? MSG.get(dev) : null;
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(e ? e.list : []));
    }
    if (p === "/moki/ctl" && req.method === "GET") return ctlGet(req, res, url);
    if (p === "/moki/watch/devreload" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401); return res.end(); }
      const f = await readForm(req), dev = String(f.d || "");
      if (!DEV_RE.test(dev)) { res.writeHead(400); return res.end(); }
      if (!DEVCMD.has(dev) && DEVCMD.size >= 500) { res.writeHead(503); return res.end(); }
      DEVCMD.set(dev, { id: Date.now(), mode: f.mode === "page" ? "page" : "img" });
      FR.delete(dev);
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (p === "/moki/watch/reload" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401); return res.end(); }
      const f = await readForm(req);
      RELOAD.mode = f.mode === "idle" ? "idle" : "all"; RELOAD.id = Math.max(Date.now(), RELOAD.id + 1);
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify({ ok: true, mode: RELOAD.mode, n: FR.size }));
    }
    if (p === "/moki/watch/ctl" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401); return res.end(); }
      const f = await readForm(req);
      const fps = Number(f.fps), focus = String(f.focus || "");
      if (FPS_OK.includes(fps)) CTL.fps = fps;
      if (focus === "" || DEV_RE.test(focus)) { CTL.focus = focus; if (!focus) CTL.fps = FPS_OK.includes(fps) ? Math.min(fps, 10) : 10; }
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(ctlState()));
    }
    if (CF && (p === "/moki/watch/live" || p === "/moki/frame" || p === "/moki/msg" || p === "/moki/watch/msg")) { res.writeHead(410, { "cache-control": "no-store" }); return res.end(); }
    if (p === "/moki/watch/live" && req.method === "GET") {
      if (!admin) { res.writeHead(401); return res.end(); }
      return liveStream(req, res);
    }

    // --- Admin ---
    if (p === "/" && req.method === "GET") {
      if (!admin) return send(res, 200, loginPage());
      const nc = (url.searchParams.get("new") || "").split(",").filter((c) => /^[A-Z0-9]{8}$/.test(c));
      return send(res, 200, await adminPage(nc, url.searchParams.get("err")));
    }
    if (p === "/login" && req.method === "POST") {
      if (tooMany(req, "login")) return send(res, 429, loginPage("Zu viele Versuche. Bitte in 15 Minuten erneut versuchen."));
      const f = await readForm(req);
      const a = Buffer.from(String(f.password || "")), b = Buffer.from(ADMIN_PASSWORD);
      const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!ok) { fail(req, "login"); return send(res, 401, loginPage("Falsches Passwort.")); }
      return redirect(res, "/", { "set-cookie": cookie(req, "ga", sign({ exp: Date.now() + 12 * 3600e3 }, "admin"), 12 * 3600) });
    }
    if (p === "/logout" && req.method === "POST") return redirect(res, "/", { "set-cookie": cookie(req, "ga", "", 0) });

    if (p === "/moki" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await mokiPage(url.searchParams.get("msg"), url.searchParams.get("err"), url.searchParams.get("linux") === "1"));
    }
    if (p === "/moki/chat/count" && req.method === "GET") {
      if (!admin) { res.writeHead(401); return res.end(); }
      const [n, s] = await Promise.all([rpc("moki_admin_reports", { p_admin: DB_SECRET }).then((l) => (l || []).filter((r) => !r.done).length).catch(() => 0), rpc("moki_admin_meldungen", { p_admin: DB_SECRET, p_alle: false }).then((d) => d.offen || 0).catch(() => 0)]);
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify({ n, s }));
    }
    if (p === "/moki/chat" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await chatPage(url.searchParams.get("msg"), url.searchParams.get("err"), url.searchParams.get("all") === "1"));
    }
    if (p === "/moki/chat" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req), id = /^\d{1,15}$/.test(f.id || "") ? +f.id : 0; let msg = "", bad = "";
      try {
        if (f.act === "endpause") { const r = await rpc("moki_admin_unlock", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20) }); msg = r && r.ok ? "Chat-Pause beendet. " + String(f.name).slice(0, 20) + " kann wieder schreiben." : "Die Chat-Pause war schon vorbei."; }
        else if (!id) bad = "Diese Meldung gibt es nicht.";
        else if (f.act === "done" || f.act === "unlock") { await rpc("moki_admin_report_done", { p_admin: DB_SECRET, p_id: id, p_unlock: f.act === "unlock" }); msg = f.act === "unlock" ? "Chat-Pause aufgehoben und Meldung erledigt." : "Meldung erledigt."; }
        else if (f.act === "ban") {
          const secs = f.secs === "perm" ? null : Math.max(60, Math.min(+f.secs || 0, 3 * 365 * 86400));
          const r = await rpc("moki_admin_ban_acc", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20), p_reason: "Verstoß im Chat", p_secs: secs, p_now: true });
          if (r && r.ok) { await rpc("moki_admin_report_done", { p_admin: DB_SECRET, p_id: id, p_unlock: false }); msg = "Konto gesperrt und Meldung erledigt."; } else bad = r && r.err === "protected" ? "Dieses Konto lässt sich nicht sperren." : "Dieses Konto gibt es nicht mehr.";
        }
      } catch (e) { bad = "Das hat nicht geklappt. Bitte nochmal versuchen."; }
      return redirect(res, "/moki/chat?" + (bad ? "err=" + encodeURIComponent(bad) : "msg=" + encodeURIComponent(msg)));
    }
    if (p === "/moki/meldungen" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await meldungenPage(url.searchParams));
    }
    if (p === "/moki/meldungen" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req), id = /^\d{1,15}$/.test(f.id || "") ? +f.id : 0, txt = String(f.txt || "").trim(), mit = f.act === "antwort" || f.act === "antwortfertig"; let msg = "", bad = "Das hat nicht geklappt. Bitte nochmal versuchen.";
      const st = { antwortfertig: "fertig", fertig: "fertig", offen: "arbeit" }[f.act] || null;
      if (mit && !txt) bad = "Schreib zuerst eine Antwort.";
      else if (id && (mit || st)) try {
        const r = await rpc("moki_admin_meldung_act", { p_admin: DB_SECRET, p_id: id, p_txt: mit ? txt.slice(0, 1000) : null, p_status: st });
        if (r && r.ok) msg = mit ? `Antwort an ${r.name} zu ${r.titel} gesendet${st ? ", Meldung erledigt" : ""}.` : f.act === "offen" ? "Die Meldung ist wieder offen." : `Meldung zu ${r.titel} erledigt.`; else if (r && r.err === "weg") bad = "Diese Meldung gibt es nicht mehr.";
      } catch (e) {}
      return redirect(res, "/moki/meldungen?" + (f.all === "1" ? "all=1&" : "") + (msg ? "msg=" + encodeURIComponent(msg) : "err=" + encodeURIComponent(bad)));
    }
    if (p === "/moki/links" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await linksPage(url.searchParams));
    }
    if (p === "/moki/mods" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await modsPage(url.searchParams));
    }
    if (p === "/moki/mods" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req), name = String(f.name || "").slice(0, 20); let msg = "", bad = "Das hat nicht geklappt. Bitte nochmal versuchen.";
      try {
        if (f.act === "an" || f.act === "aus") {
          const r = await rpc("moki_admin_mod_set", { p_admin: DB_SECRET, p_name: name, p_on: f.act === "an" });
          if (r && r.ok) msg = f.act === "an" ? r.name + " ist jetzt Moderator." : r.name + " ist kein Moderator mehr. Das gilt sofort."; else if (r && r.err === "name") bad = "Dieses Konto gibt es nicht."; else if (r && r.err === "schon") bad = "Das ist schon so eingestellt.";
        } else if (f.act === "zurueck" && /^\d{1,15}$/.test(f.id || "")) {
          const r = await rpc("moki_admin_mod_restore", { p_admin: DB_SECRET, p_id: +f.id });
          if (r && r.ok) msg = r.n === 1 ? "Das Spiel ist wieder da." : r.n + " Spiele sind wieder da."; else bad = "Das liegt nicht mehr im Papierkorb.";
        }
      } catch (e) {}
      return redirect(res, "/moki/mods?" + (msg ? "msg=" + encodeURIComponent(msg) : "err=" + encodeURIComponent(bad)));
    }
    if (p === "/moki/spiele" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, await spielePage(url.searchParams));
    }
    if (p === "/moki/spiele" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req), id = /^[a-z0-9-]{1,60}$/.test(f.id || "") ? f.id : ""; let msg = "", bad = "Das hat nicht geklappt. Bitte nochmal versuchen.";
      if (id && Object.prototype.hasOwnProperty.call(SP_ART, f.art || "")) try {
        const r = await rpc("moki_admin_spiel_set", { p_admin: DB_SECRET, p_id: id, p_art: f.art });
        if (r && r.ok) { const g = ((await rpc("moki_admin_spiele", { p_admin: DB_SECRET })) || []).find((x) => x.id === id); msg = `${g ? g.titel : id}: ${SP_ART[f.art][1]}`; }
      } catch (e) {}
      return redirect(res, "/moki/spiele?" + (msg ? "msg=" + encodeURIComponent(msg) : "err=" + encodeURIComponent(bad)));
    }
    if (p === "/moki/links" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req), code = /^[A-Za-z0-9]{16}$/.test(f.code || "") ? f.code : ""; let msg = "", bad = "", neu = 0;
      try {
        if (f.act === "make") {
          const mz = f.tier === "coins", n = parseInt(mz ? f.coins : f.n, 10), count = parseInt(f.count, 10) || 1, valid = parseInt(f.valid, 10) || null;
          const r = await rpc("moki_admin_link_make", { p_admin: DB_SECRET, p_tier: String(f.tier || ""), p_n: Number.isFinite(n) ? n : 0, p_unit: mz ? "coin" : String(f.unit || ""), p_count: count, p_note: String(f.note || "").slice(0, 60), p_valid: valid });
          if (r && r.ok) neu = r.codes.length; else bad = r && r.err === "coins" ? "Bitte 1 bis 1.000.000 Münzen eingeben." : r && r.err === "long" ? "Höchstens 10 Jahre pro Link." : "Bitte prüfe Dauer (1 bis 999) und Anzahl (1 bis 25).";
        } else if ((f.act === "revoke" || f.act === "delete") && code) {
          const r = await rpc("moki_admin_link_act", { p_admin: DB_SECRET, p_code: code, p_act: f.act });
          if (r && r.ok) msg = f.act === "revoke" ? "Link zurückgezogen. Er kann nicht mehr eingelöst werden." : "Aus der Liste entfernt."; else bad = f.act === "revoke" ? "Der Link wurde schon eingelöst oder zurückgezogen." : "Diesen Link gibt es nicht mehr.";
        } else if (f.act === "end") {
          const r = await rpc("moki_admin_sub_end", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20), p_tier: f.tier === "basic" ? "basic" : "premium" });
          if (r && r.ok) msg = "Beendet für " + String(f.name).slice(0, 20) + "."; else bad = "Das Abo war schon vorbei.";
        }
      } catch (e) { bad = "Das hat nicht geklappt. Bitte nochmal versuchen."; }
      return redirect(res, "/moki/links" + (neu ? "?neu=" + neu : bad ? "?err=" + encodeURIComponent(bad) : msg ? "?msg=" + encodeURIComponent(msg) : ""));
    }
    if (p === "/moki/watch" && req.method === "GET") {
      if (!admin) return redirect(res, "/");
      return send(res, 200, watchPage());
    }
    if (p === "/moki/watch/name" && req.method === "POST") {
      if (!admin) { res.writeHead(401); return res.end(); }
      const f = await readForm(req);
      try { await rpc("moki_watch_setname", { p_admin: DB_SECRET, p_device: String(f.device || "").slice(0, 40), p_name: String(f.name || "").slice(0, 40) }); }
      catch (e) { res.writeHead(502); return res.end(); }
      res.writeHead(204); return res.end();
    }
    if (p === "/moki/watch/data" && req.method === "GET") {
      if (!admin) { res.writeHead(401, { "content-type": "application/json" }); return res.end("[]"); }
      let list = [];
      try { list = await rpc("moki_watch_list", { p_admin: DB_SECRET }); }
      catch (e) { try { list = await rpc("moki_watch_list", { p_admin: DB_SECRET }); } catch (e2) { res.writeHead(502, { "content-type": "application/json" }); return res.end("[]"); } }
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(list || []));
    }
    if (p === "/moki/prem" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      let msg = "";
      try {
        if ((f.act === "approve" || f.act === "reject") && /^[0-9a-f-]{36}$/.test(f.id || "")) {
          const r = await rpc("moki_admin_prem_decide", { p_admin: DB_SECRET, p_id: f.id, p_ok: f.act === "approve" });
          msg = r && r.ok ? (f.act === "approve" ? "Premium genehmigt." : "Anfrage abgelehnt. Neue Anfrage frühestens in 24 Stunden.") : "Die Anfrage gab es nicht mehr.";
        } else if (f.act === "grant" || f.act === "revoke") {
          const r = await rpc("moki_admin_prem_set", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20), p_on: f.act === "grant" });
          msg = r && r.ok ? (f.act === "grant" ? "Premium vergeben." : "Premium entzogen.") : "Kein Konto mit diesem Namen.";
        } else if (f.act === "devon" || f.act === "devoff") {
          const r = await rpc("moki_admin_dev_set", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20), p_on: f.act === "devon" });
          msg = r && r.ok ? (f.act === "devon" ? "Dev-Rang vergeben." : "Dev-Rang entzogen.") : "Kein Konto mit diesem Namen.";
        } else if ((f.act === "wdone" || f.act === "wdel") && /^[0-9a-f-]{36}$/.test(f.id || "")) {
          await rpc("moki_admin_wish_set", { p_admin: DB_SECRET, p_id: f.id, p_done: true, p_delete: f.act === "wdel" });
          msg = f.act === "wdel" ? "Wunsch gelöscht." : "Wunsch erledigt.";
        }
      } catch (e) { return redirect(res, "/moki?err=" + encodeURIComponent("Das hat nicht geklappt.")); }
      return redirect(res, "/moki?msg=" + encodeURIComponent(msg) + "#prem");
    }
    if (p === "/moki/devban/list" && req.method === "GET") {
      if (!admin) { res.writeHead(401, { "content-type": "application/json" }); return res.end("{}"); }
      let devices = [], bans = [];
      try { devices = await rpc("moki_admin_dev_list", { p_admin: DB_SECRET }); bans = await rpc("moki_admin_dev_bans", { p_admin: DB_SECRET }); } catch (e) { res.writeHead(502, { "content-type": "application/json" }); return res.end("{}"); }
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify({ devices: devices || [], bans: bans || [] }));
    }
    if (p === "/moki/devban" && req.method === "POST") {
      if (!admin || req.headers["x-mw-admin"] !== "1") { res.writeHead(401, { "content-type": "application/json" }); return res.end("{}"); }
      const f = await readForm(req); let out = { err: "x" };
      try {
        const dev = String(f.device || "").slice(0, 40);
        if (f.act === "ban") {
          const secs = f.secs === "perm" ? null : Math.max(60, Math.min(+f.secs || 0, 3 * 365 * 86400));
          const reason = (String(f.reason || "Sonstiges").slice(0, 100) + (f.extra ? ": " + String(f.extra).trim().slice(0, 150) : "")).slice(0, 280);
          out = await rpc("moki_admin_dev_ban", { p_admin: DB_SECRET, p_device: dev, p_reason: reason, p_secs: secs, p_mode: f.when === "next" ? "next" : "now", p_label: String(f.label || "").slice(0, 80) }) || out;
        } else if (f.act === "unban") out = await rpc("moki_admin_dev_unban", { p_admin: DB_SECRET, p_device: dev }) || out;
      } catch (e) { out = { err: "x" }; }
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(out));
    }
    if (p === "/moki/gate" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req); let msg = "";
      try {
        const types = Object.keys(f).filter((k) => /^t_\d$/.test(k)).map((k) => String(f[k])).filter((v) => GATE_TYPES.includes(v));
        const r = await rpc("moki_admin_gate_set", { p_admin: DB_SECRET, p_types: types, p_msg: String(f.msg || "").slice(0, 200) });
        msg = r && r.ok ? (types.length ? "Gespeichert: " + types.join(", ") + " nur mit Anmeldung." : "Gespeichert: alle Geräte kommen ohne Anmeldung auf Moki.") : "Das hat nicht geklappt.";
      } catch (e) { return redirect(res, "/moki?err=" + encodeURIComponent("Das hat nicht geklappt. Wurde die Datenbank-Datei supabase/2026-12-geraete-zugang.sql ausgeführt?")); }
      return redirect(res, "/moki?msg=" + encodeURIComponent(msg) + "#zugang");
    }
    if (p === "/moki/ban" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      let msg = "";
      try {
        if (f.act === "ban") {
          const secs = f.secs === "perm" ? null : Math.max(60, Math.min(+f.secs || 0, 3 * 365 * 86400));
          const reason = (String(f.reason || "Sonstiges").slice(0, 100) + (f.extra ? ": " + String(f.extra).trim().slice(0, 150) : "")).slice(0, 280);
          const r = await rpc("moki_admin_ban_acc", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20), p_reason: reason, p_secs: secs, p_now: f.when !== "next" });
          msg = r && r.ok ? "Konto gesperrt" + (f.when === "next" ? " (greift beim nächsten Besuch)." : ".") : r && r.err === "protected" ? "Dieses Konto lässt sich nicht sperren." : "Kein Konto mit diesem Namen.";
        } else if (f.act === "unban") {
          const r = await rpc("moki_admin_unban_acc", { p_admin: DB_SECRET, p_name: String(f.name || "").slice(0, 20) });
          msg = r && r.ok ? "Sperre aufgehoben." : "Es gab keine aktive Sperre.";
        }
      } catch (e) { return redirect(res, "/moki?err=" + encodeURIComponent("Das hat nicht geklappt. Ist die Datenbank-Datei 2026-12-ban.sql ausgeführt?")); }
      return redirect(res, "/moki?msg=" + encodeURIComponent(msg) + "#ban");
    }
    if (p === "/moki/ann" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      let msg = "";
      if (f.act === "create") {
        const title = String(f.title || "").trim().slice(0, 80), body = String(f.body || "").trim().slice(0, 600);
        if (!title || !body) return redirect(res, "/moki?err=" + encodeURIComponent("Überschrift und Text sind Pflicht."));
        await rpc("moki_admin_announcement_create", { p_admin: DB_SECRET, p_title: title, p_body: body, p_link_url: String(f.link_url || "").slice(0, 300), p_link_label: String(f.link_label || "").slice(0, 40), p_emoji: String(f.emoji || "").slice(0, 8) });
        msg = "Ankündigung veröffentlicht.";
      } else if (/^[0-9a-f-]{36}$/.test(f.id || "")) {
        if (f.act === "on" || f.act === "off") { await rpc("moki_admin_announcement_set", { p_admin: DB_SECRET, p_id: f.id, p_active: f.act === "on" }); msg = f.act === "on" ? "Eingeschaltet." : "Ausgeschaltet."; }
        else if (f.act === "delete") { await rpc("moki_admin_announcement_delete", { p_admin: DB_SECRET, p_id: f.id }); msg = "Gelöscht."; }
      }
      return redirect(res, "/moki?msg=" + encodeURIComponent(msg));
    }
    if (p === "/moki/act" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      const isUuid = /^[0-9a-f-]{36}$/.test(f.id || "");
      const idOk = isUuid || /^[a-z0-9-]{1,60}$/i.test(f.id || "") || /^[0-9a-f]{8}$/.test(f.id || "");
      if (!idOk) return redirect(res, "/moki");
      let msg = "";
      if (f.act === "delete") { await rpc("moki_admin_delete", { p_admin: DB_SECRET, p_id: f.id }); msg = "Spiel gelöscht."; }
      else if (f.act === "unpublish") { await rpc("moki_admin_unpublish", { p_admin: DB_SECRET, p_id: f.id }); msg = "Spiel zurückgezogen."; }
      else if (f.act === "ban") {
        const r = await rpc("moki_admin_ban", { p_admin: DB_SECRET, p_id: f.id, p_reason: String(f.reason || "").slice(0, 200), p_delete_games: f.del === "1" });
        msg = "Gerät gesperrt (" + ((r && r.changed) || 0) + " Spiele " + (f.del === "1" ? "gelöscht" : "zurückgezogen") + ").";
      }
      else if (f.act === "unban") { await rpc("moki_admin_unban", { p_admin: DB_SECRET, p_id: f.id }); msg = "Gerät entsperrt."; }
      else if (f.act === "app_accept" || f.act === "app_reject") {
        await rpc("moki_admin_decide_application", { p_admin: DB_SECRET, p_id: f.id, p_accept: f.act === "app_accept", p_note: "" });
        msg = f.act === "app_accept" ? "Bewerbung angenommen." : "Bewerbung abgelehnt (Gerät 48 Stunden gesperrt).";
      }
      else if (f.act === "revoke") { await rpc("moki_admin_revoke_tester", { p_admin: DB_SECRET, p_hash_prefix: f.id }); msg = "Tester-Rang entzogen."; }
      else if (f.act === "report_ok" || f.act === "report_bad") {
        await rpc("moki_admin_decide_report", { p_admin: DB_SECRET, p_id: f.id, p_ok: f.act === "report_ok", p_note: "" });
        msg = f.act === "report_ok" ? "Spiel als funktioniert bestätigt." : "Meldung abgelehnt, das Spiel kann wieder geprüft werden.";
      }
      else if (f.act === "unconfirm") { await rpc("moki_admin_unconfirm", { p_admin: DB_SECRET, p_game: f.id }); msg = "Spiel ist wieder ungetestet."; }
      else if (f.act === "release") { await rpc("moki_admin_release_claim", { p_admin: DB_SECRET, p_game: f.id }); msg = "Prüfung freigegeben."; }
      return redirect(res, "/moki?msg=" + encodeURIComponent(msg));
    }

    if (["/create", "/revoke", "/delete"].includes(p) && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      if (p === "/create") {
        const secs = (parseInt(f.h) || 0) * 3600 + (parseInt(f.m) || 0) * 60 + (parseInt(f.s) || 0);
        const n = Math.min(10, Math.max(1, parseInt(f.n) || 1));
        if (secs < 1 || secs > 999 * 3600) return redirect(res, "/?err=" + encodeURIComponent("Bitte eine Dauer größer als 0 angeben."));
        const made = [];
        for (let i = 0; i < n; i++) {
          const code = newCode();
          await rpc("gate_create", { p_admin: DB_SECRET, p_code: code, p_seconds: secs, p_label: String(f.label || "").slice(0, 60) });
          made.push(code);
        }
        return redirect(res, "/?new=" + made.join(","));
      }
      if (/^[0-9a-f-]{36}$/.test(f.id || "")) {
        await rpc(p === "/revoke" ? "gate_revoke" : "gate_delete", { p_admin: DB_SECRET, p_id: f.id });
      }
      return redirect(res, "/");
    }

    // --- Nutzer: Code einlösen ---
    if (p === "/go" && req.method === "GET") {
      const site = url.searchParams.get("site");
      const sess = verify(getCookie(req, "gg"));
      if (sess && (await rpc("gate_check", { p_id: sess.cid }))) {
        if (site && SITES[site] && SITES[site].url) {
          const token = getCookie(req, "gg");
          return redirect(res, `${SITES[site].url}/__auth?t=${encodeURIComponent(token)}`);
        }
        return send(res, 200, chooserPage(sess.exp));
      }
      return send(res, 200, codePage(SITES[site] ? site : ""));
    }
    if (p === "/redeem" && req.method === "POST") {
      const f = await readForm(req);
      const site = SITES[f.site] ? f.site : "";
      if (tooMany(req, "redeem")) return send(res, 429, codePage(site, "Zu viele Versuche. Bitte in 15 Minuten erneut versuchen."));
      const code = normCode(f.code);
      const rows = code.length === 8 ? await rpc("gate_redeem", { p_code: code }) : [];
      if (!rows || !rows.length) { fail(req, "redeem"); return send(res, 401, codePage(site, "Code ungültig oder schon benutzt.")); }
      const exp = Date.parse(rows[0].expires_at);
      const token = sign({ cid: rows[0].id, exp });
      return redirect(res, "/go" + (site ? "?site=" + site : ""), {
        "set-cookie": cookie(req, "gg", token, Math.max(1, Math.ceil((exp - Date.now()) / 1000))),
      });
    }

    // --- Nutzer: Zeit anfragen (ohne Code) ---
    if (p === "/request" && req.method === "POST") {
      const f = await readForm(req);
      const site = SITES[f.site] ? f.site : "";
      if (tooMany(req, "request", 5)) return send(res, 429, codePage(site, "Zu viele Anfragen. Bitte später erneut versuchen."));
      fail(req, "request"); // jede Anfrage zählt
      const secs = REQUEST_OPTIONS.map(([v]) => v).includes(parseInt(f.seconds)) ? parseInt(f.seconds) : 900;
      let id;
      try {
        id = await rpc("gate_request", { p_site: site, p_name: String(f.name || "").trim().slice(0, 40), p_seconds: secs });
      } catch (e) {
        return send(res, 503, codePage(site, "Gerade sind zu viele Anfragen offen. Bitte später erneut versuchen."));
      }
      return redirect(res, "/wait" + (site ? "?site=" + site : ""), { "set-cookie": cookie(req, "gr", id, 3600) });
    }
    if (p === "/wait" && req.method === "GET") {
      const site = SITES[url.searchParams.get("site")] ? url.searchParams.get("site") : "";
      if (!/^[0-9a-f-]{36}$/.test(getCookie(req, "gr"))) return redirect(res, "/go" + (site ? "?site=" + site : ""));
      return send(res, 200, waitPage(site));
    }
    if (p === "/wait/status" && req.method === "GET") {
      const id = getCookie(req, "gr");
      const out = (obj, headers = {}) => {
        res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store", ...headers });
        res.end(JSON.stringify(obj));
      };
      if (!/^[0-9a-f-]{36}$/.test(id)) return out({ status: "none" });
      const st = await rpc("gate_request_status", { p_id: id });
      if (st === "approved") {
        const rows = await rpc("gate_claim", { p_id: id });
        if (rows && rows.length) {
          const exp = Date.parse(rows[0].expires_at);
          const token = sign({ cid: rows[0].id, exp });
          return out({ status: "granted" }, { "set-cookie": cookie(req, "gg", token, Math.max(1, Math.ceil((exp - Date.now()) / 1000))) });
        }
        return out({ status: "claimed" });
      }
      return out({ status: st || "none" });
    }
    if (p === "/decide" && req.method === "POST") {
      if (!admin) return redirect(res, "/");
      const f = await readForm(req);
      if (/^[0-9a-f-]{36}$/.test(f.id || "")) await rpc("gate_decide", { p_admin: DB_SECRET, p_id: f.id, p_approve: f.approve === "1" });
      return redirect(res, "/");
    }

    // --- Proxys fragen: ist der Code noch gültig (nicht gesperrt/abgelaufen)? ---
    if (p === "/api/valid" && req.method === "GET") {
      const cid = url.searchParams.get("cid") || "";
      let valid = false;
      if (/^[0-9a-f-]{36}$/.test(cid)) valid = !!(await rpc("gate_check", { p_id: cid }));
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify({ valid }));
    }

    send(res, 404, shell("Nicht gefunden", "<h1>404</h1>"));
  } catch (e) {
    console.error(e.message);
    send(res, 500, shell("Fehler", `<h1>Fehler</h1><p class="mut">Die Datenbank ist gerade nicht erreichbar. Bitte gleich nochmal versuchen.</p>`));
  }
});

module.exports = server;
server.listen(PORT, () => console.log("Gate läuft auf Port " + PORT + (configured ? "" : " [NICHT KONFIGURIERT]")));
