// Weihnachts-Ausgabe im neuen Design: eigene Spielauswahl statt Browser-Liste beim Verschenken, keine Browser-Tooltips.
(function () {
  "use strict";
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${(window.MOKI_NIC || {})[n] || ""}</svg>`;
  function pick() {
    document.querySelectorAll(".xm-menbtn[title],.xm-music[title]").forEach(b => { if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", b.title); b.removeAttribute("title"); });
    const s = document.getElementById("ag-game"); if (!s || s.dataset.n) return; s.dataset.n = "1"; s.hidden = true; s.style.display = "none";
    const w = document.createElement("div"); w.className = "n-pick"; w.innerHTML = `<button class="n-b" type="button" data-a="menu" aria-haspopup="true" aria-expanded="false" aria-label="Spiel zum Verschenken"><span></span>${ic("down")}</button><div class="n-menu" hidden></div>`; s.after(w);
    const t = w.querySelector("span"), m = w.querySelector(".n-menu"), show = () => { t.textContent = s.selectedOptions[0] ? s.selectedOptions[0].textContent : "Spiel wählen"; [...m.children].forEach(b => b.setAttribute("aria-selected", b.dataset.v === s.value)); };
    [...s.options].forEach(o => { const b = document.createElement("button"); b.type = "button"; b.dataset.v = o.value; b.textContent = o.textContent; b.onclick = e => { e.stopPropagation(); s.value = o.value; show(); m.hidden = true; const k = w.firstChild; k.setAttribute("aria-expanded", "false"); k.focus(); }; m.appendChild(b); });
    show(); const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value"); Object.defineProperty(s, "value", { get() { return d.get.call(s); }, set(v) { d.set.call(s, v); setTimeout(show, 0); }, configurable: true });
  }
  new MutationObserver(pick).observe(document.getElementById("app"), { childList: true }); pick(); setTimeout(pick, 1500);
})();
