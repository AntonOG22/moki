  // ---------- Abzeichen: der Server vergibt sie (moki_badges), hier werden sie nur gezeigt ----------
  const BMAX = 4, BBY = Object.fromEntries(BADGES.map(b => [b[0], b])), BGR = [...new Set(BADGES.map(b => b[5]))]; let BD = null, bdT = 0, bdQ = [], bdOn = false; const BDO = {};
  const bdTop = d => { const s = (d.show || []).filter(i => d.b[i] && BBY[i]); return s.length ? s : Object.keys(d.b).filter(i => BBY[i]).sort((x, y) => d.b[y] - d.b[x] || BADGES.indexOf(BBY[y]) - BADGES.indexOf(BBY[x])).slice(0, BMAX); };
  const bdSum = d => { const n = Object.keys(d.b).filter(i => BBY[i]).length; return [n, BADGES.filter(b => !b[10] || d.b[b[0]]).length]; };   // was es nicht mehr gibt, zaehlt nur, wenn man es hat
  const bdDay = t => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  function bdProg(b, v) {
    const g = b[4], x = Math.min(g, +(v || {})[b[3]] || 0); if (g === 1 || !v) return null; const h = /^(secs|one|fa|ge|ka|si|st|sp|ab|de)$/.test(b[3]);
    const f = s => s < 3600 ? Math.floor(s / 60) + " Min." : (Math.floor(s / 360) / 10).toLocaleString("de-DE") + " Std."; return { p: x / g * 100, t: h ? `${f(x)} von ${f(g)}` : `${x} von ${g}` };
  }
  async function bdLoad() {
    const n = A().name; if (!n) { BD = null; return null; } const r = await act("moki_badges"); if (!r || !r.ok || A().name !== n) return BD && BD.n === n ? BD : null;
    BD = Object.assign(r, { n }); bdT = Date.now(); if (r.new.length) { bdQ = bdQ.concat(r.new.filter(i => BBY[i])); bdNext(); } return BD;
  }
  // Gewonnen: Karte oben, nie waehrend eines Spiels. Mehrere auf einmal werden zusammengefasst
  function bdNext() {
    if (bdOn || !bdQ.length) return; if (playing() || document.hidden || document.querySelector(".ann,#moki-terms,.agiftv,#plo,#intro.on,.n-au,#n-trl")) return void setTimeout(bdNext, 2500);
    bdOn = true; const l = bdQ.length > 2 ? bdQ.splice(0) : bdQ.splice(0, 1), one = l.length === 1 && BBY[l[0]], e = document.createElement("button"); e.type = "button"; e.id = "n-bdg"; e.className = one ? "" : "many";
    e.innerHTML = `<span class="im">${(one ? l : l.slice(-3)).map(i => badgeSvg(BBY[i])).join("")}</span><span class="tx"><small>${one ? "Neues Abzeichen" : "Neu: Abzeichen"}</small><b>${one ? esc(one[1]) : `Du hast schon ${l.length}`}</b><span>${one ? esc(one[2]) : "Schau sie dir in deinem Profil an."}</span></span>`;
    document.body.appendChild(e); const off = () => { if (!e.isConnected || e.classList.contains("out")) return; e.classList.add("out"); setTimeout(() => { e.remove(); bdOn = false; bdNext(); }, 260); }, t = setTimeout(off, one ? 6000 : 9000);
    e.onclick = ev => { ev.stopPropagation(); clearTimeout(t); off(); myProfile({ tab: "bad" }); if (one) bdOpen(one[0]); };
  }
  { let on = false; setInterval(() => { const p = playing(); if (on && !p) setTimeout(bdLoad, 5000); on = p; if (!p && !document.hidden && A().name && Date.now() - bdT > 600000) { bdT = Date.now(); bdLoad(); } }, 1500); }
  addEventListener("moki-acc", () => { BD = BD && BD.n === A().name ? BD : null; bdT = Date.now() - 600000 + 5000; });
  const bdTile = (b, d, n) => { const got = d.b[b[0]], p = got ? null : bdProg(b, d.v); return `<button type="button" class="b-t${got ? "" : " no"}" data-bd="${b[0]}"${n ? ` data-n="${esc(n)}"` : ""} aria-label="${esc(b[1])}${got ? "" : ", noch nicht geschafft"}">${badgeSvg(b)}<span>${esc(b[1])}</span>${p ? `<i class="n-bar"><i style="width:${p.p}%"></i></i>` : ""}</button>`; };
  function bdPanel(d) {
    const [n, all] = bdSum(d);
    return `<div class="b-hd"><div class="b-sh">${bdTop(d).map(i => badgeSvg(BBY[i])).join("") || badgeSvg(BADGES[0])}</div><div><b>${n} von ${all} Abzeichen</b><span>${n ? "Tippe auf eins, um es im Profil zu zeigen." : "Spiel los, das erste kommt schnell."}</span><div class="n-bar"><i style="width:${n / all * 100}%"></i></div></div></div>`
      + BGR.map(g => { const l = BADGES.filter(b => b[5] === g && (!b[10] || d.b[b[0]])); return `<h3>${g}<small>${l.filter(b => d.b[b[0]]).length} von ${l.length}</small></h3><div class="b-g">${l.map(b => bdTile(b, d)).join("")}</div>`; }).join("");
  }
  // Streifen auf der Profilkarte
  const bdCard = (r, own) => { const d = r && r.bd; if (!d) return ""; const n = bdSum(d)[0]; if (!n) return ""; return `<h3>Abzeichen</h3><div class="b-row">${bdTop(d).map(i => `<button type="button" data-bd="${i}"${own ? "" : ` data-n="${esc(r.name)}"`} aria-label="${esc(BBY[i][1])}">${badgeSvg(BBY[i])}</button>`).join("")}</div>${n > BMAX || own ? `<button class="n-b sm b-all" type="button" data-bdl="${own ? "" : esc(r.name)}">Alle ${n} ansehen</button>` : ""}`; };
  const bdX = `<button class="n-ib n-x" type="button" data-bdx aria-label="Schließen">${ic("x")}</button>`;
  function bdModal(html, lab, cls) {
    const o = SO().modal(html, "b-mod " + (cls || "")); o.querySelector(".box").setAttribute("aria-label", lab); o.querySelector(".box").insertAdjacentHTML("afterbegin", bdX);
    o.addEventListener("click", e => { if (e.target.closest("[data-bdx]")) o.close(); }); return o;
  }
  function bdOpen(id, n) {
    const b = BBY[id], d = n ? BDO[n] : BD; if (!b || !d) return; const at = d.b[id], p = at ? null : bdProg(b, d.v), on = () => (BD.show || []).includes(id);
    const o = bdModal(`<div class="b-one${at ? " got" : ""}" style="--b1:${b[7]};--b2:${b[8]}"><div class="b-big">${badgeSvg(b)}</div><small>${b[5]}</small><h2>${esc(b[1])}</h2><p>${esc(b[2])}</p>${at ? `<span class="b-dt">${ic("check")}Geschafft am ${bdDay(at)}</span>` : p ? `<div class="n-bar"><i style="width:${p.p}%"></i></div><span class="b-dt">${p.t}</span>` : `<span class="b-dt">Noch nicht geschafft</span>`}${at && !n ? `<button class="n-b go" type="button" data-bsh></button>` : ""}</div>`, "Abzeichen " + b[1]);
    const s = o.querySelector("[data-bsh]"); if (!s) return; const t = () => { s.textContent = on() ? "Nicht mehr im Profil zeigen" : "Im Profil zeigen"; s.classList.toggle("go", !on()); }; t();
    s.onclick = async () => {
      const l = (BD.show || []).filter(i => BD.b[i]); if (!on() && l.length >= BMAX) return toast(`Im Profil ist Platz für ${BMAX}. Nimm zuerst eins raus.`); const w = on() ? l.filter(i => i !== id) : l.concat(id);
      s.disabled = true; const r = await act("moki_badge_show", { p_ids: w }); s.disabled = false; if (!r.ok) return toast(etxt(r)); BD.show = w; t(); dispatchEvent(new Event("moki-bdshow"));
    };
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-bd],[data-bdl]"); if (!t) return; if (t.dataset.bd) return bdOpen(t.dataset.bd, t.dataset.n);
    const n = t.dataset.bdl; if (!n) { const x = $('[data-pt="bad"]'); return x ? x.click() : myProfile({ tab: "bad" }); }
    const d = BDO[n]; if (d) bdModal(`<div class="b-list"><h2>Abzeichen</h2><p>${esc(n)} hat ${bdSum(d)[0]} von ${bdSum(d)[1]}.</p><div class="b-g">${BADGES.filter(b => d.b[b[0]]).map(b => bdTile(b, d, n)).join("")}</div></div>`, "Abzeichen von " + n, "wide");
  });

  // ---------- Reaktionen auf Nachrichten des anderen ----------
  const RXN = { herz: "Herz", lach: "Lachen", daumen: "Daumen hoch", wow: "Staunen", feuer: "Feuer", traurig: "Traurig" };
  const rxPut = m => { const r = m.x && RXS[m.x] ? m.x : ""; return `${r ? `<${m.me ? "span" : "button type=\"button\" data-rx=\"" + m.i + "\""} class="n-rx" aria-label="Reaktion: ${RXN[r]}">${RXS[r]}</${m.me ? "span" : "button"}>` : ""}`; };
  const rxAdd = m => m.me || !m.i || m.w ? "" : `<button type="button" class="n-ra" data-rx="${m.i}" aria-label="Reagieren">${ic("smile")}</button>`;
  const mTime = m => `<div class="n-tm"><time>${mtime(m)}</time>${rxAdd(m)}${rxPut(m)}</div>`;
  let rxM = null; const rxOff = () => { if (rxM) { rxM.remove(); rxM = null; } };
  function rxOpen(b) {
    const i = +b.dataset.rx, L = b.closest(".n-lab"), same = rxM && rxM.dataset.i === i + (L ? "t" : ""); rxOff(); if (same) return; const m = (L ? labFor("t") : msgs).find(x => x.i === i); if (!m) return;
    const e = rxM = document.createElement("div"); e.className = "n-rp"; e.dataset.i = i + (L ? "t" : ""); e.setAttribute("role", "group"); e.setAttribute("aria-label", "Reaktion wählen");
    e.innerHTML = Object.keys(RXS).map(k => `<button type="button" data-rk="${k}" aria-label="${RXN[k]}" aria-pressed="${m.x === k}">${RXS[k]}</button>`).join(""); (L || $(".n-drawer", ov) || ov).appendChild(e);
    const h = e.offsetParent.getBoundingClientRect(), a = b.closest(".n-ms").getBoundingClientRect(), q = b.closest(".n-cm").getBoundingClientRect(), r = b.getBoundingClientRect(); let y = r.top - e.offsetHeight - 8; if (y < q.top + 4) y = r.bottom + 8;
    e.style.left = Math.max(10, Math.min(h.width - e.offsetWidth - 10, a.left - h.left)) + "px"; e.style.top = y - h.top + "px";
    e.onclick = ev => { const k = ev.target.closest("[data-rk]"); if (!k) return; ev.stopPropagation(); rxOff(); rxSet(i, m.x === k.dataset.rk ? "" : k.dataset.rk, !!L); };
    if (matchMedia("(hover:hover)").matches) (e.querySelector('[aria-pressed="true"]') || e.firstChild).focus({ preventScroll: true });
  }
  async function rxSet(i, k, L) {
    if (cw === LAB) { const x = lab.m.find(y => y.i === i); if (x) { x.x2 = k; labSync(); } return; }
    const n = cw, m = msgs.find(x => x.i === i); if (!m) return; const old = m.x; m.x = k; m.xz = Date.now(); rxPaint(); const r = await act("moki_chat_react", { p_name: n, p_id: i, p_r: k });
    if (!r.ok) { m.x = old; m.xz = 0; if (cw === n) rxPaint(); return toast(r.err === "gone" ? "Diese Nachricht gibt es nicht mehr." : etxt(r)); } rxSave(n); if (k && !(BD && BD.b.rx1)) bdLoad();
  }
  const rxSave = n => { const l = CH.c[n]; if (!l || cw !== n) return; l.forEach(c => { const m = msgs.find(x => x.i === c.i); if (m) c.x = m.x || undefined; }); cSave(); };
  function rxPaint() { const c = $("#n-cm"); if (!c) return; const y = c.scrollTop; paintMsgs(); if (c.scrollHeight - y - c.clientHeight >= 90) c.scrollTop = y; }
  // vom Server: alle Reaktionen der letzten Nachrichten; eine eigene, gerade gesetzte wird nicht ueberschrieben
  function rxSync(n, rx) { if (!rx) return false; let ch = false; msgs.forEach(m => { const v = rx[m.i] || ""; if (m.xz && Date.now() - m.xz < 4000) return; if ((m.x || "") !== v) { m.x = v; ch = true; } }); if (ch) rxSave(n); return ch; }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".n-cm [data-rx]"); if (b) return rxOpen(b); if (rxM && !rxM.contains(e.target)) rxOff(); });
  document.addEventListener("scroll", e => { if (rxM && e.target.classList && e.target.classList.contains("n-cm")) rxOff(); }, true);
