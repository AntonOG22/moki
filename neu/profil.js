  // ---------- Profil: eigene Seite mit Live-Vorschau (speichert von selbst) und Karte fuer andere ----------
  const SO = () => window.MOKI_SOCIAL, noTip = s => s.replace(/ title="[^"]*"/g, "");
  const lockI = () => `<i class="p-lk">${SO().ico("lock", 12)}</i>`;
  function cardHtml(o, r, own) {
    const s = SO(), bn = s.BANNER[o.frame] || s.BANNER.mint, xm = !!window.MOKI_XMAS, k = v => r ? v() : "–";
    const st = [["clock", "Spielzeit", k(() => s.fmtSecs(r.secs))], ["cup", "Platz Spielzeit", k(() => "#" + r.rank_time)], ["flame", "Streak", k(() => { const n = r.st ? r.st.cur : 0; return n + (n === 1 ? " Tag" : " Tage"); })], own ? ["star", "Level", String(level())] : ["flame", "Beste Streak", k(() => { const n = r.st ? r.st.best : 0; return n + (n === 1 ? " Tag" : " Tage"); })]];
    if (xm) st.push(["spark", "Glücksflocken", k(() => String(r.flakes))], ["star", "Quiz-Sterne", k(() => String(r.stars))]);
    return `<div class="p-bn${o.dev ? " dv" : ""}" style="--b1:${bn[0]};--b2:${bn[1]}"></div><div class="p-cb"><div class="p-who">${s.avatar(o, 112)}<div><h2>${noTip(s.nameHtml(o))}</h2>${o.title ? noTip(s.titleHtml(o.title)) : ""}</div></div>
      <p class="p-bio${o.bio ? "" : " none"}">${o.bio ? esc(o.bio) : own ? "Schreib etwas über dich, dann steht es hier." : "Noch keine Beschreibung."}</p>
      <dl class="p-st">${st.map(x => `<div>${ic(x[0])}<dt>${x[1]}</dt><dd>${esc(x[2])}</dd></div>`).join("")}</dl>
      ${r && (r.top || []).length ? `<h3>Lieblingsspiele</h3><div class="p-top">${r.top.map(t => { const g = by(t.g); return `<button type="button" ${g ? `data-det="${esc(t.g)}"` : "disabled"}>${g && g.image ? `<img src="${g.image}" alt="">` : ""}<span>${esc(g ? g.title : s.gameTitle(t.g))}</span></button>`; }).join("")}</div>` : ""}
      ${r ? `<p class="p-since">Dabei seit ${esc(new Date(r.since).toLocaleDateString("de-DE", { month: "long", year: "numeric" }))}</p>` : ""}</div>`;
  }
  const getProf = n => Promise.all([act("moki_profile_get", { p_name: n }), act("moki_streak_of", { p_name: n })]).then(([r, s]) => { if (r && r.ok) r.st = s && s.ok ? s : null; return r; });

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

  const PT = [["avatar", "Avatar", "user"], ["frame", "Rahmen", "target"], ["name", "Name", "pal"], ["bio", "Über mich", "chat"], ["acct", "Konto", "gem"]];
  function myProfile(opts) {
    const a = A(); if (!a.name) return a.auth("in"); const s = SO(); opts = opts || {};
    const name = a.name, sv = Object.assign({ avatar: "", frame: "", title: "", ncol: "", bio: "" }, a.p), st = Object.assign({}, sv), prem = () => a.prem;
    let tab = opts.frame ? "frame" : opts.tab || "avatar", R = null, tm = 0, chain = Promise.resolve(), dirty = false;
    const free = { frame: v => { const f = s.FRAMES.find(x => x.id === v) || {}; return f.free || (f.nik && a.nik) || (f.wicht && a.wicht) || (f.dev && a.dev) || (!f.nik && !f.wicht && !f.dev && prem()); }, title: v => { const t = s.TITLES.find(x => x.n === v) || {}; return t.free || (t.dev ? a.dev : prem()); }, ncol: v => { const c = s.NCOLS.find(x => x.id === v) || {}; return c.free || (c.dev ? a.dev : prem()); }, avatar: () => true };
    const b = show(`${X}<aside class="p-card" aria-label="Vorschau"></aside><section class="p-ed"><h2>Dein Profil</h2><div class="p-tabs" role="group" aria-label="Bereiche">${PT.map(t => `<button type="button" data-pt="${t[0]}" aria-pressed="false">${ic(t[2])}${t[1]}</button>`).join("")}</div><div class="p-pan"></div><p class="p-foot" role="status"></p></section>`, { cls: "n-box p-box", label: "Dein Profil", close: () => { if (tm) { clearTimeout(tm); save1(); } chain.then(() => { if (dirty) a.refresh(); }); } });
    const card = $(".p-card", b), pan = $(".p-pan", b), foot = $(".p-foot", b);
    const obj = x => Object.assign({ name, prem: a.prem, dev: a.dev }, st, x);
    const paintCard = () => { card.innerHTML = cardHtml(obj(), R, true); };
    const locked = () => ["frame", "title", "ncol"].filter(k => !free[k](st[k]));
    const status = t => { const l = locked(); foot.innerHTML = l.length ? `<span>${ic("gem")}Das ist nur eine Vorschau. Dieses Aussehen gehört zu Moki Premium.</span><button class="n-b sm" type="button" data-pp>Premium ansehen</button>` : `<span>${esc(t || "Änderungen werden sofort gespeichert.")}</span>`; foot.classList.toggle("lk", !!l.length); };
    const want = () => { const o = {}; ["avatar", "frame", "title", "ncol"].forEach(k => { o[k] = free[k](st[k]) ? st[k] : sv[k]; }); o.bio = st.bio.trim(); return o; };
    function save1() {
      tm = 0; const w = want(); if (["avatar", "frame", "title", "ncol", "bio"].every(k => w[k] === sv[k])) return status();
      status("Speichere …");
      chain = chain.then(async () => {
        const r = await act("moki_profile_set", { p_bio: w.bio, p_avatar: w.avatar, p_frame: w.frame, p_title: w.title, p_ncol: w.ncol });
        if (r.ok) { Object.assign(sv, w); if (A().name === name && A().p) Object.assign(A().p, w); dirty = true; }
        status(r.ok ? "Gespeichert." : r.err === "prem" ? "Dieses Aussehen gibt es nur mit Premium." : r.err === "bio" ? "Die Beschreibung ist zu lang." : etxt(r));
      });
    }
    const save = ms => { clearTimeout(tm); tm = setTimeout(save1, ms || 350); };
    const opt = (k, v, inner, cls, lab) => `<button type="button" class="${cls || ""}${free[k](v) ? "" : " lk"}" data-pk="${k}" data-v="${esc(v)}" aria-pressed="${st[k] === v}"${lab ? ` aria-label="${esc(lab)}"` : ""}>${inner}${free[k](v) ? "" : lockI()}</button>`;
    const fr = l => `<div class="p-frs">${l.map(f => opt("frame", f.id, `${s.avatar(obj({ frame: f.id }), 62)}<span>${esc(f.n)}</span>`)).join("")}</div>`;
    const PAN = {
      avatar: () => `<p class="n-mut">Dein Bild in Chats und Bestenlisten.</p><div class="p-avs">${["", ...(a.dev ? ["i:dev"] : []), ...s.AVATARS.map(x => "i:" + x)].map((v, i) => opt("avatar", v, s.avatar({ name, avatar: v }, 68), "", v ? "Symbol " + i : "Anfangsbuchstabe")).join("")}</div>`,
      frame: () => { const F = s.FRAMES, gift = F.filter(f => (f.nik && a.nik) || (f.wicht && a.wicht) || (f.dev && a.dev)); return `<h3>Für alle</h3>${fr(F.filter(f => f.free))}${gift.length ? `<h3>Nur für dich</h3>${fr(gift)}` : ""}<h3>Premium, animiert</h3>${fr(F.filter(f => !f.free && !f.nik && !f.wicht && !f.dev))}${a.nik && window.MOKI_NIK ? `<h3>Moki-Design</h3><div class="p-chips"><button type="button" data-pth="" aria-pressed="${!MOKI_NIK.theme()}">Standard</button><button type="button" data-pth="nik" aria-pressed="${!!MOKI_NIK.theme()}">Nikolaus</button></div>` : ""}`; },
      name: () => `<h3>Namensfarbe</h3><div class="p-cols">${s.NCOLS.filter(c => !c.dev || a.dev).map(c => opt("ncol", c.id, `<b class="pn${c.id ? " nc-" + c.id : ""}">${esc(name)}</b><small>${esc(c.n)}</small>`)).join("")}</div><h3>Titel</h3><div class="p-chips">${s.TITLES.filter(t => !t.dev || a.dev).map(t => opt("title", t.n, esc(t.n || "Kein Titel"))).join("")}</div>`,
      bio: () => `<label class="p-lab" for="p-bio">Das sehen andere, wenn sie dein Profil öffnen.</label><textarea id="p-bio" maxlength="140" placeholder="Zum Beispiel: Ich mag Rennspiele und suche Leute für Kart Bros.">${esc(st.bio)}</textarea><p class="p-cnt"><span>Schreib keine Adresse und keine Telefonnummer hinein.</span><span id="p-n">${st.bio.length} / 140</span></p>`,
      acct: () => { const q = a.quota || 2e7, u = a.bytes || 0, mb = x => (x / 1e6).toLocaleString("de", { maximumFractionDigits: 1 }) + " MB"; return `<div class="p-row"><div><b>Spielstände</b><span>${mb(u)} von ${mb(q)} gesichert</span><div class="n-bar"><i style="width:${Math.max(1, Math.min(100, u / q * 100))}%"></i></div></div></div><div class="p-row"><div><b>Moki Premium</b><span>${a.prem ? "Ist für dein Konto aktiv." : "Animierte Rahmen, Titel, Namensfarben und Premium-Spiele."}</span></div>${window.MOKI_PREMIUM ? `<button class="n-b" type="button" data-pp>${a.prem ? "Öffnen" : "Ansehen"}</button>` : ""}</div><div class="p-row"><div><b>Freunde und Chats</b><span>${S.friends.length ? S.friends.length + (S.friends.length === 1 ? " Freund" : " Freunde") : "Noch keine Freunde"}</span></div><button class="n-b" type="button" data-a="friends">Öffnen</button></div><div class="p-row"><div><b>Konto verwalten</b><span>Jetzt sichern, abmelden oder Konto löschen.</span></div><button class="n-b" type="button" data-pm>Verwalten</button></div>`; }
    };
    const paintTab = () => { $$("[data-pt]", b).forEach(x => { const on = x.dataset.pt === tab; x.setAttribute("aria-pressed", on); }); pan.innerHTML = PAN[tab](); pan.scrollTop = 0; };
    b.addEventListener("click", e => {
      const x = e.target.closest("button"); if (!x) return; const d = x.dataset;
      if (d.pt) { tab = d.pt; return paintTab(); }
      if (d.pk) { st[d.pk] = d.v; $$(`[data-pk="${d.pk}"]`, pan).forEach(y => y.setAttribute("aria-pressed", y === x)); paintCard(); status(); return save(); }
      if (d.pp != null) { hide(); return MOKI_PREMIUM.open(); }
      if (d.pm != null) { hide(); return a.menu(); }
      if (d.pth != null) { MOKI_NIK.setTheme(d.pth); $$("[data-pth]", pan).forEach(y => y.setAttribute("aria-pressed", y === x)); }
    });
    b.addEventListener("input", e => { if (e.target.id !== "p-bio") return; st.bio = e.target.value; $("#p-n", b).textContent = st.bio.length + " / 140"; const p = $(".p-bio", card); p.textContent = st.bio || "Schreib etwas über dich, dann steht es hier."; p.classList.toggle("none", !st.bio); save(900); });
    if (typeof opts.frame === "string" && free.frame(opts.frame)) { st.frame = opts.frame; save(); }
    paintCard(); paintTab(); status();
    getProf(name).then(r => { if (b.isConnected && r && r.ok) { R = r; paintCard(); } });
  }
  window.MOKI_PROFILE_UI = { view: viewProfile, edit: myProfile };
