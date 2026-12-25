  // ---------- Profil: eigene Seite mit Live-Vorschau (speichert von selbst) und Karte fuer andere ----------
  const SO = () => window.MOKI_SOCIAL, noTip = s => s.replace(/ title="[^"]*"/g, "");
  const lockI = () => `<i class="p-lk">${SO().ico("lock", 12)}</i>`;
  function cardHtml(o, r, own) {
    const s = SO(), bn = s.BANNER[o.frame] || s.BANNER.mint, xm = !!window.MOKI_XMAS, k = v => r ? v() : "–";
    const st = [["clock", "Spielzeit", k(() => s.fmtSecs(r.secs))], ["cup", "Platz Spielzeit", k(() => "#" + r.rank_time)], ["flame", "Streak", k(() => { const n = r.st ? r.st.cur : 0; return n + (n === 1 ? " Tag" : " Tage"); })], own ? ["star", "Level", String(level())] : ["flame", "Beste Streak", k(() => { const n = r.st ? r.st.best : 0; return n + (n === 1 ? " Tag" : " Tage"); })]];
    if (xm) st.push(["spark", "Glücksflocken", k(() => String(r.flakes))], ["star", "Quiz-Sterne", k(() => String(r.stars))]);
    return `<div class="p-bn${o.claude ? " cl" : o.dev ? " dv" : ""}" style="--b1:${bn[0]};--b2:${bn[1]}"></div><div class="p-cb"><div class="p-who">${s.avatar(o, 112)}<div><h2>${noTip(s.nameHtml(o))}</h2>${o.title ? noTip(s.titleHtml(o.title)) : ""}</div></div>
      <p class="p-bio${o.bio ? "" : " none"}">${o.bio ? esc(o.bio) : own ? "Schreib etwas über dich, dann steht es hier." : "Noch keine Beschreibung."}</p>
      <dl class="p-st">${st.map(x => `<div>${ic(x[0])}<dt>${x[1]}</dt><dd>${esc(x[2])}</dd></div>`).join("")}</dl>
      ${bdCard(r, own)}
      ${r && (r.top || []).length ? `<h3>Lieblingsspiele</h3><div class="p-top">${r.top.map(t => { const g = by(t.g); return `<button type="button" ${g ? `data-det="${esc(t.g)}"` : "disabled"}>${g && g.image ? `<img src="${g.image}" alt="">` : ""}<span>${esc(g ? g.title : s.gameTitle(t.g))}</span></button>`; }).join("")}</div>` : ""}
      ${r ? `<p class="p-since">Dabei seit ${esc(new Date(r.since).toLocaleDateString("de-DE", { month: "long", year: "numeric" }))}</p>` : ""}</div>`;
  }
  const getProf = n => Promise.all([act("moki_profile_get", { p_name: n }), act("moki_streak_of", { p_name: n }), act("moki_badges", { p_name: n })]).then(([r, s, b]) => { if (r && r.ok) { r.st = s && s.ok ? s : null; r.bd = b && b.ok ? b : null; if (r.bd) BDO[r.name] = r.bd; } return r; });

  async function viewProfile(name) {
    if (!A().name) { toast("Melde dich an, um Profile zu sehen."); return A().auth("in"); }
    if (name.toLowerCase() === A().name.toLowerCase()) return myProfile();
    const o = SO().modal(`<div class="p-card"><p class="n-mut" style="padding:60px 24px">Lade Profil …</p></div>`, "p-mod"), box = o.querySelector(".box"), xb = `<button class="n-ib n-x" type="button" data-pf="x" aria-label="Schließen">${ic("x")}</button>`;
    box.setAttribute("aria-label", "Profil von " + name); box.insertAdjacentHTML("afterbegin", xb);
    o.addEventListener("click", async e => {
      const d = e.target.closest("[data-det]"); if (d) return o.close();   // das Spiel-Fenster oeffnet der allgemeine Klick
      const b = e.target.closest("[data-pf]"); if (!b) return; e.stopPropagation();
      if (b.dataset.pf === "x") return o.close();
      if (b.dataset.pf === "chat") { o.close(); return chat(b.dataset.n); }
      b.disabled = true; const r = await act("moki_soc_add", { p_name: b.dataset.n }); toast(r.ok ? (r.friend ? "Ihr seid jetzt befreundet." : "Anfrage an " + b.dataset.n + " geschickt.") : etxt(r)); if (r.ok) { b.textContent = r.friend ? "Befreundet" : "Anfrage geschickt"; busy = false; poll(); } else b.disabled = false;
    });
    const r = await getProf(name); if (!o.isConnected) return;
    if (!r || !r.ok) { box.querySelector(".p-card").innerHTML = `<p class="n-mut" style="padding:60px 24px">${r && r.err === "none" ? "Dieses Konto gibt es nicht mehr." : NET}</p>`; return; }
    const n = r.name, fr = S.friends.some(f => f.name === n), out = S.out.includes(n), bl = S.blocked.includes(n);
    box.querySelector(".p-card").innerHTML = cardHtml(r, r) + `<div class="p-act">${fr ? `<button class="n-b go" type="button" data-pf="chat" data-n="${esc(n)}">${ic("chat")}Schreiben</button>` : bl ? "" : `<button class="n-b go" type="button" data-pf="add" data-n="${esc(n)}"${out ? " disabled" : ""}>${out ? "Anfrage geschickt" : ic("plus") + "Freund hinzufügen"}</button>`}</div>`;
  }

  const PT = [["avatar", "Avatar", "user"], ["frame", "Rahmen", "target"], ["name", "Name", "pal"], ["bad", "Abzeichen", "cup"], ["bio", "Über mich", "chat"], ["acct", "Konto", "gem"]];
  function myProfile(opts) {
    const a = A(); if (!a.name) return a.auth("in"); const s = SO(); opts = opts || {};
    const name = a.name, sv = Object.assign({ avatar: "", frame: "", title: "", ncol: "", bio: "" }, a.p), st = Object.assign({}, sv), prem = () => a.vip;
    let agreed = false; act("moki_photo_state").then(r => { if (r && r.ok) agreed = r.agreed; });
    let tab = opts.frame ? "frame" : opts.tab || "avatar", R = null, tm = 0, chain = Promise.resolve(), dirty = false;
    const free = { frame: v => { const f = s.FRAMES.find(x => x.id === v) || {}; return f.free || (f.nik && a.nik) || (f.wicht && a.wicht) || (f.dev && a.dev) || (!f.nik && !f.wicht && !f.dev && prem()); }, title: v => { const t = s.TITLES.find(x => x.n === v) || {}; return t.free || (t.dev ? a.dev : prem()); }, ncol: v => { const c = s.NCOLS.find(x => x.id === v) || {}; return c.free || (c.dev ? a.dev : prem()); }, avatar: () => true };
    const b = show(`${X}<aside class="p-card" aria-label="Vorschau"></aside><section class="p-ed"><h2>Dein Profil</h2><div class="p-tabs" role="group" aria-label="Bereiche">${PT.map(t => `<button type="button" data-pt="${t[0]}" aria-pressed="false">${ic(t[2])}${t[1]}</button>`).join("")}</div><div class="p-pan"></div><p class="p-foot" role="status"></p></section>`, { cls: "n-box p-box", label: "Dein Profil", close: () => { if (tm) { clearTimeout(tm); save1(); } chain.then(() => { if (dirty) a.refresh(); }); } });
    const card = $(".p-card", b), pan = $(".p-pan", b), foot = $(".p-foot", b);
    const obj = x => Object.assign({ name, prem: a.prem, basic: a.basic, dev: a.dev, mod: a.mod, claude: a.claude }, st, x);
    const paintCard = () => { card.innerHTML = cardHtml(obj(), R, true); };
    const locked = () => ["frame", "title", "ncol"].filter(k => !free[k](st[k]));
    const status = t => { const l = locked(); foot.innerHTML = l.length ? `<span>${ic("gem")}Das ist nur eine Vorschau. Dieses Aussehen gehört zu Moki Premium.</span><button class="n-b sm" type="button" data-pp>Premium ansehen</button>` : `<span>${esc(t || "Änderungen werden sofort gespeichert.")}</span>`; foot.classList.toggle("lk", !!l.length); };
    const want = () => { const o = {}; ["avatar", "frame", "title", "ncol"].forEach(k => { o[k] = free[k](st[k]) ? st[k] : sv[k]; }); o.bio = st.bio.trim(); return o; };
    function save1() {
      tm = 0; const w = want(); if (["avatar", "frame", "title", "ncol", "bio"].every(k => w[k] === sv[k])) return status();
      status("Speichere …");
      chain = chain.then(async () => {
        const r = await act("moki_profile_set", { p_bio: w.bio, p_avatar: w.avatar, p_frame: w.frame, p_title: w.title, p_ncol: w.ncol });
        if (r.ok) { const old = /^p:/.test(sv.avatar) && sv.avatar !== w.avatar; Object.assign(sv, w); if (old) { photoSweep(); if (tab === "avatar" && pan.isConnected && !pan.onclick) paintTab(); } if (A().name === name && A().p) Object.assign(A().p, w); dirty = true; }
        status(r.ok ? "Gespeichert." : r.err === "prem" ? "Dieses Aussehen gibt es nur mit Premium." : r.err === "bio" ? "Die Beschreibung ist zu lang." : etxt(r));
      });
    }
    const save = ms => { clearTimeout(tm); tm = setTimeout(save1, ms || 350); };
    const opt = (k, v, inner, cls, lab) => `<button type="button" class="${cls || ""}${free[k](v) ? "" : " lk"}" data-pk="${k}" data-v="${esc(v)}" aria-pressed="${st[k] === v && !(window.MOKI_SHOPX && (A().p && A().p.wear || {})[k])}"${lab ? ` aria-label="${esc(lab)}"` : ""}>${inner}${free[k](v) ? "" : lockI()}</button>`;
    const fr = l => `<div class="p-frs">${l.map(f => opt("frame", f.id, `${s.avatar(obj({ frame: f.id, wear: null }), 62)}<span>${esc(f.n)}</span>`)).join("")}</div>`;
    const PAN = {
      avatar: () => { const own = /^p:/.test(st.avatar); return `<div class="p-own">${s.avatar(obj(own ? { frame: "", wear: null } : { avatar: "", frame: "", wear: null }), 64)}<div><b>Eigenes Bild</b><span>${own ? "Dein Bild ist aktiv. Wählst du unten etwas anderes, wird es gelöscht." : "Lade ein eigenes Bild hoch. Es wird vorher geprüft."}</span></div><button class="n-b${own ? "" : " go"}" type="button" data-pu>${own ? "Ändern" : "Hochladen"}</button></div><h3>Symbole</h3><div class="p-avs">${["", ...(a.claude ? ["i:claude"] : []), ...(a.dev ? ["i:dev"] : []), ...s.AVATARS.map(x => "i:" + x)].map((v, i) => opt("avatar", v, s.avatar({ name, avatar: v }, 68), "", v ? "Symbol " + i : "Anfangsbuchstabe")).join("")}</div>`; },
      frame: () => { const F = s.FRAMES, gift = F.filter(f => (f.nik && a.nik) || (f.wicht && a.wicht) || (f.dev && a.dev)); return `${window.MOKI_SHOPX ? MOKI_SHOPX("frame") : ""}<h3>Für alle</h3>${fr(F.filter(f => f.free))}${gift.length ? `<h3>Nur für dich</h3>${fr(gift)}` : ""}<h3>Premium, animiert</h3>${fr(F.filter(f => !f.free && !f.nik && !f.wicht && !f.dev))}${a.nik && window.MOKI_NIK ? `<h3>Moki-Design</h3><div class="p-chips"><button type="button" data-pth="" aria-pressed="${!MOKI_NIK.theme()}">Standard</button><button type="button" data-pth="nik" aria-pressed="${!!MOKI_NIK.theme()}">Nikolaus</button></div>` : ""}`; },
      name: () => `<h3>Namensfarbe</h3><div class="p-cols">${s.NCOLS.filter(c => !c.dev || a.dev).map(c => opt("ncol", c.id, `<b class="pn${c.id ? " nc-" + c.id : ""}">${esc(name)}</b><small>${esc(c.n)}</small>`)).join("")}</div><h3>Titel</h3><div class="p-chips">${s.TITLES.filter(t => !t.dev || a.dev).map(t => opt("title", t.n, esc(t.n || "Kein Titel"))).join("")}</div>${window.MOKI_SHOPX ? MOKI_SHOPX("title") : ""}`,
      bio: () => `<label class="p-lab" for="p-bio">Das sehen andere, wenn sie dein Profil öffnen.</label><textarea id="p-bio" maxlength="140" placeholder="Zum Beispiel: Ich mag Rennspiele und suche Leute für Kart Bros.">${esc(st.bio)}</textarea><p class="p-cnt"><span>Schreib keine Adresse und keine Telefonnummer hinein.</span><span id="p-n">${st.bio.length} / 140</span></p>`,
      bad: () => { if (BD && BD.n === name) return bdPanel(BD); bdLoad().then(d => { if (tab === "bad" && pan.isConnected) pan.innerHTML = d ? bdPanel(d) : `<p class="n-mut">${NET}</p>`; }); return `<p class="n-mut">Lade Abzeichen …</p>`; },
      acct: () => { const q = a.quota || 2e7, u = a.bytes || 0, mb = x => (x / 1e6).toLocaleString("de", { maximumFractionDigits: 1 }) + " MB"; return `<div class="p-row"><div><b>Spielstände</b><span>${mb(u)} von ${mb(q)} gesichert</span><div class="n-bar"><i style="width:${Math.max(1, Math.min(100, u / q * 100))}%"></i></div></div></div><div class="p-row"><div><b>${a.basic ? "Premium Basic" : "Moki Premium"}</b><span>${a.vip ? (a.p.until || a.basic ? "Aktiv bis " + new Date(a.basic ? a.p.buntil : a.p.until).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) + "." : "Ist für dein Konto aktiv.") : "GIFs im Chat, animierte Rahmen, Namensfarben und Premium-Spiele."}</span></div>${window.MOKI_PREMIUM ? `<button class="n-b" type="button" data-pp>${a.vip ? "Öffnen" : "Ansehen"}</button>` : ""}</div><div class="p-row"><div><b>Freunde und Chats</b><span>${S.friends.length ? S.friends.length + (S.friends.length === 1 ? " Freund" : " Freunde") : "Noch keine Freunde"}</span></div><button class="n-b" type="button" data-a="friends">Öffnen</button></div><div class="p-row"><div><b>Konto verwalten</b><span>Jetzt sichern, abmelden oder Konto löschen.</span></div><button class="n-b" type="button" data-pm>Verwalten</button></div>`; }
    };
    const paintTab = () => { $$("[data-pt]", b).forEach(x => { const on = x.dataset.pt === tab; x.setAttribute("aria-pressed", on); }); pan.innerHTML = PAN[tab](); pan.scrollTop = 0; };
    b.addEventListener("click", e => {
      const x = e.target.closest("button"); if (!x) return; const d = x.dataset;
      if (d.pt) { tab = d.pt; pan.onclick = null; return paintTab(); }
      if (d.pu != null) { photoFlow(pan, agreed, paintTab, id => { sv.avatar = st.avatar = "p:" + id; if (A().name === name && A().p) A().p.avatar = st.avatar; dirty = true; agreed = true; toast("Dein neues Profilbild ist da."); if (!b.isConnected) return a.refresh(); pan.onclick = null; paintCard(); paintTab(); status("Gespeichert."); }); return; }
      if (d.pk) { st[d.pk] = d.v; $$(`[data-pk="${d.pk}"]`, pan).forEach(y => y.setAttribute("aria-pressed", y === x)); paintCard(); status(); return save(); }
      if (d.pp != null) { hide(); return MOKI_PREMIUM.open(); }
      if (d.pm != null) { hide(); return a.menu(); }
      if (d.pth != null) { MOKI_NIK.setTheme(d.pth); $$("[data-pth]", pan).forEach(y => y.setAttribute("aria-pressed", y === x)); }
    });
    b.addEventListener("input", e => { if (e.target.id !== "p-bio") return; st.bio = e.target.value; $("#p-n", b).textContent = st.bio.length + " / 140"; const p = $(".p-bio", card); p.textContent = st.bio || "Schreib etwas über dich, dann steht es hier."; p.classList.toggle("none", !st.bio); save(900); });
    if (typeof opts.frame === "string" && free.frame(opts.frame)) { st.frame = opts.frame; save(); }
    const onSh = () => { if (!b.isConnected) return removeEventListener("moki-bdshow", onSh); if (R && BD) R.bd = BD; paintCard(); if (["bad", "frame", "name"].includes(tab)) { const y = pan.scrollTop; paintTab(); pan.scrollTop = y; } }; addEventListener("moki-bdshow", onSh);
    paintCard(); paintTab(); status(); if (BD && Date.now() - bdT > 15000) bdLoad().then(d => { if (d) onSh(); });
    getProf(name).then(r => { if (b.isConnected && r && r.ok) { R = r; paintCard(); } });
  }

  // ---------- Eigenes Profilbild: Regeln bestaetigen, zuschneiden, pruefen lassen ----------
  const PWHY = { person: "Echte Personen sind nicht erlaubt, auch keine Selfies.", nackt: "Nackte oder sexuelle Bilder sind verboten.", gewalt: "Das Bild zeigt Gewalt, Waffen oder etwas sehr Erschreckendes.", hass: "Das Bild zeigt verbotene oder hasserfüllte Zeichen.", drogen: "Drogen, Alkohol und Rauchen sind nicht erlaubt.", text: "Der Text im Bild ist nicht erlaubt, zum Beispiel Beleidigungen, Nummern oder Links.", marke: "Bekannte Marken und Figuren sind nicht erlaubt.", unklar: "Auf dem Bild ist nicht sicher zu erkennen, was es zeigt." };
  const PERR = { groq: "Bilderkennung gerade nicht verfügbar. Bitte versuch es später erneut.", session: "Bitte melde dich neu an.", ban: "Dein Konto ist gerade gesperrt.", blocked: "Für dein Konto sind eigene Bilder gesperrt.", busy: "Dein letztes Bild wird noch geprüft. Warte einen Moment.", limit: "Du hast heute schon viele Bilder hochgeladen. Morgen geht es wieder.", toomany: "Heute wurden schon mehrere Bilder abgelehnt. Morgen kannst du es wieder versuchen.", img: "Dieses Bild kann nicht verwendet werden. Nimm ein anderes." };
  async function photoFn(body, ms) {
    const C = window.MOKI_CFG || {}, r = await slow(fetch(C.sbUrl + "/functions/v1/moki-photo", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.sbKey, Authorization: "Bearer " + C.sbKey }, body: JSON.stringify(body) }), ms || 45000);
    if (!r.ok) throw new Error("http " + r.status); return r.json();
  }
  const photoSweep = () => { photoFn({ act: "sweep" }, 15000).catch(() => {}); };   // Datei des alten Bildes wegwerfen
  { let had = false; addEventListener("moki-acc", () => { const p = A().p; if (A().name) had = /^p:/.test((p && p.avatar) || ""); else if (had) { had = false; photoSweep(); } }); }
  // host = Bereich im Profil, back() = zurueck zur Auswahl, done(id) = Bild ist gesetzt
  function photoFlow(host, agreed, back, done) {
    let yes = false, im = null, z = 1, x = 0, y = 0, drag = null, pts = new Map(), pd = 0; const V = 280;
    const pick = document.createElement("input"); pick.type = "file"; pick.accept = "image/*"; pick.style.display = "none";
    const head = t => `<div class="p-fh"><button class="n-ib" type="button" data-f="back" aria-label="Zurück">${ic("back")}</button><h3>${t}</h3></div>`;
    const wrap = h => { host.innerHTML = h; host.appendChild(pick); host.scrollTop = 0; };
    function rules() {
      wrap(`${head("Eigenes Bild")}<div class="p-rules"><p><b>Lies das bitte, bevor du ein Bild hochlädst.</b> Es gelten die Nutzungsbedingungen von Moki.</p><ul><li>Keine Fotos von Personen, auch nicht von dir selbst</li><li>Nichts Nacktes, keine Gewalt, keine Waffen, keine Drogen, kein Hass</li><li>Keine Beleidigungen, Namen, Nummern, Adressen oder QR-Codes im Bild</li><li>Keine bekannten Marken und Figuren, die dir nicht gehören</li></ul><p>Jedes Bild wird vorher automatisch geprüft. Dafür wird es an den Dienst Groq in den USA geschickt. Andere sehen dein Bild erst, wenn es erlaubt wurde.</p><button class="p-link" type="button" data-f="terms">Nutzungsbedingungen lesen</button><button class="p-ck" type="button" role="checkbox" aria-checked="${yes}" data-f="yes"><i>${ic("check")}</i><span>Ich habe die Regeln gelesen und halte mich daran. Das Bild darf ich benutzen.</span></button></div><button class="n-b go big" type="button" data-f="next"${yes ? "" : " disabled"}>Bild auswählen</button>`);
    }
    const lim = () => { const s = V / Math.min(im.naturalWidth, im.naturalHeight) * z, w = im.naturalWidth * s, h = im.naturalHeight * s; x = Math.min(0, Math.max(V - w, x)); y = Math.min(0, Math.max(V - h, y)); return { s, w, h }; };
    function draw() { const c = host.querySelector("canvas"); if (!c) return; const r = c.width / V, g = c.getContext("2d"), q = lim(); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(im, x * r, y * r, q.w * r, q.h * r); }
    const zoom = (f, cx, cy) => { cx = cx == null ? V / 2 : cx; cy = cy == null ? V / 2 : cy; const n = Math.min(5, Math.max(1, z * f)), k = n / z; x = cx - (cx - x) * k; y = cy - (cy - y) * k; z = n; draw(); };
    function crop() {
      wrap(`${head("Ausschnitt wählen")}<div class="p-crop"><canvas width="560" height="560" aria-label="Bildausschnitt, mit dem Finger oder der Maus verschieben"></canvas><i></i></div><div class="p-zoom"><button class="n-ib" type="button" data-f="minus" aria-label="Kleiner"><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><span>Verschieben und zoomen</span><button class="n-ib" type="button" data-f="plus" aria-label="Größer">${ic("plus")}</button></div><p class="p-msg" role="alert"></p><div class="n-row"><button class="n-b go big" type="button" data-f="send">Prüfen und speichern</button><button class="n-b big" type="button" data-f="other">Anderes Bild</button></div>`);
      const c = host.querySelector("canvas"), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * V / r.width, (e.clientY - r.top) * V / r.height]; };
      c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); pd = 0; };
      c.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; const n = at(e); if (pts.size === 1) { x += n[0] - o[0]; y += n[1] - o[1]; draw(); } pts.set(e.pointerId, n); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; } };
      c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); pd = 0; };
      c.onwheel = e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : .89, ...at(e)); }; draw();
    }
    const msg = t => { const m = host.querySelector(".p-msg"); if (m) { m.textContent = t; m.scrollIntoView({ block: "nearest" }); } else toast(t); };
    pick.onchange = () => {
      const f = pick.files[0]; pick.value = ""; if (!f) return; if (f.size > 40e6) return toast("Das Bild ist zu groß.");
      const u = URL.createObjectURL(f), n = new Image(); n.onload = () => { if (!n.naturalWidth) return; im = n; z = 1; x = y = 0; const q = lim(); x = (V - q.w) / 2; y = (V - q.h) / 2; crop(); setTimeout(() => URL.revokeObjectURL(u), 60000); }; n.onerror = () => { URL.revokeObjectURL(u); toast("Dieses Bild kann nicht geöffnet werden. Nimm ein anderes."); }; n.src = u;
    };
    async function up(b) {
      const o = document.createElement("canvas"); o.width = o.height = 256; const g = o.getContext("2d"), q = lim(), r = 256 / V; g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = "high"; g.drawImage(im, x * r, y * r, q.w * r, q.h * r);
      const img = o.toDataURL("image/jpeg", .86).split(",")[1]; $$("button", host).forEach(e => { e.disabled = true; }); b.innerHTML = '<span class="p-spin"></span>Bild wird geprüft'; msg(""); host.querySelector(".p-crop").classList.add("busy");
      let j; try { j = await photoFn({ token: A().token, img, agree: yes || undefined }); } catch (e) { j = { err: navigator.onLine === false ? "net" : "groq" }; }
      if (!host.isConnected || !host.contains(b)) { if (j.ok) done(j.id); return; }
      if (j.ok) { agreed = true; return done(j.id); }
      if (j.err === "agree") { agreed = false; return rules(); }
      $$("button", host).forEach(e => { e.disabled = false; }); b.textContent = "Prüfen und speichern"; host.querySelector(".p-crop").classList.remove("busy");
      msg(j.err === "no" ? "Abgelehnt: " + (PWHY[j.why] || PWHY.unklar) : j.err === "net" ? NET : PERR[j.err] || PERR.groq);
    }
    host.onclick = e => {
      const b = e.target.closest("[data-f]"); if (!b) return; e.stopPropagation(); const f = b.dataset.f;
      if (f === "back") { host.onclick = null; back(); } else if (f === "terms") { if (window.MOKI_TERMS_VIEW) MOKI_TERMS_VIEW("16"); } else if (f === "yes") { yes = !yes; b.setAttribute("aria-checked", yes); host.querySelector('[data-f="next"]').disabled = !yes; }
      else if (f === "next" || f === "other") pick.click(); else if (f === "plus") zoom(1.2); else if (f === "minus") zoom(1 / 1.2); else if (f === "send") up(b);
    };
    if (agreed) { host.innerHTML = ""; host.appendChild(pick); wrap(`${head("Eigenes Bild")}<div class="p-rules"><p>Denk dran: keine Personen, keine persönlichen Daten, nichts Verbotenes. Jedes Bild wird vor dem Speichern geprüft.</p></div><button class="n-b go big" type="button" data-f="next">Bild auswählen</button>`); } else rules();
  }
  window.MOKI_PROFILE_UI = { view: viewProfile, edit: myProfile };
