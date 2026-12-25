// Profil-Hintergrund "Weltenbruch": die Luft um das Profilbild ist zersprungen wie Glas. In den Splittern laeuft dieselbe Welt wie im Rahmen shop/portal.js, nach derselben Uhr;
// wechselt das Portal, laeuft die Druckwelle nach aussen und die Splitter klappen der Reihe nach auf die naechste Welt um. Technik: shop/glflaeche.js
const BRUCH = window.MOKI_BRUCH = (() => {
  "use strict";
  // 1. Schritt: die Welt als breites Panorama in ein Zwischenbild
  const PAN = w => WELTEN.HEAD + w + `
uniform vec2 VP;
void main(){vec2 q=(gl_FragCoord.xy-VP)/RES.y*1.12;vec3 c=world(q)*1.12;gl_FragColor=vec4(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),1.);}`;
  // 2. Schritt: Splitter
  const FS = `precision highp float;
uniform sampler2D NEU, ALT; uniform float T, C9, A; uniform vec2 C, RES; uniform vec3 CA, CB, CO;
#define TAU 6.2831853
#define N 15.
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
// Keime liegen auf Ringen um das Profilbild (innen klein, aussen gross), wie bei einem Einschlag in Glas; die Kanten dazwischen sind gerade
vec2 seed(vec2 g){float k=mod(g.y,N);vec2 j=vec2(h2(vec2(g.x+3.,k)),h2(vec2(g.x+11.,k+31.)))-.5;float r=exp((g.x+.5+j.x*.75)/2.15)-.25,a=(g.y+.5+j.y*.8+.5*mod(g.x,2.))/N*TAU;return vec2(cos(a),sin(a))*r;}
vec2 cell(vec2 p){float gx=floor(log(length(p)+.25)*2.15);return vec2(gx,floor(atan(p.y,p.x)/TAU*N-.5*mod(gx,2.)));}
void near(vec2 p,out vec2 id,out vec2 s){vec2 g=cell(p);float m=1e9;for(int j=-1;j<=1;j++)for(int i=-2;i<=2;i++){vec2 q=g+vec2(float(j),float(i)),c=seed(q);float d=dot(p-c,p-c);if(d<m){m=d;id=q;s=c;}}}
float edge(vec2 p,vec2 id,vec2 s,out vec2 en){float m=9.;en=vec2(0.,1.);for(int j=-1;j<=1;j++)for(int i=-2;i<=2;i++){if(i==0&&j==0)continue;vec2 q=id+vec2(float(j),float(i)),c=seed(q),d=c-s;float l=length(d);if(l<.001)continue;float e=dot((s+c)*.5-p,d/l);if(e<m){m=e;en=d/l;}}return m;}
// Die meisten Felder sind noch einmal schraeg durchgebrochen, das macht die Splitter spitz. x,y = Richtung, z = Lage des Bruchs, w = 0: heil
vec4 bruch(vec2 id,vec2 s){vec2 g=vec2(id.x,mod(id.y,N));float u=h2(g+17.),v=h2(g+29.),a=atan(s.y,s.x)+(u<.5?.35+u*1.3:-.35-(u-.5)*1.3)+1.5708*step(.72,v);return vec4(-sin(a),cos(a),(h2(g+41.)-.5)*.12*(length(s)+.25),step(.16,v));}
vec3 pic(vec2 uv,float neu,vec2 ab){uv=clamp(uv,.004,.996);vec2 b=clamp(uv+ab,.004,.996),c=clamp(uv-ab,.004,.996);return neu>.5?vec3(texture2D(NEU,b).r,texture2D(NEU,uv).g,texture2D(NEU,c).b):vec3(texture2D(ALT,b).r,texture2D(ALT,uv).g,texture2D(ALT,c).b);}
void main(){
  vec2 p=(gl_FragCoord.xy-C)/A;float r=length(p),px=1./A;
  float wr=.6+C9*6.4,wv=exp(-pow((r-wr)*1.1,2.))*step(C9,2.6);
  p-=p/max(r,.01)*wv*.10;
  vec2 id,s;near(p,id,s);vec4 br=bruch(id,s);float sd=br.w>.5?(dot(p-s,br.xy)>br.z?1.:-1.):0.;vec2 s0=s;float sr=length(s),k=h2(vec2(id.x,mod(id.y,N))+5.+sd*2.3);s+=br.xy*(br.z*abs(sd)+sd*.13*(sr+.25));
  // Umklappen: beginnt, wenn die Welle den Splitter erreicht
  float f=clamp((C9-(sr-.6)/6.4-.03*k)/.62,0.,1.);f=f*f*(3.-2.*f);float an=f*3.14159265,co=cos(an),neu=step(.5,f);
  float aa=k*TAU;vec2 ax=normalize(mix(normalize(s+1e-4),vec2(cos(aa),sin(aa)),.35)),ay=vec2(-ax.y,ax.x);
  vec2 l=p-s;float lx=dot(l,ax),ly=dot(l,ay);float ps=1.+.22*sin(an)*lx/(.6+.3*sr);lx/=max(abs(co),.03);ly*=ps;
  float push=.05*sin(an)+.045*wv;vec2 lp=s+(ax*lx+ay*ly)*(1.+push*2.);
  // jeder Splitter schwebt ein wenig fuer sich
  vec2 tilt=vec2(sin(T*.55+k*40.),cos(T*.47+k*70.))*(.55+.45*k);lp-=(tilt*.022)*(.6+.10*sr);
  vec2 en;float e,same;if((f>0.&&f<1.)||wv>.0005){vec2 id2,s2;near(lp,id2,s2);same=step(length(s2-s0),.001);e=edge(lp,id2,s2,en);}else{e=edge(lp,id,s0,en);same=step(0.,e);e=abs(e);}if(sd!=0.){float q=(dot(lp-s0,br.xy)-br.z)*sd;if(q<e){e=q;en=-br.xy*sd;}}
  float gap=mix(.050,.018,smoothstep(1.,7.,sr))*(.45+1.1*k)*(.6+.09*sr)+.03*wv;float d=e-gap;
  float in1=same*smoothstep(-px*.8,px*.8,d);
  // Leere zwischen den Splittern: Energie des Portals leuchtet durch die Risse
  vec2 uv=gl_FragCoord.xy/RES;float en1=ns(p*2.2+T*.6)*.6+ns(p*6.-T*1.1)*.4;float heat=(.20+1.5*exp(-max(r-1.,0.)*.55)+2.2*wv)*(.35+1.1*en1*en1);
  vec3 ec=mix(CO,CA,step(r,wr));vec3 vo=vec3(.010,.008,.026)+ec*heat*.62+CB*pow(heat*.42,3.)*.35;
  float run=pow(ns(vec2(r*1.6-T*2.4,atan(p.y,p.x)*4.)),4.);vo+=CB*run*1.5*exp(-max(0.,e*9.))*exp(-r*.12);
  // Glas
  vec2 n=tilt*.5+ax*sin(an)*.9*(neu*2.-1.);float bw=.065+.012*sr,bv=1.-smoothstep(0.,bw,d);n+=en*bv*1.1;
  vec2 as=vec2(RES.y/RES.x,1.);vec2 off=(-n*.055-(lp-p)*.0+tilt*.03)*as+(h2(id+2.)-.5)*.10*as;vec2 su=(C+lp*A)/RES;su=mix(uv,su,.75)+off;
  vec3 g=pic(su,neu,n*as*(.0045+.012*bv));g=mix(g,g*g*(3.-2.*g),.35)*1.12;
  vec3 L=normalize(vec3(-.45,.75,.62)),nn=normalize(vec3(n*.62,1.));float sp=pow(max(0.,dot(nn,normalize(L+vec3(0.,0.,1.)))),70.);
  g*=.80+.34*dot(nn.xy,L.xy)+.16*k;
  float sw=fract(dot(lp,vec2(.13,.075))-T*.055+dot(n,vec2(.25,.2)));float band=smoothstep(.0,.05,sw)*smoothstep(.13,.07,sw)+.5*smoothstep(.16,.17,sw)*smoothstep(.195,.185,sw);g+=vec3(.75,.88,1.)*band*.13;
  g+=vec3(1.)*sp*.35*sin(an);
  float lit=dot(en,normalize(vec2(-.5,.86)));g+=mix(vec3(.9,.97,1.),CB,.4)*bv*bv*(max(lit,0.)*.85+.06);g*=1.-bv*max(-lit,0.)*.62;
  g+=ec*exp(-max(d,0.)*(16.-6.*wv))*(.10+.55*exp(-max(r-1.,0.)*.6)+1.1*wv);       // Licht aus dem Riss faellt auf die Kante
  g+=CB*exp(-pow((d-.012)/(.010+px),2.))*(.30+.6*wv);
  g*=mix(1.,.55,smoothstep(.0,1.,sin(an)));g+=vec3(.9,.97,1.)*pow(max(0.,sin(an*2.)),8.)*.20;
  vec3 col=mix(vo,g,in1);
  // Schatten der Splitter in der Leere und Dunkel unter dem Profilbild
  col*=smoothstep(.55,1.35,r)*.75+.25;col+=ec*exp(-max(r-1.1,0.)*2.2)*.22;
  col+=(h2(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(min(col,vec3(1.)),1.);
}`;
  const CA = [[1, .42, .06], [.05, .72, 1], [1, .12, .72], [1, .68, .18]], CB = [[1, .83, .42], [.66, 1, .98], [.7, .95, 1], [1, .97, .82]];
  return glFlaeche("br-c", "b-portal", PORTAL, gl => {
    const pan = WELTEN.W.map(w => glProg(gl, PAN(w), ["T", "O", "F", "CL", "RES", "VP"])), glas = glProg(gl, FS, ["NEU", "ALT", "T", "C9", "A", "C", "RES", "CA", "CB", "CO"]);
    const tex = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, a[0], a[1])); return { t, f, w: 0, h: 0 }; });
    const welt = (z, i, t, w, h) => {
      gl.bindTexture(gl.TEXTURE_2D, z.t); if (z.w !== w || z.h !== h) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); z.w = w; z.h = h; gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.t, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, w, h); const U = pan[i](); gl.uniform1f(U.T, t); gl.uniform2f(U.RES, w, h); gl.uniform2f(U.VP, w * .60, h * .50); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return ({ t, w, h, x, y, a }) => {
      const n = Math.floor(t / WELTEN.WT), c = t - n * WELTEN.WT, i = n % 4, v = (n + 3) % 4, T = t % 720 + 3, k = Math.min(1, 620 / w), pw = Math.round(w * k), ph = Math.round(h * k), wend = c < 2.5;
      gl.activeTexture(gl.TEXTURE0); if (wend) welt(tex[1], v, T, pw, ph); welt(tex[0], i, T, pw, ph); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const U = glas();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wend ? tex[1].t : tex[0].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0].t); gl.uniform1i(U.NEU, 0); gl.uniform1i(U.ALT, 1);
      gl.uniform1f(U.T, T); gl.uniform1f(U.C9, c); gl.uniform1f(U.A, a); gl.uniform2f(U.C, x, y); gl.uniform2f(U.RES, w, h); gl.uniform3fv(U.CA, CA[i]); gl.uniform3fv(U.CB, CB[i]); gl.uniform3fv(U.CO, CA[v]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }, [13, 22, 31, 4]);
})();
