// Rahmen "Leviathan" (Technik: shop/glrahmen.js) und Profil-Hintergrund "Tiefsee" (shop/glflaeche.js). Man sieht nie das ganze Tier: nur Schuppen, Flossen, Leuchtstreifen und ein Auge.
// Ablauf (22 s): schwimmen, Lichter gehen aus, im Rahmen oeffnet sich ein Auge; danach im Hintergrund das riesige; dann taucht er ab. Das Auge folgt Maus oder Finger.
const LEVI = (() => {
  const LT = 22, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const lid = (c, a, z) => { // zoegernd auf, zweimal blinzeln, zu
    if (c < a || c > z) return 0; const bl = (t, d) => 1 - Math.exp(-Math.pow((c - t) / d, 2)); return (sm(a, a + .55, c) * .34 + sm(a + 1.0, a + 1.35, c) * .66) * bl(a + (z - a) * .52, .085) * bl(a + (z - a) * .52 + .34, .075) * (1 - sm(z - .45, z, c)); };
  const plan = t => {
    const c = t % LT, dunkel = sm(6.6, 8.2, c) * (1 - sm(19.6, 21, c)), auge = sm(6.4, 8.2, c) * (1 - sm(12.9, 14.2, c)), v = x => x < 7 ? x : x < 8.6 ? 7 + (x - 7) - (x - 7) * (x - 7) / 3.2 : 7.8;
    const weg = v(c) * .46 + sm(13, 21.6, c) * 2.9 + Math.floor(t / LT) * (7.8 * .46 + 2.9) + .05 * Math.sin(t * .8);
    return { c, dunkel, auge, weg, op1: lid(c, 8.5, 12.8), op2: lid(c, 14.0, 19.3), nah: sm(12.2, 13.8, c) * (1 - sm(19.3, 20.6, c)), stoss: c > 19.4 ? c - 19.4 : -1 };
  };
  // Blick: folgt dem Zeiger, sonst schaut es sich selbst um
  let px = 0, py = 0, pt = -1e9; const see = e => { px = e.clientX; py = e.clientY; pt = performance.now(); }; addEventListener("pointermove", see, { passive: true }); addEventListener("pointerdown", see, { passive: true });
  const blick = (z, el, fx, fy, c, a) => {
    const s = c - a, k = [[0, 0, -.1], [1.5, -.75, .05], [2.2, .7, .15], [2.75, 0, 0]]; let gx = 0, gy = 0; k.forEach(q => { if (s > q[0]) { gx = q[1]; gy = q[2]; } });
    if (el && performance.now() - pt < 3500) { const b = el.getBoundingClientRect(), dx = px - (b.left + b.width * fx), dy = py - (b.top + b.height * fy), l = Math.hypot(dx, dy), m = Math.min(1, l / 170); if (l > 1) { gx = dx / l * m; gy = -dy / l * m; } }
    z.x += (gx - z.x) * .22; z.y += (gy - z.y) * .22; return z;
  };
  const GL = `precision highp float;
uniform float T,WEG,DU,OP,PU,EY;uniform vec2 RES,GZ;
#define TAU 6.2831853
#define PI 3.14159265
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// Dachziegel-Schuppen: u.x laeuft am Koerper entlang (Umfang n Reihen). Liefert Hoehe, e = Abstand zur freien Kante, id
float scl(vec2 u,float n,out float e,out vec2 id){e=0.;id=vec2(0.);float r0=floor(u.x)+2.;for(int k=0;k<4;k++){float r=r0-float(k),o=.5*mod(r,2.),cy=floor(u.y-o)+.5+o;vec2 d=vec2((u.x-r)/1.5,(u.y-cy)/.64);float l=length(d);if(l<1.){e=1.-l;id=vec2(mod(r,n),cy);return mix(1.,.30,min(1.,e*1.15))*smoothstep(0.,.10,e)+.20*exp(-d.y*d.y*26.)*smoothstep(0.,.3,e);}}return 0.;}
// Lidspalte: x laengs, y quer; Oberlid flach und schraeg (finsterer Blick). m < 0 = offen
float lid(vec2 q,float op){q.y-=.17*q.x;float x=min(1.,abs(q.x)),k=1.-pow(x,2.3);float up=(.40*op+.012)*k-.05*(1.-op),lo=-(.42*op)*k-.05*(1.-op);return max(max(q.y-up,lo-q.y),(abs(q.x)-1.)*.6);}
float lidh(vec2 q,float op){float m=lid(q,op),l=length(q*vec2(.72,1.25));float h=.95*exp(-pow(max(m,0.)/.13,2.))+.55*exp(-l*l*1.1);h+=.30*exp(-pow((q.y-.17*q.x-.62+.30*q.x*q.x)/.13,2.))*smoothstep(1.4,.7,abs(q.x));h+=.10*sin(m*46.)*exp(-max(m,0.)*4.6)*step(0.,m);return h*step(-.02,m)+(.2)*(1.-step(-.02,m));}
vec3 auge(vec2 q,vec2 g,float pu,float op){
  float R=1.02,l=length(q);vec2 c=g*vec2(.36,.13);vec2 d=(q-c)/.47;float r=length(d),a=atan(d.y,d.x);vec3 n=normalize(vec3(q/R,sqrt(max(.06,1.-l*l/R/R))));
  float f1=ns(vec2(a/TAU*70.,r*2.2)),f2=ns(vec2(a/TAU*150.+9.,r*5.)),f3=fbm(d*3.1+4.);float fb=f1*.55+f2*.3+f3*.35;
  vec3 ir=mix(vec3(.85,1.,.22),vec3(1.,.62,.05),smoothstep(.18,.52,r+f3*.18));ir=mix(ir,vec3(.75,.12,.01),smoothstep(.55,.95,r+.12*f1));ir*=.16+1.5*pow(fb,2.1)*1.7;ir+=vec3(1.,.72,.2)*pow(max(0.,1.-abs(r-.40-.06*f1)*7.),2.)*.55;
  ir*=1.-.75*smoothstep(.80,.99,r);
  float w=mix(.055,.34,pu),sl=abs(d.x)-w*(1.-pow(min(1.,abs(d.y)/.90),2.));sl+=.007*(ns(vec2(d.y*9.,T*.6))-.5);float pp=smoothstep(.022,-.014,sl)*step(abs(d.y),.92);ir=mix(ir,vec3(.004,.004,.008),pp);ir+=vec3(1.,.55,.08)*exp(-abs(sl)*26.)*(1.-pp)*.35;
  float ve=pow(1.-abs(ns(q*vec2(5.,9.)+fbm(q*4.)*2.)*2.-1.),7.);vec3 sc=vec3(.05,.045,.03)+vec3(.35,.05,.02)*ve*.55;sc*=1.2-l*.7;
  vec3 c0=mix(ir*1.05,sc,smoothstep(.95,1.03,r));
  float up=(.40*op+.012)*(1.-pow(min(1.,abs(q.x)),2.3))+.17*q.x;c0*=.18+.82*smoothstep(-.02,.30,up-q.y);c0*=.45+.55*n.z;                                   // Schatten des Oberlids
  vec3 L=normalize(vec3(-.42,.52,.75));float s=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),L)),240.);c0+=vec3(.80,.96,1.)*s*1.5;s=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(.40,-.30,.85)))),420.);c0+=vec3(.6,.8,.9)*s*.5;c0+=vec3(.35,.7,.85)*.05*smoothstep(-.1,.7,q.y)*smoothstep(1.,.6,l);
  return c0;}
// Nasse Haut: Tarnmuster, heller Bauch, Narben, Algen, Glanz, tanzendes Licht
vec3 fell(vec2 p,float b,float w,float v,float e,vec2 id,vec3 N,float k,float ez,float lum,out float sp){
  // Licht: schwaches Blau von oben, Glanz auf nasser Haut, Gegenlicht am Rand
  vec3 V=vec3(0.,0.,1.),L=normalize(vec3(-.35,.85,.55));float df=max(0.,dot(N,L));sp=pow(max(0.,dot(N,normalize(L+V))),38.);float rm=pow(1.-max(0.,N.z),2.6);
  float bel=smoothstep(-.05,-.70,v),vr=h2(id+3.);vec2 bc=vec2(cos(b),sin(b));float mu=fbm(bc*5.+w*vec2(4.,3.)+k*3.),mf=ns(bc*22.+w*14.),al2=fbm(bc*11.+w*9.+20.);
  vec3 sk=mix(vec3(.050,.066,.058),vec3(.020,.030,.034),smoothstep(-.1,.75,v));sk=mix(sk,vec3(.115,.120,.088),smoothstep(.46,.62,mu)*(1.-bel)*.75);sk=mix(sk,vec3(.012,.017,.020),smoothstep(.60,.72,ns(bc*7.+w*6.+9.))*.8*(1.-bel));sk=mix(sk,vec3(.205,.200,.155)*(.75+.4*mf),bel*.85);sk*=.70+.60*vr;sk=mix(sk,vec3(.035,.075,.035),smoothstep(.56,.74,al2)*.5);
  float nr=fbm(bc*3.+7.)*.5,sc1=abs(w-.03-.35*(ns(vec2(b*5.,2.))-.5)-.10*sin(b*2.));float scar=smoothstep(.011,.003,sc1)*smoothstep(.60,.68,ns(bc*3.1+4.));sk=mix(sk,vec3(.36,.30,.27),scar*.8);
  float ro=.55+.45*mf,ao=mix(.30,1.,smoothstep(0.,.20,e));vec3 Hn=normalize(L+V);float sp2=pow(max(0.,dot(N,Hn)),110.);
  float up=.5+.5*N.y;vec3 amb=mix(vec3(.05,.10,.12),vec3(.42,.70,.78),up*up);
  vec3 c=sk*(amb*1.15+vec3(1.25,1.45,1.40)*df*1.5)*ao+vec3(.62,.86,.92)*(sp*.30*ro+sp2*.80*(1.-.85*ez)*(1.-.5*ro))*ao+vec3(.10,.34,.40)*rm*(.25+.75*up)*.55;
  float ca=pow(1.-abs(ns(p*3.1+vec2(T*.32,T*.21))-ns(p*3.7-vec2(T*.27,-T*.24)+5.)),12.);c+=sk*vec3(1.5,2.2,2.1)*ca*df*1.7*(1.-DU);                       // Licht der Wasseroberflaeche tanzt auf der Haut
  c*=lum;c=mix(c,vec3(.006,.045,.060)*(1.-.6*DU),k*.42);
  return c;}
// Haut an Stelle b (laengs, 0..TAU) und w (quer, in Bildradien); e = Lage zum Auge
float haut(float b,float w,vec2 q,float ey,out float e,out vec2 id){float h=scl(vec2(b/TAU*62.,w*10.5),62.,e,id);float m=lid(q,OP),z=ey*smoothstep(1.7,.75,length(q*vec2(.8,1.)));float peb=ns(vec2(b*60.,w*52.))*.5+ns(vec2(b*120.,w*100.))*.25;h=mix(h,peb*.7,z);e=mix(e,.4,z);return h*mix(.017,.030,smoothstep(.2,-.3,w))+ey*lidh(q,OP)*.075;}
vec3 tone(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
`;
  return { LT, plan, blick, GL };
})();
const LEVIATHAN = window.MOKI_LEVIATHAN = (() => {
  "use strict";
  const { LT, plan, blick, GL } = LEVI, EXT = 2.36, AE = .74, gz = { x: 0, y: 0 };
  const FS = GL + `
const float AE=${AE.toFixed(2)};
// eine Koerperschlinge. k: 0 vorn, 1 hinten. Gibt Farbe und Deckung
vec4 ring(vec2 p,float k,out float sh){
  float R0=length(p),a=atan(p.y,p.x);float s=k<.5?1.:-1.;float Rc=k<.5?1.335+.055*sin(a*2.+.9+T*.16):1.60+.15*sin(a*2.-1.3-T*.13)+.05*sin(a*3.+T*.2);
  float b=a*s-WEG*(k<.5?1.:.72)+k*2.;float br=1.+.035*sin(T*.9+a*2.);float ae=mod(a-AE-(1.-EY)*.55+PI,TAU)-PI;float ey=k<.5?EY*exp(-ae*ae*7.5):0.;float rr=(k<.5?.275+.045*sin(a*3.-T*.21+1.):.205+.03*sin(a*2.+T*.2))*br+ey*.10;Rc+=ey*.05;
  float v=(R0-Rc)/rr;sh=smoothstep(1.55,.9,abs(v));if(abs(v)>1.)return vec4(0.);
  float ph=asin(v),w=ph*rr;vec2 q=vec2(ae*Rc,w)/.40;float ez=k<.5?EY:0.;
  float e,e1,e2;vec2 id,i2;float h=haut(b,w,q,ez,e,id),x=.006;float hb=haut(b+x*s/Rc,w,q+vec2(x/.40,0.),ez,e1,i2),hw=haut(b,w+x,q+vec2(0.,x/.40),ez,e2,i2);
  vec2 er=p/R0,et=vec2(-er.y,er.x);float nz=sqrt(1.-v*v);vec3 N0=vec3(er*v,nz),B=vec3(et,0.),W=vec3(er*nz,-v);vec3 N=normalize(N0-B*clamp((hb-h)/x,-.9,.9)-W*clamp((hw-h)/x,-.9,.9));
  float lum=mix(1.,.40,DU)*(k<.5?1.:.50),sp;vec3 c=fell(p,b,w,v,e,id,N,k,ez,lum,sp);
  // Leuchtstreifen: zwei Reihen Punkte und eine Linie, ein Puls laeuft hindurch; sie erloeschen der Reihe nach
  float n=mod(b/TAU*31.,31.),ci=floor(n),an=step(DU*1.25,.12+h2(vec2(ci,k*7.+2.)))*(1.-ez*smoothstep(1.9,.9,length(q)));float pu=.40+.60*pow(.5+.5*sin(b*3.+T*2.2),3.);vec2 f=vec2(fract(n)-.5,0.);float seg=TAU*Rc/31.;
  float jt=h2(vec2(ci,k+9.));f.x+=(jt-.5)*.5;float d1=length(vec2(f.x*seg,w-.115-.03*(jt-.5)+.02*sin(b*5.))/vec2(1.7,1.)),r1=.008+.008*jt*jt;vec3 gl=vec3(.12,.72,.80);an*=step(.18,jt);
  c+=an*(gl*(exp(-d1*30.)*.50+exp(-d1*85.)*1.0)+vec3(.80,1.,1.)*smoothstep(r1,r1*.2,d1)*.9)*pu*(k<.5?1.:.45);
  // Auge
  if(ez>.01){float m=lid(q,OP);float in1=smoothstep(.012,-.012,m)*step(.02,OP);vec3 E=auge(q,GZ,PU,OP);float gi=OP*exp(-max(m,0.)*5.5);c+=vec3(1.,.42,.05)*gi*.22*ez*(.35+max(0.,dot(N,normalize(vec3(er*(-(q.y))+et*(-q.x),.6)))));c*=mix(1.,.45,ez*exp(-pow(m/.035,2.))*step(0.,m));c=mix(c,E,in1*ez);}
  c*=smoothstep(1.,.86,abs(v))*.55+.45;
  return vec4(c,smoothstep(1.,1.-.022/rr,abs(v)));}
// Rueckenflosse: Stacheln mit gespannter Haut, sitzt aussen auf der Schlinge
vec4 flosse(vec2 p,float k){
  float R0=length(p),a=atan(p.y,p.x),s=k<.5?1.:-1.,Rc=k<.5?1.335+.055*sin(a*2.+.9+T*.16):1.60+.15*sin(a*2.-1.3-T*.13)+.05*sin(a*3.+T*.2),rr=k<.5?.275+.045*sin(a*3.-T*.21+1.):.205+.03*sin(a*2.+T*.2);
  float u=R0-Rc-rr*.80;if(u<0.||u>.62)return vec4(0.);float b=a*s-WEG*(k<.5?1.:.72)+k*2.;float bb=b-u*1.05*s*s+.05*sin(T*1.7+b*3.)*u*3.;float n=bb/TAU*36.,g=floor(n),f=fract(n);float pt=smoothstep(.36,.62,ns(vec2(cos(bb),sin(bb))*2.3+k*9.));float ha=(.07+.33*pt)*(.75+.5*h2(vec2(mod(g,36.),k))),hb=(.07+.33*pt)*(.75+.5*h2(vec2(mod(g+1.,36.),k)));
  float H=mix(ha,hb,f)*(1.-.42*pow(4.*f*(1.-f),.8));float in1=smoothstep(H,H-.018,u);float sd=min(f,1.-f),sp=smoothstep(.085*(1.1-u/(H+.05)*.7),.02,sd);float lum=mix(1.,.28,DU)*(k<.5?1.:.6);
  float uh=u/(H+.02),te=ns(vec2(n*2.3,u*17.)+k*5.)*.6+ns(vec2(n*6.,u*40.))*.4;in1*=smoothstep(.02,.06,te-.30*smoothstep(.35,1.05,uh)*(1.-sp)-.03);   // Risse am Rand
  float ad=pow(1.-abs(ns(vec2(n*3.+u*6.,u*16.))*2.-1.),5.);vec3 mem=mix(vec3(.030,.040,.040),vec3(.085,.105,.090),uh)*(.6+.7*te);mem=mix(mem,vec3(.13,.055,.045),ad*.35);
  float ltf=max(0.,p.y/max(R0,.01))*.8+.35;vec3 c=mem*(.5+1.6*ltf)+vec3(.10,.30,.32)*uh*uh*ltf*.55*(1.-sp)+vec3(.20,.21,.17)*sp*(.35+.8*ltf);c+=vec3(.5,.75,.78)*pow(sp,6.)*.10*ltf;c*=lum*1.25;c*=.45+.55*smoothstep(0.,.10,u);float al=in1*mix(.80,.98,sp);return vec4(c*al,al);}
void main(){
  vec2 p=(gl_FragCoord.xy/RES*2.-1.)*${EXT.toFixed(2)};float R0=length(p);if(R0>2.352||R0<.74){gl_FragColor=vec4(0.);return;}float a=atan(p.y,p.x);vec2 e2=p/max(R0,.01);
  // dunkles Wasser rundherum
  float wt=smoothstep(.97,1.05,R0)*(1.-smoothstep(1.45,2.28,R0+.22*(ns(e2*2.+T*.15)-.5)));vec3 wa=mix(vec3(.004,.035,.06),vec3(.01,.16,.20),smoothstep(-1.4,2.,p.y))*(.6+.8*fbm(p*1.6+vec2(T*.05,-T*.08)))*mix(1.,.35,DU);float sr=pow(ns(vec2(p.x*2.2+p.y*.55+T*.07,3.)),3.)*smoothstep(-.6,2.,p.y);wa+=vec3(.08,.42,.46)*sr*.55*(1.-DU);
  vec3 col=wa*wt;float al=wt*.86;float s1,s2;
  vec4 f1=flosse(p,1.);col=col*(1.-f1.a)+f1.rgb;al=al+f1.a*(1.-al);vec4 b1=ring(p,1.,s1);float ss1;vec4 b0=ring(p,0.,s2);
  vec3 c1=b1.rgb*(1.-.65*smoothstep(.0,1.,s2));col=mix(col,c1,b1.a);al=al+b1.a*(1.-al);vec4 f0=flosse(p,0.);col*=1.-.45*s2*(1.-b0.a)*al;col=col*(1.-f0.a)+f0.rgb;al=al+f0.a*(1.-al);
  col=mix(col,b0.rgb,b0.a);al=al+b0.a*(1.-al);
  float in0=smoothstep(.985,1.,R0);float ov=b0.a*step(R0,1.);col*=max(in0,ov);al*=max(in0,ov);
  float ed=smoothstep(.80,1.,R0)*step(R0,1.)*(1.-ov);al=max(al,ed*ed*.72);col+=vec3(.02,.35,.36)*ed*ed*.20*(1.-DU);
  col+=vec3(1.,.40,.05)*OP*EY*.16*exp(-length(p-1.42*vec2(cos(AE),sin(AE)))*3.2)*max(al,.2);
  // Schwebteilchen und Blasen
  for(int i=0;i<12;i++){float f=float(i),pr=4.+h2(vec2(f,1.))*4.,k=fract(T/pr+h2(vec2(f,2.)));vec2 c=vec2((h2(vec2(f,floor(T/pr+h2(vec2(f,2.)))))-.5)*3.7+.08*sin(k*11.+f),mix(-1.9,2.1,k));float r=.016+.030*h2(vec2(f,4.)),d=length(p-c)/r;if(d<1.&&length(c)>1.05){float e=pow(d,4.)*.8+smoothstep(.35,.0,length((p-c)/r-vec2(-.35,.4)));e*=smoothstep(0.,.1,k)*smoothstep(1.,.85,k)*mix(1.,.35,DU);col=col*(1.-.2)+vec3(.45,.95,.95)*e*.7;al=max(al,min(1.,e*.8));}}
  col=tone(col*1.55);float cut=1.-smoothstep(2.05,${(EXT - .01).toFixed(2)},R0);gl_FragColor=vec4(min(col,vec3(al))*cut,al*cut);
}`;
  return glRahmen({ cls: "lv-c", id: "f-levi", start: 3, fs: [FS], un: ["T", "WEG", "DU", "OP", "PU", "EY", "RES", "GZ"], EXT, CY: LT, max: 640, ss: 1.3, set(gl, U, t, size) {
    const z = plan(t); let el = null, w = 0; for (const c of document.getElementsByClassName("lv-c")) if (c.clientWidth > w && c._on !== false) { el = c; w = c.clientWidth; }
    blick(gz, el, .5 + Math.cos(AE) * 1.42 / EXT / 2, .5 - Math.sin(AE) * 1.42 / EXT / 2, z.c, 8.5); const ca = Math.cos(AE - Math.PI / 2), sa = Math.sin(AE - Math.PI / 2);
    gl.uniform1f(U.T, t % 660); gl.uniform1f(U.WEG, z.weg); gl.uniform1f(U.DU, z.dunkel * (z.c > 13.4 ? .72 : 1)); gl.uniform1f(U.OP, z.op1); gl.uniform1f(U.EY, z.auge); gl.uniform1f(U.PU, .55 - .42 * Math.max(0, Math.min(1, (z.c - 9.6) / .5)) + .22 * Math.max(0, Math.min(1, (z.c - 11.4) / .8)));
    gl.uniform2f(U.GZ, -(gz.x * ca + gz.y * sa), -gz.x * sa + gz.y * ca); gl.uniform2f(U.RES, size, size);
  } });
})();
const TIEFSEE = window.MOKI_TIEFSEE = (() => {
  "use strict";
  const { LT, plan, GL } = LEVI;
  // Das Tier ist ein echter 3D-Koerper: ein langer Schlauch um eine feste Bahn im Raum. Er GLEITET auf der Bahn (jede Stelle folgt der vorigen), dazu eine traege Welle, die nach hinten laeuft und zum Schwanz staerker wird.
  // Einheiten: 1 = halbe Bildhoehe etwa in Entfernung 2. Hinten rechts kommt die Bahn aus der trueben Tiefe, vorn links zieht sie dicht vorbei.
  const FS = GL + `
uniform vec2 AV;uniform float NAH,STO,GLT,SPG,HELL,NIC,LGZ;
float lg(float x){return log(1.+exp(clamp(x,-30.,30.)));}
vec3 bahn(float x,out vec3 t,out float u){
  float k=1.2,m=.34,g=lg((x-.7)/k),sg=1./(1.+exp(-(x-.7)/k));u=x+(sqrt(1.+m*m)-1.)*k*g-GLT;                              // u = Stelle am Koerper, 0 = Schwanzspitze, vorn negativ
  float am=.20+.26*smoothstep(-6.,.3,u),ph=x*1.42+T*.17,z=2.20+m*k*g+am*sin(ph),y=.06+.19*sin(x*.95+.5)+.04*g+.05*sin(ph+.9);
  t=normalize(vec3(1.,.1805*cos(x*.95+.5)+.04*sg/k+.071*cos(ph+.9),m*sg+am*1.42*cos(ph)));return vec3(x,y,z);}
float dick(float u){float a=clamp(-u/8.5,0.,1.);return .53*pow(a,.66)*(1.+.05*sin(u*1.7))+.012;}
// d = Abstand; q = (seitlich, hoch), art 0 Haut, 1 Flosse
float tier(vec3 p,float grob,out vec2 q,out float u,out float r,out float art,out vec3 t){
  p.x*=SPG;float x=p.x;vec3 c=bahn(x,t,u);if(grob<.5||length(p-c)<1.6){x+=dot(p-c,t)*t.x*.9;c=bahn(x,t,u);x+=dot(p-c,t)*t.x*.9;c=bahn(x,t,u);}vec3 e=p-c;e-=t*dot(e,t);vec3 U=normalize(vec3(0.,1.,0.)-t*t.y),S=cross(t,U);q=vec2(dot(e,S),dot(e,U));
  float ro=.16*sin(x*1.42+T*.17+1.8);q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*q;r=dick(u);art=0.;if(u>.35)return 1.;
  float eg=1.-.16*smoothstep(-.2,1.,q.y/r);float d=(length(vec2(q.x/(.80*eg),q.y))-r)*.80;
  // Flossensaum: Ruecken durchgehend, am Bauch nur hinten; laeuft am Schwanz zum Ruderblatt zusammen und schwingt verzoegert nach
  float hi=smoothstep(-3.4,-.6,u)*(1.-smoothstep(-.35,.28,u)),n=u*5.2,ra=abs(fract(n)-.5)*2.;float ho=(.15+.05*sin(u*2.3)+.24*hi)*(1.-.16*(1.-ra)),hu=.26*hi*(1.-.14*(1.-ra));float o=q.y>0.?q.y-r*.86:-q.y-r*.86,H=q.y>0.?ho:hu;
  float wob=o*(.32*sin(u*2.6+T*1.1)+.12*sin(u*6.1+T*1.9));float f=max(abs(q.x-wob)-.010-.012*smoothstep(.6,1.,ra)*(1.-o/(H+.02)),max(o-H,-o-r*.3))*.62;if(f<d){d=f;art=1.;}return d;}
float strahl(vec2 a){return pow(ns(vec2(a.x*2.1+T*.045,a.y+1.)),2.2)*.75+pow(ns(vec2(a.x*5.3-T*.06,a.y+7.)),3.)*.55;}
vec3 wasser(vec3 rd){float y=rd.y;vec3 c=mix(vec3(.0015,.008,.014),vec3(.012,.070,.092),smoothstep(-.55,.62,y));c+=vec3(.030,.125,.145)*pow(smoothstep(-.15,.75,y),2.2);c*=.85+.3*fbm(rd.xy*2.2+vec2(T*.02,0.));return c;}
// Zellen mit weichen Kuppen: Perlhaut wie bei Echsen
float perl(vec2 p){vec2 g=floor(p),f=p-g;float m=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 c=o+.5+.36*(vec2(h2(g+o),h2(g+o+19.))*2.-1.)-f;float d=dot(c,c);if(d<m){m2=m;m=d;}else if(d<m2)m2=d;}float e=sqrt(m2)-sqrt(m);return smoothstep(0.,.34,e)*(.75+.25*(1.-sqrt(m)));}
// Lidspalte nah: Oberlid haengt etwas und folgt dem Blick
float spalt(vec2 q){q.y-=.10*q.x+.02*q.x*q.x;float x=min(1.,abs(q.x)),k=pow(max(0.,1.-pow(x,2.15)),.80);float up=(.42+LGZ*.09)*OP*k-.09*(1.-OP),lo=-(.36-LGZ*.05)*OP*k-.09*(1.-OP);return max(max(q.y-up,lo-q.y)*.92,(abs(q.x)-1.)*.6);}
float nahhaut(vec2 q,float m,out float pe){float l=length(q*vec2(.70,1.18));float mp=max(m,0.);
  float h=.17*exp(-pow((mp-.055)/.060,2.))+.10*exp(-pow((mp-.21)/.075,2.))+.42*exp(-l*l*.85);                                       // Lidrand, Falte, Augapfel darunter
  float br=q.y-.66+.20*q.x*q.x-.10*q.x;h+=.34*exp(-pow(br/.20,2.))*smoothstep(1.7,.5,abs(q.x))-.10*exp(-pow((br+.24)/.07,2.))*smoothstep(1.4,.6,abs(q.x));  // Brauenwulst mit Furche
  h-=.055*pow(1.-abs(ns(vec2(atan(q.y+.05,q.x)*5.,mp*2.+1.))*2.-1.),5.)*smoothstep(.02,.2,mp)*exp(-mp*1.6);                             // Knitterfalten strahlenfoermig
  float s=mix(15.,6.2,smoothstep(.02,.95,mp));vec2 w=q+.05*vec2(ns(q*3.),ns(q*3.+8.));float p1=perl(w*13.),p2=perl(w*7.+3.),t=smoothstep(.12,.62,mp+.25*(ns(q*2.3)-.5));pe=mix(p1,p2,t);h+=pe*mix(.016,.050,t)*smoothstep(-.005,.05,m);return h;}
vec3 echse(vec2 q,vec2 g,float pu,vec3 oben){
  float l=length(q),R=1.06;vec3 n=normalize(vec3(q/R,sqrt(max(.05,1.-l*l/R/R))));vec2 c=g*vec2(.34,.12);vec2 d=(q-c*(1.))/.50;float r=length(d);float co=smoothstep(1.05,.2,r);n=normalize(n+vec3(d*.30*co,0.));d*=1.-.05*co;r=length(d);float a=atan(d.y,d.x);vec2 ua=d/max(r,.001);
  // Iris: Netz aus hellen Faserbuendeln ueber dunklem Grund, viele feine Farbflecken
  float w1=fbm(ua*3.+r*1.5),f1=1.-abs(ns(vec2(a/TAU*64.+w1*3.,r*2.6))*2.-1.),f2=1.-abs(ns(vec2(a/TAU*150.+w1*5.,r*6.))*2.-1.),sp=ns(d*17.),s2=ns(d*38.+4.);float net=pow(f1,2.2)*.62+pow(f2,2.)*.38;
  vec3 ir=mix(vec3(.050,.034,.012),vec3(.40,.27,.075),net);ir=mix(ir,vec3(.55,.43,.17),smoothstep(.60,.85,net)*.55);ir=mix(ir,vec3(.17,.19,.085),smoothstep(.45,.75,fbm(d*2.6+3.))*.5);ir=mix(ir,vec3(.045,.022,.010),smoothstep(.62,.80,sp)*.65);ir*=.75+.5*s2;
  ir+=vec3(.30,.20,.05)*exp(-pow((r-.36-.05*w1)/.085,2.))*(.4+.8*net);ir*=mix(.55,1.,smoothstep(.1,.42,r));ir*=1.-.88*smoothstep(.74,.985,r);
  float wd=mix(.045,.40,pu),yy=clamp(abs(d.y)/.86,0.,1.),wv=.012*(ns(vec2(d.y*7.,2.))-.5)+.02*sin(d.y*9.)*pu;float sl=abs(d.x+wv)-wd*pow(1.-yy*yy,.75);float pp=smoothstep(.030,-.010,sl)*smoothstep(.90,.84,abs(d.y));ir*=.55+.45*smoothstep(0.,.10,sl);ir=mix(ir,vec3(.0015,.002,.003),pp);
  float ve=pow(1.-abs(ns(q*vec2(4.,8.)+fbm(q*3.)*2.4)*2.-1.),9.);vec3 sc=mix(vec3(.040,.034,.026),vec3(.075,.030,.022),ve*.6)*(.6+.6*ns(q*9.));vec3 k=mix(ir,sc,smoothstep(.95,1.04,r));
  // Licht faellt schraeg durch die Hornhaut und sammelt sich auf der Gegenseite der Iris
  float lit=.42+.75*max(0.,dot(n,normalize(vec3(-.25,.75,.6))));lit+=.75*smoothstep(-.2,.9,dot(normalize(d+1e-3),vec2(.35,-.94)))*smoothstep(.25,.75,r)*(1.-pp)*step(r,1.);k*=lit*oben*3.1;
  // Schatten und Feuchtigkeit unter den Lidern
  float m=-spalt(q);float ob=smoothstep(-.1,.25,q.y);k*=mix(.55,.10,ob)+(1.-mix(.55,.10,ob))*smoothstep(0.,mix(.10,.26,ob),m);k+=vec3(.20,.30,.32)*smoothstep(.030,.008,m)*smoothstep(-.05,-.3,q.y)*.35;
  // Spiegelung: helle Wasserflaeche oben, vom Lid und den Wellen gebrochen
  vec3 rf=reflect(vec3(0.,0.,-1.),n);float sk=smoothstep(.50,.80,rf.y+.10*(ns(vec2(rf.x*7.+T*.5,rf.y*5.-T*.4))-.5)),wi=smoothstep(.50,.16,abs(rf.x+.30+.05*sin(rf.y*20.+T)));k+=vec3(.42,.72,.78)*sk*wi*.42*smoothstep(.02,.12,m);k+=vec3(.05,.11,.12)*pow(1.-n.z,2.5)*.8;
  // Nickhaut: truebe, feucht glaenzende Haut wischt von vorn nach hinten
  float nk=smoothstep(.02,-.02,q.x+1.12-NIC*2.35+.12*q.y*q.y);k=mix(k,(vec3(.16,.17,.15)*(.6+.5*ns(q*vec2(3.,11.)))+vec3(.30,.38,.38)*pow(max(0.,rf.y),6.))*oben*1.5*(.35+.65*smoothstep(0.,.2,m)),nk*.86);return k;}
void main(){
  float asp=RES.x/RES.y;vec2 P=gl_FragCoord.xy/RES.y;vec3 col;float vis=0.;vec3 na=vec3(0.);
  if(NAH>.003){ // Er ist ganz nah: Haut und Auge, nur vom schwachen Licht der Oberflaeche beleuchtet
    float sc=.76;vec2 cE=vec2(max(asp*.60,AV.x+1.02),.585);vec2 Q=P-cE;Q*=1.+(1.-NAH)*.10;Q+=vec2((1.-NAH)*.42*(STO>0.?-1.8:1.),.010*sin(T*.55)+.006*sin(T*1.3));vec2 q=vec2(-Q.x,Q.y)/sc;float m=spalt(q),pe,p1,p2,d=.004;
    float h=nahhaut(q,m,pe),hx=nahhaut(q+vec2(d,0.),spalt(q+vec2(d,0.)),p1),hy=nahhaut(q+vec2(0.,d),spalt(q+vec2(0.,d)),p2);vec3 N=normalize(vec3(clamp((h-hx)/d,-2.2,2.2),clamp((h-hy)/d,-2.2,2.2)+q.y*.30,1.15));
    vec3 ob=vec3(.30,.44,.47)*(.75+.35*strahl(vec2(P.x*.5,3.)));vec3 L=normalize(vec3(.25,.86,.46));float df=max(0.,dot(N,L)),mu=fbm(q*1.5+4.),mf=fbm(q*5.+1.);
    vec3 sk=mix(vec3(.070,.078,.062),vec3(.026,.032,.030),smoothstep(.40,.62,mu));sk=mix(sk,vec3(.150,.140,.100),smoothstep(.52,.75,mf)*.55);sk=mix(sk,vec3(.115,.085,.066),exp(-max(m,0.)*7.)*.65);sk=mix(sk,vec3(.045,.070,.036),smoothstep(.56,.78,fbm(q*3.3+20.))*.55*smoothstep(-.3,.6,q.y));sk*=.55+.75*pe;
    float s1=abs(q.y-.40*q.x-1.02+.10*(ns(q*5.)-.5));sk=mix(sk,vec3(.20,.165,.14),smoothstep(.022,.006,s1)*smoothstep(.45,.6,ns(vec2(q.x*2.,1.))+.1)*.7);
    float ao=(.30+.70*pe)*mix(.32,1.,smoothstep(0.,.10,abs(m)));ao*=.55+.45*smoothstep(-1.,.5,q.y);vec3 c=sk*(ob*(1.9*df+.42+.35*N.y))*2.3*ao;c+=vec3(.20,.30,.32)*pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),22.)*.20*ao;
    float ca=pow(1.-abs(ns(q*2.1+vec2(T*.21,T*.13))-ns(q*2.6-vec2(T*.18,-T*.16)+5.)),10.);c*=.82+.95*ca*max(0.,N.y+.1);
    if(OP>.012){vec3 E=echse(q,GZ,PU,ob);c=mix(c,E,smoothstep(.009,-.009,m));}
    c*=1.-.62*smoothstep(.55,1.75,abs(Q.x)+.25*max(0.,-Q.y));vec3 tr=vec3(.004,.020,.028);c=mix(c,tr,.10+.75*(1.-NAH));na=c;vis=smoothstep(0.,1.,clamp(NAH*1.45-.25,0.,1.));}
  col=vec3(0.);
  if(vis<.995){
    vec3 rd=normalize(vec3((P-vec2(asp*.5,.5))*1.0,.92)),ro=vec3(.05*sin(T*.21),.03*sin(T*.27),0.);vec3 bg=wasser(rd);float t=.75,dm=0.;vec2 q;float u,r,art;vec3 tg;bool hit=false;
    float dt=h2(gl_FragCoord.xy+fract(T)*7.);
    // das Tier bleibt zwischen y -1,1 und 1,9: darueber und darunter muss nicht gesucht werden
    float te=rd.y>.001?min(13.,(1.9-ro.y)/rd.y):rd.y<-.001?min(13.,(-1.1-ro.y)/rd.y):13.;
    for(int i=0;i<58;i++){float d=tier(ro+rd*t,1.,q,u,r,art,tg);if(d<.0022*t){hit=true;break;}t+=d*.82;if(t>te)break;}
    vec3 c=bg;float tz=hit?t:13.;
    if(hit){vec3 p=ro+rd*t;vec2 e=vec2(.0035*t,0.),qq;float uu,rr,aa;vec3 tt;float d0=tier(p,0.,qq,uu,rr,aa,tt);vec3 N=normalize(vec3(tier(p+e.xyy,0.,qq,uu,rr,aa,tt),tier(p+e.yxy,0.,qq,uu,rr,aa,tt),tier(p+e.yyx,0.,qq,uu,rr,aa,tt))-d0+1e-6);
      float fein=exp(-max(t-1.6,0.)*.34);vec3 sun=normalize(vec3(-.10,1.,-.16));float st=.55+1.2*strahl(vec2(p.x*.55+p.z*.35,2.));
      if(art<.5){float an=atan(q.x,q.y),w=an*r;vec3 U=normalize(vec3(0.,1.,0.)-tg*tg.y),S=cross(tg,U);vec3 W=normalize(cross(N,tg));float f,f1,f2;vec2 id,i2;float hs=8.5,hh=scl(vec2(-u*hs,w*hs*.92),997.,f,id),x=.004,ha=scl(vec2(-(u+x)*hs,w*hs*.92),997.,f1,i2),hb=scl(vec2(-u*hs,(w+x)*hs*.92),997.,f2,i2);N=normalize(N-tg*clamp((ha-hh)/x*.030,-.6,.6)*fein-W*clamp((hb-hh)/x*.030,-.6,.6)*fein*sign(dot(W,S*q.y-U*q.x)+1e-4));
        float v=q.y/r,bel=smoothstep(.05,-.62,v+.10*(ns(vec2(u*2.,3.))-.5));float mu=fbm(vec2(u*1.5,w*1.9)+3.),mf=fbm(vec2(u*4.6,w*5.)+9.);vec3 sk=mix(vec3(.105,.115,.098),vec3(.034,.044,.044),smoothstep(.36,.60,mu));sk=mix(sk,vec3(.19,.185,.14),smoothstep(.54,.72,mf)*.55*(1.-bel));sk=mix(sk,vec3(.34,.35,.30)*(.8+.3*mf),bel*.80);sk=mix(sk,vec3(.055,.085,.045),smoothstep(.55,.75,fbm(vec2(u*2.8,w*3.)+31.))*.55*smoothstep(-.1,.7,v));
        float nr=abs(w-.05-.30*(ns(vec2(u*1.3,5.))-.5));sk=mix(sk,vec3(.30,.27,.23),smoothstep(.014,.003,nr)*smoothstep(.60,.68,ns(vec2(u*.9,8.)))*.7);sk*=mix(1.,(.42+.58*smoothstep(0.,.22,f))*(.78+.44*h2(id+3.)),fein);
        float ll=exp(-pow((v-.10)/.035,2.));sk*=1.-.35*ll;                                                                                 // Seitenlinie
        float df=max(0.,dot(N,sun)),wrap=pow(.5+.5*N.y,1.7);c=sk*(vec3(1.10,1.60,1.65)*df*st*1.75+vec3(.17,.36,.42)*wrap+vec3(.020,.050,.060));c+=vec3(.10,.20,.22)*pow(max(0.,dot(N,normalize(sun-rd))),14.)*.10*st;
        float ca=pow(1.-abs(ns(p.xz*2.3+vec2(T*.22,T*.15))-ns(p.xz*2.9-vec2(T*.19,-T*.17)+5.)),11.);c+=sk*vec3(1.1,1.7,1.7)*ca*max(0.,N.y)*1.3*fein;c*=1.-.45*smoothstep(.80,.98,abs(v))*step(0.,v);
        float n=-u*2.6,ci=floor(n),jt=h2(vec2(ci,4.)),d1=length(vec2((fract(n)-.5)/2.6,w-(.10*r+.03*(jt-.5))-.12)),an1=step(DU*1.25,.12+h2(vec2(ci,2.)))*step(.25,jt)*step(u,-.8);c+=an1*vec3(.10,.55,.62)*(exp(-d1*42.)*.45+exp(-d1*150.)*.9)*(.45+.55*sin(T*.8+u*1.4)*sin(T*.8+u*1.4));}
      else{float o=abs(q.y)-r*.86,n=u*5.2,ra=smoothstep(.70,.98,abs(fract(n)-.5)*2.),fl=ns(vec2(u*9.,o*14.)),ad=pow(1.-abs(ns(vec2(u*7.+o*5.,o*12.))*2.-1.),6.);vec3 sk=mix(vec3(.070,.085,.075),vec3(.115,.130,.105),fl);sk=mix(sk,vec3(.17,.17,.14),ra*.6);sk=mix(sk,vec3(.10,.055,.045),ad*.35);float dl=pow(abs(dot(N,sun)),.6)*.45+.55;c=sk*(vec3(.75,1.25,1.30)*dl*st*(.55+.9*smoothstep(0.,.3,o)*(1.-ra))+vec3(.08,.18,.21));c*=.45+.55*smoothstep(0.,.12,o);}
      float fg=1.-exp(-pow(t*.200,1.9));c=mix(c,bg*1.02,fg);c*=mix(vec3(1.),vec3(.45,.86,.94),1.-exp(-t*.22));}
    // Lichtstrahlen im truben Wasser, vor und hinter dem Tier
    float ls=0.;for(int i=0;i<5;i++){float zz=1.1+(float(i)+dt)*1.7;if(zz<tz){vec3 p=ro+rd*zz;ls+=strahl(vec2(p.x*.55+p.z*.35-p.y*.12,2.))*smoothstep(-1.2,2.2,p.y)*exp(-zz*.16);}}c+=vec3(.030,.125,.145)*ls*.34;
    c*=HELL;
    // Schwebstoffe in echter Tiefe: treiben, werden vom Tier mitgerissen
    for(int i=0;i<4;i++){float f=float(i),zz=.7+f*.75;if(zz>tz)continue;vec2 g=rd.xy/rd.z*zz*(3.4)+vec2(T*(.035+.02*f)+f*5.+GLT*.03,-T*.03);vec2 cc=floor(g);float k=h2(cc+f*17.);if(k>.62){vec2 o=fract(g)-.5-(vec2(h2(cc+2.),h2(cc+5.))-.5)*.65;float s=mix(70.,900.,smoothstep(0.,2.,f))*(.5+k);c+=vec3(.16,.27,.27)*exp(-dot(o,o)*s)*mix(.05,.35,f/3.)*(.25+HELL*.75);}}
    col=c;}
  col=mix(col,na,vis);
  if(STO>0.)for(int i=0;i<12;i++){float f=float(i),k=clamp(STO*(.42+.4*h2(vec2(f,1.)))-.30*h2(vec2(f,8.)),0.,1.);vec2 c=vec2(asp*(.2+.8*h2(vec2(f,2.)))+.03*sin(k*17.+f)*k,-.05+1.2*pow(k,1.15));float r=.006+.017*h2(vec2(f,3.))*h2(vec2(f,6.)),d=length((P-c)*vec2(1.,1.+.25*sin(k*30.+f)))/r;if(d<1.&&k>.001)col=col*.9+vec3(.30,.55,.58)*(pow(d,5.)*.55+smoothstep(.35,0.,length((P-c)/r-vec2(-.3,.45))))*.55*(1.-k*.6);}
  float rA=length(P-AV);col*=.60+.40*smoothstep(.05,.55,rA);
  col=tone(col*2.15);float gr=h2(gl_FragCoord.xy+fract(T)*31.)-.5;col+=gr*.018*(.4+col);gl_FragColor=vec4(col,1.);
}`;
  // Blick in Spruengen wie bei echten Augen: kurz fixieren, dann in einem Ruck weiter; dazu winziges Zittern
  let px = 0, py = 0, pt = -1e9; const see = e => { px = e.clientX; py = e.clientY; pt = performance.now(); }; addEventListener("pointermove", see, { passive: true }); addEventListener("pointerdown", see, { passive: true });
  const A = { x: 0, y: 0, zx: 0, zy: 0, n: 0, l: 0 }, k01 = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function blick(t, c, el, ex, ey) {
    if (Math.abs(t - A.l) > .5) A.n = 0; const dt = Math.min(.1, Math.max(0, t - A.l)); A.l = t;
    if (t >= A.n) { let gx = 0, gy = 0, w = .9; if (el && performance.now() - pt < 3500) { const b = el.getBoundingClientRect(), dx = px - (b.left + b.width * ex), dy = py - (b.top + b.height * ey), l = Math.hypot(dx, dy), m = Math.min(1, l / 170); if (l > 1) { gx = dx / l * m; gy = -dy / l * m; } w = .13; } else { const s = c - 14.6; if (s > 1.3 && s < 2.2) { gx = -.8; gy = -.1; } else if (s >= 2.2 && s < 3) { gx = .55; gy = .25; } w = .2; } if (Math.hypot(gx - A.zx, gy - A.zy) > .10) { A.zx = gx; A.zy = gy; } A.n = t + w; }
    const f = 1 - Math.exp(-dt * 26); A.x += (A.zx - A.x) * f; A.y += (A.zy - A.y) * f; const j = .006; return [A.x + j * Math.sin(t * 31) * Math.sin(t * 7.3), A.y + j * Math.sin(t * 27 + 1) * Math.sin(t * 5.1)];
  }
  const lider = c => { // schwer und langsam auf, einmal voll blinzeln, langsam zu
    const auf = .30 * k01(14, 15, c) + .70 * k01(15.35, 16.15, c), bl = c < 17.25 ? 1 : c < 17.36 ? 1 - k01(17.25, 17.36, c) : k01(17.40, 17.78, c); return auf * bl * (1 - k01(18.75, 19.35, c)) * (1 + .012 * Math.sin(c * 2.1)); };
  return glFlaeche("ts-c", "b-levi", LEVIATHAN, gl => {
    const use = glProg(gl, FS, ["T", "WEG", "DU", "OP", "PU", "EY", "RES", "GZ", "AV", "NAH", "STO", "GLT", "SPG", "HELL", "NIC", "LGZ"]);
    return ({ t, w, h, x, y }) => {
      const z = plan(t), c = z.c, U = use(); let el = null; for (const e of document.getElementsByClassName("ts-c")) if (!el || e.clientWidth > el.clientWidth) el = e; const asp = w / h, ex = Math.max(asp * .60, x / h + 1.02) / asp, g = blick(t, c, el, ex, .415), zur = c > 7.6 && c < 14;
      // nah vorbei (0 bis 7 s), im Dunkeln als Schatten in Gegenrichtung zurueck
      const glt = zur ? 10.5 - (c - 7.6) * 1.2 : 7.6 - (c > 19 ? c - 22 : c) * 1.42, hell = zur ? .06 + .15 * k01(7.6, 9.6, c) : c > 19 ? .06 + .94 * k01(19.9, 22, c) : 1 - .94 * k01(5.9, 7.5, c);
      gl.viewport(0, 0, w, h); gl.uniform1f(U.T, t % 660); gl.uniform1f(U.DU, z.dunkel); gl.uniform1f(U.OP, lider(c)); gl.uniform1f(U.PU, .80 - .62 * k01(15.5, 16.3, c) + .10 * k01(16.6, 17.2, c) + .28 * k01(17.4, 17.6, c) * (1 - k01(17.7, 18.3, c)) + .012 * Math.sin(t * 2.7)); gl.uniform1f(U.NAH, z.nah); gl.uniform1f(U.STO, z.stoss);
      gl.uniform1f(U.GLT, glt); gl.uniform1f(U.SPG, zur ? -1 : 1); gl.uniform1f(U.HELL, hell); gl.uniform1f(U.NIC, k01(16.45, 16.60, c) * (1 - k01(16.66, 16.92, c))); gl.uniform1f(U.LGZ, g[1]); gl.uniform2f(U.RES, w, h); gl.uniform2f(U.AV, x / h, y / h); gl.uniform2f(U.GZ, -g[0], g[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  });
})();
