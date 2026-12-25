// Gemeinsame Technik fuer live berechnete Rahmen (Schwarzes Loch, Portal). Je Rahmen ein WebGL-Zeichner; jede <canvas class="cls"> auf der Seite ist nur eine Kopie davon.
// fs = Liste von Fragment-Programmen (erst uebersetzt, wenn gebraucht), un = Namen der Uniforms, set(gl, U, t, size) stellt sie ein, pick(t) waehlt das Programm.
const GL_T0 = performance.now() - 900;
function glRahmen({ cls, fs, un, set, pick = () => 0, max = 576, ss = 1, EXT, CY }) {
  let cv, gl, P = [], W = 0, ok = null, warm = false, t0 = GL_T0; const places = new Set();
  // Uebersetzen anstossen, ohne auf das Ergebnis zu warten; geprueft wird erst beim ersten Benutzen
  function start(i) {
    if (P[i]) return P[i]; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, fs[i]);
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); return P[i] = { p, f, U: null };
  }
  function prog(i) {
    const q = start(i); if (q.U) return q; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(q.f) || gl.getProgramInfoLog(q.p));
    q.U = {}; un.forEach(n => { q.U[n] = gl.getUniformLocation(q.p, n); }); if (fs.length > 1 && !warm) { warm = true; setTimeout(() => { if (ok) fs.forEach((_, k) => start(k)); }, 1200); } return q;
  }
  function init() {
    if (ok !== null) return ok; cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); if (!gl) return ok = false; cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = null; W = 0; P = []; warm = false; c0 = false; });
    try { prog(0); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); ok = true; } catch (e) { console.warn(cls, e.message); ok = false; }
    return ok;
  }
  function render(t, size) {
    if (!init()) return false; if (W !== size) { W = cv.width = cv.height = size; gl.viewport(0, 0, size, size); }
    let q; try { q = prog(pick(t)); } catch (e) { console.warn(cls, e.message); ok = false; return false; }
    gl.useProgram(q.p); set(gl, q.U, t, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
  // ---------- Stellen auf der Seite: jede <canvas class="lo-c"> wird von allein gefunden und bekommt eine Kopie ----------
  let run = false, last = 0, prev = 0, slow = 0, q = 1, fixed = null; const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, live = document.getElementsByClassName(cls);
  const copy = c => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d); if (!w || !W) return; if (c.width !== w) c.width = c.height = w; const x = c.getContext("2d"); x.clearRect(0, 0, w, w); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, w, w); };
  function frame(now) {
    places.forEach(c => { if (!c.isConnected) { places.delete(c); if (io) io.unobserve(c); } }); if (!places.size) { run = false; return; } requestAnimationFrame(frame); if (document.hidden) { prev = 0; return; }
    const game = document.documentElement.classList.contains("player-open"); let big = 0; places.forEach(c => { c._go = c._on && (!game || !!c.closest(".n-ov,.modal")); if (c._go) big = Math.max(big, c.clientWidth); }); if (!big) { prev = 0; return; }
    const d = prev ? now - prev : 16; prev = now; if (d < 400) { slow = slow * .95 + d * .05; if (slow > 34 && q > .4) { q *= .72; slow = 18; } }   // Geraet kommt nicht mit: kleiner rechnen
    if (calm && c0 || now - last < (q < .6 ? 48 : big < 150 ? 30 : 0)) { places.forEach(c => { if (c._go && !c._dr) { copy(c); c._dr = 1; } }); return; } last = now;
    const s = Math.max(96, Math.min(max, Math.round(big * Math.min(devicePixelRatio || 1, 2) * ss * q / 16) * 16)); if (!render(fixed != null ? fixed : calm ? 3 : Math.max(0, (now - t0) / 1000), s)) return; c0 = true; places.forEach(c => { if (c._go) { copy(c); c._dr = 1; } });
  }
  let c0 = false; const io = "IntersectionObserver" in window ? new IntersectionObserver(l => l.forEach(e => { e.target._on = e.isIntersecting; })) : null;
  function add(c) { if (places.has(c)) return; if (!init()) return c.classList.add("no"); c._on = true; if (io) io.observe(c); places.add(c); if (c0) copy(c); if (!run) { run = true; requestAnimationFrame(frame); } }
  const find = () => { for (let i = 0; i < live.length; i++) if (!places.has(live[i]) && !live[i].classList.contains("no")) add(live[i]); };
  new MutationObserver(() => { if (live.length) find(); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(find, 0);
  return { add, render, EXT, CY, clock: () => fixed != null ? fixed : calm ? 3 : Math.max(0, (performance.now() - t0) / 1000), now: () => (performance.now() - t0) / 1000, ok: init, canvas: () => cv, freeze: t => { fixed = t; }, seek: t => { t0 = performance.now() - t * 1000; } };
}
