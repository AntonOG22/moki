// Gemeinsame Technik fuer live berechnete Rahmen (Schwarzes Loch, Portal, Kristallherz, Leviathan). Je Rahmen ein WebGL-Zeichner; jede <canvas class="cls"> auf der Seite ist nur eine Kopie davon.
// fs = Liste von Fragment-Programmen, un = Namen der Uniforms, set(gl, U, t, size) stellt sie ein, pick(t) waehlt das Programm. id/start = Standbild und dessen Uhrzeit (shop/poster.js).
// Laden ohne Ruckeln: uebersetzt wird im Hintergrund (KHR_parallel_shader_compile); bis dahin steht das Standbild da, und die Animation startet genau an dieser Stelle.
const GLX = {}, GL_FERTIG = 0x91B1, glBild = id => { const p = typeof POSTER !== "undefined" && POSTER[id]; if (!p) return null; const b = glBild[id] || (glBild[id] = Object.assign(new Image(), { src: p })); return b; };
// f() im Leerlauf wiederholen, bis es true liefert
const glBis = f => glRuhe(() => { if (!f()) setTimeout(() => glBis(f), 120); });
const glRuhe = f => (window.requestIdleCallback || (g => setTimeout(g, 300)))(f, { timeout: 2500 });
function glRahmen({ cls, id, start = .9, fs, un, set, pick = () => 0, max = 576, ss = 1, EXT, CY }) {
  let cv, gl, ext, P = [], warm = false, W = 0, ok = null, t0 = performance.now() - start * 1000; const places = new Set(), bild = glBild;
  function anfangen(i) {
    if (P[i]) return P[i]; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, fs[i]);
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); return P[i] = { p, f, U: null };
  }
  const bereit = i => { const q = anfangen(i); return !!q.U || !ext || gl.getProgramParameter(q.p, GL_FERTIG); };
  function prog(i) {
    const q = anfangen(i); if (q.U) return q; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(q.f) || gl.getProgramInfoLog(q.p));
    q.U = {}; un.forEach(n => { q.U[n] = gl.getUniformLocation(q.p, n); }); return q;
  }
  function init() {
    if (ok !== null) return ok; cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); if (!gl) return ok = false;
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = null; W = 0; P = []; warm = false; }); ext = gl.getExtension("KHR_parallel_shader_compile");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return ok = true;
  }
  // im Leerlauf alles uebersetzen und jedes Programm einmal winzig zeichnen: das erste Zeichnen ist sonst der Haenger
  const vor = () => { if (!init() || warm) return; warm = true; if (id) glBild(id); const e = pick(uhr()); anfangen(e); const L = [e, ...fs.map((_, k) => k).filter(k => k !== e)]; glRuhe(() => { if (ok) L.forEach(anfangen); }); glBis(() => { if (!ok || !L.length) return true; if (!bereit(L[0])) return false; const k = L.shift(); if (!(los && k === e)) probe(k); return !L.length; }); };
  const probe = k => { try { const q = prog(k); if (!W) { W = cv.width = cv.height = 16; gl.viewport(0, 0, 16, 16); } gl.useProgram(q.p); set(gl, q.U, uhr(), 16); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 8, 8); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); } catch (e) {} };
  function render(t, size) {
    if (!init()) return false; let q; try { q = prog(pick(t)); } catch (e) { console.warn(cls, e.message); ok = false; places.forEach(c => c.classList.add("no")); places.clear(); return false; }
    if (W !== size) { W = cv.width = cv.height = size; gl.viewport(0, 0, size, size); }
    gl.useProgram(q.p); set(gl, q.U, t, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
  // ---------- Stellen auf der Seite: jede <canvas class="cls"> wird von allein gefunden und bekommt eine Kopie ----------
  let run = false, los = false, last = 0, prev = 0, slow = 16, takt = 15, q = 1, fixed = null; const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, live = document.getElementsByClassName(cls);
  const uhr = () => fixed != null ? fixed : calm ? 3 : Math.max(0, (performance.now() - t0) / 1000);
  const kopie = (c, src) => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d); if (!w || !src || !src.width) return false; if (c.width !== w) c.width = c.height = w; const x = c.getContext("2d"); x.clearRect(0, 0, w, w); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, w, w); return true; };
  // neue Stelle sofort fuellen: aus einer anderen, die schon laeuft, sonst mit dem Standbild
  const fuellen = c => { let v = null; places.forEach(o => { if (o._dr === 2 && o !== c && o.width > 1 && (!v || o.width > v.width)) v = o; }); if (v) { if (kopie(c, v)) c._dr = 2; return; } const b = id && bild(id); if (!b) return; if (b.complete && b.naturalWidth) { if (kopie(c, b)) c._dr = 1; } else b.addEventListener("load", () => { if (!c._dr && c.isConnected && kopie(c, b)) c._dr = 1; }, { once: true }); };
  function frame(now) {
    places.forEach(c => { if (!c.isConnected) { places.delete(c); if (io) io.unobserve(c); } }); if (!places.size) { run = false; return; } requestAnimationFrame(frame); if (document.hidden) { prev = 0; return; }
    const game = document.documentElement.classList.contains("player-open"); let big = 0; places.forEach(c => { c._go = c._on && (!game || !!c.closest(".n-ov,.modal")); if (c._go) big = Math.max(big, c.clientWidth); }); if (!big) { prev = 0; return; }
    if (calm && los) { places.forEach(c => { if (c._go && c._dr !== 2) fuellen(c); }); return; }
    // Geraet kommt nicht mit: erst weniger Bilder je Sekunde (sieht gleich aus), nur im Notfall kleiner rechnen
    const d = prev ? now - prev : 16; prev = now; if (los && d < 400) { slow = slow * .95 + d * .05; if (slow > 24 && takt < 30) { takt = 31; slow = 16; } else if (slow > 34 && q > .4) { q *= .72; slow = 18; } }
    if (now - last < (big < 150 ? 30 : takt)) { places.forEach(c => { if (c._go && !c._dr) fuellen(c); }); return; }
    if (!bereit(pick(uhr()))) return; if (!los) { los = true; if (fixed == null) t0 = performance.now() - start * 1000; } last = now;
    const s = Math.max(96, Math.min(max, Math.round(big * Math.min(devicePixelRatio || 1, 2) * ss * q / 16) * 16)); if (!render(uhr(), s)) return; places.forEach(c => { if (c._go && kopie(c, cv)) c._dr = 2; });
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver(l => l.forEach(e => { e.target._on = e.isIntersecting; })) : null;
  function add(c) { if (places.has(c)) return; if (!init()) return c.classList.add("no"); vor(); c._on = true; c._dr = 0; if (io) io.observe(c); places.add(c); fuellen(c); if (!run) { run = true; requestAnimationFrame(frame); } if (id) glRuhe(() => { const h = GLX[id.replace("f-", "b-")]; if (h) h.vor(); }); }
  const find = () => { for (let i = 0; i < live.length; i++) if (!places.has(live[i]) && !live[i].classList.contains("no")) add(live[i]); };
  new MutationObserver(() => { if (live.length) find(); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(find, 0);
  const o = { add, render, vor, EXT, CY, clock: uhr, now: uhr, laeuft: () => los, ok: init, canvas: () => cv, freeze: t => { fixed = t; }, seek: t => { t0 = performance.now() - t * 1000; } }; if (id) GLX[id] = o; return o;
}
