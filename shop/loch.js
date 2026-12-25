// Rahmen "Schwarzes Loch". Ein gemeinsamer WebGL-Zeichner fuer alle Stellen auf der Seite; jede Stelle ist nur eine Kopie davon.
// Laengen im Bild: 1 = Rand des Profilbilds. Im Raum: 1 = Ereignishorizont; der Schatten eines Schwarzen Lochs ist 2,598-mal so gross.
const LOCH = window.MOKI_LOCH = (() => {
  "use strict";
  const EXT = 2.36;   // so weit reicht das Bild (in Profilbild-Radien)
  const FS = `precision highp float;
uniform float T, Q, EV, KIND, JET; uniform vec2 RES;
#define PI 3.14159265
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// Gas in der Scheibe: innen schneller als aussen. Zwei versetzte Stroemungen werden ueberblendet, damit sich nichts endlos aufwickelt
float gasL(float r,float a,float ph){float w=2.9/pow(r,1.5)*7.;a+=w*ph;vec2 u=vec2(cos(a),sin(a));float n=fbm(u*r*1.15+ph*.0+r*.7);float str=fbm(vec2(r*5.2,a*1.6+3.*sin(a)))*.55+.45*fbm(vec2(r*11.,sin(a)*2.+cos(a)*1.5));return n*.75+str*.7;}
float gas(float r,float a){float c=9.,p1=mod(T,c)/c,p2=mod(T+c*.5,c)/c,k=abs(p1*2.-1.);return mix(gasL(r,a,(p1-.5)*c*.16),gasL(r,a+2.1,(p2-.5)*c*.16),k);}
vec3 heat(float t){return mix(mix(vec3(.55,.06,.16),vec3(1.,.36,.06),smoothstep(.0,.38,t)),mix(vec3(1.,.72,.24),vec3(1.,.97,.86),smoothstep(.6,1.,t)),smoothstep(.3,.68,t));}
const float RI=3.55,RO=6.15;
// Planet: kreist, faellt, wird in die Laenge gezogen
vec3 ppos(float e){float r=mix(8.4,2.7,pow(e,1.6)),a=3.35+e*3.6+e*e*e*e*9.;return vec3(cos(a)*r,(.62+.5*sin(e*9.))*(1.-e*e)*1.15,sin(a)*r);}
vec4 planet(vec3 p,vec3 rd,float e,out float d){vec3 c=ppos(e),tn=normalize(ppos(min(1.,e+.004))-ppos(max(0.,e-.004)));float st=1.+2.6*pow(e,5.),R=mix(.8,.2,smoothstep(.45,1.,e))*smoothstep(1.,.95,e)*smoothstep(0.,.06,e);vec3 q=p-c;float l=dot(q,tn);q-=tn*l*(1.-1./st);d=length(q)-R;vec3 n=normalize(q);float la=dot(n,normalize(-c));float li=.2+1.25*smoothstep(-.35,.85,la)+.25*smoothstep(.1,-.9,dot(n,rd));vec3 A,B;if(KIND<.5){A=vec3(.16,.72,.62);B=vec3(.9,1.,.86);}else if(KIND<1.5){A=vec3(.62,.36,.95);B=vec3(1.,.72,.9);}else{A=vec3(.95,.45,.2);B=vec3(1.,.84,.55);}float lt=q.y/max(R,.01);float b=ns(vec2(lt*4.6+ns(vec2(lt*3.,q.x*5.))*.9,T*.15))*.7+.3*ns(q.xz*9.+T*.3);vec3 k=mix(A,B,smoothstep(.32,.66,b))*li;k*=.45+.75*smoothstep(0.,.8,-dot(n,rd));k+=mix(B,vec3(1.,.8,.5),.4)*pow(1.-clamp(-dot(n,rd),0.,1.),3.5)*1.1*smoothstep(-.5,.6,la);k=mix(k,vec3(1.,.62,.24)*(1.1+.7*b),smoothstep(.8,.99,e)*.85);return vec4(k,1.);}
vec3 stars(vec3 d){vec3 s=vec3(0);for(int i=0;i<2;i++){float k=i==0?17.:31.;vec3 q=d*k,c=floor(q);float h=h3(c+float(i)*9.1);if(h>.87){vec3 o=fract(q)-.5;float m=exp(-dot(o,o)*(i==0?46.:70.));s+=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),fract(h*37.))*m*(.65+.5*sin(T*1.6+h*90.))*1.7;}}float nb=fbm(d.xy*2.3+d.z)*fbm(d.yz*3.1+4.);s+=(vec3(.34,.12,.62)*nb+vec3(.05,.32,.36)*nb*nb*2.2)*.85;return s;}
void main(){
  vec2 p=(gl_FragCoord.xy/RES*2.-1.)*${EXT.toFixed(2)};float R0=length(p);
  // Welle nach dem Verschlucken: laeuft nach aussen und verzerrt alles
  float w=EV>1.?(EV-1.):-1.;float wr=.9+w*2.6,wv=w>=0.?exp(-pow((R0-wr)*6.5,2.))*(1.-smoothstep(.3,.62,w)):0.;p+=normalize(p+1e-4)*wv*.075;
  vec2 v=rot(-.27+.045*sin(T*.23))*p*2.598;
  float inc=1.1+.045*sin(T*.31);vec3 f=vec3(0.,cos(inc),sin(inc)),up=vec3(0.,sin(inc),-cos(inc)),rt=vec3(1.,0.,0.);
  vec3 pos=f*15.+rt*v.x+up*v.y,dir=-f,vel=-f;float h2=dot(cross(pos,dir),cross(pos,dir));
  vec3 col=vec3(0);float al=0.,mr=99.,gl=0.;bool fell=false;float ev=clamp(EV,0.,1.);float flare=1.+(w>=0.?1.15*exp(-w*3.4):0.);
  vec3 pc=ppos(ev);float pg=0.;
  // Lichtstrahl rueckwaerts verfolgen
  for(int i=0;i<190;i++){
    float r2=dot(pos,pos),r=sqrt(r2);mr=min(mr,r);if(r<1.02){fell=true;break;}if(i>8&&r>15.5&&dot(pos,dir)>0.)break;
    float st=clamp((r-.8)*.115,.04,1.)*Q;if(JET>0.&&dot(pos.xz,pos.xz)<2.2)st=min(st,.26);if(EV>=0.&&EV<1.)st=min(st,max(.07,(length(pos-pc)-.8-2.6*pow(ev,6.))*.8));float dt=st/length(vel);vec3 k1=-1.5*h2*pos/(r2*r2*r),md=vel+k1*dt*.5,mp=pos+vel*dt*.5;float m2=dot(mp,mp);vec3 np=pos+md*dt,nd=vel-1.5*h2*mp/(m2*m2*sqrt(m2))*dt;
    if(EV>=0.&&EV<1.){float d;vec3 mid=(pos+np)*.5;vec4 k=planet(mid,dir,ev,d);pg+=exp(-max(d,0.)*3.2)*st*.05;if(d<.3){float a=smoothstep(.1,-.03,d);col+=k.rgb*a*(1.-al);al+=a*(1.-al);}}
    if(pos.y*np.y<0.){float m=pos.y/(pos.y-np.y);vec3 hp=mix(pos,np,m);float hr=length(hp);
      if(hr>RI-.5&&hr<RO+1.4){float a=atan(hp.z,hp.x),g=gas(hr,a),x=(hr-RI)/(RO-RI);
        float arm=.5+.5*cos(2.*a+6.5*log(hr)-T*.75+1.2*sin(T*.17));float arm2=.5+.5*cos(3.*a+9.*log(hr)-T*1.05);float ed=smoothstep(-.12+.16*arm,.1+.12*arm,x)*(1.-smoothstep(.3,1.2,x+(g-.62)*.6-(arm-.5)*.5));float den=ed*smoothstep(.22,.86,g+.4*(1.-x))*(.62+.38*smoothstep(.3,.8,g));
        // Doppler: die Seite, die auf uns zukommt, ist heller und blauer
        vec3 tg=normalize(vec3(-hp.z,0.,hp.x));float be=dot(tg,-dir)*1.45/sqrt(hr);float dp=pow(1./max(.2,1.-be),2.6);
        float gg=smoothstep(.28,1.02,g*(.74+.36*arm+.14*arm2));float tm=clamp((1.02-x*.8)*(.2+gg*.95),0.,1.);vec3 c=heat(tm)*(.2+1.9*tm*tm);float gs=smoothstep(.72,1.95,dp);gs*=gs*(1.6-.6*gs);c=mix(c,mix(vec3(.02,.36,.42),mix(vec3(.05,.86,.66),vec3(.86,1.,.93),smoothstep(.55,1.,tm)),smoothstep(.12,.6,tm))*(.2+1.75*tm*tm+.3*tm),gs*.9);
        c*=clamp(dp,.62,1.7)*flare;float rim=exp(-pow((x-.02)*13.,2.));c+=mix(vec3(1.,.86,.6),vec3(.72,1.,.92),gs)*rim*.95*(.12+1.1*arm*gg+.35*arm2*gg);
        // Schatten der heruntergezogenen Materie: heisse Knoten
        float ka=a-T*1.5,kr=hr-4.35-.35*sin(T*.7);float kn=exp(-(2.-2.*cos(ka))*26.-kr*kr*9.)+.7*exp(-(2.-2.*cos(a-T*1.05+2.4))*30.-(hr-5.1)*(hr-5.1)*8.);c+=mix(vec3(1.,.88,.62),vec3(.8,1.,.94),gs)*kn*1.5;
        // Trümmerspur des zerrissenen Planeten
        if(EV>.3&&EV<1.35){float la=mod(atan(pc.z,pc.x)-a,2.*PI),tr=length(pc.xz)+la*.42,q=smoothstep(0.,.3,la)*exp(-la*.75)*exp(-pow((hr-tr)*3.2,2.))*smoothstep(.3,.75,EV)*(1.-smoothstep(1.,1.35,EV));q*=.45+.9*ns(vec2(la*7.,hr*5.));c+=mix(vec3(1.,.8,.5),vec3(.8,1.,.92),gs)*q*2.4;den=max(den,min(1.,q*1.6));}
        float da=clamp(den*1.05,0.,.97);col+=c*da*(1.-al);al+=da*(1.-al);gl+=den*.02;}}
    if(JET>0.){float ax=length(pos.xz),ay=abs(pos.y);float jw=.13+ay*.055;float j=exp(-ax*ax/(jw*jw))*smoothstep(.9,1.6,ay)*(1.-smoothstep(2.6,7.4,ay))*smoothstep(.93,1.12,R0)*(1.-smoothstep(1.55,2.2,R0));j*=.45+.85*ns(vec2(ay*1.7-T*7.,1.))+.6*exp(-pow(fract(ay*.24-T*.9)-.5,2.)*60.);col+=mix(vec3(.85,1.,.96),vec3(.2,.85,.9),smoothstep(1.,5.,ay))*(j+j*j*1.4)*st*JET*2.3*(1.-al);al+=min(1.,j*st*JET*.7)*(1.-al);}
    if(al>.985)break;pos=np;vel=nd;dir=normalize(nd);
  }
  float ad=al;
  // Raum rundherum: dunkle Blase mit gebogenen Sternen, laeuft weich aus
  float bub=1.-smoothstep(1.35,${(EXT - .06).toFixed(2)},R0);
  if(!fell){vec3 s=stars(normalize(dir))*bub*smoothstep(.98,1.12,R0);col+=s*(1.-al);float ba=bub*.9*smoothstep(.985,1.03,R0);al+=ba*(1.-al);}
  // Photonenring: das Licht, das genau am Rand entlang kreist
  float ring=exp(-pow((R0-1.022)*46.,2.))*1.5+exp(-pow((R0-1.035)*15.,2.))*.42;float an=atan(v.y,v.x);ring*=.72+.4*sin(an*1.+2.9)+.22*ns(vec2(an*5.+T*1.2,T*.5));vec3 rc=mix(vec3(1.,.84,.5),vec3(.5,1.,.86),smoothstep(-.4,.9,-cos(an)));ring*=1.-.9*smoothstep(.12,.8,ad);col+=rc*ring*.8*flare*(R0>.97?1.:.8);al=max(al,min(1.,ring));
  // Rand des Profilbilds faellt ins Dunkle
  float vg=smoothstep(.72,1.005,R0)*step(R0,1.03);float va=vg*vg*.82;al+=va*(1.-al);
  col+=vec3(1.,.6,.25)*pg*(1.-smoothstep(1.6,2.3,R0))*2.2;al=max(al,min(1.,pg*1.6));
  // Lichtwelle
  wv*=wv;col+=vec3(.55,1.,.88)*wv*.42;al=max(al,wv*.4);if(w>=0.){float fl=exp(-w*8.)*(exp(-pow((R0-1.03)*17.,2.))+.22*exp(-abs(R0-1.03)*4.));col+=vec3(1.,.93,.8)*fl*1.5;al=max(al,min(1.,fl));}
  // Schein der Scheibe auf die Umgebung
  float hz=exp(-pow((length(p*vec2(.86,1.16))-1.5)*2.1,2.))*.13*flare*bub*(1.-ad)*step(1.,R0);col+=mix(vec3(1.,.5,.16),vec3(.2,.95,.75),smoothstep(-1.4,1.6,-v.x/2.6))*hz;
  col*=1.12;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);float lum=max(col.r,max(col.g,col.b));al=clamp(max(al,lum*smoothstep(${EXT.toFixed(2)},2.05,R0)),0.,1.);float cut=1.-smoothstep(2.22,${(EXT - .01).toFixed(2)},R0);
  gl_FragColor=vec4(min(col,vec3(1.))*cut,al*cut);
}`;
  let cv, gl, U, W = 0, ok = null; const places = new Set(), CY = 12.5;
  function init() {
    if (ok !== null) return ok; cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); if (!gl) return ok = false; cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = null; W = 0; c0 = false; });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); U = {}; ["T", "Q", "EV", "KIND", "JET", "RES"].forEach(n => { U[n] = gl.getUniformLocation(p, n); }); ok = true; } catch (e) { console.warn("Schwarzes Loch", e.message); ok = false; }
    return ok;
  }
  // t in Sekunden. Ablauf: 12,5 s je Runde; ein Planet faellt hinein (0 bis 7,4 s), dann Welle; jede dritte Runde Strahlen an den Polen
  function render(t, size) {
    if (!init()) return false; if (W !== size) { W = cv.width = cv.height = size; gl.viewport(0, 0, size, size); }
    const n = Math.floor(t / CY), c = t - n * CY, e = c < .6 ? -1 : c < 7.4 ? (c - .6) / 6.8 : c < 9.4 ? 1 + (c - 7.4) / 2 : -1, j = n % 3 === 2 && c > 7.5 ? Math.min(1, (c - 7.5) * 3) * Math.max(0, Math.min(1, (11.6 - c) / 1.4)) : 0;
    gl.uniform1f(U.T, t % 900); gl.uniform1f(U.Q, size > 260 ? 1 : 1.25); gl.uniform1f(U.EV, e); gl.uniform1f(U.KIND, n % 3); gl.uniform1f(U.JET, j); gl.uniform2f(U.RES, size, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
  // ---------- Stellen auf der Seite: jede <canvas class="lo-c"> wird von allein gefunden und bekommt eine Kopie ----------
  let run = false, t0 = performance.now() - 900, last = 0, prev = 0, slow = 0, q = 1, fixed = null; const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, live = document.getElementsByClassName("lo-c");
  const copy = c => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d); if (!w || !W) return; if (c.width !== w) c.width = c.height = w; const x = c.getContext("2d"); x.clearRect(0, 0, w, w); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, w, w); };
  function frame(now) {
    places.forEach(c => { if (!c.isConnected) { places.delete(c); if (io) io.unobserve(c); } }); if (!places.size) { run = false; return; } requestAnimationFrame(frame); if (document.hidden) { prev = 0; return; }
    const game = document.documentElement.classList.contains("player-open"); let big = 0; places.forEach(c => { c._go = c._on && (!game || !!c.closest(".n-ov,.modal")); if (c._go) big = Math.max(big, c.clientWidth); }); if (!big) { prev = 0; return; }
    const d = prev ? now - prev : 16; prev = now; if (d < 400) { slow = slow * .95 + d * .05; if (slow > 34 && q > .4) { q *= .72; slow = 18; } }   // Geraet kommt nicht mit: kleiner rechnen
    if (calm && c0 || now - last < (q < .6 ? 48 : big < 150 ? 30 : 0)) { places.forEach(c => { if (c._go && !c._dr) { copy(c); c._dr = 1; } }); return; } last = now;
    const s = Math.max(96, Math.min(576, Math.round(big * Math.min(devicePixelRatio || 1, 2) * q / 16) * 16)); if (!render(fixed != null ? fixed : calm ? 3 : Math.max(0, (now - t0) / 1000), s)) return; c0 = true; places.forEach(c => { if (c._go) { copy(c); c._dr = 1; } });
  }
  let c0 = false; const io = "IntersectionObserver" in window ? new IntersectionObserver(l => l.forEach(e => { e.target._on = e.isIntersecting; })) : null;
  function add(c) { if (places.has(c)) return; if (!init()) return c.classList.add("no"); c._on = true; if (io) io.observe(c); places.add(c); if (c0) copy(c); if (!run) { run = true; requestAnimationFrame(frame); } }
  const find = () => { for (let i = 0; i < live.length; i++) if (!places.has(live[i]) && !live[i].classList.contains("no")) add(live[i]); };
  new MutationObserver(() => { if (live.length) find(); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(find, 0);
  return { add, render, EXT, CY, clock: () => fixed != null ? fixed : calm ? 3 : Math.max(0, (performance.now() - t0) / 1000), now: () => (performance.now() - t0) / 1000, ok: init, canvas: () => cv, freeze: t => { fixed = t; }, seek: t => { t0 = performance.now() - t * 1000; } };
})();
