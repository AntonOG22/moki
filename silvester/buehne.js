
  // ---------- Silvester 2026: Buehne auf der Grafikkarte (WebGL2) ----------
  // Alle Funken rechnet die Grafikkarte selbst: Beim Zuenden werden Startpunkt, Richtung, Farbe und Zeiten einmal hochgeladen, danach kostet eine Rakete
  // den Prozessor nichts mehr. Darum ruckelt es auch im Finale nicht. Die Stadt ist ein vorgerendertes 3D-Bild mit Oberflaechen- und Tiefendaten
  // (silvester/stadt), das Feuerwerk beleuchtet die Haeuser und spiegelt sich im Wasser. Ohne WebGL2 uebernimmt NYE.Himmel (himmel.js).
  const BUEHNE = (() => {
    const { FORMEN, FARBEN, BUNT, wuerfel, klemm, ruhig } = NYE, TAU = Math.PI * 2;
    const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255].map(v => Math.pow(v, 2.2));
    const FC = {}, farbe = h => FC[h] || (FC[h] = rgb(h));

    // Ein Punkt hat 16 Werte: Start xy, Richtung xy, Bremse, Schwere, Beginn, Dauer, Farbe rgb, Groesse, Versatz (Schweif), Art, Zufall, Hoehe
    const WERTE = 16;
    const VS_FUNKEN = `#version 300 es
      layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 d;
      uniform vec2 masse; uniform float zeit, px; out vec4 f; out float kern;
      void main() {
        float alter = zeit - b.z - d.x, t = max(alter, 0.), p = (zeit - b.z) / b.w, art = d.y; vec2 o;
        gl_Position = vec4(2., 2., 0., 1.); gl_PointSize = 0.; f = vec4(0.); kern = 0.;
        if (alter < 0. || p >= 1.) return;
        float h = 1.;
        if (art < 2.5) {                                   // Funke: Luftwiderstand und Schwerkraft
          float e = (1. - exp(-b.x * t)) / b.x, g = b.y / b.x;
          o = a.xy + vec2(a.z * e, g * t + (a.w - g) * e);
          h = p < .5 ? 1. : 1. - (p - .5) / .5; h *= h;
          h *= min(1., (zeit - b.z) * 14. + .25);
          if (art > .5 && art < 1.5) h *= .25 + 1.5 * step(.55, fract(sin(floor(zeit * 22.) * 12.9 + d.z * 78.2) * 43758.5));   // glitzern
          h *= 1. - d.x / (d.w + .0001) * .92;             // Schweif wird nach hinten schwaecher
        } else if (art < 3.5) {                            // Steigende Rakete
          float q = min(1., t / b.x); q = 1. - pow(1. - q, 1.9);
          o = mix(a.xy, a.zw, q) + vec2(sin(t * 13. + d.z * 9.) * 1.2, 0.) ; h = (1. - p) * (1. - d.x / (d.w + .0001) * .9);
        } else {                                           // Drohne: fliegt weich von a nach b und haelt dort
          float q = clamp(t / b.x, 0., 1.); q = q * q * (3. - 2. * q);
          o = mix(a.xy, a.zw, q) + vec2(sin(zeit * 1.3 + d.z * 40.), cos(zeit * 1.1 + d.z * 31.)) * .7; h = min(1., t * 2.) * min(1., (b.w - t) * 2.);
        }
        gl_Position = vec4(o.x / masse.x * 2. - 1., 1. - o.y / masse.y * 2., 0., 1.);
        gl_PointSize = max(1.5, c.w * px * (art > 3.5 ? 5. : 5.2 - 1.6 * p)); f = vec4(c.rgb * h, 1.); kern = art > 3.5 ? .8 : 1. - smoothstep(0., .35, p);
      }`;
    const FS_FUNKEN = `#version 300 es
      precision highp float; in vec4 f; in float kern; out vec4 o;
      void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float k = exp(-r * r * 15.), s = exp(-r * r * 3.6) * .20;
        o = vec4(f.rgb * (k * 2.1 + s) + vec3(k * kern * 1.1) * max(f.r, max(f.g, f.b)), 1.); }`;
    const VS_BILD = `#version 300 es
      out vec2 uv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
    const FS_WEICH = `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D bild; uniform vec2 weg; uniform float grenze, grob;
      void main() { vec3 s = vec3(0.); float g[5] = float[](.227, .194, .121, .054, .016);
        for (int i = -4; i <= 4; i++) { vec3 c = textureLod(bild, uv + weg * float(i), grob).rgb; s += max(c - grenze, 0.) * g[abs(i)]; } o = vec4(s, 1.); }`;
    // Rauch: grob gerechnet, treibt langsam, leuchtet nur, wenn ihn das Feuerwerk anstrahlt
    const FS_RAUCH = `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform vec2 masse; uniform float zeit; uniform vec4 lp[10]; uniform vec3 lf[10]; uniform vec4 rp[12];
      float z(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(z(i), z(i + vec2(1, 0)), f.x), mix(z(i + vec2(0, 1)), z(i + 1.), f.x), f.y); }
      float w(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
      void main() { vec2 p = vec2(uv.x, 1. - uv.y) * masse; vec3 l = vec3(.010, .010, .020);
        for (int i = 0; i < 10; i++) { vec2 d = (p - lp[i].xy) / lp[i].z; l += lf[i] * lp[i].w * exp(-dot(d, d) * 1.6); }
        float dichte = 0.; vec2 q = p / masse.y * 3.4;
        for (int i = 0; i < 12; i++) { if (rp[i].w <= 0.) continue; vec2 d = (p - rp[i].xy) / rp[i].z; dichte += rp[i].w * exp(-dot(d, d) * 2.2); }
        if (dichte > .01) dichte *= smoothstep(.22, .75, w(q + vec2(zeit * .05, zeit * .02)) );
        o = vec4(l * (.022 + .34 * min(dichte, 1.5)), min(dichte, 1.)); }`;
    // Alles zusammen: Himmel, Rauch, Funken, Stadt, Wasser, Farbabstimmung
    const FS_ALLES = `#version 300 es
      precision highp float; in vec2 uv; out vec4 o;
      uniform sampler2D funken, schein, rauch, bild, daten, ober; uniform vec2 masse; uniform float zeit, ufer, dunkel, wucht, fenster, takt, blitz, puls; uniform vec4 stadt; uniform vec4 lp[10]; uniform vec3 lf[10]; uniform vec4 strahl[8]; uniform vec3 strahlf[8];
      float z(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(z(i), z(i + vec2(1, 0)), f.x), mix(z(i + vec2(0, 1)), z(i + 1.), f.x), f.y); }
      vec3 bunt(float h) { return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
      vec3 himmel(vec2 p) { float y = clamp(p.y / ufer, 0., 1.); vec3 c = mix(vec3(.0022, .0030, .0115), vec3(.0085, .0065, .024), smoothstep(0., .62, y)); c = mix(c, vec3(.046, .024, .046), smoothstep(.5, 1.05, y) * (1. - dunkel * .7));
        float w = n(vec2(p.x * .0021 + zeit * .006, p.y * .0062)) * .6 + n(vec2(p.x * .0052 - zeit * .004, p.y * .014)) * .4; c += vec3(.020, .013, .026) * smoothstep(.48, .86, w) * y * (1. - dunkel * .6);
        vec2 g = floor(p / 3.); float s = z(g); if (s > .9972) { vec2 m = (g + .5) * 3. - p; c += vec3(.7, .8, 1.) * exp(-dot(m, m) * 1.3) * (s - .9972) * 190. * (1. - y) * (.72 + .28 * sin(zeit * (1. + s * 3.) + s * 900.)); } return c; }
      // Stadt an einer Stelle: Farbe und Deckung
      vec4 haeuser(vec2 p, float grob) { vec2 u = (p - stadt.xy) / stadt.zw; if (u.y < 0.) return vec4(0.); u.x = abs(mod(u.x + 1., 2.) - 1.); u.y = min(u.y, .995);
        vec4 d = textureLod(daten, u, grob); float deck = d.r; if (deck < .02) return vec4(0.); vec3 b = textureLod(bild, u, grob).rgb; b *= b; vec3 nn = textureLod(ober, u, grob).rgb * 2. - 1.; float tief = d.b, glas = d.g;
        vec3 c = b * 1.9 * (1. - glas * dunkel) * mix(1., .16, dunkel); float an = 0.;
        if (fenster > 0.) { float id = floor(u.x * 420.), et = floor(u.y * 120.); vec3 k = fenster < 1.5 ? bunt(u.x * 1.5 - zeit * .22) * smoothstep(.25, .9, sin(u.x * 26. - zeit * 5.) * .5 + .5) : fenster < 2.5 ? bunt(z(vec2(id, 3.)) + takt * .17) * step(1. - u.y, .25 + .75 * pow(1. - puls, .7) * z(vec2(id * .13, takt))) : bunt(z(vec2(id, et + takt)) ) * step(.35, z(vec2(id + takt, et)));
          c = c * mix(1., .45, glas) + k * glas * glas * 3.2 * (.35 + .9 * exp(-puls * 3.)); }
        vec3 li = vec3(0.), ne = vec3(0.);
        for (int i = 0; i < 10; i++) { if (lp[i].w <= 0.) continue; vec2 w = (lp[i].xy - p) / lp[i].z; float r2 = dot(w, w); vec3 r = normalize(vec3(w.x, -.42, -w.y)); float di = max(dot(nn, r), 0.) + .16 * max(nn.z, 0.); li += lf[i] * lp[i].w * di / (1. + r2 * 5.); ne += lf[i] * lp[i].w / (1. + r2 * 6.); }
        c += li * (.16 + .5 * b + glas * .30) * (1. - .55 * tief) + ne * tief * .028; return vec4(c, deck); }
      vec3 strahlen(vec2 p) { vec3 s = vec3(0.); for (int i = 0; i < 8; i++) { if (strahlf[i].r + strahlf[i].g + strahlf[i].b <= 0.) continue; vec2 d = p - strahl[i].xy; float l = dot(d, strahl[i].zw), q = abs(d.x * strahl[i].w - d.y * strahl[i].z), br = 2. + l * .022; if (l > 0.) s += strahlf[i] * exp(-q * q / (br * br)) * (.5 + .5 * n(p * .013 + zeit * .4)) / (1. + l * .0016); } return s; }
      vec3 oben(vec2 p, float grob) { vec2 u = vec2(p.x / masse.x, 1. - p.y / masse.y); vec4 r = texture(rauch, u); vec3 c = himmel(p) + r.rgb + textureLod(funken, u, grob * .8).rgb + texture(schein, u).rgb * .62; if (grob < 1.) c += strahlen(p); vec4 h = haeuser(p, grob); c = mix(c, h.rgb + texture(schein, u).rgb * .14, h.a); return c; }
      void main() { vec2 p = vec2(uv.x, 1. - uv.y) * masse; vec3 c;
        if (p.y < ufer) c = oben(p, 0.);
        else { float t = p.y - ufer, tiefe = t / max(1., masse.y - ufer); vec2 q = vec2(p.x / (1. + tiefe * 1.4), sqrt(t) * 1.7); float w1 = n(vec2(q.x * .021 + zeit * .22, q.y * 1.5 + zeit * .7)) - .5, w2 = n(vec2(q.x * .075 - zeit * .4, q.y * 3.4 - zeit * 1.2)) - .5, kz = z(p) - .5, zug = 2. + t * .55; c = vec3(0.);
          for (int i = 0; i < 6; i++) { float k = float(i) - 2.5 + kz; vec2 s = vec2(p.x + (w1 * 7. + w2 * 7. + kz * 2.) * (.35 + tiefe), ufer - t * 2.1 - k * zug * .62 + w1 * zug * .75 + w2 * zug * .8); s.y = clamp(s.y, 2., ufer - 1.5); c += oben(s, 2.); }
          c = c / 6. * mix(.62, .30, tiefe) * vec3(.80, .90, 1.08) + vec3(.0012, .0022, .0055); c *= .82 + .5 * smoothstep(-.35, .5, w1 + w2 * 1.3); c += vec3(.25, .17, .10) * exp(-t * .5) * .12; }
        c += blitz * vec3(1., .86, .62) * .5; c *= wucht; vec2 v = uv - .5; c *= 1. - dot(v, v) * .42;
        float hm = max(c.r, max(c.g, c.b)) + 1e-5, hs = clamp((hm * (2.51 * hm + .03)) / (hm * (2.43 * hm + .59) + .14), 0., 1.); c = mix(c * hs / hm, vec3(hs), smoothstep(2.5, 16., hm) * .62);   // Farbton bleibt, nur ganz Helles wird weiss
        c = pow(c, vec3(1. / 2.2)); c += (z(p + fract(zeit) * 91.) - .5) / 190.; o = vec4(c, 1.); }`;

    let bilder = null;   // die drei Stadtbilder, einmal entpackt fuer alle Buehnen
    const ladeBilder = () => bilder || (bilder = Promise.all(["bild", "daten", "ober"].map(k => new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = nein; i.src = STADT_DATEN[k]; }))));

    class Buehne {
      constructor(cv, auf, o) {
        this.cv = cv; this.auf = auf; this.x = auf.getContext("2d"); this.o = o || {};
        this.raketen = []; this.namen = []; this.lichter = []; this.rauch = []; this.warte = []; this.stuecke = []; this.r = Math.random;
        this.zeit = 0; this.kopf = 0; this.an = false; this.lang = 1 / 60; this.dunkel = 0; this.fenster = 0; this.takt = 0; this.puls = 1; this.blitz = 0; this.beben = 0; this.strahlen = 0; this.strahlTon = 0;
        this.klein = !!this.o.klein; const mobil = matchMedia("(pointer:coarse)").matches;
        this.stufe = ruhig() ? .5 : this.klein ? .55 : mobil ? .8 : 1; this.maxd = this.klein ? 1.25 : mobil ? 1.35 : 1.5;
        this.platz = this.klein ? 60000 : mobil ? 150000 : 260000;
        const g = this.g = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!g) throw new Error("kein WebGL2");
        this.hdr = !!g.getExtension("EXT_color_buffer_float") || !!g.getExtension("EXT_color_buffer_half_float");
        cv.addEventListener("webglcontextlost", e => { if (this.weg) return; e.preventDefault(); this.weg = true; this.an = false; if (this.o.verloren) this.o.verloren(); });
        this.p = { funken: this.prog(VS_FUNKEN, FS_FUNKEN), weich: this.prog(VS_BILD, FS_WEICH), rauch: this.prog(VS_BILD, FS_RAUCH), alles: this.prog(VS_BILD, FS_ALLES) };
        this.puffer = g.createBuffer(); this.vao = g.createVertexArray(); this.leerVao = g.createVertexArray(); g.bindVertexArray(this.vao); g.bindBuffer(g.ARRAY_BUFFER, this.puffer); g.bufferData(g.ARRAY_BUFFER, this.platz * WERTE * 4, g.DYNAMIC_DRAW);
        for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, WERTE * 4, i * 16); }
        g.bindVertexArray(null); this.bau = new Float32Array(WERTE * 40000); this.neu = 0;
        this.tex = {}; ["bild", "daten", "ober"].forEach(k => { this.tex[k] = this.textur(null); });
        this.groesse(); ladeBilder().then(b => { if (this.weg) return; ["bild", "daten", "ober"].forEach((k, i) => this.textur(b[i], this.tex[k])); this.fertig = true; }, () => {});
      }
      prog(v, f) {
        const g = this.g, p = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(([t, q]) => { const s = g.createShader(t); g.shaderSource(s, q.trim()); g.compileShader(s); g.attachShader(p, s); p.s = (p.s || []).concat(s); });
        g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error("Shader: " + p.s.map(s => g.getShaderInfoLog(s)).join(" ") + g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = g.getUniformLocation(p, a); } return { p, u };
      }
      textur(b, t) {
        const g = this.g; t = t || g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
        if (b) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, b ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t;
      }
      flaeche(w, h) {
        const g = this.g, t = g.createTexture(), f = g.createFramebuffer(); w = Math.max(2, w | 0); h = Math.max(2, h | 0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, this.hdr ? g.RGBA16F : g.RGBA8, w, h, 0, g.RGBA, this.hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE, null);
        [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR)); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
        if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE && this.hdr) { this.hdr = false; g.deleteTexture(t); g.deleteFramebuffer(f); return this.flaeche(w, h); } return { t, f, w, h };
      }
      groesse() {
        const w = this.cv.clientWidth || 300, h = this.cv.clientHeight || 300, d = Math.min(this.maxd, devicePixelRatio || 1); if (this.W === w && this.H === h && this.d === d) return false; this.W = w; this.H = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d);
        const ad = Math.min(2, devicePixelRatio || 1); this.auf.width = Math.round(w * ad); this.auf.height = Math.round(h * ad); this.ad = ad; this.ufer = Math.round(h * (this.o.ufer || .8)); this.mass = Math.min(w * .5, h * .42);
        // Die Stadt fuellt die Breite, bleibt am Handy aber hoch genug. Dort liegt der Uhrturm im rechten Drittel
        const sh = klemm(w / 4, h * (this.klein ? .5 : .4), h * .62), sw = sh * 4, ux = STADT_UHR[0] * sw, zx = w < 700 ? w * .74 : w / 2 + (STADT_UHR[0] - .5) * sw; this.stadt = [zx - ux, this.ufer - sh * .992, sw, sh]; if (this.stadt[0] > 0) this.stadt[0] = 0; this.uhr = { x: this.stadt[0] + ux, y: this.stadt[1] + STADT_UHR[1] * sh, r: STADT_UHR[2] * sw };
        const g = this.g; if (this.fl) Object.values(this.fl).forEach(f => { g.deleteTexture(f.t); g.deleteFramebuffer(f.f); }); const W = this.cv.width, H = this.cv.height; this.fl = { funken: this.flaeche(W, H), s1: this.flaeche(W / 4, H / 4), s2: this.flaeche(W / 4, H / 4), s3: this.flaeche(W / 12, H / 12), s4: this.flaeche(W / 12, H / 12), rauch: this.flaeche(W / 5, H / 5) }; return true;
      }
      start() {
        if (this.an || this.weg) return; this.an = true; this.zuletzt = performance.now(); const lauf = t => { if (!this.an) return; if (!this.cv.isConnected) { this.an = false; return; } const echt = (t - this.zuletzt) / 1000, dt = Math.min(.1, Math.max(0, echt)); this.zuletzt = t; this.lang += (Math.min(.2, echt) - this.lang) * .04;
          // Zu langsam? Erst weniger Aufloesung, dann weniger Funken. Schnell genug? Vorsichtig wieder mehr
          this.pruef = (this.pruef || 0) + dt; if (this.pruef > 1.2) { this.pruef = 0; if (this.lang > .024) { if (this.maxd > .75) { this.maxd = Math.max(.75, this.maxd * .82); this.groesse(); } else this.stufe = Math.max(.3, this.stufe * .8); this.lang = 1 / 60; } }
          this.zeit += dt; if (this.o.takt) this.o.takt(dt, t); this.schritt(dt); this.malen(); requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
      }
      stopp() { this.an = false; }
      ende() { this.an = false; this.weg = true; const e = this.g.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }
      leer() { this.stuecke = []; this.raketen = []; this.namen = []; this.lichter = []; this.rauch = []; this.warte = []; }
      get funken() { return { length: this.stuecke.reduce((a, s) => a + (s.bis > this.zeit ? s.n : 0), 0) }; }

      // ---------- Funken hochladen ----------
      punkt(x, y, vx, vy, br, sch, ab, dauer, f, gr, vers, art, schweif) { const i = this.neu * WERTE, b = this.bau; if (i + WERTE > b.length) this.ab(); const j = this.neu * WERTE; b[j] = x; b[j + 1] = y; b[j + 2] = vx; b[j + 3] = vy; b[j + 4] = br; b[j + 5] = sch; b[j + 6] = ab; b[j + 7] = dauer; b[j + 8] = f[0]; b[j + 9] = f[1]; b[j + 10] = f[2]; b[j + 11] = gr; b[j + 12] = vers; b[j + 13] = art; b[j + 14] = this.r(); b[j + 15] = schweif || 0; this.neu++; this.bisT = Math.max(this.bisT || 0, ab + dauer); }
      ab() {
        if (!this.neu) return; const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.puffer); if (this.kopf + this.neu > this.platz) this.kopf = 0; g.bufferSubData(g.ARRAY_BUFFER, this.kopf * WERTE * 4, this.bau, 0, this.neu * WERTE);
        const von = this.kopf, n = this.neu; this.stuecke = this.stuecke.filter(s => s.bis > this.zeit && (s.von >= von + n || s.von + s.n <= von)); this.stuecke.push({ von, n, bis: this.bisT }); this.kopf += n; this.neu = 0; this.bisT = 0;
      }
      // Funke mit Schweif: gleiche Bahn, nur etwas spaeter
      strich(x, y, vx, vy, br, sch, ab, dauer, f, gr, art, laenge, teile) { teile = Math.max(1, Math.round(teile * (this.stufe > .7 ? 1 : .6))); for (let k = 0; k < teile; k++) this.punkt(x, y, vx, vy, br, sch, ab, dauer, f, gr * (1 - k / teile * .45), k / teile * laenge, art, laenge); }

      rakete(x, y, d, o) {
        o = o || {}; const px = klemm(x, .03, .97) * this.W, py = klemm(y, .06, .85) * this.ufer, ab = this.zeit + (o.ab || 0), dauer = o.dauer || .8 + (1 - y) * .45, von = o.von == null ? px + (this.r() - .5) * this.W * .1 : o.von * this.W, y0 = this.ufer - (o.hoch || 0) * this.stadt[3];
        const f = farbe("#ffc27a"), n = Math.round(26 * this.stufe); for (let i = 0; i < n; i++) this.punkt(von, y0, px, py, dauer, 0, ab, dauer * 1.05, i < 2 ? [2.4, 2, 1.4] : f, i < 2 ? 2.6 : 1.7 * (1 - i / n * .6), i / n * .24, 3, .24);
        for (let i = 0; i < 34 * this.stufe; i++) { const t = this.r(), e = 1 - Math.pow(1 - t, 1.9); this.punkt(von + (px - von) * e, y0 + (py - y0) * e, (this.r() - .5) * 26, 20 + this.r() * 40, 1.6, 40, ab + t * dauer, .3 + this.r() * .5, f, 1.1, 0, 0, 0); }
        this.ab(); this.raketen.push({ t: ab + dauer, x: px, y: py, d, o }); if (!o.still && this.o.ton) this.spaeter(o.ab || 0, () => this.o.ton.pfeif(dauer, px / this.W));
      }
      ton(d, q, i) { const n = q.c ? d.b : d.a; return farbe(n === "bunt" ? BUNT[(i * 5 + (this.r() * 2 | 0)) % BUNT.length] : FARBEN[n][1]); }

      platzen(x, y, d, o) {
        o = o || {}; const voll = d.f === "moki" || d.f === "jahr" || !!d.wort, g = (o.g || 1), gr = [0, .6, .86, 1.15][d.g || 2] * g, R = voll ? Math.min(this.mass * gr * .9, this.W * (o.breit || .34)) : this.mass * gr * .74, r = this.r, ab = this.zeit, S = this.stufe;
        const anz = Math.round([0, 100, 190, 300][d.g || 2] * S * (this.klein ? .6 : 1)), p = d.wort ? NYE.wort(d.wort, 6) : FORMEN[d.f][1](Math.max(26, anz), r), art = d.e === "glitzer" ? 1 : 0, w = (this.klein ? .8 : 1) * klemm(this.mass / 300, .72, 1.25);
        for (let i = 0; i < p.length; i++) {
          if (voll && S < .6 && i % 2) continue; const q = p[i], br = q.h ? 3.2 : 1.9, v = R * br * (voll ? 1 : .96 + r() * .08), s = (q.s || (q.h ? .22 : 1)) * this.mass * .13, T = (q.l || 1) * (1.5 + r() * .7) * (o.lang || 1), f = this.ton(d, q, i);
          this.strich(x, y, q.x * v, q.y * v, br, s, ab, T, f, (voll ? 1.35 : 1.75) * w, art, q.t ? .34 : q.h ? .10 : .2, voll ? 2 : q.t ? 11 : 7);
          if (d.e === "knister" && r() < .55 * S) { const e = (1 - Math.exp(-br * T * .82)) / br, k = s / br, ex = x + q.x * v * e, ey = y + k * T * .82 + (q.y * v - k) * e; for (let j = 0; j < 5; j++) { const a = r() * TAU, u = 40 + r() * 90; this.punkt(ex, ey, Math.cos(a) * u, Math.sin(a) * u, 4.5, 20, ab + T * .7 + r() * .55, .16 + r() * .22, [1.7, 1.45, .95], 1.7 * w, 0, 1, 0); } }
        }
        if (!voll) for (let i = 0; i < 44 * S; i++) { const a = r() * TAU, v = R * (1.4 + r() * 2.2); this.strich(x, y, Math.cos(a) * v, Math.sin(a) * v, 4, 10, ab, .28 + r() * .3, [1.6, 1.45, 1.1], 1.6 * w, 0, .05, 3); }
        this.ab(); const lf = this.ton(d, { c: 0 }, 0), stark = (voll ? .7 : .85) * Math.min(1.25, gr + .15); this.lichter.push({ x, y, r: R * 2.5, f: lf, t: ab, T: 1.7 * (o.lang || 1), a: stark }); if (this.lichter.length > 24) this.lichter.shift();
        if (!this.klein) { this.rauch.push({ x, y, r: R * .8, t: ab, a: .55 }); if (this.rauch.length > 12) this.rauch.shift(); }
        if (d.e === "doppel" && !o.zweit) this.spaeter(.3, () => this.platzen(x, y, { ...d, a: d.b, b: d.a, g: Math.max(1, (d.g || 2) - 1) }, { zweit: 1, g, still: o.still }));
        if (o.n) this.namen.push({ x, y, n: o.n, t: ab, T: 2.8 }); if (!o.still && this.o.ton) this.o.ton.knall(gr, d.e, x / this.W); if (this.o.platzt && !o.zweit) this.o.platzt(d, x, y);
      }

      // ---------- Besondere Effekte fuer die Show ----------
      // Fontaene vom Dach oder Ufer: x 0 bis 1, hoch = Anteil der Stadthoehe, neigung in Grad
      fontaene(x, hoch, neigung, laenge, f1, f2, o) {
        o = o || {}; const px = x * this.W, py = this.ufer - hoch * this.stadt[3], n = Math.round(200 * laenge * this.stufe * (o.dicht || 1)), a0 = -Math.PI / 2 + (neigung || 0) * Math.PI / 180, kr = (o.kraft || 1) * this.ufer * 1.05, F = [farbe(f1), farbe(f2 || f1)];
        for (let i = 0; i < n; i++) { const a = a0 + (this.r() - .5) * (o.streu || .3), v = kr * (.55 + this.r() * .5); this.strich(px, py, Math.cos(a) * v, Math.sin(a) * v, 1.5, this.ufer * .62, this.zeit + (o.ab || 0) + this.r() * laenge, 1 + this.r() * .9, F[i % 2], 1.7, i % 3 ? 0 : 1, .12, 4); } this.ab(); this.lichter.push({ x: px, y: py - this.ufer * .15, r: this.mass * .9, f: F[0], t: this.zeit + (o.ab || 0), T: laenge + .8, a: .26 });
      }
      // Komet: einzelner Schuss mit langem Schweif, quer ueber den Himmel
      komet(x, neigung, f, o) { o = o || {}; const a = -Math.PI / 2 + neigung * Math.PI / 180, v = this.ufer * 1.75 * (o.kraft || 1), px = x * this.W, py = this.ufer - (o.hoch || 0) * this.stadt[3], F = farbe(f); this.strich(px, py, Math.cos(a) * v, Math.sin(a) * v, 1.55, this.ufer * .42, this.zeit + (o.ab || 0), 1.7, F.map(q => q * 1.5), 3, 0, .5, 46); for (let i = 0; i < 60 * this.stufe; i++) { const t = this.r() * 1.1, e = (1 - Math.exp(-1.55 * t)) / 1.55, g = this.ufer * .42 / 1.55; this.punkt(px + Math.cos(a) * v * e, py + g * t + (Math.sin(a) * v - g) * e, (this.r() - .5) * 34, 14 + this.r() * 30, 2, 46, this.zeit + (o.ab || 0) + t, .5 + this.r() * .8, F, 1.3, 0, 1, 0); } this.ab(); }
      // Goldener Vorhang: rieselt ueber die ganze Breite
      vorhang(y, laenge, f, o) { o = o || {}; const n = Math.round(2600 * this.stufe * (o.dicht || 1)), F = farbe(f); for (let i = 0; i < n; i++) this.punkt(this.r() * this.W, y * this.ufer + (this.r() - .5) * this.ufer * .05, (this.r() - .5) * 26, this.r() * 30, .9, this.ufer * .16, this.zeit + this.r() * laenge, 1.8 + this.r() * 2.2, F, 1.5, 0, i % 2 ? 1 : 0, 0); this.ab(); }
      // Riesige Weide, die den ganzen Himmel fuellt und langsam herabrieselt
      kamuro(x, y, f, o) { o = o || {}; const n = Math.round(520 * this.stufe), F = farbe(f), R = Math.max(this.W * .5, this.ufer * .7) * (o.g || 1), px = x * this.W, py = y * this.ufer; for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - h * h), v = R * 1.15 * (.86 + this.r() * .22); this.strich(px, py, Math.cos(a) * q * v, h * v, 1.15, this.ufer * .11, this.zeit, 4.2 + this.r() * 2.4, F, 1.9, i % 3 ? 1 : 0, .85, 17); } this.ab(); this.lichter.push({ x: px, y: py, r: R * 1.6, f: F, t: this.zeit, T: 5.5, a: .55 }); if (this.o.ton) this.o.ton.knall(1.3, "knister", x); }
      // Druckwelle: heller Ring, der ueber die Stadt laeuft
      welle(x, y, f) { const n = Math.round(900 * this.stufe), F = farbe(f), v = Math.max(this.W, this.H) * 1.5; for (let i = 0; i < n; i++) { const a = i / n * TAU; this.strich(x * this.W, y * this.ufer, Math.cos(a) * v, Math.sin(a) * v * .8, 1.3, 0, this.zeit, 1.1 + this.r() * .4, F, 2, 0, .06, 3); } this.ab(); }
      // Drohnen: Punktwolken, die von einem Bild ins naechste fliegen. bild = Punkte um 0, dauer = Flug + Halten
      drohnen(bild, o) {
        const n = Math.round(1150 * Math.max(.6, this.stufe)), ziel = [], k = Math.min(this.W * .4, this.ufer * .5) * (o.g || 1), mx = this.W * (o.x || .5), my = this.ufer * (o.y || .32); for (let i = 0; i < n; i++) { const q = bild[Math.floor(i * bild.length / n)]; ziel.push([mx + q.x * k, my + q.y * k, farbe(o.f[q.c || 0])]); }
        const alt = this.schwarm && this.schwarm.length === n ? this.schwarm : ziel.map(() => [this.W * (.15 + this.r() * .7), this.ufer * (.98 - this.r() * .1)]); for (let i = 0; i < n; i++) this.punkt(alt[i][0], alt[i][1], ziel[i][0], ziel[i][1], o.flug || 1.6, 0, this.zeit, o.dauer, ziel[i][2].map(v => v * 1.6 + .03), 2.1, 0, 4, 0); this.ab(); this.schwarm = o.aus ? null : ziel; this.lichter.push({ x: mx, y: my, r: k * 1.6, f: farbe(o.f[0]), t: this.zeit, T: o.dauer, a: .22 });
      }

      // Woerter und Zahlen aus Feuer. Groesse richtet sich nach Bildschirm und Laenge des Wortes
      feuerwort(t, f, y, lang, R) { const x = this.W / 2, alle = NYE.wort(t, 3), jede = Math.max(1, alle.length / (2600 * Math.max(.6, this.stufe))), p = alle.filter((q, i) => Math.floor(i / jede) !== Math.floor((i - 1) / jede)), F = f.map(n => farbe(FARBEN[n][1])), w = klemm(R / 260, .58, 1.7), br = 3.6; for (const q of p) { const s = .97 + this.r() * .06, vx = q.x * R * br * s, vy = q.y * R * br * s, T = lang * (.85 + this.r() * .5); this.strich(x, y, vx, vy, br, R * .05, this.zeit, T, F[q.c ? 1 : 0].map(v => v * 1.35 + .02), 1.95 * w, this.r() < .3 ? 1 : 0, .045, 2); } for (let i = 0; i < 260 * this.stufe; i++) { const a = this.r() * TAU, v = R * (.8 + this.r() * 2.4); this.strich(x, y, Math.cos(a) * v * 1.6, Math.sin(a) * v, 3, 60, this.zeit, .35 + this.r() * .6, F[i % 2], 1.6 * w, 0, .08, 4); } this.ab(); this.lichter.push({ x, y, r: R * 1.7, f: F[0], t: this.zeit, T: lang * 1.1, a: .8 }); this.rauch.push({ x, y, r: R * .7, t: this.zeit, a: .5 }); if (this.rauch.length > 12) this.rauch.shift(); }
      schrift(t, f, y, lang) { const breit = Math.max(.35, Math.max(...NYE.wort(t, 6).map(q => q.x))); this.feuerwort(t, f, this.ufer * y, lang, Math.min(this.W * .45 / breit, this.ufer * .66)); }
      zahl(t, f) { this.feuerwort(t, f, this.ufer * .36, .62, Math.min(this.ufer * .8, this.W * (t.length > 1 ? .62 : .95))); }
      funkeln(x, y) { this.lichter.push({ x, y, r: 60, f: [.2, .18, .4], t: this.zeit, T: .5, a: .4 }); }

      spaeter(s, f) { if (s <= 0) return f(); this.warte.push({ t: this.zeit + s, f }); }
      schritt(dt) {
        if (this.warte.length) { const j = this.warte.filter(w => w.t <= this.zeit); if (j.length) { this.warte = this.warte.filter(w => w.t > this.zeit); j.forEach(w => w.f()); } }
        if (this.raketen.length) { const j = this.raketen.filter(q => q.t <= this.zeit); if (j.length) { this.raketen = this.raketen.filter(q => q.t > this.zeit); j.forEach(q => this.platzen(q.x, q.y, q.d, { n: q.o.n, g: q.o.g, still: q.o.still, lang: q.o.lang, breit: q.o.breit })); } }
        this.lichter = this.lichter.filter(l => this.zeit - l.t < l.T); this.namen = this.namen.filter(l => this.zeit - l.t < l.T); this.rauch = this.rauch.filter(l => this.zeit - l.t < 16); this.blitz = Math.max(0, this.blitz - dt * 1.4); this.beben = Math.max(0, this.beben - dt * 1.6);
      }
      vollbild(p, ziel) { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, ziel ? ziel.f : null); g.viewport(0, 0, ziel ? ziel.w : this.cv.width, ziel ? ziel.h : this.cv.height); g.useProgram(p.p); g.bindVertexArray(this.leerVao); }
      tx(i, t, u) { const g = this.g; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u, i); }
      weichzeichnen(von, zw, nach, grenze, grob) { const g = this.g, p = this.p.weich; this.vollbild(p, zw); this.tx(0, von.t, p.u.bild); g.uniform2f(p.u.weg, 1.35 / zw.w, 0); g.uniform1f(p.u.grenze, grenze); g.uniform1f(p.u.grob, grob || 0); g.drawArrays(g.TRIANGLES, 0, 3); this.vollbild(p, nach); this.tx(0, zw.t, p.u.bild); g.uniform2f(p.u.weg, 0, 1.35 / nach.h); g.uniform1f(p.u.grenze, 0); g.uniform1f(p.u.grob, 0); g.drawArrays(g.TRIANGLES, 0, 3); }
      malen() {
        const g = this.g, F = this.fl; if (this.weg) return; g.disable(g.BLEND);
        const lp = new Float32Array(40), lf = new Float32Array(30), l = this.lichter.filter(q => q.t <= this.zeit).map(q => { const p = (this.zeit - q.t) / q.T; return [q, q.a * Math.min(1, (this.zeit - q.t) * 9 + .3) * Math.pow(1 - p, 1.5)]; }).sort((a, b) => b[1] - a[1]).slice(0, 10);
        l.forEach(([q, a], i) => { lp.set([q.x, q.y, q.r, a], i * 4); lf.set(q.f, i * 3); });
        // 1. Funken
        g.bindFramebuffer(g.FRAMEBUFFER, F.funken.f); g.viewport(0, 0, F.funken.w, F.funken.h); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); const p = this.p.funken; g.useProgram(p.p); g.uniform2f(p.u.masse, this.W, this.H); g.uniform1f(p.u.zeit, this.zeit); g.uniform1f(p.u.px, this.d); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.bindVertexArray(this.vao); this.stuecke = this.stuecke.filter(s => s.bis > this.zeit);
        for (let i = 0; i < this.stuecke.length;) { let a = this.stuecke[i].von, e = a + this.stuecke[i].n; i++; while (i < this.stuecke.length && this.stuecke[i].von === e) { e += this.stuecke[i].n; i++; } g.drawArrays(g.POINTS, a, e - a); } g.disable(g.BLEND);
        // 2. Lichtschein und Rauch
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, F.funken.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.generateMipmap(g.TEXTURE_2D); this.weichzeichnen(F.funken, F.s1, F.s2, .01, 2.2);   // erst verkleinern, sonst gibt es Streifen neben hellen Punkten
        this.weichzeichnen(F.s2, F.s3, F.s4, 0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.vollbild(this.p.weich, F.s2); this.tx(0, F.s4.t, this.p.weich.u.bild); g.uniform2f(this.p.weich.u.weg, 0, 0); g.uniform1f(this.p.weich.u.grenze, 0); g.uniform1f(this.p.weich.u.grob, 0); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.BLEND);
        const q = this.p.rauch, rp = new Float32Array(48); this.rauch.forEach((s, i) => { const t = this.zeit - s.t; rp.set([s.x + t * 9, s.y - t * 2, s.r * (1 + t * .12), s.a * Math.min(1, t * 1.2) * Math.max(0, 1 - t / 16)], i * 4); }); this.vollbild(q, F.rauch); g.uniform2f(q.u.masse, this.W, this.H); g.uniform1f(q.u.zeit, this.zeit); g.uniform4fv(q.u.lp, lp); g.uniform3fv(q.u.lf, lf); g.uniform4fv(q.u.rp, rp); g.drawArrays(g.TRIANGLES, 0, 3);
        // 3. Alles zusammen
        const a = this.p.alles, u = a.u; this.vollbild(a, null); this.tx(0, F.funken.t, u.funken); this.tx(1, F.s2.t, u.schein); this.tx(2, F.rauch.t, u.rauch); this.tx(3, this.tex.bild, u.bild); this.tx(4, this.tex.daten, u.daten); this.tx(5, this.tex.ober, u.ober); const bb = this.beben * this.beben * 9; const s = this.stadt;
        g.uniform2f(u.masse, this.W, this.H); g.uniform1f(u.zeit, this.zeit); g.uniform1f(u.ufer, this.ufer); g.uniform1f(u.dunkel, this.fertig ? this.dunkel : 1); const licht = l.reduce((a, q) => a + q[1] * Math.min(1.4, q[0].r / this.H), 0) + this.funken.length / 42000, soll = 1.12 / (1 + Math.max(0, licht - .5) * .30); this.blende = (this.blende || 1) + (soll - (this.blende || 1)) * (soll < (this.blende || 1) ? .35 : .05); g.uniform1f(u.wucht, this.blende);   // Belichtung wie bei einer Kamera: schnell zu, langsam wieder auf
         g.uniform1f(u.fenster, this.fenster); g.uniform1f(u.takt, this.takt); g.uniform1f(u.puls, this.puls); g.uniform1f(u.blitz, this.blitz * this.blitz * .6); g.uniform4f(u.stadt, s[0], s[1], s[2], s[3]); g.uniform4fv(u.lp, lp); g.uniform3fv(u.lf, lf);
        const st = new Float32Array(32), sf = new Float32Array(24); if (this.strahlen > .01) for (let i = 0; i < 8; i++) { const w = -Math.PI / 2 + Math.sin(this.zeit * (.5 + i % 3 * .13) + i * 1.7) * .75, f = farbe(BUNT[(i + this.strahlTon + 70) % 7]); st.set([this.W * (.07 + i * .123), this.ufer - s[3] * (.18 + (i * 37 % 5) * .09), Math.cos(w), Math.sin(w)], i * 4); sf.set(f.map(v => v * this.strahlen * .34), i * 3); } g.uniform4fv(u.strahl, st); g.uniform3fv(u.strahlf, sf); g.drawArrays(g.TRIANGLES, 0, 3);
        const tr = bb > .05 ? `translate(${(Math.sin(this.zeit * 61) * bb).toFixed(1)}px,${(Math.cos(this.zeit * 53) * bb).toFixed(1)}px) scale(1.02)` : ""; if (tr !== this.tr) { this.tr = tr; this.cv.style.transform = tr; }
        // Namen und Zeichen des Minispiels liegen auf einer eigenen Ebene
        const x = this.x, hat = this.namen.length || this.o.dazu && this.o.dazu.an && this.o.dazu.an(); if (!hat && this.sauber) return; x.setTransform(this.ad, 0, 0, this.ad, 0, 0); x.clearRect(0, 0, this.W, this.H); this.sauber = !hat; if (!hat) return; x.textAlign = "center";
        for (const n of this.namen) { const pp = (this.zeit - n.t) / n.T, gg = klemm(this.mass * .11, 17, 34); x.globalAlpha = pp < .12 ? pp / .12 : pp > .65 ? (1 - pp) / .35 : 1; x.font = `800 ${gg}px Unbounded,Inter,sans-serif`; x.fillStyle = "#fff"; x.shadowColor = "#000"; x.shadowBlur = 14; const hb = x.measureText(n.n).width / 2 + 10; x.fillText(n.n, klemm(n.x, hb, Math.max(hb, this.W - hb)), n.y + gg * .35 - pp * 12); x.shadowBlur = 0; } x.globalAlpha = 1; if (this.o.dazu) this.o.dazu(x, this.zeit);
      }
    }
    const geht = (() => { let a = null; return () => { if (a !== null) return a; try { const c = document.createElement("canvas"), g = c.getContext("webgl2"); a = !!g; const e = g && g.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); } catch (e) { a = false; } return a; }; })();
    return { Buehne, geht };
  })();
