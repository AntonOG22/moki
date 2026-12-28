  // ---------- Unbekannte Inhalte im Chat: Karte "Dieser Inhalt ist hier nicht verfuegbar" ----------
  // Eine aeltere Version kennt neue Inhalte nicht. Was es war, steht in moki-assets/inhalte.json (macht build.py, immer der neueste Stand):
  // s = Sorten [Anfang der Kennung, Name, Bild], g = Spiele {Kennung: Titel}. Neue Sorte: in INHALT_SORTEN in build.py eintragen.
  const INH = (() => {
    const SORTEN = __INHALT_SORTEN__; const WEG = Object.fromEntries((window.MOKI_GONE || []).map(x => [x.id, x.title])); let D = { s: SORTEN, g: WEG }, zul = 0, ok = false, fertig = () => {};
    const el = (d, a) => `<path d="${d}" ${a}/>`, L = `stroke="#0b1c33" stroke-width="3" stroke-linejoin="round"`;
    // je Sorte: Umriss (gestrichelt) und farbige Fassung, Mitte bei 0/0
    const F = {
      rakete: ["M-13-14L0-40L13-14V20H-13ZM-4 20V52H4V20", el("M-4 18V52H4V18Z", `fill="#c98a4b" ${L}`) + el("M-13-14H13V20H-13Z", `fill="#ff5c7a" ${L}`) + el("M-13-2L13-12V0L-13 10Z", `fill="#ffe08a"`) + el("M-13-14L0-40L13-14Z", `fill="#ffcf33" ${L}`), 24],
      wrapped: ["M-22-34H22A8 8 0 0 1 30-26V30A8 8 0 0 1 22 38H-22A8 8 0 0 1-30 30V-26A8 8 0 0 1-22-34Z", el("M-22-34H22A8 8 0 0 1 30-26V30A8 8 0 0 1 22 38H-22A8 8 0 0 1-30 30V-26A8 8 0 0 1-22-34Z", `fill="#ff7a59" ${L}`) + el("M-18 26V8M-6 26V-6M6 26V-16M18 26V0", `fill="none" stroke="#fff3d6" stroke-width="7" stroke-linecap="round"`) + el("M-18-22H4", `fill="none" stroke="#fff3d6" stroke-width="5" stroke-linecap="round"`), -7],
      spiel: ["M-26-22H26C42-22 48-2 48 14C48 30 32 32 25 20L19 10H-19L-25 20C-32 32-48 30-48 14C-48-2-42-22-26-22Z", el("M-26-22H26C42-22 48-2 48 14C48 30 32 32 25 20L19 10H-19L-25 20C-32 32-48 30-48 14C-48-2-42-22-26-22Z", `fill="#ffcf33" ${L}`) + el("M-24-14V2M-32-6H-16", `fill="none" stroke="#0b1c33" stroke-width="6" stroke-linecap="round"`) + el("M19-6H19.1M31-6H31.1M25-12.500H25.1M25 .5H25.1", `fill="none" stroke="#ff5c7a" stroke-width="7" stroke-linecap="round"`), -6],
      neu: ["M-34-18L0-34L34-18V20L0 38L-34 20ZM-34-18L0-2L34-18M0-2V38", el("M-34-18L0-34L34-18L0-2Z", `fill="#ffe08a" ${L}`) + el("M-34-18L0-2V38L-34 20Z", `fill="#ffb347" ${L}`) + el("M34-18L0-2V38L34 20Z", `fill="#e88a2e" ${L}`) + el("M-17-26L17-10V2", `fill="none" stroke="#fff6df" stroke-width="7"`), 0]
    };
    // Kleine Kachel: links noch da, nach rechts loest es sich auf, uebrig bleibt der Umriss
    const bild = k => {
      const [u, f, r] = F[k] || F.neu, px = [[8, -26, 8, 0], [16, -6, 9, .7], [10, 14, 8, 1.4], [26, 4, 7, 2.1], [22, -22, 7, 2.8]];
      return `<svg class="inh" viewBox="0 0 116 116" aria-hidden="true"><defs><linearGradient id="inhA" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0e5a66"/><stop offset="1" stop-color="#0a2744"/></linearGradient><clipPath id="inhC"><path d="M-70-70H2V-42H-7V-26H5V-10H-5V6H6V22H-3V38H5V70H-70Z"/></clipPath></defs><rect width="116" height="116" fill="url(#inhA)"/><g transform="translate(58 ${k === "rakete" ? 54 : 57})"><g transform="rotate(${r})"><path d="${u}" fill="#fff" fill-opacity=".08" stroke="#eafff8" stroke-width="3.600" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="6 7" class="inh-u"/></g><g clip-path="url(#inhC)"><g transform="rotate(${r})">${f}</g></g>${px.map(p => `<rect class="inh-p" x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[2]}" rx="1.500" fill="${["#ffcf33", "#ff7a59", "#eafff8"][p[0] % 3]}" style="animation-delay:-${p[3]}s"/>`).join("")}</g></svg>`;
    };
    const st = document.createElement("style"); st.textContent = `.n-weg{max-width:100%}.n-weg:not(button),.n-weg:not(button):hover{cursor:default;background:var(--well)}.n-weg svg.inh{width:58px;height:58px;flex:none;border-radius:14px}.n-weg>span{min-width:0;line-height:1.35}.n-ms.me .n-weg{margin-left:auto}.n-weg .n-nl{flex:none;width:20px;height:20px;margin-left:4px;fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .4s cubic-bezier(.2,.8,.3,1)}.n-weg:hover .n-nl{transform:rotate(90deg)}.inh-u{animation:inh-u 3s linear infinite}.inh-p{animation:inh-p 3.500s linear infinite}@keyframes inh-u{to{stroke-dashoffset:-26}}@keyframes inh-p{0%{opacity:0;transform:translate(-5px,2px)}15%{opacity:1}100%{opacity:0;transform:translate(28px,-16px)}}@media(prefers-reduced-motion:reduce){svg.inh *,.n-weg .n-nl{animation:none!important;transition:none}}`; document.head.append(st);
    const finde = id => { const s = D.s.find(x => String(id).startsWith(x[0])); return s ? { kurz: s[1], bild: s[2] } : Object.prototype.hasOwnProperty.call(D.g, id) ? { kurz: D.g[id], bild: "spiel" } : null; };
    function laden() {
      if (ok || Date.now() - zul < 6e4 || !/^http/.test(location.protocol)) return; zul = Date.now();
      fetch("/moki-assets/inhalte.json", { cache: "no-cache" }).then(r => r.json()).then(j => {
        const t = x => typeof x === "string" && x.length < 90; if (!Array.isArray(j.s) || !j.g) return; ok = true;
        D = { s: [...j.s.filter(x => Array.isArray(x) && x.length > 2 && x[0] && x.every(t)), ...SORTEN], g: { ...WEG, ...Object.fromEntries(Object.entries(j.g).filter(x => t(x[1]))) } };
        $$("[data-inh]").forEach(e => { e.outerHTML = karte(e.dataset.inh); }); fertig();
      }).catch(() => {});
    }
    // Wurde schon neu geladen und der Inhalt fehlt immer noch, bleibt der Knopf weg (ebenso bei Spielen, die es sicher nicht mehr gibt)
    const KEY = "moki-ss-neuladen", oft = id => { try { return (JSON.parse(sessionStorage.getItem(KEY)) || []).includes(id); } catch (e) { return false; } };
    function neuladen(id) { try { const l = JSON.parse(sessionStorage.getItem(KEY)) || []; sessionStorage.setItem(KEY, JSON.stringify([...l, id].slice(-40))); } catch (e) {} location.reload(); }
    function karte(id) {
      const w = finde(id); if (!w) laden();
      const i = `${bild(w ? w.bild : "neu")}<span><b>${esc(w ? w.kurz : "Neuer Inhalt")}</b>Dieser Inhalt ist hier nicht verfügbar</span>`;
      return oft(id) || WEG[id] ? `<span class="n-gc n-weg" role="note" data-inh="${esc(id)}">${i}</span>` : `<button type="button" class="n-gc n-weg" data-a="neuladen" data-inh="${esc(id)}">${i}<svg class="n-nl" viewBox="0 0 24 24" role="img" aria-label="Moki neu laden"><path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/></svg></button>`;
    }
    return { karte, neuladen, name: id => { const w = finde(id); if (!w) laden(); return w ? w.kurz : "Neuer Inhalt"; }, wenn: f => { fertig = f; } };
  })();
