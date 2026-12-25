// Rahmen "Portal" (Technik: shop/glrahmen.js): ein Riss in der Luft hinter dem Profilbild. Dahinter fliegt eine Kamera durch vier 3D-Welten, alle 9 s eine andere.
// Laengen: 1 = Rand des Profilbilds. Jede Welt ist ein eigenes Programm (WORLD 0 Lava, 1 Riff, 2 Stadt, 3 Himmelsinseln).
let WELTEN;   // die Welten benutzt auch der Hintergrund shop/bruch.js
const PORTAL = window.MOKI_PORTAL = (() => {
  "use strict";
  const EXT = 2.36, WT = 9, CY = WT * 4;
  const HEAD = `precision highp float;
uniform float T, O, F, CL; uniform vec2 RES;uniform vec4 SP[54];uniform vec2 SQ[54];
#define TAU 6.2831853
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float box(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
`;
  const W0 = `
const vec3 CA=vec3(1.,.42,.06),CB=vec3(1.,.83,.42);
float ter(vec2 p){float x=p.x-sin(p.y*.35)*.55,w=max(abs(x)-.75,0.);float r=ns(p*vec2(1.3,.9))*.6+ns(p*2.7)*.28+ns(p*6.)*.09;return pow(w,1.25)*1.9*(.45+r)+r*.55-.42;}
vec3 world(vec2 q){
  vec3 ro=vec3(sin(T*.45*.35*1.4)*.5,1.,T*1.4);ro.x=sin(ro.z*.35)*.55;vec3 rd=normalize(vec3(q.x+cos(ro.z*.35)*.12,q.y-.02,1.05));float t=.2,h=0.;vec3 p=ro;bool hit=false;
  for(int i=0;i<58;i++){p=ro+rd*t;h=p.y-max(ter(p.xz),0.);if(h<.004*t){hit=true;break;}t+=h*.48+.004;if(t>16.)break;}
  float sm=fbm(rd.xy*2.6+vec2(T*.06,-T*.12)),sm2=fbm(rd.xy*5.+sm*2.-T*.1);vec3 sky=mix(vec3(.05,.004,.014),vec3(1.2,.26,.03),pow(sm,2.4)*1.9*smoothstep(1.5,-.1,rd.y+sm2*.4));sky+=vec3(1.,.55,.2)*exp(-length(rd.xy-vec2(0.,.02))*3.)*.8;
  vec3 c=sky;
  if(hit){float g=ter(p.xz);if(g<.012){vec2 u=p.xz*vec2(1.5,1.)+vec2(0.,T*.35);float n=fbm(u*1.5+fbm(u*1.1+T*.1)*1.4),cr=1.-abs(ns(u*2.6+n*2.2)*2.-1.);float k=smoothstep(.35,1.,cr*.7+n*.55);c=mix(vec3(.42,.03,.01),mix(vec3(1.5,.32,.02),vec3(2.4,1.5,.5),smoothstep(.45,1.,k)),smoothstep(.05,.6,k));}
    else{float e=.02*t;vec3 n=normalize(vec3(ter(p.xz-vec2(e,0.))-ter(p.xz+vec2(e,0.)),2.*e,ter(p.xz-vec2(0.,e))-ter(p.xz+vec2(0.,e))));float up=exp(-g*2.4);c=vec3(.05,.022,.035)*(.4+ns(p.xz*9.))+vec3(1.,.24,.03)*up*up*(.3+.7*max(0.,1.-n.y))*1.3+vec3(.7,.2,.08)*pow(1.-max(0.,dot(n,-rd)),3.)*.42;float v=smoothstep(.86,.99,1.-abs(ns(vec2(p.x*3.,p.z*3.)+p.y*2.+3.)*2.-1.))*smoothstep(1.6,.2,g);c+=vec3(1.7,.5,.06)*v;}
    c=mix(c,vec3(.78,.16,.03),1.-exp(-t*t*.0045));}
  return c;}
vec4 front(vec2 p,float R0){ // zaehe Lava laeuft unten ueber den Rand
  float d=9.,on=smoothstep(.72,1.,O);if(on<.01||p.y>-.9)return vec4(0.);
  for(int i=0;i<7;i++){float f=float(i),x=-1.02+f*.335+.09*sin(f*7.),y0=-sqrt(max(0.,2.66-x*x)),per=3.+h1(f)*2.6,k=fract(T/per+h1(f+9.)),L=(.06+.40*pow(h1(f+3.),1.7))*(.75+.25*sin(T*.8+f*2.))*on;vec2 q=p-vec2(x+.03*sin(p.y*5.+f*3.),y0);float u=clamp(-q.y/max(L,.02),0.,1.),w=mix(.06,.026,smoothstep(0.,.8,u))+.020*smoothstep(.7,1.,u);w*=.65+.7*h1(f+5.);
    float s=length(vec2(q.x,q.y-clamp(q.y,-L,.05)))-w;float dy=L+k*k*1.05;vec2 e=vec2(q.x,q.y+dy);e.y*=e.y>0.?.45:1.;float dr=length(e)-.034*on*smoothstep(1.,.7,k)*smoothstep(0.,.15,k)*(.6+.7*h1(f+5.));d=smin(d,smin(s,dr,.085),.09);}
  float a=smoothstep(.010,-.010,d)*smoothstep(1.56,1.66,R0);float n=ns(p*vec2(9.,4.)+vec2(0.,T*1.4));vec3 c=mix(vec3(1.7,.46,.04),vec3(2.6,1.5,.4),smoothstep(.0,-.04,d)*(.35+.75*n));float gl=exp(-max(d,0.)*16.)*.4*on*smoothstep(1.5,1.7,R0);return vec4(c*a+vec3(1.,.32,.04)*gl*(1.-a),max(a,gl*.5));}
`;
  const W1 = `
const vec3 CA=vec3(.05,.72,1.),CB=vec3(.66,1.,.98);
float gz(vec2 p){return ns(p*.6)*.55+ns(p*1.7)*.12+.018*sin(p.x*22.+ns(p*3.)*7.)-.1+pow(max(abs(p.x)-1.3,0.),1.4)*.42;}
vec2 mp(vec3 p){vec2 r=vec2((p.y-gz(p.xz))*.75,0.);
  vec2 c=floor(p.xz/1.25),q=mod(p.xz,1.25)-.625;float h=h2(c);if(h>.28&&abs(p.x)>.75){q+=(vec2(h2(c+3.),h2(c+7.))-.5)*.5;float g=gz(p.xz-q),y=p.y-g;q.x+=.06*sin(y*3.+T*1.2+h*9.)*y;float d;if(h<.62){float H=.35+h*1.1;vec2 k=q;float s=1.;d=length(vec2(length(k)-.0,y-clamp(y,0.,H)))-.075;k=abs(k)-.02;d=smin(d,length(vec2(length(k-vec2(.13+.1*clamp(y-.25,0.,.5),.05)),y-clamp(y,.22,H*.95)))-.05,.07);d=smin(d,length(vec2(length(k-vec2(.04,.17)),y-clamp(y,.12,H*.7)))-.045,.07);}else{float R=.2+.22*(h-.6);d=length(vec3(q.x,y-R*.55,q.y))-R-.02*sin(atan(q.y,q.x)*9.+y*22.);}d*=.72;if(d<r.x)r=vec2(d,1.+h);}
  // Fische
  vec3 f=p-vec3(0.,1.45,T*.5);f.x+=T*.55;vec3 fc=floor(f/vec3(1.5,.62,1.7));f=mod(f,vec3(1.5,.62,1.7))-vec3(.75,.31,.85);float fh=h2(fc.xy+fc.z*7.);if(fh>.45&&p.y>.75){f.y+=(fh-.7)*.3;f.z+=.035*sin(f.x*9.+T*9.+fh*40.);float b=length(f*vec3(1.,2.1,3.6))-.17,tl=max(abs(f.y)-(f.x-.13)*.85,max(.13-f.x,max(f.x-.27,abs(f.z)-.012)));b=min(b*.36,tl*.6);if(b<r.x)r=vec2(b,3.+fh);}
  return r;}
vec3 world(vec2 q){
  vec3 ro=vec3(sin(T*.3)*.25,1.18+.08*sin(T*.7),T*.75),rd=normalize(vec3(q.x,q.y+.02,1.));float t=.15;vec2 m=vec2(0.);bool hit=false;for(int i=0;i<64;i++){m=mp(ro+rd*t);if(m.x<.003*t){hit=true;break;}t+=m.x*.85;if(t>11.)break;}
  vec3 deep=mix(vec3(.0,.07,.30),vec3(.0,.42,.78),smoothstep(-.6,.75,rd.y));float ry=0.;for(int i=0;i<2;i++){float f=float(i);vec2 v=rd.xy-vec2(.25-.5*f,1.6);float an=atan(v.x,-v.y);ry+=pow(ns(vec2(an*9.+f*7.,T*.35+f)),2.4)*smoothstep(-1.,1.,rd.y);}deep+=vec3(.35,.95,1.)*ry*.5;deep+=vec3(.7,1.,1.)*pow(smoothstep(.3,1.05,rd.y),2.)*(.55+.6*ns(rd.xz*9.+T));
  if(!hit)return deep;vec3 p=ro+rd*t;vec2 e=vec2(.012,0.);vec3 n=normalize(vec3(mp(p+e.xyy).x-m.x,mp(p+e.yxy).x-m.x,mp(p+e.yyx).x-m.x)+1e-5);
  vec3 a=vec3(.42,.66,.62);if(m.y>3.){a=mix(vec3(1.9,.5,.04),vec3(1.8,1.3,.2),step(.7,fract(m.y)));a*=.75+.45*step(.0,sin(p.x*60.));}else if(m.y>1.){float h=fract(m.y);a=h<.4?vec3(1.5,.16,.34):h<.62?vec3(1.4,.55,.06):h<.8?vec3(.72,.2,1.3):vec3(1.4,.3,.85);a*=.75+.5*ns(p.xy*14.);}
  vec2 u=p.xz*2.1+p.y;float ca=pow(1.-abs(ns(u+T*.5)-ns(u*1.3-T*.43+4.)),9.);float l=.34+.75*max(0.,n.y*.8+n.x*.2-n.z*.2);vec3 c=a*l*vec3(.50,.90,1.12)+a*ca*vec3(.75,1.,.95)*max(0.,n.y)*.95+vec3(.1,.55,.7)*pow(1.-max(0.,dot(n,-rd)),3.)*.5;return mix(c,deep,1.-exp(-t*t*.045));}
vec4 front(vec2 p,float R0){ // Luftblasen steigen heraus
  vec4 o=vec4(0.);for(int i=0;i<15;i++){float f=float(i),per=3.2+h1(f)*3.,k=fract(T/per+h1(f+4.)),s=.03+.075*h1(f+2.)*h1(f+8.)*1.6;float a=(h1(f+6.+floor(T/per+h1(f+4.))*3.)-.5)*2.;vec2 c=vec2(a*1.75+.07*sin(k*14.+f),mix(-1.75,2.1,k));float d=length(p-c);s*=smoothstep(0.,.12,k)*smoothstep(1.,.93,k)*O;if(d<s&&s>.004){vec2 n=(p-c)/s;float r=length(n);float e=pow(r,5.);float g=smoothstep(.32,.0,length(n-vec2(-.4,.45)))+.45*smoothstep(.3,.0,length(n-vec2(.38,-.45)));float al=(.10+.62*e+g)*smoothstep(1.,.9,r);o=vec4(vec3(.55,.95,1.)*(.12+.8*e)*smoothstep(1.,.9,r)+g,min(1.,al));}}return o;}
`;
  const W2 = `
const vec3 CA=vec3(1.,.12,.72),CB=vec3(.7,.95,1.);
float hh(vec2 c){return 1.1+5.2*pow(h2(c),1.6)+.5*step(.8,h2(c+5.));}
float mp(vec3 p){vec3 q=p;float sx=sign(q.x);q.x=abs(q.x)-1.05;vec2 cs=vec2(1.25,1.45);vec2 c=floor(q.xz/cs);c.x=max(c.x,0.);vec2 l=q.xz-(c+.5)*cs;float H=hh(c+vec2(sx*31.,0.));float d=box(vec3(l.x,q.y-H*.5,l.y),vec3(.52,H*.5,.60));d=min(d,box(vec3(l.x,q.y-H*.5-.2,l.y),vec3(.3,H*.5+.22,.34)));float gap=max(.09,min(cs.y*.5-abs(l.y)+.08,q.x<0.?9.:cs.x*.5-abs(l.x)+.08));return min(min(d,gap+max(0.,q.y-6.5)*.3),p.y);}
vec3 world(vec2 q){
  float z=T*2.3;vec3 ro=vec3(sin(T*.4)*.3,1.75+.15*sin(T*.33),z),rd=normalize(vec3(q.x,q.y+.06,.92));float ro2=.06*sin(T*.4);rd.xy=mat2(cos(ro2),-sin(ro2),sin(ro2),cos(ro2))*rd.xy;float t=.1,d=0.;bool hit=false;for(int i=0;i<76;i++){vec3 pp=ro+rd*t;if(pp.y>7.6&&rd.y>0.)break;d=mp(pp);if(d<.002*t){hit=true;break;}t+=d;if(t>26.)break;}
  vec3 sky=mix(vec3(.62,.08,.55),vec3(.035,.02,.16),smoothstep(-.05,.95,rd.y));sky+=vec3(1.,.45,.55)*exp(-length(rd.xy-vec2(0.,.12))*3.6)*.9;vec3 c=sky;vec3 p=ro+rd*t;
  if(hit){vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(mp(p+e.xyy)-d,mp(p+e.yxy)-d,mp(p+e.yyx)-d)+1e-6);float id=h2(floor(vec2(p.x>0.?(p.x-1.05)/1.25:(-p.x-1.05)/1.25+40.,p.z/1.45)));vec3 nc=id<.34?vec3(1.,.1,.62):id<.67?vec3(.05,.85,1.):vec3(.62,.25,1.);
    if(p.y<.02){float ln=smoothstep(.03,.0,abs(abs(p.x)-.98))+smoothstep(.02,.0,abs(p.x))*step(.5,fract(p.z*1.1));vec3 rf=mix(vec3(1.,.1,.6),vec3(.05,.8,1.),ns(vec2(p.z*.8,sign(p.x)*3.)));c=vec3(.018,.012,.05)+rf*.55*pow(ns(vec2(p.x*7.,p.z*1.1)),2.)*smoothstep(.1,1.,abs(p.x))+vec3(.3,.95,1.)*ln*1.2;}
    else{vec2 u=abs(n.x)>.5?p.zy:p.xy;if(abs(n.y)>.5)u=vec2(0.);vec2 g=u*vec2(8.,6.5),f=fract(g),w=floor(g);float on=step(.52,h2(w+floor(id*90.)));float wi=smoothstep(.12,.2,f.x)*smoothstep(.88,.8,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.85,.75,f.y);vec3 wc=mix(vec3(1.,.72,.36),nc,step(.45,h2(w+9.)));c=vec3(.03,.022,.085)+nc*.05*exp(-p.y*.7);c+=wc*wi*on*1.15*exp(-t*.06)*(1.-abs(n.y));
      // Leuchtstreifen und Schilder
      float st=smoothstep(.045,.0,abs(fract(p.y*.55+id)-.5))*step(.55,id);c+=nc*st*2.*(1.-abs(n.y));if(abs(n.x)>.5){vec2 s=vec2(fract(p.z/1.45)-.5,p.y-1.25-id*1.6);float sg=smoothstep(.03,.0,abs(max(abs(s.x)-.16,abs(s.y)-.42)));float bl=step(.18,fract(sin(floor(T*3.+id*30.))*91.));c+=nc.zxy*(sg*2.2+step(max(abs(s.x)-.14,abs(s.y)-.4),0.)*(.5+.7*step(.5,h2(floor(vec2(s.x*14.,s.y*11.))+id*70.))))*step(id,.62)*bl;}}
    c=mix(c,vec3(.5,.07,.46),1.-exp(-t*t*.0065));}
  // Verkehr in der Luft: Lichtstreifen auf vier Spuren
  for(int i=0;i<4;i++){float f=float(i);vec2 l=vec2((mod(f,2.)*2.-1.)*(.42+.18*f),1.05+f*.52);float dr=mod(f,2.)*2.-1.;vec2 k=(l-ro.xy);float s=dot(k,rd.xy)/max(1e-4,dot(rd.xy,rd.xy));if(s>0.&&s<t){vec2 e=ro.xy+rd.xy*s-l;float zz=ro.z+rd.z*s;float tr=pow(fract((zz+dr*T*5.)*.13+f*.3)*(dr>0.?1.:1.),dr>0.?9.:9.);c+=mix(vec3(1.,.12,.2),vec3(.75,.95,1.),step(0.,dr))*exp(-length(e)*34.)*tr*4.5;}}
  return c;}
vec4 front(vec2 p,float R0){ // zwei Gleiter schiessen heraus und umrunden das Bild
  vec4 o=vec4(0.);for(int i=0;i<2;i++){float f=float(i),A=.42-.95*f;vec2 q=mat2(cos(A),-sin(A),sin(A),cos(A))*p;q.y*=3.1;float r=length(q),a=atan(q.y,q.x),hd=T*(1.9+.5*f)*(1.-2.*f)+f*2.;float la=mod((hd-a)*(1.-2.*f),TAU);float R=1.92;float w=.02+.035*(1.+q.y/2.);float ln=exp(-pow((r-R)/(w*(1.+.8*abs(q.y))*1.35),2.))*exp(-la*1.15);float hdg=exp(-pow(length(vec2((r-R)*.8,min(la,TAU-la)*2.2))*11.,2.))*1.7;float vis=q.y<.0?1.:step(1.,R0);vec3 c=f<.5?vec3(.15,.9,1.):vec3(1.,.15,.62);float b=(ln+hdg)*vis*O;o+=vec4(c*b*1.35+vec3(1.)*(hdg*.8+ln*ln*.35)*vis*O,min(1.,b));}return o;}
`;
  const W3 = `
const vec3 CA=vec3(1.,.68,.18),CB=vec3(1.,.97,.82);
vec2 isl(vec3 p,float h){float r=.52+.38*h;vec2 q=p.xz;float a=atan(q.y,q.x);float rr=r*(1.+.12*sin(a*3.+h*20.)+.06*sin(a*7.+h*50.));float l=length(q);float top=p.y-.05*ns(q*4.+h*9.)*2.;float cn=l-rr*(1.-smoothstep(0.,1.35*r,-p.y)*.93)+.10*(ns(vec2(a*3.,p.y*5.)+h*30.)-.4);float d=max(top,cn*.62);vec2 o=vec2(d,p.y>-.07?1.:2.);
  for(int i=0;i<3;i++){float f=float(i);vec2 c=vec2(cos(h*30.+f*2.2),sin(h*30.+f*2.2))*r*.5;float H=.22+.12*fract(h*17.+f*.37);float tr=length(vec2(length(q-c),p.y-clamp(p.y,0.,H)))-.022,cr=length(vec3(q-c,p.y-H-.08).xzy)-.13-.05*fract(h*9.+f*.6)+.02*sin(p.x*30.)*sin(p.y*34.);if(tr<o.x)o=vec2(tr,2.);if(cr*.8<o.x)o=vec2(cr*.8,3.+fract(h*7.+f*.3));}
  vec2 wf=q-vec2(0.,-rr*.93);float w=box(vec3(wf.x,p.y+.75,wf.y),vec3(.075,.75,.012));if(w<o.x)o=vec2(w,5.);return o;}
vec2 mp(vec3 p){vec3 s=vec3(3.1,2.35,3.3);vec3 c=floor(p/s);float ox=h2(c.yz+1.);vec3 q=mod(p,s)-s*.5;float h=h2(c.xy*1.7+c.z*5.3);q.y+=(h2(c.xz+c.y)-.5)*.6;if(abs(c.x*s.x+s.x*.5)<1.2)return vec2(.9,0.);vec2 r=isl(q,h);float g=min(s.x*.5-abs(q.x),s.z*.5-abs(q.z))+.25;r.x=min(r.x,g);return r;}
vec3 sk(vec3 rd){vec3 c=mix(vec3(.30,.66,1.),vec3(.03,.24,.86),smoothstep(-.25,.75,rd.y));c=mix(c,vec3(1.,.80,.56),exp(-abs(rd.y+.02)*6.)*.7);vec3 s=normalize(vec3(.42,.42,.8));float d=max(0.,dot(rd,s));c+=vec3(1.,.8,.45)*(pow(d,9.)*.45+pow(d,220.)*2.5);float n=fbm(rd.xy/(.45+abs(rd.y))*1.35+vec2(T*.05,T*.1)),k=smoothstep(.50,.78,n);c=mix(c,mix(vec3(.78,.82,.95),vec3(1.08,1.02,.95),smoothstep(.4,.9,n)),k*.85);return c;}
vec3 world(vec2 q){
  vec3 ro=vec3(sin(T*.25)*.35-1.55+1.55,1.2+.12*sin(T*.5),T*1.05),rd=normalize(vec3(q.x,q.y,1.));float t=.2;vec2 m=vec2(0.);bool hit=false;for(int i=0;i<72;i++){m=mp(ro+rd*t);if(m.x<.003*t){hit=true;break;}t+=m.x*.8;if(t>17.)break;}
  vec3 bg=sk(rd);vec3 c=bg;if(hit){vec3 p=ro+rd*t;vec2 e=vec2(.01,0.);vec3 n=normalize(vec3(mp(p+e.xyy).x-m.x,mp(p+e.yxy).x-m.x,mp(p+e.yyx).x-m.x)+1e-5);vec3 a=vec3(.36,.72,.20)*(.75+.5*ns(p.xz*9.));if(m.y>4.5)a=mix(vec3(.55,.85,1.),vec3(1.2),smoothstep(.4,.8,ns(vec2(p.x*34.,p.y*5.+T*7.))));else if(m.y>2.5)a=mix(vec3(.16,.52,.18),vec3(1.05,.50,.62),step(.62,fract(m.y)));else if(m.y>1.5)a=mix(vec3(.52,.36,.27),vec3(.76,.60,.46),ns(vec2(p.x*3.+p.z*3.,p.y*13.)));
    vec3 L=normalize(vec3(.42,.72,-.35));float df=max(0.,dot(n,L));c=a*(vec3(.40,.50,.72)*(.55+.45*n.y)+vec3(1.25,1.02,.74)*df)+vec3(1.,.75,.45)*pow(1.-max(0.,dot(n,-rd)),3.)*.28;c=mix(c,bg,1.-exp(-t*t*.0055));}
  return c;}
vec4 front(vec2 p,float R0){ // Wolken quellen unten ueber den Rand
  float y=p.y+1.42+.10*sin(p.x*2.+T*.4);float n=fbm(vec2(p.x*1.7-T*.16,p.y*2.3+T*.05)),n2=fbm(vec2(p.x*3.6+T*.12,p.y*4.-T*.08)+n);float d=smoothstep(.30,.62,n*.62+n2*.5-abs(y)*1.05)*smoothstep(2.15,1.55,length(p*vec2(1.,.93)))*O;vec3 c=mix(vec3(.72,.80,.98),vec3(1.12,1.02,.92),smoothstep(.35,.8,n2+.35*y+.15));return vec4(c*d*.94,d*.94);}
`;
  const MAIN = `
float rim(float a){return mix(1.0,1.64+.035*sin(a*2.+T*.6)+.026*sin(a*3.-T*.83+1.)+.016*sin(a*5.+T*1.3)+.03*(ns(vec2(cos(a),sin(a))*3.+T*.5)-.5),O);}
vec3 tone(vec3 c){c*=1.02;return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
  vec2 p=(gl_FragCoord.xy/RES*2.-1.)*${EXT.toFixed(2)};float R0=length(p);if(R0>2.352){gl_FragColor=vec4(0.);return;}float a=atan(p.y,p.x),Rp=rim(a),d=R0-Rp;
  vec3 col=vec3(0.);float al=0.;
  if(d<.03&&R0>.975&&O>.02){ // Blick in die Welt; am Rand biegt sich das Bild wie in dickem Glas
    float b=smoothstep(-.36,0.,d);vec2 q=p*(1.-.24*b*b)*.60;q+=.05*vec2(sin(T*.5),cos(T*.37));col=world(q);col=mix(col,col*.35+CA*.25,b*b*.45);
    float sh=smoothstep(.98,1.20,R0+.05*p.y);col*=.30+.70*sh;                       // Schatten des Profilbilds
    col+=CB*F*.9;col=tone(col);al=smoothstep(.022,-.012,d);col*=al;}
  // gluehender Rand aus mehreren Faeden
  float g=0.;vec3 rc=vec3(0.);vec2 ua=vec2(cos(a),sin(a));if(R0>.93&&abs(d)<.95)for(int i=0;i<5;i++){float f=float(i),sp=1.6+f*.55;vec2 ur=mat2(cos(T*sp*.5),-sin(T*sp*.5),sin(T*sp*.5),cos(T*sp*.5))*ua;   // jeder Faden dreht sich anders schnell und ist mal hell, mal weg
    float nn=ns(ur*(2.2+f*1.3)+f*9.),am=pow(smoothstep(.22,.85,ns(ur*(1.9+f*.8)+f*17.+T*.4)),1.6);float rr=Rp+(nn-.5)*(.05+.045*f)+.006*f;float e=abs(R0-rr),wd=mix(.018,.0065,f/4.)*(.55+.9*am);rc+=(CB*1.7*exp(-e*e/(wd*wd))+CA*.85*exp(-e/(wd*3.2)))*(.12+1.35*am);g+=exp(-e*8.)*(.05+.17*am);}
  // ausgefranste Zungen nach aussen
  if(d>0.){float an=ns(vec2(ua*5.+T*.9))*.6+ns(vec2(ua*13.-T*1.7))*.4;float tg=smoothstep(.0,.05,d)*exp(-max(d,0.)*max(11.,26.-30.*an*an*an))*smoothstep(.45,.8,an);rc+=CA*tg*1.1;}
  float vis=mix(1.,smoothstep(.93,1.0,R0),1.);vec3 ad=(rc+CA*g*(1.+F*2.))*vis;
  // Funken fliegen tangential vom Rand weg, werden langsamer und fallen
  if(R0>Rp-.12&&R0>.96){for(int i=0;i<54;i++){vec4 S=SP[i];vec2 B=S.xy,ba=S.zw-B,pa=p-S.zw;ba=-ba;float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.);vec2 z=pa-ba*h;float qq=dot(z,z);if(qq>.16)continue;float q=sqrt(qq);vec2 W=SQ[i];ad+=mix(CB,CA,.35+.65*h)*(exp(-qq*W.x)*(1.15-h)*2.+exp(-q*15.)*.05)*W.y;}}
  // Druckwelle beim Aufreissen
  float w=1.+CL*3.2;float sw=exp(-pow((R0-w)*7.,2.))*exp(-CL*3.2)*step(.97,R0);ad+=mix(CA,CB,.5)*sw*.9;
  // Licht der Welt auf der Kante des Profilbilds
  float ed=smoothstep(.80,1.,R0)*step(R0,1.);ad+=CA*ed*ed*.42*(.6+.5*sin(a-1.))*(.35+.65*O);
  float dk=ed*.5;al=al+dk*(1.-al);
  vec3 at=1.-exp(-ad*1.25);float am=max(at.r,max(at.g,at.b));col=col*(1.-am*.55)+at;al=max(al,am);
  vec4 fr=front(p,R0);vec3 fc=tone(fr.rgb);col=mix(col,fc/max(fr.a,.001),0.)*(1.-fr.a)+fc;al=al+fr.a*(1.-al);
  float cut=1.-smoothstep(2.12,${(EXT - .01).toFixed(2)},R0);gl_FragColor=vec4(min(col,vec3(1.))*cut,clamp(al,0.,1.)*cut);
}`;
  WELTEN = { HEAD, W: [W0, W1, W2, W3], WT };
  // Funken: Kopf und Ende je Funke (dieselben Formeln wie der Rand im Zeichner)
  const SP = new Float32Array(216), SQ = new Float32Array(108), fr = x => x - Math.floor(x), h1 = n => fr(Math.sin(n * 12.9898) * 43758.5453), h2 = (x, y) => { x = fr(x * 123.34); y = fr(y * 456.21); const k = x * (x + 45.32) + y * (y + 45.32); return fr((x + k) * (y + k)); };
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
  const rim = (a, T, O) => 1 + (1.64 + .035 * Math.sin(a * 2 + T * .6) + .026 * Math.sin(a * 3 - T * .83 + 1) + .016 * Math.sin(a * 5 + T * 1.3) + .03 * (ns(Math.cos(a) * 3 + T * .5, Math.sin(a) * 3 + T * .5) - .5) - 1) * O;
  function funken(T, O, F) {
    for (let i = 0; i < 54; i++) {
      const per = .7 + .8 * h1(i + 1), k0 = T / per + h1(i + 3), n = Math.floor(k0), k = k0 - n, s = i * 3.7 + n * 17.3, a0 = h1(s) * Math.PI * 2, v = .9 + 1.35 * h1(s + 1), ou = .05 + .42 * h1(s + 2), x = Math.cos(a0), y = Math.sin(a0), kk = Math.max(0, k - .17), r0 = rim(a0, T, O);
      [k, kk].forEach((q, m) => { const u = 1 - (1 - q) * (1 - q), r = r0 + ou * u, w = v * .62 * u, o = i * 4 + (m ? 0 : 2); SP[o] = x * r - y * w; SP[o + 1] = y * r + x * w - .28 * q * q; }); const w = .011 + .010 * h1(s + 5); SQ[i * 2] = 1 / (w * w); SQ[i * 2 + 1] = (1 - k) * (1 - k) * (1 + 1.6 * F);
    }
  }
  return glRahmen({ cls: "po-c", id: "f-portal", start: 13, fs: [W0, W1, W2, W3].map(w => HEAD + w + MAIN), un: ["T", "O", "F", "CL", "RES", "SP", "SQ"], EXT, CY, max: 448, pick: t => Math.floor(t / WT) % 4, set(gl, U, t, size) {
    const c = t % WT, u = Math.min(1, c / .95), o = c > WT - .6 ? Math.pow(Math.max(0, (WT - c) / .6), 1.6) : u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 5.2);
    const F = Math.exp(-c * 3.4) + Math.max(0, 1 - (WT - c) / .5) * .7, T = t % 720 + 3; funken(T, o, F); gl.uniform4fv(U.SP, SP); gl.uniform2fv(U.SQ, SQ); gl.uniform1f(U.T, T); gl.uniform1f(U.O, o); gl.uniform1f(U.F, F); gl.uniform1f(U.CL, c); gl.uniform2f(U.RES, size, size);
  } });
})();
