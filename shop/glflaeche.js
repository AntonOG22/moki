// Gemeinsame Technik fuer live berechnete Profil-Hintergruende (Ereignishorizont, Weltenbruch, Kristallhoehle, Tiefsee). Die Mitte liegt immer genau unter dem Profilbild.
// rahmen = der Rahmen, dessen Uhr gilt. make(gl) richtet alles ein und liefert paint({ t, w, h, x, y, a }): Uhrzeit, Groesse in Bildpunkten, Mitte des Profilbilds (y von unten) und sein Radius.
const glProg = (gl, f, un) => {   // anstossen, ohne zu warten; geprueft wird erst beim ersten Benutzen
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(), fo = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(p, fo); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); let U;
  (gl.mokiPr = gl.mokiPr || []).push(() => !!U || gl.getProgramParameter(p, GL_FERTIG));
  return () => { if (!U) { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(fo) || gl.getProgramInfoLog(p)); U = {}; un.forEach(n => { U[n] = gl.getUniformLocation(p, n); }); } gl.useProgram(p); return U; };
};
function glFlaeche(cls, id, rahmen, make, proben = [3]) {
  let cv, gl, ext, paint, ok = null, da = false, run = false, last = 0, prev = 0, slow = 16, q = 1; const places = new Set(), live = document.getElementsByClassName(cls), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function init() {
    if (ok !== null) return ok; cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); if (!gl) return ok = false;
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = null; da = false; }); ext = gl.getExtension("KHR_parallel_shader_compile");
    try { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); paint = make(gl); ok = true; } catch (e) { console.warn(cls, e.message); ok = false; }
    return ok;
  }
  const bereit = () => da || (da = !ext || gl.mokiPr.every(f => f()));
  const mass = c => { const b = c.getBoundingClientRect(), o = Math.min(devicePixelRatio || 1, 2); return { b, o, W: Math.round(b.width * o), H: Math.round(b.height * o) }; };
  const auf = (c, W, H, src, a) => { if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.globalAlpha = a; if (src === cv) g.drawImage(cv, 0, 0, W, H); else { const k = Math.max(W / src.naturalWidth, H / src.naturalHeight), w = src.naturalWidth * k, h = src.naturalHeight * k; g.drawImage(src, 0, H - h, w, h); } g.globalAlpha = 1; };
  // Standbild, bis die Animation bereit ist; danach weich uebergehen
  const still = c => { const b = glBild(c.closest(".p-bgx") ? id : id + "0"); if (!b) return; const f = () => { const m = mass(c); if (!c._los && m.W) { auf(c, m.W, m.H, b, 1); c._st = true; } }; if (b.complete && b.naturalWidth) f(); else b.addEventListener("load", f, { once: true }); };
  function draw(c, t) {
    const { b, o, W, H } = mass(c); if (!b.width) return; const d = Math.max(o, 2) * (b.width > 700 ? .7 : 1) * q, w = Math.round(b.width * d), h = Math.round(b.height * d);
    const box = c.closest(".p-bgx,.p-card,.p-mod,.p-box,.s-pv,.n-box"), av = box && box.querySelector(".p-who .pav"), r = av && av.getBoundingClientRect(), x = r ? r.left + r.width / 2 - b.left : b.width * .2, y = r ? r.top + r.height / 2 - b.top : b.height, a = r ? Math.max(26, r.width * .3125) : b.height * .28;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    try { paint({ t, w, h, x: x * d, y: (b.height - y) * d, a: a * d }); } catch (e) { console.warn(cls, e.message); ok = false; places.forEach(p => p.classList.add("no")); places.clear(); return; }
    const n = performance.now(); if (!c._los) c._los = n; const k = c._st ? Math.min(1, (n - c._los) / 350 + .06) : 1; if (k >= 1) c._st = false; auf(c, W, H, cv, k);
  }
  function frame(now) {
    places.forEach(c => { if (!c.isConnected) places.delete(c); }); if (!places.size) { run = false; return; } requestAnimationFrame(frame); const dt = now - prev; prev = now; if (da && dt < 400) { slow = slow * .95 + dt * .05; if (slow > 34 && q > .4) { q *= .72; slow = 18; } } if (document.hidden || now - last < (calm ? 1000 : 30) || !init() || !bereit()) return; last = now; const t = rahmen.clock(); places.forEach(c => { const b = c.getBoundingClientRect(); if (now > c._ab && b.bottom > 0 && b.top < innerHeight) draw(c, t); });
  }
  const find = () => { for (let i = 0; i < live.length; i++) { const c = live[i]; if (places.has(c) || c.classList.contains("no")) continue; if (!init()) { c.classList.add("no"); continue; } places.add(c); vor(); c._los = 0; c._ab = performance.now() + 60; still(c);   // nie beim Oeffnen selbst zeichnen, sonst erscheint die Karte spaeter
       if (!run) { run = true; requestAnimationFrame(frame); } } };
  new MutationObserver(() => { if (live.length) find(); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(find, 0);
  // im Leerlauf: uebersetzen, Standbild laden, einmal winzig zeichnen (auch die Uebergaenge, darum mehrere Zeitpunkte)
  let warm = false; const vor = () => { if (warm || !init()) return; warm = true; glBild(id); glBild(id + "0"); const L = proben.slice(); glBis(() => { if (!ok || !L.length) return true; if (!bereit()) return false; const t = L.shift(); try { if (cv.width > 32 && !run) cv.width = cv.height = 32; paint({ t, w: 32, h: 16, x: 6, y: 1, a: 5 }); } catch (e) {} return !L.length; }); };
  const o = { find, vor }; GLX[id] = o; return o;
}
