  // ---------- Moderation: Meldungen, Tester, Kreationen und kurze Konto-Sperren ----------
  // Diese Seite ist nur die Bedienung. Wer Moderator ist und was er darf, prueft der Server bei jeder einzelnen Aktion (moki_mod_login / _data / _tun).
  // Die Freigabe (zwei Stunden, nach Passwort) liegt nur hier im Speicher, nie im localStorage. Alles, was andere geschrieben haben, geht durch esc().
  {
    NIC.shield = '<path d="M12 2.500l8 3v6c0 4.900-3.200 8.300-8 10-4.800-1.700-8-5.100-8-10v-6z"/><path d="M8.600 11.900l2.500 2.500 4.500-4.800"/>';
    let T = "", bis = 0, wer = "", D = null, tab = "chat", laedt = false, alt = false, such = "";
    const darf = () => !!(A().name && (A().mod || A().owner)), ART = { hass: "Hass", drohung: "Drohung", gewalt: "Gewalt", grob: "Grob", sex: "Sexuelle Inhalte", beleidigung: "Beleidigung", privat: "Private Daten", link: "Link", spam: "Spam", meldungen: "von mehreren gemeldet" };
    const PRUEF = { laedt: "Spiel lädt", start: "Startbildschirm erscheint", steuerung: "Steuerung funktioniert", fluessig: "Läuft flüssig", kein_fehler: "Kein Absturz" };
    const FEHL = { mod: "Deine Freigabe ist abgelaufen. Bitte gib dein Passwort nochmal ein.", schutz: "Dieses Konto kannst du nicht moderieren.", dauer: "Höchstens 7 Tage.", warum: "Bitte schreib kurz einen Grund dazu.", laenger: "Diese Sperre kommt von Anton und kann nur dort geändert werden.", weg: "Das wurde schon erledigt.", name: "Dieses Konto gibt es nicht.", tempo: "Das waren sehr viele Aktionen. Bitte warte ein paar Minuten.", bad: "Das Passwort stimmt nicht.", locked: "Zu viele Versuche. Bitte warte 10 Minuten." };
    const zeit = z => { const d = new Date(z), h = new Date(), t = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === h.toDateString() ? "heute " + t : d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }) + " " + t; };
    const rest = z => { const m = Math.max(1, Math.ceil((new Date(z) - Date.now()) / 60000)); return m < 60 ? m + " Min" : m < 1440 ? Math.floor(m / 60) + " Std " + (m % 60 ? m % 60 + " Min" : "") : Math.floor(m / 1440) + (Math.floor(m / 1440) === 1 ? " Tag " : " Tage ") + (Math.floor(m % 1440 / 60) ? Math.floor(m % 1440 / 60) + " Std" : ""); };
    const frei = () => T && Date.now() < bis && wer === A().name, zu = () => { T = ""; bis = 0; D = null; wer = ""; }, titel = id => { const g = by(String(id)); return g ? g.title : String(id); };
    const kn = (t, act, p, c) => `<button class="n-b sm ${c || ""}" type="button" data-mt="${act}" data-mp="${esc(JSON.stringify(p || {}))}">${t}</button>`;
    const leer = t => `<p class="m-leer">${t}</p>`, block = (t, n, h) => `<section class="m-bl"><h3>${t}${n != null ? `<i>${n}</i>` : ""}</h3>${h}</section>`;

    async function laden() {
      if (laedt || !frei()) return; laedt = true; const w = wer;
      try { const r = await slow(A().call("moki_mod_data", { p_ticket: T }), 20000); if (A().name !== w) return; if (r && r.ok) { D = r; alt = false; } else if (r && r.err === "mod") { zu(); toast(FEHL.mod); } else alt = true; } catch (e) { alt = true; } finally { laedt = false; } male();
    }
    async function tun(act, p, b) {
      if (b) { b.disabled = true; b.textContent = "Moment …"; }
      try { const r = await slow(A().call("moki_mod_tun", { p_ticket: T, p_act: act, p: p || {} }), 20000); if (r && r.ok) { toast("Erledigt"); await laden(); return true; } const f = r && r.err; toast(FEHL[f] || "Das hat nicht geklappt."); if (f === "mod") { zu(); hide(); male(); } else if (f === "weg") await laden(); else male(); }
      catch (e) { toast("Keine Verbindung. Versuch es nochmal."); male(); } return false;
    }

    // ----- Reiter -----
    function chat() {
      const M = D.meldungen, o = M.filter(m => !m.done), d = M.filter(m => m.done);
      const kar = m => `<article class="m-k${m.done ? " aus" : ""}"><header><b>${esc(m.ueber)}</b><span class="m-t${m.done ? "" : " rot"}">${m.done ? "erledigt" : "offen"}</span><span class="m-t">${m.auto ? "vom Filter erkannt" : "gemeldet von " + esc(m.von)}</span>${m.pause ? `<span class="m-t gelb">Chat-Pause noch ${rest(m.pause)}</span>` : ""}<time>${zeit(m.z)}</time></header>
        <p>${esc(m.warum || "Kein Grund angegeben")}</p>${(m.msgs || []).length ? `<div class="m-ch">${m.msgs.map(x => { const g = x.von === "gemeldet"; return `<div class="${g ? "g" : ""}"><small>${g ? esc(m.ueber) : m.auto ? "Gegenüber" : esc(m.von)}, ${zeit(x.z)}${x.art ? ", blockiert: " + esc(ART[x.art] || x.art) : ""}</small>${x.g ? "Spiel geschickt: " + esc(titel(x.g)) : esc(x.t || "")}</div>`; }).join("")}</div>` : ""}
        <footer>${m.done ? "" : kn("Erledigt", "meldung_ok", { id: m.id }, "go")}${m.pause ? kn("Chat-Pause aufheben", "meldung_frei", { id: m.id }) : ""}${m.schutz ? "" : `<button class="n-b sm rot" type="button" data-mz="${esc(m.ueber)}" data-mg="${esc(m.warum || "")}">Konto sperren</button>`}</footer></article>`;
      return block("Offene Meldungen", o.length, o.map(kar).join("") || leer("Alles erledigt. Gerade ist nichts offen.")) + block("In Chat-Pause", D.pausen.length, D.pausen.map(l => `<div class="m-z"><div><b>${esc(l.name)}</b><span>noch ${rest(l.bis)}${l.warum ? ", " + esc(ART[l.warum] || l.warum) : ""}</span></div>${kn("Pause beenden", "pause_aus", { name: l.name })}</div>`).join("") || leer("Niemand hat gerade eine Chat-Pause.")) + (d.length ? block("Zuletzt erledigt", null, d.slice(0, 15).map(kar).join("")) : "");
    }
    function test() {
      const bild = b => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b || "") ? `<img class="m-img" src="${b}" alt="Bildschirmfoto vom Test">` : "";
      return block("Bewerbungen", D.bewerbungen.length, D.bewerbungen.map(b => `<div class="m-z"><div><b>${esc(b.name)}</b><span>möchte Tester werden, ${zeit(b.z)}</span></div>${kn("Annehmen", "tester_ja", { id: b.id }, "go")}${kn("Ablehnen", "tester_nein", { id: b.id })}</div>`).join("") || leer("Keine offenen Bewerbungen."))
        + block("Getestete Spiele", D.tests.length, D.tests.map(t => `<article class="m-k"><header><b>${esc(titel(t.spiel))}</b><span class="m-t${t.fehler ? " rot" : " gut"}">${t.fehler ? "Fehler gemeldet" : "ohne Fehler"}</span><span class="m-t">von ${esc(t.von || "?")}</span><time>${zeit(t.z)}</time></header><ul class="m-pr">${Object.keys(PRUEF).map(k => { const j = !!(t.liste && t.liste[k]); return `<li class="${j ? "j" : "n"}">${ic(j ? "check" : "x")}${PRUEF[k]}</li>`; }).join("")}</ul>${t.text ? `<p>${esc(t.text)}</p>` : ""}${bild(t.bild)}<footer>${kn("Funktioniert, bestätigen", "test_ja", { id: t.id }, "go")}${kn("Nicht bestätigen", "test_nein", { id: t.id })}<button class="n-b sm" type="button" data-mo="#/play/${esc(t.spiel)}">Selbst testen</button></footer></article>`).join("") || leer("Keine Tests zu prüfen."))
        + block("Tester", D.tester.length, D.tester.map(t => `<div class="m-z"><div><b>${esc(t.name || "Ohne Namen")}</b><span>${t.n === 1 ? "1 Test" : t.n + " Tests"}, seit ${zeit(t.z)}</span></div>${kn("Rang entziehen", "tester_weg", { g: t.g }, "rot fr")}</div>`).join("") || leer("Noch keine Tester."))
        + (D.laufend.length ? block("Wird gerade getestet", D.laufend.length, D.laufend.map(g => `<div class="m-z"><div><b>${esc(titel(g))}</b></div>${kn("Freigeben", "test_freigeben", { spiel: g })}</div>`).join("")) : "")
        + (D.bestaetigt.length ? block("Schon bestätigt", D.bestaetigt.length, D.bestaetigt.map(g => `<div class="m-z"><div><b>${esc(titel(g))}</b></div>${kn("Zurücksetzen", "test_zurueck", { spiel: g }, "fr")}</div>`).join("")) : "");
    }
    function krea() {
      return block("Selbst gebaute Spiele", D.spiele.length, D.spiele.map(s => `<div class="m-z hoch"><div><b>${esc(s.titel)}</b><span>von ${esc(s.von)}, ${zeit(s.z)}${s.text ? ". " + esc(s.text) : ""}</span><em>${s.pub ? '<span class="m-t gut">öffentlich</span>' : '<span class="m-t">Entwurf</span>'}${s.zu ? '<span class="m-t rot">ausgeschlossen</span>' : ""}</em></div>${s.pub ? `<button class="n-b sm" type="button" data-mo="#/spiel/${esc(s.slug)}">Ansehen</button>${kn("Zurückziehen", "spiel_zurueck", { id: s.id })}` : ""}${kn("Löschen", "spiel_weg", { id: s.id }, "rot fr")}${s.zu ? "" : `<button class="n-b sm rot" type="button" data-mm="${esc(s.id)}" data-mn="${esc(s.von)}">Ausschließen</button>`}</div>`).join("") || leer("Noch keine selbst gebauten Spiele."))
        + block("Vom Bauen ausgeschlossen", D.macher.length, D.macher.map(m => `<div class="m-z"><div><b>${esc(m.name || "Ohne Namen")}</b><span>${esc(m.warum || "Ohne Grund")}, ${zeit(m.z)}</span></div>${kn("Wieder erlauben", "macher_auf", { id: m.id })}</div>`).join("") || leer("Niemand ist ausgeschlossen."));
    }
    const treffer = () => { const q = such.trim().toLowerCase(); if (!q) return leer("Tippe einen Namen ein, um ein Konto zu sperren."); const l = D.namen.filter(n => n.toLowerCase().includes(q)).slice(0, 12); return l.map(n => `<div class="m-z"><div><b>${esc(n)}</b></div><button class="n-b sm rot" type="button" data-mz="${esc(n)}">Sperren</button></div>`).join("") || leer("Kein Konto gefunden. Konten vom Moki-Team kannst du nicht sperren."); };
    function konto() {
      return block("Konto sperren", null, `<label class="m-su">${ic("search")}<input type="search" id="m-su" placeholder="Konto suchen" autocomplete="off" value="${esc(such)}" aria-label="Konto suchen"></label><div id="m-tr">${treffer()}</div>`)
        + block("Gesperrte Konten", D.sperren.length, D.sperren.map(s => `<div class="m-z"><div><b>${esc(s.name)}</b><span>${esc(s.warum || "Ohne Grund")}, ${s.bis ? "noch " + rest(s.bis) : "auf Dauer"}${s.mod ? ", von " + esc(s.mod) : ""}</span></div>${s.darf ? kn("Entsperren", "konto_auf", { name: s.name }, "fr") : '<span class="m-t">nur Anton</span>'}</div>`).join("") || leer("Gerade ist niemand gesperrt."));
    }
    const TAT = { meldung_ok: "Meldung erledigt", meldung_frei: "Chat-Pause aufgehoben", pause_aus: "Chat-Pause beendet", tester_ja: "Tester angenommen", tester_nein: "Bewerbung abgelehnt", tester_weg: "Tester-Rang entzogen", test_ja: "Test bestätigt", test_nein: "Test nicht bestätigt", test_zurueck: "Bestätigung zurückgesetzt", test_freigeben: "Test freigegeben", spiel_zurueck: "Spiel zurückgezogen", spiel_weg: "Spiel gelöscht", macher_zu: "Vom Bauen ausgeschlossen", macher_auf: "Bauen wieder erlaubt", konto_zu: "Konto gesperrt", konto_auf: "Konto entsperrt" };
    const verlauf = () => block("Was du gemacht hast", null, D.verlauf.map(v => `<div class="m-z"><div><b>${TAT[v.act] || esc(v.act)}: ${esc(/^test_/.test(v.act) ? titel(v.ziel) : v.ziel)}</b><span>${zeit(v.z)}${v.info && v.info.grund ? ", Grund: " + esc(v.info.grund) : ""}</span></div></div>`).join("") || leer("Noch nichts. Anton sieht hier dieselbe Liste."));

    // ----- Seite -----
    function schloss() {
      app.innerHTML = `<section class="m-lock"><span class="m-ic">${ic("shield")}</span><h2>Moderation</h2><p>Gib dein Moki-Passwort ein. Die Freigabe gilt zwei Stunden und nur in diesem Fenster.</p><form autocomplete="on"><input type="text" name="username" autocomplete="username" value="${esc(A().name)}" hidden><input id="m-pw" type="password" autocomplete="current-password" placeholder="Passwort" aria-label="Passwort" required maxlength="200"><button class="n-b go big">Entsperren</button><p class="m-er" role="alert"></p></form></section>`;
      const f = $(".m-lock form"), er = $(".m-er"), b = $("button", f); f.addEventListener("submit", async e => {
        e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = "Moment …"; er.textContent = ""; let r = null; const w = A().name; try { r = await slow(A().call("moki_mod_login", { p_pw: $("#m-pw").value }), 20000); } catch (x) {}
        if (r && r.ok && A().name === w) { T = r.ticket; bis = Date.now() + (r.secs - 30) * 1000; wer = w; D = null; male(); return laden(); }
        if (!f.isConnected) return; b.disabled = false; b.textContent = "Entsperren"; er.textContent = r ? r.err === "mod" ? "Dieses Konto ist kein Moderator." : FEHL[r.err] || "Das hat nicht geklappt." : "Keine Verbindung. Versuch es nochmal."; $("#m-pw").select();
      }); if (matchMedia("(hover:hover)").matches) $("#m-pw").focus();
    }
    function male() {
      if (category !== "__mod" || playing()) return;
      if (!darf()) { app.innerHTML = `<section><div class="n-empty">${ic("shield")}<h3>Nur für Moderatoren</h3><p>Diese Seite gibt es nur für Konten, die Anton zum Moderator gemacht hat.</p></div></section>`; return; }
      if (!frei()) { zu(); return schloss(); }
      if (!D) { app.innerHTML = `<section><div class="n-sh"><div><h2>Moderation</h2></div></div>${alt ? `<div class="n-empty"><h3>Konnte nicht laden</h3><p>Prüfe deine Verbindung.</p><button class="n-b go" type="button" data-mr>Nochmal versuchen</button></div>` : leer("Wird geladen …")}</section>`; return; }
      const R = [["chat", "Chat", D.meldungen.filter(m => !m.done).length], ["test", "Tester", D.bewerbungen.length + D.tests.length], ["krea", "Kreationen", 0], ["konto", "Konten", 0], ["verlauf", "Verlauf", 0]], sx = $(".m-tabs") ? $(".m-tabs").scrollLeft : 0;
      app.innerHTML = `<section class="m-s"><div class="n-sh"><div><h2>Moderation</h2><p class="n-mut">Alles, was du hier machst, sieht Anton im Protokoll.</p></div><button class="n-b" type="button" data-mr>Aktualisieren</button><button class="n-b" type="button" data-ml>Abschließen</button></div>
        <div class="n-tools"><div class="n-seg m-tabs" role="group" aria-label="Bereiche">${R.map(t => `<button type="button" data-mtab="${t[0]}" aria-pressed="${tab === t[0]}">${t[1]}${t[2] ? `<i>${t[2]}</i>` : ""}</button>`).join("")}</div></div>${{ chat, test, krea, konto, verlauf }[tab]()}</section>`; $(".m-tabs").scrollLeft = sx;
    }
    // Sperren und Ausschliessen: erst Grund (und Dauer) angeben
    function fenster(o) {
      const G = ["Beleidigung", "Spam", "Unpassende Inhalte", "Betrug", "Belästigung"], Z = [[3600, "1 Stunde"], [86400, "1 Tag"], [259200, "3 Tage"], [604800, "7 Tage"]]; let secs = 86400, weg = false;
      const b = show(`${X}<form class="m-f"><h2>${o.konto ? `${esc(o.konto)} sperren` : `${esc(o.von)} vom Bauen ausschließen`}</h2><p>${o.konto ? "Das Konto kann so lange nichts auf Moki machen." : "Das Gerät kann dann keine Spiele mehr speichern oder veröffentlichen."}</p>${o.konto ? `<h4>Wie lange?</h4><div class="m-ch2">${Z.map(z => `<button type="button" data-s="${z[0]}" aria-pressed="${z[0] === secs}">${z[1]}</button>`).join("")}</div>` : ""}<h4>Warum?</h4><div class="m-ch2">${G.map(g => `<button type="button" data-g="${g}">${g}</button>`).join("")}</div><input maxlength="200" placeholder="Grund" aria-label="Grund" value="${esc(String(o.grund || "").slice(0, 200))}">${o.konto ? "" : `<button class="m-hk" type="button" aria-pressed="false">${ic("check")}<span>Auch alle Spiele von diesem Gerät löschen</span></button>`}<p class="m-er" role="alert"></p><button class="n-b big rot">${o.konto ? "Sperren" : "Ausschließen"}</button></form>`, { cls: "n-box m-box", label: o.konto ? "Konto sperren" : "Ausschließen" });
      const f = $("form", b), i = $("input", f); b.addEventListener("click", e => { const t = e.target.closest("button"); if (!t) return; if (t.dataset.s) { secs = +t.dataset.s; $$("[data-s]", b).forEach(x => x.setAttribute("aria-pressed", x === t)); } if (t.dataset.g) i.value = t.dataset.g; if (t.classList.contains("m-hk")) { weg = !weg; t.setAttribute("aria-pressed", weg); } });
      f.addEventListener("submit", async e => { e.preventDefault(); const w = i.value.trim(); if (w.length < 3) { $(".m-er", f).textContent = FEHL.warum; return i.focus(); } hide(); await tun(o.konto ? "konto_zu" : "macher_zu", o.konto ? { name: o.konto, secs: String(secs), warum: w } : { id: o.id, warum: w, loeschen: weg ? "true" : "false" }); });
    }
    app.addEventListener("click", e => {
      if (category !== "__mod") return; const q = s => e.target.closest(s); let b;
      if ((b = q("[data-mtab]"))) { tab = b.dataset.mtab; return male(); } if (q("[data-ml]")) { zu(); return male(); } if ((b = q("[data-mr]"))) { b.disabled = true; alt = false; return void laden(); }
      if ((b = q("[data-mo]"))) { location.hash = b.dataset.mo; return; } if ((b = q("[data-mz]"))) return fenster({ konto: b.dataset.mz, grund: b.dataset.mg }); if ((b = q("[data-mm]"))) return fenster({ id: b.dataset.mm, von: b.dataset.mn });
      if ((b = q(".m-img"))) return void b.classList.toggle("gr");
      if ((b = q("[data-mt]")) && !b.disabled) { if (b.classList.contains("fr") && !b.dataset.ja) { const t = b.textContent; b.dataset.ja = 1; b.textContent = "Wirklich?"; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.ja; b.textContent = t; } }, 4000); return; } let p = {}; try { p = JSON.parse(b.dataset.mp); } catch (x) {} tun(b.dataset.mt, p, b); }
    });
    app.addEventListener("input", e => { if (e.target.id === "m-su") { such = e.target.value; $("#m-tr").innerHTML = treffer(); } });
    CATLABEL.__mod = "Moderation"; CATICON.__mod = "trophy"; CATI.__mod = "shield";
    const leiste = () => { const L = window.MOKI_EXT_CATS = window.MOKI_EXT_CATS || [], i = L.indexOf("__mod"); if (darf() === (i >= 0)) return; if (i >= 0) L.splice(i, 1); else L.push("__mod"); renderSide(); if (category === "__mod") male(); };
    { const f = window.MOKI_EXT_COUNT; window.MOKI_EXT_COUNT = c => c === "__mod" ? (D ? D.meldungen.filter(m => !m.done).length + D.bewerbungen.length + D.tests.length || "" : "") : f ? f(c) : null; }
    window.MOKI_EXT_VIEW = Object.assign(window.MOKI_EXT_VIEW || {}, { __mod: male });
    addEventListener("moki-acc", () => { if (wer && A().name !== wer) zu(); leiste(); }); addEventListener("moki-priv", leiste); setTimeout(leiste, 0);
  }
