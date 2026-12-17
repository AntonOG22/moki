// Kein Kopieren, Markieren, Ziehen und Zoomen auf Moki. Eingabefelder (Suche, Konto, Chat) bleiben normal bedienbar.
(function () {
  "use strict";
  const editable = t => { try { return !!(t && t.closest && t.closest("input,textarea,select,[contenteditable=true]")); } catch (e) { return false; } };
  const stop = e => { if (!editable(e.target)) e.preventDefault(); };
  ["copy", "cut", "selectstart", "dragstart"].forEach(n => document.addEventListener(n, stop, true));
  document.addEventListener("contextmenu", e => { if (!editable(e.target)) e.preventDefault(); }, true);
  // Zoomen: Pinch (iOS/Trackpad), Strg + Mausrad, Strg + Plus/Minus/0 (Doppeltipp-Zoom sperrt touch-action im CSS)
  ["gesturestart", "gesturechange", "gestureend"].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
  addEventListener("wheel", e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  addEventListener("keydown", e => {
    const k = e.key, m = e.ctrlKey || e.metaKey;
    if (m && ["+", "-", "=", "_", "0"].includes(k)) e.preventDefault();
    if (m && /^[acxsu]$/i.test(k) && !editable(e.target)) e.preventDefault();
  }, true);
  document.addEventListener("touchmove", e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
})();
