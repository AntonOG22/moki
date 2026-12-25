  // ---------- Fenster "Moki teilen" / Spiel teilen (ersetzt den alten Dialog aus app.js, gleiche Daten) ----------
  const BR = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8.3 8.3 0 1 1 8.3 18.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.3 8.2c-.9.5-1 1.7-.2 3a8 8 0 0 0 3.6 3.5c1.300.6 2.400.4 2.9-.5l-1.9-1.4-1 .7a5.5 5.5 0 0 1-2.2-2.2l.7-1z" fill="currentColor"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 4.2L3.3 11c-.7.3-.7 1.1 0 1.3l4.2 1.4 1.7 5.2c.2.600.9.7 1.300.3l2.4-2.3 4.3 3.2c.500.4 1.100.1 1.3-.5L21.7 5c.1-.6-.5-1.1-1.2-.8z" fill="currentColor"/><path d="M8.2 13.6l8.6-5.5-6.7 6.8" fill="none" stroke="#229ed9" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M4 7.5l8 6 8-6"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18.5" cy="12" r="2"/></svg>'
  };
  async function clip(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    const x = document.createElement("textarea"); x.value = t; x.style.cssText = "position:fixed;opacity:0"; (ov || document.body).appendChild(x); x.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} x.remove(); return ok;
  }
  window.shareDialog = function (o) {
    const from = ov && $("[data-nfav]", ov), g = games.find(x => x.image && x.image === o.image), msg = o.text + " " + o.url, enc = encodeURIComponent, scene = !g && window.MOKI_LINK && MOKI_LINK.scene, id = from && from.dataset.nfav;
    const b = show(`${X}${id ? `<button class="n-ib s-bk" type="button" data-s="back" data-esc aria-label="Zurück">${ic("back")}</button>` : ""}
      ${scene ? `<div class="s-sc plc">${scene("site")}</div>` : `<div class="s-gm" style="--c:${g ? col(g) : "var(--panel2)"}"><img src="${esc(o.image || "")}" alt=""><div><b>${esc(o.title)}</b><span>${esc(o.sub || "")}</span></div></div>`}
      <div class="s-bd"><h2>${esc(o.head)}</h2><p>${scene ? "Schick deinen Freunden den Link, dann können sie sofort mitspielen." : "Schick den Link, dann landet dein Freund direkt bei diesem Spiel."}</p>
        <div class="s-ln"><span>${esc(o.url.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</span><button class="n-b go" type="button" data-s="copy">Kopieren</button></div>
        <div class="s-to"><a target="_blank" rel="noopener" href="https://wa.me/?text=${enc(msg)}"><i style="background:#1fa855">${BR.wa}</i>WhatsApp</a><a target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(o.url)}&text=${enc(o.text)}"><i style="background:#229ed9">${BR.tg}</i>Telegram</a><a href="mailto:?subject=${enc(o.title)}&body=${enc(msg)}"><i style="background:#6c5ce7">${BR.mail}</i>E-Mail</a>${navigator.share ? `<button type="button" data-s="more"><i>${BR.more}</i>Mehr</button>` : ""}</div></div>`, { cls: "n-box s-box", label: o.head });
    let t; b.addEventListener("click", async e => {
      const x = e.target.closest("[data-s]"); if (!x) return; const k = x.dataset.s;
      if (k === "back") return detail(id);
      if (k === "more") return navigator.share({ title: o.title, text: o.text, url: o.url }).catch(() => {});
      const ok = await clip(o.url); if (!ok) return toast("Kopieren geht hier nicht."); clearTimeout(t); x.innerHTML = ic("check") + "Kopiert"; t = setTimeout(() => { x.textContent = "Kopieren"; }, 2200);
    });
    return b;
  };

  // ---------- Einladung: ein Freund hat den Link zu einem Spiel geschickt (#/g/<spiel>/<name>) ----------
  let ivN = 0; window.MOKI_INVITE = async function (g, name, clear) {
    const my = ++ivN; let o = null; name = String(name || "").trim().slice(0, 40);
    if (name && name !== A().name) o = await Promise.race([A().callAnon("moki_invite_who", { p_name: name }).catch(() => null), new Promise(r => setTimeout(r, 1500))]);   // unbekannte Namen zeigen wir nie an
    const still = () => /^#\/g\//.test(location.hash); if (my !== ivN || !still()) return; if (!o || !o.ok) o = null;
    const b = show(`${X}<div class="iv-h" style="--c:${col(g)}"><img class="iv-g" src="${esc(g.image || "")}" alt=""><img class="iv-m" src="${esc(g.image || "")}" alt=""></div>
      <div class="iv-b"><p class="iv-n">${o ? nm(o) + " will mit dir spielen" : "Ein Freund will mit dir spielen"}</p><h2>${esc(g.title)}</h2><p>${esc(desc(g))}</p><button class="n-b go big" type="button" data-iv="go">${ic("play", "f")}Jetzt spielen</button><button class="iv-l" type="button" data-iv="all">Alle ${games.length} Spiele ansehen</button></div>`, { cls: "n-box iv-box", label: "Einladung: " + g.title, close: () => { if (still()) clear(); } });
    b.addEventListener("click", e => { const x = e.target.closest("[data-iv]"); if (!x) return; e.stopPropagation(); hide(); if (x.dataset.iv === "go") openGame(g); });
  };

  // ---------- Fenster "Konto verwalten" ----------
  function accMenu() {
    const a = A(); if (!a.name) return; const s = SO(), mb = x => (x / 1e6).toLocaleString("de", { maximumFractionDigits: 1 }) + " MB";
    const top = (h, t) => `${X}<div class="k-hd"><button class="n-ib" type="button" data-k="back" data-esc aria-label="Zurück">${ic("back")}</button><div><h2>${h}</h2><p>${t}</p></div></div>`;
    const bar = () => { const q = a.quota || 2e7, u = a.bytes || 0; return `<span>${mb(u)} von ${mb(q)} belegt</span><div class="n-bar"><i style="width:${Math.max(1, Math.min(100, u / q * 100))}%"></i></div>`; };
    let del = false, b;
    const paint = () => {
      b = show(del
        ? `${top("Konto löschen", "Das lässt sich nicht rückgängig machen.")}<div class="k-bd"><div class="k-warn"><b>Das wird gelöscht</b><ul><li>Deine gesicherten Spielstände im Konto</li><li>Freunde und Chats</li><li>Profil, Profilbild und Streak</li>${a.vip ? "<li>Dein Premium</li>" : ""}</ul><p>Spielstände auf diesem Gerät bleiben da.</p></div><form><label for="k-pw">Passwort zur Bestätigung</label><input id="k-pw" type="password" maxlength="72" autocomplete="current-password"><p class="k-er" role="alert"></p><div class="k-ac"><button class="n-b" type="button" data-k="back">Abbrechen</button><button class="n-b k-red" type="submit">Endgültig löschen</button></div></form></div>`
        : `${top("Konto verwalten", "Angemeldet als " + esc(a.name))}<div class="k-bd"><div class="k-sv">${s ? s.avatar(Object.assign({}, a.p, { name: a.name }), 64) : ""}<div><b>Spielstände</b><div class="k-br">${bar()}</div></div></div><p class="k-hi">Wird automatisch gesichert und auf jedem Gerät geladen, auf dem du dich anmeldest.</p><button class="n-b go k-w" type="button" data-k="save">Jetzt sichern</button>
          <div class="p-row k-r1"><div><b>Abmelden</b><span>Deine Spielstände bleiben hier und im Konto.</span></div><button class="n-b" type="button" data-k="out">Abmelden</button></div><div class="p-row"><div><b>Konto löschen</b><span>Entfernt dein Konto für immer.</span></div><button class="n-b k-rd" type="button" data-k="del">Löschen</button></div></div>`, { cls: "n-box k-box", label: del ? "Konto löschen" : "Konto verwalten" });
      b.addEventListener("click", click); const f = $("form", b); if (f) { f.addEventListener("submit", kill); if (matchMedia("(hover:hover)").matches) $("#k-pw", b).focus(); }
    };
    const click = async e => {
      const x = e.target.closest("[data-k]"); if (!x) return; const k = x.dataset.k;
      if (k === "back") { if (del) { del = false; return paint(); } return myProfile({ tab: "acct" }); }
      if (k === "del") { del = true; return paint(); }
      x.disabled = true;
      if (k === "out") { x.textContent = "Moment …"; await a.logout(); hide(); return toast("Abgemeldet."); }
      x.textContent = "Sichere …"; const ok = await a.save(); if (!x.isConnected) return; if (!a.name) return hide();
      $(".k-br", b).innerHTML = bar(); x.innerHTML = ok ? ic("check") + "Gesichert" : "Hat nicht geklappt"; if (!ok) toast("Sichern ging gerade nicht. Versuch es gleich nochmal."); setTimeout(() => { x.disabled = false; x.textContent = "Jetzt sichern"; }, 2200);
    };
    const kill = async e => {
      e.preventDefault(); const i = $("#k-pw", b), er = $(".k-er", b), go = $("[type=submit]", b); er.textContent = ""; if (!i.value) { er.textContent = "Bitte gib dein Passwort ein."; return i.focus(); }
      go.disabled = true; go.textContent = "Lösche …"; const r = await a.del(i.value); if (r === "ok") { hide(); return toast("Dein Konto ist gelöscht."); }
      go.disabled = false; go.textContent = "Endgültig löschen"; er.textContent = r === "bad" ? "Das Passwort stimmt nicht." : r === "session" ? "Du bist nicht mehr angemeldet." : NET; i.select();
    };
    paint();
  }

  // ---------- Fenster "Anmelden / Konto erstellen" ----------
  const EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
  function authUi(mode) {
    mode = mode === "up" ? "up" : "in"; const sc = window.MOKI_LINK && MOKI_LINK.scene;
    const b = show(`${X}${sc ? `<div class="s-sc plc">${sc("site").replace("xMidYMid", "xMidYMin")}</div>` : ""}<div class="a-bd"><h2></h2><p class="a-in"></p>
      <div class="a-tb" role="group" aria-label="Anmelden oder neues Konto"><button type="button" data-m="in">Anmelden</button><button type="button" data-m="up">Neues Konto</button></div>
      <form novalidate><label for="ac-n">Name</label><input id="ac-n" name="username" maxlength="20" autocomplete="username" autocapitalize="off" spellcheck="false"><p class="a-hi" id="a-h1"></p>
        <label for="ac-p">Passwort</label><div class="a-pw"><input id="ac-p" name="password" type="password" maxlength="72"><button class="n-ib" type="button" data-eye aria-label="Passwort anzeigen" aria-pressed="false"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${EYE}<path class="sl" d="M4 4l16 16"/></svg></button></div><p class="a-hi" id="a-h2"></p>
        <p class="a-no">Merk dir dein Passwort gut. Ohne E-Mail kann es niemand zurücksetzen.</p><p class="k-er" role="alert"></p><button class="n-b go big" type="submit"></button></form></div>`, { cls: "n-box n-au", label: "Moki-Konto" });
    const n = $("#ac-n", b), p = $("#ac-p", b), er = $(".k-er", b), go = $("[type=submit]", b); let busy = false;
    const hint = () => {
      const up = mode === "up", a = n.value.trim().length, w = p.value.length, set = (e, t, ok) => { e.hidden = !up; e.classList.toggle("ok", ok); e.innerHTML = (ok ? ic("check") : "") + t; };
      set($("#a-h1", b), "3 bis 20 Zeichen", a >= 3); set($("#a-h2", b), "Mindestens 6 Zeichen", w >= 6);
    };
    const paint = () => {
      const up = mode === "up"; b.classList.toggle("up", up); $("h2", b).textContent = up ? "Konto erstellen" : "Willkommen zurück"; $(".a-in", b).textContent = up ? "Mit Konto kannst du chatten und deine Spielstände auf jedem Gerät weiterspielen." : "Melde dich an, dann sind deine Spielstände und Freunde wieder da.";
      $$("[data-m]", b).forEach(x => x.setAttribute("aria-pressed", x.dataset.m === mode)); p.autocomplete = up ? "new-password" : "current-password"; $(".a-no", b).hidden = !up; go.textContent = up ? "Konto erstellen" : "Anmelden"; er.textContent = ""; hint();
    };
    b.addEventListener("input", () => { er.textContent = ""; hint(); });
    b.addEventListener("click", e => {
      const m = e.target.closest("[data-m]"), y = e.target.closest("[data-eye]"); if (m && !busy) { mode = m.dataset.m; paint(); }
      if (y) { const on = p.type === "password"; p.type = on ? "text" : "password"; y.setAttribute("aria-pressed", on); y.setAttribute("aria-label", on ? "Passwort verbergen" : "Passwort anzeigen"); p.focus(); }
    });
    $("form", b).addEventListener("submit", async e => {
      e.preventDefault(); if (busy) return; const name = n.value.trim(), pw = p.value;
      const bad = !name ? [n, "Bitte gib deinen Namen ein."] : !pw ? [p, "Bitte gib dein Passwort ein."] : mode === "up" && name.length < 3 ? [n, "Der Name braucht mindestens 3 Zeichen."] : mode === "up" && pw.length < 6 ? [p, "Das Passwort braucht mindestens 6 Zeichen."] : null;
      if (bad) { er.textContent = bad[1]; return bad[0].focus(); }
      busy = true; go.disabled = true; go.textContent = "Moment …"; const f = await A().login(mode, name, pw, () => { if (b.isConnected) hide(); }); if (!f || !b.isConnected) return;
      busy = false; go.disabled = false; go.textContent = mode === "up" ? "Konto erstellen" : "Anmelden"; er.textContent = f;
    });
    paint(); if (matchMedia("(hover:hover)").matches) n.focus();
  }
  document.addEventListener("DOMContentLoaded", () => { if (window.MOKI_ACC) { MOKI_ACC.menu = accMenu; MOKI_ACC.auth = authUi; } });   // accounts.js laedt spaeter

  // ---------- Kleine Erklaerung zu den Zeichen neben dem Namen: mit der Maus darueber, am Handy antippen ----------
  const TIPS = { mod: ["Moderator", "Hilft mit, dass Moki für alle gut bleibt: prüft Meldungen, Tester und selbst gebaute Spiele."], claude: ["Claude", "Offizielles Moki-Konto für Claude. Das ist die KI, die beim Bauen und Testen von Moki hilft."], ver: ["Verifiziert", "Dieses Konto ist echt und gehört zum Moki-Team."], prem: ["Moki Premium", "Hat alle Extras: Premium-Spiele, GIFs im Chat, animierte Rahmen und Namensfarben."], basic: ["Premium Basic", "Hat GIFs im Chat, animierte Rahmen, Namensfarben und Titel, aber keine Premium-Spiele."] };
  let tipE = null, tipB = null, tipT = 0; const tipOff = () => { clearTimeout(tipT); tipT = 0; if (tipE) tipE.remove(); tipE = tipB = null; };
  function tipOn(b) {
    const bd = b.dataset.bd && BBY[b.dataset.bd], t = bd ? [esc(bd[1]), (b.classList.contains("no") ? "Noch nicht geschafft: " : "") + esc(bd[2])] : TIPS[b.dataset.tip]; if (!t || tipB === b) return; tipOff(); tipB = b; const e = tipE = document.createElement("div"); e.id = "n-tip"; e.setAttribute("role", "tooltip");
    const art = bd ? document.createElement("span") : b.cloneNode(true); if (bd) art.innerHTML = badgeSvg(bd); art.removeAttribute("data-tip"); art.setAttribute("aria-hidden", "true"); e.append(art); e.insertAdjacentHTML("beforeend", `<div><b>${t[0]}</b><span>${t[1]}</span></div>`); document.body.appendChild(e);
    const r = b.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, up = r.top - h - 12 > 8, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2));
    e.style.left = x + "px"; e.style.top = (up ? r.top - h - 12 : r.bottom + 12) + "px"; e.style.setProperty("--ax", r.left + r.width / 2 - x + "px"); e.classList.toggle("dn", !up);
  }
  // Maus: Fenster kommt sofort und geht sofort wieder weg, wenn man runtergeht. Knapp daneben zaehlt noch dazu.
  let tipM = false, tipX = 0, tipY = 0, tipP = 0; document.addEventListener("pointerdown", e => { if (e.pointerType === "touch") tipP = Date.now(); }, true);   // nach dem Antippen schicken Handys noch eine falsche Mausbewegung
  const tipHit = e => {
    const t = e.target; if (!t || !t.closest) return null; const b = t.closest("[data-tip],[data-bd]"); if (b) return b; const w = t.closest(".brow,.n-row,.p-who,.n-ct,.n-fr,h2,button"); if (!w) return null;
    return [...w.querySelectorAll("[data-tip]")].find(x => { const r = x.getBoundingClientRect(); return r.width && e.clientX > r.left - 9 && e.clientX < r.right + 5 && e.clientY > r.top - 9 && e.clientY < r.bottom + 9; }) || null;
  };
  const tipAt = e => {
    if (e.pointerType === "touch" || Date.now() - tipP < 1000) return; const b = tipHit(e); tipX = e.clientX; tipY = e.clientY;
    if (b) { clearTimeout(tipT); tipT = 0; if (b !== tipB && matchMedia("(any-hover:hover)").matches) tipOn(b); tipM = true; } else if (tipB && !tipT) tipT = setTimeout(tipOff, 60);   // 60 ms: kein Flackern an der Kante
  };
  document.addEventListener("pointerover", tipAt); document.addEventListener("pointermove", tipAt, { passive: true }); document.documentElement.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") tipOff(); });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-tip]"); if (!b || b.closest("button")) return tipOff(); if (tipB === b) { if (e.pointerType !== "mouse") tipOff(); } else tipOn(b); }, true);
  addEventListener("scroll", e => { if (tipB && e.target.contains && e.target.contains(tipB)) tipOff(); }, true); document.addEventListener("keydown", e => { if (e.key === "Escape") tipOff(); });
  setInterval(() => {   // Absicherung: Zeichen weg, verdeckt oder Maus laengst woanders
    if (!tipB) { tipM = false; return; } if (!tipB.isConnected) return tipOff(); if (!tipM) return;
    const t = document.elementFromPoint(tipX, tipY); if (!t || tipHit({ target: t, clientX: tipX, clientY: tipY }) !== tipB) tipOff();
  }, 250);
  addEventListener("blur", () => { if (tipM) tipOff(); });
