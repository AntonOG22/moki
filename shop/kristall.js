// Rahmen "Kristallherz" (Technik: shop/glrahmen.js): echte geschliffene Kristalle um das Profilbild. Jeder Kristall ist ein Koerper aus 18 Flaechen, das Licht wird darin gebrochen,
// gespiegelt und in Farben zerlegt. Ablauf je Form (11 s): wachsen, drei Herzschlaege, zerspringen, in neuer Form und Farbe nachwachsen. Laengen: 1 = Rand des Profilbilds.
const KRISTALL = (() => {
  const CT = 11, N = 38, fr = x => x - Math.floor(x), rnd = n => fr(Math.sin(n * 12.9898 + 4.1) * 43758.5453), TAU = Math.PI * 2;
  // Farben je Form: tief, Koerper, Licht
  const PAL = [[[.05, .005, .15], [.46, .10, 1], [1, .74, .36]], [[.0, .03, .13], [.0, .34, 1], [.34, .82, 1]], [[.0, .06, .05], [.0, .86, .46], [.66, 1, .82]], [[.10, .0, .07], [1, .04, .26], [1, .56, .66]]];
  const BEATS = [2.6, 4.6, 6.6, 8.7], BANG = 9.2;
  // Herzschlag: doppelter Puls. w = Weg der Lichtwelle seit dem letzten Schlag, k = Staerke gerade
  const beat = c => { let k = 0, w = -9; BEATS.forEach((b, i) => { const s = c - b; if (s >= 0) { k = Math.max(k * .999, Math.exp(-s * 4) + .7 * (s > .28 ? Math.exp(-(s - .28) * 4) : 0)); if (s < 1.7) w = s; } }); return { k, w }; };
  // GLSL: Kristall als Schnitt von 18 Halbraeumen. q = (Dicke, Laenge, Zufall, Drehung)
  const GL = `precision highp float;
#define N ${N}
#define TAU 6.2831853
uniform vec4 PW[N],DL[N],SG[N];uniform float T,HK,HW,BG;uniform vec2 RES;uniform vec3 C0,C1,C2;
float hs(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 spec(float x){return clamp(vec3(1.-abs(x*4.-.9)*.9,1.-abs(x*4.-2.)*.8,1.-abs(x*4.-3.1)*.85),0.,1.)+vec3(.35,0.,.0)*smoothstep(.8,1.,x);}
vec4 PF[18];
// c,s der sechs Richtungen durch Weiterdrehen um 60 Grad, Zufall je Flaeche
void flaechen(vec4 q){vec2 d=vec2(cos(q.w),sin(q.w));for(int i=0;i<6;i++){float k=float(i),r=hs(q.z+k*1.7),r2=hs(q.z+(k+6.)*1.7),r3=hs(q.z+(k+12.)*1.7);PF[i]=vec4(d,0.,q.x*(.78+.34*r));PF[i+6]=vec4(d*.83,.558,.558*q.y-q.x*.30*r2*r2);PF[i+12]=vec4(d*.74,-.673,q.x*.10*r3);d=vec2(d.x*.5-d.y*.8660254,d.x*.8660254+d.y*.5);}}
void base(vec3 d,out vec3 u,out vec3 v){u=normalize(cross(d,abs(d.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.)));v=cross(d,u);}
bool ray(vec3 o,vec3 r,vec4 q,out float tn,out vec3 n){float a=-1e4,b=1e4;n=vec3(0.);vec2 e=vec2(cos(q.w),sin(q.w));for(int i=0;i<6;i++){float k=float(i),h;
  float eo=dot(e,o.xy),er=dot(e,r.xy),d=er,t=(q.x*(.78+.34*hs(q.z+k*1.7))-eo)/d;if(d<0.){if(t>a){a=t;n=vec3(e,0.);}}else b=min(b,t);if(a>b)return false;
  h=hs(q.z+(k+6.)*1.7);d=er*.83+.558*r.z;t=(.558*q.y-q.x*.30*h*h-eo*.83-.558*o.z)/d;if(d<0.){if(t>a){a=t;n=vec3(e*.83,.558);}}else b=min(b,t);if(a>b)return false;
  d=er*.74-.673*r.z;t=(q.x*.10*hs(q.z+(k+12.)*1.7)-eo*.74+.673*o.z)/d;if(d<0.){if(t>a){a=t;n=vec3(e*.74,-.673);}}else b=min(b,t);if(a>b)return false;
  e=vec2(e.x*.5-e.y*.8660254,e.x*.8660254+e.y*.5);}tn=a;return true;}
// Umgebung, die sich in den Flaechen spiegelt: dunkler Raum, weiche Leuchten, Regenbogen, das Herz in der Mitte
vec3 env(vec3 w,vec3 hd){vec3 c=mix(C0*.6,C1*.26,smoothstep(-.7,1.1,w.y+.35*w.x));
  c+=vec3(1.,.98,.95)*2.3*smoothstep(.80,.93,dot(w,normalize(vec3(-.55,.70,.46))));c+=mix(C2,vec3(1.),.4)*1.2*smoothstep(.10,.03,abs(dot(w,normalize(vec3(.78,-.2,.35)))-.62))*smoothstep(-.6,.4,w.y+.4);c+=C2*.9*smoothstep(.86,.97,dot(w,normalize(vec3(.75,-.45,.30))));
  float s=dot(w,normalize(vec3(.5,.62,-.60)));c+=spec(clamp((s-.12)/.62,0.,1.))*smoothstep(.10,.2,s)*smoothstep(.80,.66,s)*.62;s=dot(w,normalize(vec3(-.7,-.42,-.58)));c+=spec(clamp((.86-s)/.42,0.,1.))*smoothstep(.40,.5,s)*smoothstep(.9,.82,s)*.55;
  c+=mix(C1,C2,.45)*pow(max(0.,dot(w,hd)),5.)*(.75+1.5*HK);return c;}
// Farbe des getroffenen Kristalls. o,r = Strahl im Kristall, n = Flaeche, g = eigenes Leuchten
vec3 stein(vec3 p,vec3 r,vec3 n,vec4 q,vec3 u,vec3 v,vec3 d,vec3 hd,float gl,float mixc){
  flaechen(q);float e=9.;for(int i=0;i<18;i++){vec4 k=PF[i];if(dot(k.xyz,n)<.999)e=min(e,(k.w-dot(k.xyz,p))/sqrt(max(.02,1.-pow(dot(k.xyz,n),2.))));}
  // Rillen quer zur Achse, wie sie echter Quarz hat, und ganz leicht gewellte Flaechen
  float ri=ns(vec2(p.z/q.x*7.,q.z+floor(dot(n,vec3(3.,5.,0.))*4.)))-.5,rj=ns(p.xy/q.x*1.1+p.z/q.x*.5+q.z)-.5;vec3 gn=n;n=normalize(n+vec3(rj*.22,-rj*.18,ri*.16+rj*.2)*smoothstep(0.,q.x*.12,e));
  float co=max(0.,-dot(r,n)),fz=.045+.955*pow(1.-co,5.);vec3 R=reflect(r,n);vec3 col=env(u*R.x+v*R.y+d*R.z,hd)*fz*1.5;
  float wv=HW<-1.?0.:exp(-pow((p.z/q.y-HW*1.5)*3.4,2.));
  vec3 x=refract(r,n,.645),pp=p-gn*1e-4,ac=vec3(0.),thr=vec3(1.-fz);float len=0.,em=0.;vec3 bc=mix(C1,mix(C1.brg,C2,.5),mixc);
  for(int b=0;b<4;b++){float t=1e4;vec3 m=vec3(0.,0.,1.);for(int i=0;i<18;i++){vec4 k=PF[i];float dn=dot(k.xyz,x);if(dn>1e-3){float s=(k.w-dot(k.xyz,pp))/dn;if(s<t){t=s;m=k.xyz;}}}t=max(t,0.);
    vec3 md=pp+x*t*.5;float zz=md.z/q.y;em+=t*(exp(-zz*3.4)*(.55+1.5*HK)+1.7*(HW<-1.?0.:exp(-pow((zz-HW*1.5)*3.4,2.))));
    // Schlieren und feine Risse im Inneren
    float wi=ns(md.xy*14.+md.z*5.+q.z);em+=t*smoothstep(.66,.95,wi)*.9;
    len+=t;pp+=x*t;vec3 tr=exp(-(vec3(1.02)-bc)*len*4.2);
    vec3 a=refract(x,-m,1.50),g=refract(x,-m,1.55),c=refract(x,-m,1.615);float ok=step(.01,dot(g,g));
    if(b==3)ok=0.;vec3 ex=vec3(dot(a,a)>.01?env(u*a.x+v*a.y+d*a.z,hd).r:0.,dot(g,g)>.01?env(u*g.x+v*g.y+d*g.z,hd).g:0.,dot(c,c)>.01?env(u*c.x+v*c.y+d*c.z,hd).b:0.);
    ac+=thr*tr*ex*.92;thr*=mix(1.,.16,ok);x=reflect(x,m);pp-=m*1e-4;if(b==3)ac+=thr*tr*env(u*x.x+v*x.y+d*x.z,hd)*.7;}
  ac=mix(vec3(dot(ac,vec3(.33))),ac,1.1);em*=.7+gl;em=em/(1.+.30*em);col+=max(ac,0.)*1.05/(1.+.35*em)+mix(bc,C2,.16)*em*1.0;
  float w=q.x*.05+.006;col+=mix(C2,vec3(1.),.6)*(exp(-pow(e/w,2.))*.55+exp(-e/(w*3.))*.10)*(.55+.9*max(0.,dot(normalize(u*n.x+v*n.y+d*n.z),normalize(vec3(-.5,.75,.5)))));
  return col+mix(C1,C2,.5)*wv*.30;}
vec3 tone(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
`;
  const buf = () => ({ p: new Float32Array(N * 4), d: new Float32Array(N * 4), s: new Float32Array(N * 4) });
  const put = (b, i, x, y, z, w, dx, dy, dz, L, seed, spin, glow, mix) => { const l = Math.hypot(dx, dy, dz) || 1; b.p.set([x, y, z, w], i * 4); b.d.set([dx / l, dy / l, dz / l, Math.max(L, .001)], i * 4); b.s.set([seed, spin, glow, mix], i * 4); };
  return { CT, N, GL, PAL, BANG, rnd, beat, buf, put, TAU };
})();
const HERZ = window.MOKI_HERZ = (() => {
  "use strict";
  const { CT, N, GL, PAL, BANG, rnd, beat, buf, put, TAU } = KRISTALL, EXT = 2.36, CY = CT * 4, B = buf(), M = 25;
  // vier Formen: wilde Druse, Krone, Stern, Herz
  const laenge = (form, a, r) => {
    const s = Math.sin(a), c = Math.cos(a); if (form === 0) return .40 + .78 * r * (.55 + .45 * Math.abs(Math.sin(a * 1.5 + .7))); if (form === 1) return s > .1 ? .44 + .60 * s * (.5 + .5 * Math.cos(a * 10 - Math.PI)) + .14 * r : .26 + .22 * r;
    if (form === 2) return .28 + .82 * Math.pow(Math.abs(Math.cos((a - Math.PI / 2) * 3)), 5) + .10 * r; const g = Math.abs(((a + Math.PI / 2) % TAU + TAU) % TAU - Math.PI) / Math.PI * 180, H = [[0, .0], [14, .30], [32, .92], [54, 1.02], [78, .80], [104, .50], [138, .44], [162, .72], [180, 1.2]]; for (let i = 1; i < H.length; i++) if (g <= H[i][0]) return H[i - 1][1] + (H[i][1] - H[i - 1][1]) * (g - H[i - 1][0]) / (H[i][0] - H[i - 1][0]); return 1.1;
  };
  function bau(t) {
    const n = Math.floor(t / CT), c = t - n * CT, form = n % 4, o = n % 4 * 97 + 3, bang = c - BANG, hb = beat(c).k; let j = 0;
    const grow = (i, big) => { const s = Math.max(0, Math.min(1, (c - .05 - rnd(o + i * 3.3) * .75 - (big ? 0 : .5)) / .9)); return s >= 1 ? 1 : s <= 0 ? 0 : 1 - Math.pow(1 - s, 3) * Math.cos(s * 6.5); };
    const kr = (i, a, z0, tz, L, w, big, r0) => {
      const g = grow(i + (big ? 0 : 50), big), dx = Math.cos(a), dy = Math.sin(a), sd = o + i * 7.7 + (big ? 0 : 300), sw = 1 + hb * .035; let l = L * g * sw, ww = w * Math.min(1, g * 1.15) * (1 + hb * .05);
      if (bang <= 0 || !big) { if (bang > 0) { const f = 1 - Math.exp(-bang * 2.6), k = Math.max(0, 1 - bang / 1.45); return put(B, j++, dx * (r0 + f * .85), dy * (r0 + f * .85) - bang * bang * .10, z0 + f * .5, ww * Math.sqrt(k), dx + Math.sin(bang * 3 + i), dy + Math.cos(bang * 2.6 + i * 2), tz, l * k, sd, bang * 3 + i, 1 - f, rnd(sd)); } const cr = Math.max(0, 1 + bang / .5); return put(B, j++, dx * r0, dy * r0, z0, ww, dx, dy, tz, l, sd, rnd(sd + 1) * 2, cr * cr * 1.6, form === 3 ? rnd(sd + 5) * .08 : big && rnd(sd + 2) > .78 ? .8 : rnd(sd + 5) * .22); }
      // zerspringen: Fuss und Spitze fliegen getrennt, erst schnell, dann fast in Zeitlupe
      if (j < N) { const f = 1 - Math.exp(-bang * 3.2), k = Math.pow(Math.max(0, Math.min(1, (1.75 - bang) / .8)), .7), v = .30 + .45 * rnd(sd + 6), q = bang * (1.2 + 2 * rnd(sd + 8)), sx = rnd(sd + 9) - .5; put(B, j++, dx * (r0 + L * .5 + f * v) - dy * f * sx * .7, dy * (r0 + L * .5 + f * v) + dx * f * sx * .7 - bang * bang * .06, z0 + f * (.7 * rnd(sd + 3)), ww * .9 * k, dx * Math.cos(q) - dy * Math.sin(q), dy * Math.cos(q) + dx * Math.sin(q), tz + Math.sin(q) * .8, L * .55 * k, sd + 40, q * 2, 1.4 * (1 - f), rnd(sd + 5) * .3); }
      if (j < N && i < 14) { const f = 1 - Math.exp(-bang * 3), k = Math.pow(Math.max(0, Math.min(1, (1.6 - bang) / .8)), .7), q = -bang * (1.4 + 1.8 * rnd(sd + 18)); put(B, j++, dx * (r0 + f * .30), dy * (r0 + f * .30) - bang * bang * .10, z0 + f * .4, ww * .8 * k, dx * Math.cos(q) - dy * Math.sin(q), dy * Math.cos(q) + dx * Math.sin(q), tz - Math.sin(q) * .6, L * .42 * k, sd + 80, q, 1.2 * (1 - f), rnd(sd + 5) * .3); }
    };
    const st = bang <= 0;
    for (let i = 0; i < M; i++) { const a = (i + (form === 3 && !i ? 0 : (rnd(o + i) - .5) * .55)) / M * TAU + (form === 3 ? -Math.PI / 2 : form === 2 ? Math.PI / 2 : rnd(o)), L = laenge(form, a, rnd(o + i * 2.1)), hin = i % 2, w = rnd(o + i * 4.7); kr(i, a, hin ? -.62 : -.22 - .15 * rnd(o + i * 1.3), hin ? .02 + .15 * rnd(o + i * 5.1) : .12 + .5 * rnd(o + i * 5.1), (hin ? L * 1.06 : L * (form === 3 ? .92 : .62 + .4 * w)) + .16, (.105 + .11 * w * w) * (L > .6 ? 1.25 : 1) * (hin ? 1.15 : 1) * (form === 3 && !i ? 1.35 : 1), true, .84); }
    // kleine Kristalle am Rand, vor dem Bild
    if (st) for (let i = 0; i < N - M; i++) { const a = rnd(o + 60 + i * 3.9) * TAU; kr(i, a, .10, .55 + .5 * rnd(o + i * 6.1), .20 + .26 * rnd(o + 70 + i), .045 + .045 * rnd(o + 80 + i), false, .965); }
    while (j < N) put(B, j++, 0, 0, -99, .001, 0, 0, 1, .001, 0, 0, 0, 0);
    return { c, n, form, bang };
  }
  const FS = GL + `
void main(){
  vec2 p=(gl_FragCoord.xy/RES*2.-1.)*${EXT.toFixed(2)};float R0=length(p);if(R0>2.352){gl_FragColor=vec4(0.);return;}float an=atan(p.y,p.x);vec2 e2=p/max(R0,.01);
  vec3 rd=normalize(vec3(p*.10,-1.)),ro=vec3(p,3.)-rd*0.;ro.xy-=rd.xy/-rd.z*3.;
  float bt=1e4;vec3 bn=vec3(0.),bu,bv,bd,bo,br;vec4 bq,bs;bool ok=false;
  if(R0>.80)for(int i=0;i<N;i++){vec4 a=PW[i],d=DL[i];if(a.w<.004)continue;vec3 ap=a.xyz,e=ap+d.xyz*d.w;vec2 A=ap.xy,E=e.xy,pa=p-A,ba=E-A;float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.);if(length(pa-ba*h)>a.w*1.22+.03)continue;
    vec3 u,v;base(d.xyz,u,v);vec3 o=ro-ap,ol=vec3(dot(o,u),dot(o,v),dot(o,d.xyz)),rl=vec3(dot(rd,u),dot(rd,v),dot(rd,d.xyz));float tn;vec3 n;vec4 q=vec4(a.w,d.w,SG[i].x,SG[i].y);
    if(ray(ol,rl,q,tn,n)&&tn<bt){if(R0<1.&&(ro+rd*tn).z<.12)continue;bt=tn;bn=n;bu=u;bv=v;bd=d.xyz;bo=ol;br=rl;bq=q;bs=SG[i];ok=true;}}
  // Regenbogen-Strahlen, die aus den Kristallen fallen
  float st=pow(ns(e2*3.4+vec2(T*.13,-T*.10))*.6+ns(e2*8.+vec2(3.-T*.12,T*.15))*.4,3.);float ou=smoothstep(.98,1.1,R0)*(1.-smoothstep(1.2,2.3,R0));vec3 sp=spec(fract(an/TAU*12.+R0*.32-T*.05));
  vec3 ad=(sp*.75+C1*.35)*st*ou*(1.1+2.0*HK)+C1*exp(-abs(R0-1.02)*4.2)*(.34+.8*HK)*smoothstep(.93,1.,R0);
  if(HW>-1.){float w=1.+HW*1.35;ad+=mix(C1,C2,.4)*exp(-pow((R0-w)*7.,2.))*exp(-HW*2.6)*.42*step(1.,R0);}
  if(BG>0.){float w=1.+BG*2.6;ad+=mix(C2,vec3(1.),.4)*(exp(-pow((R0-w)*6.,2.))*exp(-BG*3.)*.8+exp(-BG*7.)*exp(-abs(R0-1.1)*2.6)*.9)*step(.97,R0);}
  // Fassung direkt am Bild
  ad+=mix(C2,vec3(1.),.4)*exp(-pow((R0-1.012)*42.,2.))*(.75+.5*HK)*(.55+.6*ns(e2*3.+T*.5));
  vec3 at=1.-exp(-ad*1.2);float al=max(at.r,max(at.g,at.b));vec3 col=at;
  if(ok){vec3 wp=ro+rd*bt,hd=normalize(vec3(-e2*.9,.25));vec3 er=normalize(vec3(p*.34+(wp.xy-p)*2.,-1.));vec3 c=stein(bo+br*bt,vec3(dot(er,bu),dot(er,bv),dot(er,bd)),bn,bq,bu,bv,bd,hd,bs.z,bs.w);float sh=mix(.34,1.,smoothstep(-.62,.12,wp.z))*mix(.62,1.,smoothstep(1.,1.3,R0+max(0.,wp.z)));c*=sh;c=tone(c*1.05);col=c+at*.25;al=1.;}
  else if(R0<1.){float ed=smoothstep(.80,1.,R0);col+=C1*ed*ed*.22*(.6+HK);al=max(al,ed*ed*.55);}
  // Funkeln an den Spitzen
  for(int i=0;i<7;i++){float f=float(i),k=fract(T*.31+hs(f+2.)),m=floor(T*.31+hs(f+2.));vec4 a=PW[i*2+1],d=DL[i*2+1];vec2 g=a.xy+d.xy*d.w*(.90-.35*hs(m+f*3.));float s=pow(max(0.,sin(k*3.1416)),8.)*step(.03,a.w);vec2 q=p-g;float b=exp(-dot(q,q)*900.)+.55*exp(-abs(q.x)*70.)*exp(-abs(q.y)*9.)+.55*exp(-abs(q.y)*70.)*exp(-abs(q.x)*9.);b*=s*step(.95,length(g));col+=vec3(1.)*b;al=max(al,min(1.,b));}
  float cut=1.-smoothstep(2.15,${(EXT - .01).toFixed(2)},R0);gl_FragColor=vec4(min(col,vec3(1.))*cut,clamp(al,0.,1.)*cut);
}`;
  return glRahmen({ cls: "kr-c", id: "f-kristall", start: 37, fs: [FS], un: ["PW", "DL", "SG", "T", "HK", "HW", "BG", "RES", "C0", "C1", "C2"], EXT, CY, max: 672, ss: 1.6, set(gl, U, t, size) {
    const z = bau(t), b = beat(z.c), P = PAL[z.form]; gl.uniform4fv(U.PW, B.p); gl.uniform4fv(U.DL, B.d); gl.uniform4fv(U.SG, B.s);
    gl.uniform1f(U.T, t % 720); gl.uniform1f(U.HK, b.k); gl.uniform1f(U.HW, z.bang > 0 ? -9 : b.w); gl.uniform1f(U.BG, z.bang); gl.uniform2f(U.RES, size, size); gl.uniform3fv(U.C0, P[0]); gl.uniform3fv(U.C1, P[1]); gl.uniform3fv(U.C2, P[2]);
  } });
})();
// Profil-Hintergrund "Kristallhoehle" (Technik: shop/glflaeche.js): jeder Herzschlag des Rahmens schickt eine Lichtwelle durch die Hoehle; zerspringt er, erlischt sie und waechst in neuer Farbe nach.
const HOEHLE = window.MOKI_HOEHLE = (() => {
  "use strict";
  const { CT, N, GL, PAL, BANG, rnd, beat, buf, put } = KRISTALL, B = buf();
  // Laengen: 1 = Hoehe der Flaeche, Ursprung unten links. W = Weg der Welle (in Hoehen)
  function bau(t, asp, x0, y0) {
    const n = Math.floor(t / CT), c = t - n * CT, form = n % 4, o = form * 61 + 500, b = beat(c), sx = Math.sin(t * .22) * .05, sy = Math.cos(t * .17) * .025;
    for (let i = 0; i < N; i++) {
      const r = k => rnd(o + i * 5.3 + k * 17.1), oben = i % 5 > 2, tief = i % 3, u = (i * .618034 + r(1) * .06) % 1, x = u * (asp + .3) - .15, z = tief === 0 ? .25 : tief === 1 ? -.35 : -.95;
      const nah = Math.min(1, Math.abs(x - x0) / .75), L = (.30 + .62 * r(2) * r(2) + (tief === 2 ? .28 : 0)) * (oben ? .74 : 1) * (.55 + .45 * nah), w = (.036 + .085 * r(3) * r(3) + .02 * r(2)) * (tief === 0 ? 1.25 : 1) * (.8 + .5 * L), lean = (r(4) - .5) * 1.15 + (x - x0) * .10;
      const px = x + sx * (z + .4) * 1.6, py = (oben ? 1.10 : -.10) + sy * (z + .4), dist = Math.hypot(px - x0, (oben ? .8 : .25) - y0), gs = Math.max(0, Math.min(1, (c - .25 - dist * .42 - r(5) * .3) / .95)), wk = c > BANG ? Math.max(0, Math.min(1, (c - BANG - .10 - dist * .34) / .55)) : 0;
      const g = (gs >= 1 ? 1 : gs <= 0 ? 0 : 1 - Math.pow(1 - gs, 3) * Math.cos(gs * 5.5)) * (1 - wk * wk), we = b.w > -1 && c < BANG ? Math.exp(-Math.pow((dist - b.w * 2.1) * 2.6, 2)) * Math.exp(-b.w * .5) : 0, bg = c > BANG ? Math.exp(-Math.pow((dist - (c - BANG) * 2.9) * 2.2, 2)) * 1.4 : 0;
      put(B, i, px, py, z, w * Math.min(1, g * 1.2), lean, oben ? -1 : 1, .25 + .35 * (r(6) - .3), L * g, o + i * 9.1, r(7) * 2, (we * 3.4 + bg * 3.8) + .25 / (.4 + dist * dist * 2.2), r(8) > .8 ? .85 : r(9) * .25);
    }
    return { c, form, b };
  }
  const FS = GL + `
uniform vec2 AV;uniform float WL;
vec2 fac(vec2 p,out float e){vec2 g=floor(p),f=p-g,id=g;float m=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=vec2(float(i),float(j)),c=q+.15+.7*vec2(h2(g+q),h2(g+q+37.));float d=length(c-f);if(d<m){m2=m;m=d;id=g+q;}else if(d<m2)m2=d;}e=m2-m;return id;}
void main(){
  vec2 p=gl_FragCoord.xy/RES.y,dv=p-AV;float r=length(dv),an=atan(dv.y,dv.x);
  vec3 rd=vec3(0.,0.,-1.),ro=vec3(p,3.);float bt=1e4;vec3 bn=vec3(0.),bu,bv,bd,bo,br;vec4 bq,bs;bool ok=false;
  for(int i=0;i<N;i++){vec4 a=PW[i],d=DL[i];if(a.w<.004)continue;vec2 A=a.xy,ba=d.xy*d.w,pa=p-A;float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.);if(length(pa-ba*h)>a.w*1.22+.01)continue;
    vec3 u,v;base(d.xyz,u,v);vec3 o=ro-a.xyz,ol=vec3(dot(o,u),dot(o,v),dot(o,d.xyz)),rl=vec3(dot(rd,u),dot(rd,v),dot(rd,d.xyz));float tn;vec3 n;vec4 q=vec4(a.w,d.w,SG[i].x,SG[i].y);if(ray(ol,rl,q,tn,n)&&tn<bt){bt=tn;bn=n;bu=u;bv=v;bd=d.xyz;bo=ol;br=rl;bq=q;bs=SG[i];ok=true;}}
  // Hoehlenwand aus geschliffenen Flaechen
  vec3 col=vec3(0.);if(!ok||bt>2.76){for(int i=0;i<2;i++){float k=i==0?9.:4.6,e;vec2 id=fac(p*k*vec2(1.,.8)+vec2(T*.0,float(i)*7.)+vec2(sin(T*.22),cos(T*.17))*(i==0?.10:.2),e);float a=h2(id+3.),b=h2(id+9.);vec3 nn=normalize(vec3(a-.5,b-.5,.55));vec3 l=normalize(vec3(-dv,.35));float d=max(0.,dot(nn,l));float lw=WL>-1.?exp(-pow((r-WL*2.1)*2.4,2.))*exp(-WL*.5):0.;
    vec3 c=mix(C0*.7,C1*.20,b)*(.5+.6*d)+C1*pow(d,3.)*(.42/(.45+r*r*.9)+.55*lw+.16*HK)+C2*pow(d,14.)*(.35/(.4+r*r)+.8*lw);c+=C2*smoothstep(.06,.0,e)*(.03+.22*lw+.05*HK);col=i==0?c*.8:mix(col,c,.55);}
  float yy=abs(p.y-.52)*2.;col*=.72+.6*yy*yy;
  // Regenbogen-Strahlen aus der Mitte
  vec2 ed=dv/max(r,.001);float st=pow(ns(ed*4.2+vec2(T*.11,-T*.09))*.6+ns(ed*11.+vec2(5.-T*.1,T*.12))*.4,2.6);col+=(spec(fract(an/TAU*11.+r*.35-T*.04))*.8+C1*.4)*st*exp(-r*.85)*(.42+.75*HK);col+=C1*exp(-r*2.1)*(.22+.5*HK);}
  if(ok){float z=3.-bt;vec3 hd=normalize(vec3(-dv,.22));vec3 er=normalize(vec3((p-vec2(RES.x/RES.y*.5,.5))*vec2(.55,.9),-1.));vec3 c=stein(bo+br*bt,vec3(dot(er,bu),dot(er,bv),dot(er,bd)),bn,bq,bu,bv,bd,hd,bs.z,bs.w);float dp=smoothstep(-1.15,.25,z);c*=mix(.20,1.,dp)*(.55+.62/(.55+r*r*.55)+.35*min(bs.z,2.));col=mix(col,c,mix(.80,1.,dp));}
  col+=mix(C1,C2,.5)*(WL>-1.?exp(-pow((r-WL*2.1)*9.,2.))*exp(-WL*1.4)*.10:0.);
  col+=C2*exp(-pow((r-BG*2.9)*8.,2.))*step(0.,BG)*exp(-BG*1.8)*.35;
  // Staub im Licht
  for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(7.+f*4.)+vec2(T*(.10+f*.05),-T*(.16+f*.04)),g=floor(q);float k=h2(g+f*13.);if(k>.90){vec2 o=fract(q)-.5-(vec2(h2(g+2.),h2(g+5.))-.5)*.6;col+=C2*exp(-dot(o,o)*(120.-f*30.))*(.5+.5*sin(T*1.3+k*80.))*(.05+.75*exp(-r*1.5));}}
  col*=1.06;col=tone(col);col+=(h2(gl_FragCoord.xy)-.5)/220.;gl_FragColor=vec4(col,1.);
}`;
  return glFlaeche("kh-c", "b-kristall", HERZ, gl => {
    const use = glProg(gl, FS, ["PW", "DL", "SG", "T", "HK", "HW", "BG", "RES", "C0", "C1", "C2", "AV", "WL"]);
    return ({ t, w, h, x, y }) => {
      const z = bau(t, w / h, x / h, y / h), P = PAL[z.form], U = use(); gl.viewport(0, 0, w, h); gl.uniform4fv(U.PW, B.p); gl.uniform4fv(U.DL, B.d); gl.uniform4fv(U.SG, B.s); gl.uniform1f(U.T, t % 720 + 9); gl.uniform1f(U.HK, z.b.k * .35); gl.uniform1f(U.HW, -9); gl.uniform1f(U.WL, z.c < BANG ? z.b.w : -9); gl.uniform1f(U.BG, z.c - BANG);
      gl.uniform2f(U.RES, w, h); gl.uniform2f(U.AV, x / h, y / h); gl.uniform3fv(U.C0, P[0]); gl.uniform3fv(U.C1, P[1]); gl.uniform3fv(U.C2, P[2]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  });
})();
