// Profil-Hintergrund "Ereignishorizont": schwarzes fluessiges Glas, das in einem Strudel unter das Profilbild laeuft. Passt zum Rahmen in shop/loch.js und benutzt dieselbe Uhr:
// verschluckt der Rahmen einen Planeten, laeuft im selben Moment die Welle durch die Fluessigkeit.
const FLUT = window.MOKI_FLUT = (() => {
  "use strict";
  const FS = `precision highp float;
uniform float T, W, HOT; uniform vec2 C, RES; uniform float A;
#define TAU 6.2831853
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Rauschen, das rund um den Strudel nahtlos schliesst (n = Felder je Umdrehung)
float ns(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);float y0=mod(i.y,n),y1=mod(i.y+1.,n);return mix(mix(h1(vec2(i.x,y0)),h1(vec2(i.x+1.,y0)),f.x),mix(h1(vec2(i.x,y1)),h1(vec2(i.x+1.,y1)),f.x),f.y);}
float wave(float w,float r){return W<0.?0.:exp(-pow((r-w)*1.5,2.));}
float hgt(vec2 q){
  float r=length(q)+.02,s=log(r),a=atan(q.y,q.x)/TAU+s*.36;
  // langsames Verbiegen, damit die Bahnen wie Seide fliessen
  float b=ns(vec2(s*1.6+T*.10,a*3.),3.)-.5;a+=b*.13;float s2=s+(ns(vec2(s*1.3+T*.07+9.,a*4.),4.)-.5)*.42;
  float n1=ns(vec2(s2*1.35+T*.19,a*4.),4.),n2=ns(vec2(s2*1.9+T*.28+3.,a*9.),9.);
  // weiche Falten: Sinus-Bahnen, die sich spiralig nach innen legen
  float f1=sin(TAU*(a*3.+n1*1.15)),f2=sin(TAU*(a*7.+n2*.7+n1*.8)+1.3);float h=.42*(1.-sqrt((1.-f1)*.5+.05))+.13*(1.-sqrt((1.-f2)*.5+.08))+n1*.16;
  h*=.62*pow(r,.86);h-=1.15/(r*r*.9+.55);                       // Trichter
  float w=.7+W*5.2;h+=wave(w,r)*.55*(1.-smoothstep(.45,1.3,W))-wave(w-.75,r)*.22*(1.-smoothstep(.45,1.3,W));
  return h;}
float box(vec2 p,vec2 c,vec2 s,float b){vec2 d=abs(p-c)-s;return 1.-smoothstep(0.,b,max(d.x,d.y));}
void main(){
  vec2 p=(gl_FragCoord.xy-C)/A;const float E=.62;vec2 q=vec2(p.x,p.y/E);
  // Blick schraeg von vorn: zwei Schritte reichen, damit hohe Wellen die hinteren verdecken
  float h=hgt(q);vec2 q0=q;q=q0-vec2(0.,h*.34);h=hgt(q);q=q0-vec2(0.,h*.34);
  float r=length(q),px=1./A,e=max(.02+.012*r,2.2*px);h=hgt(q);float hx=hgt(q+vec2(e,0.)),hy=hgt(q+vec2(0.,e));
  vec3 N=normalize(vec3((h-hx)/e,(h-hy)/e,.92)),V=normalize(vec3(0.,-.78,.62)),R=reflect(-V,N);
  float fr=.05+.95*pow(1.-clamp(dot(N,V),0.,1.),4.);
  float side=smoothstep(.2,6.6,q.x+q.y*.12+.9*sin(q.y*.5+T*.2));vec3 gold=vec3(1.,.55,.16),mint=vec3(.05,.95,.74);
  // Studio-Licht: drei weiche Leuchtflaechen, die sich im Glas spiegeln
  vec2 rp=R.xy/(.35+abs(R.z));vec3 env=vec3(.006,.012,.03);
  vec3 k1=mix(gold,vec3(.02,.5,.72),smoothstep(.35,1.,side)),k2=mix(vec3(1.,.26,.1),mint,smoothstep(.12,.6,side));env+=k1*1.5*box(rp,vec2(-.8,.4),vec2(.12,1.2),.75);env+=k2*1.4*box(rp,vec2(.85,.5),vec2(.12,1.2),.7);env+=mix(vec3(1.,.8,.5),vec3(.5,1.,.92),side)*.62*box(rp,vec2(.05,1.5),vec2(1.1,.04),.55);env+=vec3(.42,.12,.8)*.34*box(rp,vec2(.1,-.6),vec2(1.2,.2),.8);
  vec3 col=env*(.16+1.25*fr);
  // Licht der Scheibe: sitzt im Strudel und streift ueber die Wellen
  vec3 L=normalize(vec3(-q,1.15+.25*r)-vec3(0.,0.,h));float dl=max(0.,dot(N,L)),sp=pow(max(0.,dot(R,L)),26.);float fall=1./(1.+r*r*.16);vec3 lc=mix(gold,mint,side);
  col+=lc*(dl*.10+sp*1.7)*fall*(1.+HOT*1.6);
  // duenner Farbschimmer wie Oel auf schwarzem Glas
  float th=dot(N,V)*3.2+h*.9+T*.05;vec3 film=.5+.5*cos(TAU*(vec3(.02,.36,.52)+th));col+=film*lc*.12*(1.-smoothstep(.25,.95,dot(N,V)));
  // gluehende Adern: Licht, das in den Strudel gezogen wird
  float s=log(r+.02),a=atan(q.y,q.x)/TAU+s*.36;float bb=ns(vec2(s*1.6+T*.10,a*3.),3.)-.5;a+=bb*.13;
  for(int i=0;i<2;i++){float k=i==0?3.:7.,y=a*k+(ns(vec2(s*2.+T*.2+float(i)*5.,a*6.),6.)-.5)*.8,d=abs(fract(y)-.5)/k*TAU*r;float run=pow(ns(vec2(s*2.2+T*(.75+.3*float(i))+floor(y)*3.7,1.5),64.),i==0?3.2:4.5);float ln=exp(-pow(d/max(i==0?.030:.018,1.3*px),2.))+.20*exp(-d/(i==0?.10:.05));col+=mix(lc,vec3(1.,.96,.86),.45*exp(-d*60.))*ln*run*(i==0?1.7:1.1)*(1.+HOT)*smoothstep(.5,1.4,r)*(1.-smoothstep(7.,13.,r)*.6);}
  // Mitte: nichts kommt zurueck
  col*=smoothstep(.45,1.55,r);
  if(W>=0.){float w=.7+W*5.2,k=1.-smoothstep(.5,1.35,W);col+=mix(lc,vec3(1.),.5)*exp(-pow((r-w)*5.,2.))*.55*k;}
  col*=mix(1.,.5,smoothstep(5.,13.,r));
  col*=1.18;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col+=(h1(gl_FragCoord.xy)-.5)/200.;
  gl_FragColor=vec4(col+vec3(.012,.016,.034),1.);
}`;
  let cv, gl, U, ok = null, run = false, last = 0, prev = 0, slow = 0, q = 1; const places = new Set(), live = document.getElementsByClassName("fl-c"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function init() {
    if (ok !== null) return ok; cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); if (!gl) return ok = false;
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = null; });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); U = {}; ["T", "W", "HOT", "C", "RES", "A"].forEach(n => { U[n] = gl.getUniformLocation(p, n); }); ok = true; } catch (e) { console.warn("Hintergrund", e.message); ok = false; }
    return ok;
  }
  function draw(c, t) {
    const b = c.getBoundingClientRect(); if (!b.width) return; const o = Math.min(devicePixelRatio || 1, 2), d = Math.max(o, 2) * (b.width > 700 ? .7 : 1) * q, w = Math.round(b.width * d), h = Math.round(b.height * d), W = Math.round(b.width * o), H = Math.round(b.height * o);
    // Mitte des Strudels = Mitte des Profilbilds
    const box = c.closest(".p-bgx,.p-card,.p-mod,.p-box,.s-pv,.n-box"), av = box && box.querySelector(".p-who .pav"), r = av && av.getBoundingClientRect(), x = r ? r.left + r.width / 2 - b.left : b.width * .2, y = r ? r.top + r.height / 2 - b.top : b.height, a = r ? Math.max(26, r.width * .3125) : b.height * .28;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    const k = t % LOCH.CY - 7.4, v = k >= 0 && k < 2.4 ? k : -1; gl.uniform1f(U.T, t % 900 + 40); gl.uniform1f(U.W, v); gl.uniform1f(U.HOT, v >= 0 ? Math.exp(-v * 2.2) : 0); gl.uniform2f(U.C, x * d, (b.height - y) * d); gl.uniform1f(U.A, a * d); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, W, H);
  }
  function frame(now) {
    places.forEach(c => { if (!c.isConnected) places.delete(c); }); if (!places.size) { run = false; return; } requestAnimationFrame(frame); const dt = now - prev; prev = now; if (dt < 400) { slow = slow * .95 + dt * .05; if (slow > 34 && q > .4) { q *= .72; slow = 18; } } if (document.hidden || now - last < (calm ? 1000 : 30) || !init()) return; last = now; const t = LOCH.clock(); places.forEach(c => { const b = c.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) draw(c, t); });
  }
  const find = () => { for (let i = 0; i < live.length; i++) { const c = live[i]; if (places.has(c) || c.classList.contains("no")) continue; if (!init()) { c.classList.add("no"); continue; } places.add(c); draw(c, LOCH.clock()); if (!run) { run = true; requestAnimationFrame(frame); } } };
  new MutationObserver(() => { if (live.length) find(); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(find, 0);
  return { find };
})();
