// Look de cómic impreso: tinta, puntos de trama, sombras violetas y color fuera de registro.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;
export const U = { dentro: { value: 0 }, lamC: { value: new THREE.Color(1, .74, .47) },
  sol: { value: new THREE.Vector3(.5, .7, .4).normalize() }, luz: { value: new THREE.Color(1, 1, 1) }, som: { value: new THREE.Color(.5, .4, .8) }, bru: { value: new THREE.Color(1, .8, .6) },
  noche: { value: 0 }, t: { value: 0 }, ojo: { value: new THREE.Vector3() }, trama: { value: 5 }, bd: { value: 900 }, shM: { value: new THREE.Matrix4() }, shT: { value: null }, shOn: { value: 1 }, rot: { value: null }, faro: { value: new THREE.Vector4(0, 0, 0, 1) }, faroD: { value: new THREE.Vector2(0, 1) }, mojado: { value: 0 }, pint: { value: 1 }, cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, solC: { value: new THREE.Vector3(3, 2.8, 2.4) }, ambA: { value: new THREE.Vector3(.4, .5, .8) }, ambB: { value: new THREE.Vector3(.3, .28, .24) }, hzC: { value: new THREE.Vector3(.8, .88, 1) }, zeC: { value: new THREE.Vector3(.12, .3, .7) }, expo: { value: 1 }, lam: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }
};
// dos estilos: pintura (No Coasting) y realista. Cada material se compila para el que esté puesto
export const EST = { real: false };
const DEF = () => EST.real ? { REAL: 1 } : {};
export function ponReal(v, esc, post) {
  EST.real = !!v; const f = q => { for (const k of [q].flat()) if (k?.isShaderMaterial && k.userData.est) { k.defines = DEF(); k.needsUpdate = true; } };
  esc.traverse(o => o.material && f(o.material)); for (const s of [post.esc, post.ke, post.be]) s.traverse(o => o.material && f(o.material)); U.rot.value?.dispose(); U.rot.value = rotulos();
}
const mat = o => { const q = new THREE.ShaderMaterial({ ...o, defines: DEF() }); q.userData.est = 1; return q; };
// rótulos de negocios inventados
const ROT = ['TACOS', 'TORTAS', 'TLAPALERÍA', 'ABARROTES', 'PANADERÍA', 'FONDA', 'FARMACIA', 'PAPELERÍA', 'JUGOS', 'ESTÉTICA', 'POZOLE', 'TAMALES', 'TORTILLERÍA', 'CAFÉ', 'BICIS', 'CARNITAS'];
export function rotulos() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'), bg = ['#e4007c', '#ffb000', '#0f8f89', '#fff3d6', '#d8321f', '#2c4fb0', '#fff3d6', '#ffb000'], fg = ['#fff7e8', '#17102b', '#fff7e8', '#e4007c', '#ffd23f', '#fff7e8', '#1d6fb8', '#d8321f'];
  ROT.forEach((r, i) => { x.fillStyle = bg[i % 8]; x.fillRect(0, i * 64, 512, 64); x.fillStyle = fg[i % 8]; x.font = EST.real ? `700 ${[50, 46, 52][i % 3]}px ${['"Barlow Condensed", Arial Narrow', 'Georgia, serif', 'Arial, Helvetica'][i % 3]}, sans-serif` : '52px Bangers, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r, 256, i * 64 + 35, 480); if (!EST.real) { x.strokeStyle = '#17102b'; x.lineWidth = 6; x.strokeRect(2, i * 64 + 2, 508, 60); } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const COM = `
uniform vec3 sol,luz,som,bru,ojo; uniform float noche,t,trama,bd,shOn,mojado; uniform highp sampler2D shT; uniform sampler2D rot; uniform vec4 faro; uniform vec2 faroD; uniform vec3 cA,cB; uniform vec4 lam[6]; uniform float pint;
float gR=.92,gF=0.; // rugosidad y reflejo del material en curso
float h1(float n){return fract(sin(n*12.9898)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float punto(float a,float s,float v){if(pint>.5)return clamp(v,0.,1.);float c=cos(a),n=sin(a);vec2 g=fract(mat2(c,n,-n,c)*gl_FragCoord.xy/s)-.5;float r=sqrt(clamp(v,0.,1.))*.74,l=length(g),w=1.1/s;return 1.-smoothstep(r-w,r+w,l);}
float raya(float a,float s,float v){if(pint>.5)return 0.;float g=abs(fract((gl_FragCoord.x*cos(a)+gl_FragCoord.y*sin(a))/s)-.5);float w=1./s;return 1.-smoothstep(v*.5-w,v*.5+w,g);}
float sombra(vec4 s){vec3 p=s.xyz/s.w*.5+.5;if(shOn<.5||p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;float d=0.,b=.0012;vec2 e=vec2(1./1536.);
 d+=step(p.z-b,texture2D(shT,p.xy).r);d+=step(p.z-b,texture2D(shT,p.xy+vec2(e.x,0.)).r);d+=step(p.z-b,texture2D(shT,p.xy+vec2(0.,e.y)).r);d+=step(p.z-b,texture2D(shT,p.xy+e).r);
 float f=smoothstep(.5,.4,max(abs(p.x-.5),abs(p.y-.5)));return mix(1.,d*.25,f);}
// relieve: inclina la normal según una altura generada por código
vec3 relieve(vec3 N,vec3 P,float h,float k){vec3 dx=dFdx(P),dy=dFdy(P),a=cross(dy,N),e=cross(N,dx);float d=dot(dx,a);return normalize(abs(d)*N-sign(d)*(dFdx(h)*a+dFdy(h)*e)*k+N*1e-7);}
// entorno que se refleja: cielo, sol y, de noche, luces de la ciudad en el horizonte
vec3 entorno(vec3 d){float e=clamp(d.y*1.5,0.,1.);vec3 c=e<.35?mix(bru,cA,e/.35):mix(cA,cB,(e-.35)/.65);if(d.y<.05)c=mix(c,som*.7,smoothstep(.05,-.25,d.y));float a=atan(d.x,d.z);float ed=.10+.16*h1(floor(a*9.));vec2 q=vec2(a*46.,d.y*52.);float li=step(.55,h2(floor(q)))*step(.25,fract(q.x))*step(.3,fract(q.y));float sk=step(d.y,ed)*step(-.02,d.y);c=mix(c,mix(som*.9,mix(vec3(.10,.08,.24),vec3(1.,.80,.38),li),noche),sk*.85);c=mix(c,vec3(1.,.97,.8),smoothstep(.985,.995,dot(d,sol))*(1.-noche*.5));return c;}
// seis ondas Gerstner
vec3 olas(vec2 p,out float h){vec3 n=vec3(0.,1.,0.);h=0.;for(int i=0;i<6;i++){float f=float(i),a=.7+f*1.93,L=9./pow(1.52,f),k=6.2832/L,A=.0098*L;vec2 D=vec2(cos(a),sin(a));float w=k*dot(D,p)-t*sqrt(9.8*k)*.55;float q=sin(w);h+=A*q*4.;n.xz-=D*k*A*cos(w);n.y-=k*A*q*.5;}return normalize(n);}
#ifdef REAL
uniform vec3 solC,ambA,ambB,hzC,zeC; uniform float expo,dentro; uniform vec3 lamC; float gV=0.,gT=0.,gM=0.;
vec3 L3(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}
vec3 S3(vec3 c){return pow(max(c,0.),vec3(.4545));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
#define SN(k,x) smoothstep((k)-.17,(k)+.17,x)
vec3 cieloL(vec3 d){float y=max(d.y,0.);vec3 c=mix(zeC,hzC,exp(-y*3.6));float s=max(dot(d,sol),0.);return c+solC*(.045*pow(s,6.)+.22*pow(s,60.))*(1.-noche);}
float sombraR(vec4 s,vec3 N){vec3 p=s.xyz/s.w*.5+.5;if(shOn<.5||p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;float b=.0007+.0022*(1.-max(dot(N,sol),0.));float an=h2(gl_FragCoord.xy)*6.2832,c=cos(an),q=sin(an);mat2 R=mat2(c,q,-q,c)*(1.9/1536.);float d=0.;
 d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(-.33,-.72)).r);d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(.72,-.30)).r);d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(.28,.82)).r);d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(-.80,.28)).r);d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(.05,.02)).r);d+=step(p.z-b,texture2D(shT,p.xy+R*vec2(-.2,.45)).r);
 float f=smoothstep(.5,.42,max(abs(p.x-.5),abs(p.y-.5)));return mix(1.,d/6.,f);}
// lo que se refleja: cielo arriba, fachadas en el horizonte, calle abajo
vec3 dentroR(vec3 d){vec3 c=mix(vec3(.022,.020,.020),vec3(.125,.110,.098),smoothstep(-.35,.45,d.y));if(d.y>.12){vec2 q=d.xz/d.y;float br=clamp(gR,0.,.6);c+=lamC*2.9/(1.+br*13.)*smoothstep(.15+br*.6,.09-br*.12,abs(fract(q.x*.42+.5)-.5))*smoothstep(2.7+br*2.,2.1,abs(q.y))*smoothstep(.12,.30,d.y);}c+=vec3(1.,.05,.38)*.9*smoothstep(.05,.0,abs(d.y-.16))*smoothstep(.45,.75,d.z);c+=vec3(.05,.55,.9)*.7*smoothstep(.05,.0,abs(d.y-.20))*smoothstep(.55,.85,-d.x);float az=atan(d.x,d.z);c+=vec3(.42,.37,.31)*(.5+.5*sin(az*3.+.6))*smoothstep(.62,.05,abs(d.y-.10))*.85;c*=mix(.35,1.,smoothstep(-.02,.06,d.y));return c;}
vec3 entornoR(vec3 d){if(dentro>.5)return dentroR(d);vec3 c=cieloL(d);float a=atan(d.x,d.z),ed=.14+.22*h1(floor(a*7.))+.06*h1(floor(a*23.));float sk=smoothstep(ed+.02,ed-.02,d.y);vec2 q=vec2(a*40.,d.y*46.);float li=step(.66,h2(floor(q)))*step(.3,fract(q.x))*step(.35,fract(q.y));vec3 ed_=mix(ambB,ambA,.45)*.42+solC*.10*h1(floor(a*7.)+3.);c=mix(c,ed_+vec3(1.,.74,.48)*li*noche*.10,sk);return mix(c,ambB*.32+solC*.05,smoothstep(.02,-.10,d.y));}
vec3 tinta(vec3 b,vec3 N,float ao,vec4 S,vec3 P,float em){
 float d=distance(P,ojo);vec3 V=(ojo-P)/max(d,1e-3);vec3 a=L3(clamp(b,0.,1.));float g=dot(a,vec3(.25,.65,.10));a=mix(vec3(g),a,.74)*.86;
 float R=clamp(gR,.045,1.),nl=max(dot(N,sol),0.),sh=sombraR(S,N),nv=max(dot(N,V),.02),oc=1.-clamp(ao,0.,1.)*.85;
 vec3 amb=mix(ambB,ambA,.5+.5*N.y)*oc;vec3 c=a*(solC*nl*sh*mix(1.,oc,.35)+amb+solC*.05*(1.-N.y)*oc);
 c+=a*gT*solC*sh*pow(max(dot(-V,sol)*.5+.5,0.),3.)*.55;
 float F0=.04+gF*.35;vec3 H=normalize(V+sol);float nh=max(dot(N,H),0.),a2=R*R*R*R,dd=nh*nh*(a2-1.)+1.,sp=min(a2/(3.14159*dd*dd),60.)*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))/(4.*mix(1.,max(nl,nv),.6)+.2);c+=solC*nl*sh*sp;
 float fr=F0+(max(1.-R,F0)-F0)*pow(1.-nv,5.);
 if(gV>.5){vec3 in_=a*amb*.30+a*solC*nl*sh*.04;float f=.11+.89*pow(1.-nv,4.);c=mix(in_,entornoR(reflect(-V,N)),clamp(f,0.,.95));c+=solC*nl*sh*sp*.6;}
 else if(gM>.5){vec3 e=entornoR(reflect(-V,N));e=mix(e,amb*1.5+solC*.18*sh,clamp(R*1.5-.12,0.,.75));vec3 f=mix(a,vec3(1.),pow(1.-nv,5.)*.8);if(dentro>.5)e=mix(e,e*e*5.5+.012,.75);c=a*(amb*.13+solC*nl*sh*.18)+e*f*mix(1.5,1.35,R)+solC*nl*sh*sp*f*2.2;}
 else if(R<.75){c=mix(c,entornoR(reflect(-V,N)),clamp(fr*(1.-R*.9),0.,.9));}
 if(noche>.05){float hs=exp(-max(P.y-ojo.y+1.,0.)*.16);c+=a*vec3(1.,.70,.44)*hs*.085*noche*oc*(.35+1.1*smoothstep(.35,.75,vn(P.xz*.052)));
  for(int i=0;i<6;i++){if(lam[i].w<.01)continue;vec3 q=lam[i].xyz-P;float r2=dot(q,q);vec3 l=q/sqrt(r2);float w=max(dot(N,l),0.)*smoothstep(-.1,.55,l.y)*22./(9.+r2)*lam[i].w*noche;c+=a*lamC*w*oc*.62*(1.-gM*.75);vec3 h=normalize(V+l);float s2=pow(max(dot(N,h),0.),mix(220.,10.,R))*(1.-R)*w;c+=lamC*1.05*s2*1.2*mix(vec3(1.),a*2.2,gM);}
  vec3 q=P-faro.xyz;float fd=length(q.xz),fa=dot(q.xz/max(fd,.01),faroD);float fl=pow(smoothstep(.80,1.,fa),2.)*smoothstep(24.,1.,fd)*smoothstep(.8,3.,fd)*noche*faro.w;c+=a*vec3(1.,.96,.88)*fl*.55;}
 c=mix(c,L3(clamp(b,0.,1.))*mix(gV>.5?.55:.9,.40,noche)*mix(vec3(1.),vec3(1.,.92,.80),noche),clamp(em,0.,1.));
 float z=1.-exp(-pow(max(d-15.,0.)/(bd*1.7),1.25));vec3 fo=cieloL(normalize(vec3(-V.x,.035+max(-V.y,0.)*.4,-V.z)));c=mix(c,fo*mix(.96,.8,noche),clamp(z,0.,1.)*(1.-.6*step(.95,em)*noche));
 return S3(aces(c*expo));}
#else
#define SN(k,x) step(k,x)
vec3 tinta(vec3 b,vec3 N,float ao,vec4 S,vec3 P,float em){
 float d=distance(P,ojo),l=max(dot(N,sol),0.)*1.25*sombra(S)-ao;
 float k=l>.62?1.:l<.06?0.:punto(.6,trama,(l-.06)/.56);
 vec3 sh=b*som; float lum=dot(sh,vec3(.3,.6,.1)); sh=mix(sh,som*lum*1.55,.22);
 float hs=(1.-k)*step(l,.06)*raya(.9,trama*1.7,.24)*smoothstep(170.,30.,d); sh*=1.-.2*hs;
 float g2=vn(vec2(P.x+P.z,P.y*1.3)*.16);vec3 lt=b*luz;lt=mix(lt,min(lt*1.22+.04,1.),punto(1.2,trama*1.15,(g2-.45)*1.5)*step(d,140.));sh=mix(sh,sh*vec3(1.25,.9,1.3),punto(1.2,trama*1.15,(.5-g2)*1.4)*step(d,140.));vec3 c=mix(sh,lt,k);
 // brillo y Fresnel según la rugosidad, impresos en trama
 vec3 V=normalize(ojo-P),Hh=normalize(V+sol);float nv=max(dot(N,V),0.),sp=pow(max(dot(N,Hh),0.),mix(150.,7.,gR))*(1.-gR*.82)*step(.06,l);c+=mix(vec3(1.,.96,.84),vec3(.6,.75,1.),noche)*max(step(.55,sp),punto(.6,trama*.9,sp*.9)*.55)*.55*step(.04,1.-gR)*(1.-noche*.6);
 float fr=(gF+(1.-gF)*pow(1.-nv,5.))*(1.-gR);if(fr>.01&&gF>0.)c=mix(c,entorno(reflect(-V,N)),clamp(fr*1.25,0.,.92));
 // luminarias: iluminan lo que tienen cerca, con parpadeo leve
 if(noche>.25)for(int i=0;i<6;i++){if(lam[i].w<.01)continue;vec3 q=lam[i].xyz-P;float r2=dot(q,q);float pk=.95+.05*sin(t*(9.+float(i)*2.3)+float(i)*4.)*step(.4,h1(floor(t*7.)+float(i)));float w=max(dot(N,normalize(q)),0.)*15./(9.+r2)*lam[i].w*pk;w=(floor(w*4.)+punto(.6,trama,fract(w*4.)))/4.;c+=b*vec3(1.,.74,.36)*min(w,1.)*noche*.62;}
 // faro de la bici
 vec3 q=P-faro.xyz;float fd=length(q.xz);float fa=dot(q.xz/max(fd,.01),faroD);float fl=mix(smoothstep(.86,.97,fa)*smoothstep(26.,3.,fd),pow(smoothstep(.80,1.,fa),1.6)*smoothstep(20.,1.,fd)*smoothstep(1.2,3.5,fd)*.42,pint)*noche*faro.w;c+=b*vec3(1.,.9,.62)*fl*.95*mix(step(.25,fl+punto(.6,trama,fl)*.4),1.,pint);
 if(pint>.5)c+=b*vec3(.20,.13,.09)*noche*exp(-max(P.y-ojo.y+1.,0.)*.12);
 c=mix(c,b*1.15,em);
 float z=1.-exp(-max(d-40.,0.)/bd);float zq=floor(z*7.)/7.;zq=mix(zq,zq+1./7.,punto(1.1,trama*.9,fract(z*7.)));
 return mix(c,bru,clamp(zq,0.,1.)*.93*(1.-.8*step(.99,em)));}
#endif
`;
const VS = `attribute vec4 aux; attribute vec3 uvh; varying vec3 vP,vN,vB,vU; flat varying vec3 vA; varying vec4 vS; uniform mat4 shM; attribute vec4 col;
void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normal;vB=col.rgb;vU=uvh;vA=floor(aux.xyz+.5);vS=shM*p;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS = `varying vec3 vP,vN,vB,vU; flat varying vec3 vA; varying vec4 vS;` + COM + `
#ifdef REAL
#define INK (b*.42)
#else
const vec3 INK=vec3(.09,.05,.12);
#endif
float ln(float d,float w,float a){return 1.-smoothstep(w,w+a*1.4,abs(d));}
void main(){
 vec3 b=vB,N=normalize(vN);vec3 N0=N;float m=vA.x,sd=vA.y/255.,ao=0.,em=0.,id=0.;vec2 g=vP.xz;float D=distance(vP,ojo);
 #ifdef REAL
 float cd=smoothstep(26.,4.,D),md=smoothstep(95.,15.,D);
 if(m<.5){
  float n1=vn(g*.11),n2=vn(g*.7+4.),n3=vn(g*5.),gr=h2(floor(g*62.)),g3=h2(floor(g*27.)+7.);b=vec3(.355,.355,.362)*(.80+.20*n1+.16*n2);b*=1.+((gr-.5)*.26+(g3-.5)*.12)*cd+(n3-.5)*.13*md;
  vec2 pc=g*mat2(.96,.28,-.28,.96)*vec2(.21,.33),pi_=floor(pc),pf=abs(fract(pc)-.5);float pa=step(.86,h2(pi_+3.))*step(max(pf.x,pf.y),.40);b*=1.-.20*pa;b*=1.-.35*pa*smoothstep(.375,.395,max(pf.x,pf.y))*md;
  float ck=abs(vn(g*.85+vn(g*2.3)*.9)-.5);b*=1.-.45*smoothstep(.007,.0,ck)*SN(.55,vn(g*.06+2.))*md;float ac=smoothstep(.74,.92,vn(g*.55+11.)*.6+vn(g*1.9)*.4);b*=1.-.28*ac;
  float ch=mojado>.02?smoothstep(.54,.60,vn(g*.22)):0.;N=relieve(N,vP,(vn(g*16.)*.010+gr*.0022)*(1.-ch)+vn(g*2.2)*.008,cd*.9);gR=mix(.90-.10*ac,.42,mojado*1.2);b*=1.-.42*mojado;if(ch>.01){b*=1.-.35*ch;gR=mix(gR,.06,ch);}id=.1;
 }else if(m<1.5){float gg=dot(b,vec3(.33));b=mix(b,vec3(.60,.585,.56),.72)*(.80+.18*vn(g*.33)+.12*vn(g*1.9));vec2 q=abs(fract(g/1.5)-.5);float a=max(fwidth(g.x),fwidth(g.y))/1.5,ju=(1.-smoothstep(.006,.006+a,.5-max(q.x,q.y)))*smoothstep(.16,.03,a);b*=1.-.40*ju;b*=.94+.12*h2(floor(g/1.5));float mc=smoothstep(.73,.80,vn(g*3.7+5.))*SN(.5,vn(g*.4));b*=1.-.30*mc;b*=1.+(h2(floor(g*70.))-.5)*.20*cd;float gt=smoothstep(.0035,.0,abs(vn(g*.7+9.)-.5));b*=1.-.32*gt*cd;N=relieve(N,vP,vn(g*14.)*.006-ju*.012-gt*.01,cd);gR=.88;id=.2;}
 else
 #endif
 if(m<.5){ // asfalto
  if(pint>.5)b=mix(b,vec3(.37,.36,.39),.8);float n=vn(g*.35)*.6+vn(g*1.7)*.4;b*=.95+.1*step(.56,n);float gr=h2(floor(g*9.));b*=1.-.13*step(.93,gr)*step(D,45.);
  float p=vn(g*.09+3.);float br=smoothstep(.02,.0,abs(p-.5))*SN(.55,vn(g*.03));b=mix(b,b*.62,br*step(D,60.));
  float pz=mojado>.5?.56:2.,ch=step(pz,vn(g*.22));N=relieve(N,vP,vn(g*11.)*.012+vn(g*3.)*.01-br*.03,(1.-ch)*smoothstep(40.,5.,D));gR=mix(.92,.5,mojado);if(ch>.5){b*=.55;gR=.06;} b*=mix(.72,1.,smoothstep(.0,.03,abs(vn(g*.22)-pz)));id=.1;
 }else if(m<1.5){vec2 q=abs(fract(g/1.6)-.5);float a=fwidth(g.x)+fwidth(g.y);b=mix(b,b*.72,ln(.5-max(q.x,q.y),.012,a)*step(a,.35));b*=.95+.1*SN(.55,vn(g*.5));float gt=smoothstep(.012,.0,abs(vn(g*.7+9.)-.5));b=mix(b,b*.6,gt*step(D,40.));N=relieve(N,vP,vn(g*7.)*.012-gt*.02,smoothstep(35.,5.,D));gR=.9;id=.2;}
 else if(m<2.5||m>11.5&&m<12.5||m>7.5&&m<8.5||m>14.5){ // fachadas
  float H=vU.z,v=vU.y,u=vU.x,w=fwidth(u),y=fwidth(v);id=.3+sd*.3;ao=.34*exp(-max(v,0.)/2.2);
  bool tor=m>7.5&&m<8.5;float fh=tor?3.6:2.9,fl=floor(v/fh),fy=fract(v/fh),fx=fract(u),by=floor(u);
  float det=1.-smoothstep(.16,.4,max(w,y/fh));
  float cer=smoothstep(60.,8.,D),hh=0.;vec2 mu=vec2(vP.x+vP.z+(vP.x-vP.z)*.31,vP.y);
  if(!tor&&m<11.){ // tabique, aplanado, desconchados, escurrimientos
   vec2 bk=vec2(mu.x*1.9,mu.y*4.2);bk.x+=.5*mod(floor(bk.y),2.);vec2 bf=abs(fract(bk)-.5);float jt=max(step(.44,bf.x),step(.40,bf.y));vec3 lad=mix(vec3(.74,.30,.20),vec3(.62,.22,.18),h2(floor(bk)));
   float des=smoothstep(.0,.02,vn(mu*vec2(.55,.8)+sd*70.)-mix(.84,.69,step(.7,fract(sd*13.))));float tab=max(step(fract(sd*5.3),.13),des*step(v,H-.6));float ap=vn(mu*3.1)*.5+vn(mu*8.)*.5;
   b=mix(b*(.93+.12*SN(.5,vn(mu*1.4+sd*9.))),mix(lad,lad*.52,jt),tab*mix(.7,1.,cer));hh=mix(ap*.018,-jt*.02,tab)-des*.02*(1.-tab);float gr=smoothstep(.01,.0,abs(vn(mu*vec2(.9,.5)+sd*31.)-.5))*(1.-tab);b=mix(b,b*.55,gr*cer*.8);hh-=gr*.02;
   float es=SN(.66,vn(vec2(mu.x*3.4,mu.y*.22+sd*8.)))*smoothstep(H,H*.35,v)*step(v,H);b=mix(b,b*vec3(.70,.66,.74),es*.55);gR=mix(.88,.8,es);}
  if(H>0.){
   if(m>14.5){ // edificios vistos en fotos: cantera, vidrio, bandas, volumen, templo, deco
    float st=m-15.,fn=max(1.,floor((H-.7)/(st<.5?4.5:st<1.5?3.9:st<2.5?3.5:st<3.5?4.4:st<4.5?5.:3.2)+.5));fh=(H-.7)/fn;fl=floor(v/fh);fy=fract(v/fh);det=1.-smoothstep(.16,.4,max(w,y/fh));
    float ok=step(v,H-.7)*step(0.,v)*((u>0.||w>1e-4)?1.:0.),li=step(.55,h2(vec2(by*3.1+sd*57.,fl))),lu=dot(b,vec3(.3,.6,.1));
    vec3 luz=mix(vec3(1.,.80,.36),vec3(1.,.60,.42),step(.7,h1(by+fl*3.+sd*9.))),
#ifdef REAL
 vid=mix(vec3(.20,.21,.22),mix(vec3(.09,.09,.10),luz,li),noche)
#else
 vid=mix(mix(vec3(.26,.50,.62),vec3(.66,.86,.90),step(.6,fract(fx*1.2+fy*.8+sd))),mix(vec3(.11,.09,.22),luz,li),noche)
#endif
,can=lu>.62?b*.66:mix(b*1.4,vec3(.88,.80,.66),.62);
    float in_=0.,mk=0.,e=9.;
    if(st<.5||st>3.5&&st<4.5){
     vec2 sl=vec2(mu.x*1.1,mu.y*1.9);sl.x+=.5*mod(floor(sl.y),2.);vec2 sf=abs(fract(sl)-.5);float jt=max(step(.47,sf.x),step(.45,sf.y))*cer;
     if(sd<.5&&st<.5){b*=.80+.34*SN(.5,vn(mu*4.2));hh=vn(mu*6.)*.02;}else{b*=.92+.12*h2(floor(sl));b=mix(b,b*.66,jt*.8);hh=-jt*.015;}
     b=mix(b,can*.9,step(v,1.)*step(0.,v));gR=.9;
     float pb=step(fl,.5),r=abs(fx-.5);
     if(st<.5){
      float alto=mix(.78,.60+.17*sqrt(max(0.,1.-pow(r/.2,2.))),pb),lo=mix(.10,-.1,pb),an=mix(.17,.2,pb);
      in_=step(r,an)*step(lo,fy)*step(fy,alto)*ok;mk=step(r,an+.085)*step(lo-.05,fy)*step(fy,alto+.085)*ok;b=mix(b,can,mk*det);
      vec3 
#ifdef REAL
 co=mix(vid,mix(vec3(.33,.21,.14),mix(vec3(.17,.23,.20),vec3(.38,.30,.22),step(.6,h1(by*5.+sd*7.))),step(.5,h1(by*3.+sd*17.)))*(1.-.35*step(.86,fract(fx*20.)))*(.75+.4*vn(vec2(fx*46.,v*1.7+by*9.))),pb);
#else
 co=mix(vid,mix(vec3(.30,.16,.12),mix(vid,vec3(.24,.32,.30),.35),step(.45,h1(by*3.+sd*17.)))*(1.-.25*step(.8,fract(fx*20.))),pb);
#endif
 b=mix(b,co,in_);
#ifdef REAL
 gR=mix(gR,.1,in_*(1.-pb));gF=max(gF,.2*in_*(1.-pb));em*=1.-pb;
#endif
em=max(em,in_*li*noche*mix(1.,.35,pb));
      e=min(abs(r-an)/max(w,1e-4),min(abs(fy-lo),abs(fy-alto))*fh/max(y,1e-4));b=mix(b,INK,det*mk*(1.-smoothstep(.5,1.8,e))*.9);b=mix(b,INK,det*in_*(1.-pb)*max(ln(fx-.5,.012,w),ln(fy-.55,.012,y/fh))*.8);
      if(pb<.5&&fy<.30&&r<.31){float q=max(step(.70,fract(fx*17.)),step(.265,fy));b=mix(b,INK,q*det*ok);}
      float cor=step(.93,fy)*ok;b=mix(b,can,cor*.9);b=mix(b,INK,det*ln(fy-.93,.012,y/fh)*ok*.7);
     }else{
      float im=step(.5,fract(by*.5)),an=.13,al=.62+.13*sqrt(max(0.,1.-pow(r/an,2.)));in_=step(r,an)*step(.2,fy)*step(fy,al)*im*step(.5,fl)*ok;float pu=step(r,.3)*step(fy,.52+.2*sqrt(max(0.,1.-pow(r/.3,2.))))*pb*step(.62,h1(by*5.+sd*3.))*ok;
      b=mix(b,can,step(r,an+.07)*step(.14,fy)*step(fy,al+.06)*im*step(.5,fl)*ok*det);b=mix(b,mix(vec3(.2,.16,.3),vec3(1.,.7,.3),noche*.8),in_);em=max(em,in_*noche*.7);b=mix(b,vec3(.34,.18,.12)*(1.-.3*step(.75,fract(fx*12.))),pu);b=mix(b,can,step(.44,r)*ok*.8);
     }
     b=mix(b,can,step(H-1.15,v));b=mix(b,INK,det*.85*ln(v-(H-1.15),.03,y));b=mix(b,b*.7,step(H-1.05,v)*step(v,H-.7)*step(.5,fract(u*7.))*det);
    }else if(st<1.5){
     float ux=u*2.,cx=fract(ux);float lt=step(.60,h2(vec2(floor(ux*.5)+sd*91.,fl)));vec3 ti=b*(.74+.30*step(.5,fract(u*.17+v*.035+sd))+.16*step(.5,fract(u*.31-v*.02)));ti=mix(ti,mix(b*.34+vec3(.02,.02,.09),luz,lt),noche);
     b=mix(ti,b*.45,step(fy,.13)*det*.8);b=mix(b,INK,det*max(ln(cx-.0,.03,w*2.),ln(fy-.13,.012,y/fh))*.75);if(v<4.6&&v>0.)b=mix(b,mix(vec3(.55,.75,.8),vec3(1.,.86,.55),noche),.65*step(.06,fx));em=max(em,noche*max(lt*step(.13,fy)*.85,step(v,4.6)*.5)*ok);gR=.07;gF=.30*(1.-lt*noche);N=normalize(N+(vec3(h2(vec2(floor(ux),fl)),0.,h2(vec2(fl,floor(ux))))-.5)*.03);
    }else if(st<2.5){
     in_=step(.34,fy)*step(fy,.84)*step(.07,fx)*step(fx,.93)*ok;b*=.94+.1*SN(.5,vn(mu*1.2+sd*9.));if(fl<.5)in_=step(.06,fx)*step(fx,.94)*step(.3,v)*step(fy,.8)*ok;b=mix(b,vid,in_);b=mix(b,INK,det*in_*ln(fract(fx*3.)-.5,.03,w*3.)*.8);e=min(min(abs(fx-.07),abs(fx-.93))/max(w,1e-4),min(abs(fy-.34),abs(fy-.84))*fh/max(y,1e-4));b=mix(b,INK,det*(1.-smoothstep(.5,1.8,e))*.7*ok);em=max(em,in_*li*noche*.9);gR=mix(.8,.1,in_);gF=.2*in_*(1.-li*noche);
    }else if(st<3.5){
     b*=.93+.12*SN(.5,vn(mu*.8+sd*9.));b=mix(b,b*.72,det*max(ln(fract(u*.5)-.5,.012,w*.5),ln(fract(v/2.2)-.5,.01,y/2.2)));float pb=step(v,3.3)*step(.1,v);in_=pb*step(.07,fx)*step(fx,.93)*step(.25,h1(by*7.+sd*5.));b=mix(b,mix(vid,vec3(1.,.86,.55),noche*.6),in_);em=max(em,in_*noche*.7);float rj=step(.55,sd)*step(.62,fy)*step(fy,.80)*step(.5,fl)*ok;b=mix(b,vid,rj);em=max(em,rj*li*noche*.8);gR=mix(.85,.1,max(in_,rj));b=mix(b,INK,det*ln(v-3.3,.03,y));
    }else{
     float pi_=step(fx,.07)+step(.93,fx);b=mix(b,mix(b*.74,b*1.12,step(lu,.5)),pi_*ok);float pb=step(fl,.5),r=abs(fx-.5);in_=step(r,.31)*step(.24,fy)*step(fy,.80)*(1.-pb)*ok;mk=step(r,.35)*step(.19,fy)*step(fy,.85)*(1.-pb)*ok;b=mix(b,can,mk*det);b=mix(b,vid,in_);b=mix(b,INK,det*in_*max(ln(fract(fx*4.8)-.5,.035,w*4.8),ln(fy-.52,.014,y/fh))*.85);em=max(em,in_*li*noche);b=mix(b,b*.72,step(.90,fy)*(1.-pb)*ok);
     if(pb>.5&&v>0.){in_=step(.1,fx)*step(fx,.9)*step(v,2.35);float vt=step(.5,h1(by*7.+sd*31.));vec3 co=mix(vec3(.62,.64,.70)*(1.-.25*step(.5,fract(v*6.))),mix(vec3(.4,.6,.66),vec3(1.,.83,.42),noche),vt);b=mix(b,co,in_);
#ifdef REAL
 gR=mix(gR,.1,in_*vt);gF=max(gF,.2*in_*vt);
#endif
em=max(em,in_*noche*step(.5,h1(by*7.+sd*31.))*.8);}
     gR=mix(.85,.1,in_);b=mix(b,can,step(H-.6,v));b=mix(b,INK,det*.8*ln(v-(H-.6),.02,y));
    }
    if(vA.z>.5&&v>2.5&&v<3.25){float tx=u*.5;b=textureGrad(rot,vec2(tx,(vA.z-1.+(3.25-v)/.75)/16.),vec2(dFdx(tx),0.),vec2(dFdy(tx),0.)).rgb;em=max(em,noche*.85);ao=0.;}
   }else
   if(m>11.5){float r=step(.5,fract(u*4.));b*=1.-.16*r*det;float ox=SN(.62,vn(vec2(u*2.6,v*.7)+sd*30.));b=mix(b,vec3(.62,.30,.16),ox*.7);hh=sin(u*25.)*.02;gR=mix(.4,.9,ox);gF=.1;}
   else if(tor){
    float win=step(.07,fx)*step(fx,.93)*step(.16,fy)*step(fy,.92);float li=step(.52,h2(vec2(by+sd*91.,fl)));
    vec3 gl=mix(vec3(.28,.62,.78),vec3(.62,.88,.92),step(.5,fract((u*.6+v*.12)+sd)));gl=mix(gl,mix(vec3(.10,.09,.24),vec3(1.,.82,.36),li),step(.5,noche));
    b=mix(b,gl,win*(u>0.||w>0.?1.:0.)*mix(.55,1.,det));gR=mix(.7,.07,win);gF=.26*win*(1.-li*noche);N=normalize(N+(vec3(h2(vec2(by,fl)),0.,h2(vec2(fl,by)))-.5)*.035*win);em=win*li*step(.5,noche)*.9;b=mix(b,INK,det*ln(fy-.16,.02,y/fh)*.8);
   }else{
    float zoc=step(v,.85);b=mix(b,mix(b*.55,vec3(.55,.18,.14),step(.6,sd)),zoc);
    if(u>0.||w>0.0001){
     float ventH=step(v,H-.9);
     if(fl<.5&&v>0.){
      float puerta=step(.5,h2(vec2(by,sd*77.)));
      if(vA.z>.5||puerta>.5){float in_=step(.12,fx)*step(fx,.88)*step(v,2.35);vec3 
#ifdef REAL
 co=vA.z>.5?mix(vec3(.58,.59,.60),mix(vec3(.30,.36,.38),vec3(.46,.42,.36),h1(by*4.+sd)),step(.5,h1(by+sd*9.)))
#else
 co=vA.z>.5?mix(vec3(.72,.74,.78),vec3(.25,.55,.62),step(.5,h1(by+sd*9.)))
#endif
 :mix(vec3(.35,.2,.16),vec3(.18,.25,.3),step(.5,h1(by*3.+sd)));float r=vA.z>.5?step(.5,fract(v*6.)):step(.5,fract(fx*3.));co*=1.-.2*r*det;if(vA.z>.5){float ox=SN(.60,vn(vec2(vP.x+vP.z,vP.y*1.7)*2.1+sd*30.));co=mix(co,vec3(.60,.27,.12),ox*.85*in_);hh=in_*sin(v*37.7)*.02;gR=mix(gR,mix(.34,.85,ox),in_);gF=.12*in_;}else{hh=in_*(step(.08,fract(fx*3.))*.02+vn(vec2(fx*30.,v*1.6))*.012);co*=.86+.2*SN(.5,vn(vec2(fx*34.,v*1.4+by*7.)));}float ab=step(.62,h1(by*7.+sd*31.))*step(.5,vA.z);co=mix(co,mix(vec3(.2,.12,.22),vec3(1.,.83,.42),noche),ab);
#ifdef REAL
 gR=mix(gR,.1,ab*in_);gF=mix(gF,.2,ab*in_);
#endif
em=max(em,ab*in_*noche);b=mix(b,co,in_);float e=min(min(abs(fx-.12),abs(fx-.88))/max(w,1e-4),abs(v-2.35)/max(y,1e-4));b=mix(b,INK,det*(1.-smoothstep(.6,2.,e))*step(.1,fx)*step(fx,.9)*step(v,2.42));}
      else{float a=.26;float in_=step(a,fx)*step(fx,1.-a)*step(1.05,v)*step(v,2.2);b=mix(b,mix(vec3(.42,.7,.82),vec3(.12,.1,.26),noche),in_);gR=mix(gR,.12,in_);gF=max(gF,.16*in_);float rj=step(.8,fract(fx*14.));b=mix(b,INK,in_*rj*det*.9);}
     }
     if(vA.z>.5&&v>2.5&&v<3.25){float tx=u*.5;vec4 s=textureGrad(rot,vec2(tx,(vA.z-1.+(3.25-v)/.75)/16.),vec2(dFdx(tx),0.),vec2(dFdy(tx),0.)/1.);b=s.rgb;em=max(em,noche*.85);ao=0.;}
     else if(fl>.5){
      float bal=step(.55,sd),a=.24,lo=mix(.3,.06,bal),hi=.8;float in_=step(a,fx)*step(fx,1.-a)*step(lo,fy)*step(fy,hi)*ventH;float li=step(.5,h2(vec2(by*3.1+sd*57.,fl)));
      vec3 gl=mix(vec3(.30,.60,.76),vec3(.75,.93,.95),step(.62,fract(fx*1.4+fy*.9+sd)));gl=mix(gl,mix(vec3(.13,.10,.28),mix(vec3(1.,.80,.36),vec3(1.,.55,.62),step(.8,h2(vec2(by,fl+sd*9.)))),li),noche);
      float mk=step(a-.06,fx)*step(fx,1.-a+.06)*step(lo-.05,fy)*step(fy,hi+.05)*ventH;b=mix(b,mix(vec3(1.,.96,.88),b*.6,step(.5,fract(sd*7.))),mk*det);b=mix(b,gl,in_);gR=mix(gR,.1,in_);gF=max(gF,.2*in_*(1.-li*noche));hh*=1.-in_;em=max(em,in_*li*noche);
      float e=min(min(abs(fx-a),abs(fx-1.+a))/max(w,1e-4),min(abs(fy-lo),abs(fy-hi))*fh/max(y,1e-4));b=mix(b,INK,det*mk*(1.-smoothstep(.5,1.8,e)));b=mix(b,INK,det*in_*ln(fx-.5,.012,w)*.9);
      if(bal>.5&&fy<.36&&fx>.1&&fx<.9){float r=max(step(.72,fract(fx*16.)),step(.32,fy));b=mix(b,INK,r*det*ventH);}
     }
    }
    #ifndef REAL
    else if(sd>.72&&H>4.){ // muro ciego con mural
     float q=v*.6+sd*20.;vec3 c1=vec3(.89,0.,.49),c2=vec3(1.,.69,0.),c3=vec3(0.,.68,.66);float z=fract(q*.5+.3*sin(vP.x*.7+vP.z*.7));b=z<.33?c1:z<.66?c2:c3;}
    #endif
    
    b=mix(b,mix(vec3(1.,.95,.85),b*.6,step(.4,sd)),step(H-.42,v));b=mix(b,INK,det*.85*ln(v-(H-.42),.02,y));
   }}
  #ifdef REAL
  if(H>0.){float vdr=step(gR,.3)*step(.01,gF)*(m>11.5&&m<12.5?0.:1.);gV=vdr;
   float fb=vn(mu*.35+sd*40.)*.5+vn(mu*1.3+sd*17.)*.3+vn(mu*5.)*.2;float ch_=vn(vec2(mu.x*2.6,mu.y*.10+sd*30.));
   vec3 s_=b*(.74+.44*fb);s_*=1.-.34*smoothstep(1.5,.0,v)*(.5+.7*vn(mu*2.4));s_*=1.-.30*smoothstep(.52,.86,ch_)*smoothstep(H-7.,H,v);s_*=1.+(h2(floor(mu*38.))-.5)*.12*cer;
   b=mix(s_,b*(1.-.5*smoothstep(.62,.84,fy)*(1.-em)),vdr);if(vdr>.5&&em<.1)b=mix(b,vec3(.34,.33,.31)*(.7+.5*h1(by+fl*7.)),step(.62,h2(vec2(by*1.7+sd*33.,fl+2.)))*.8);if(vdr>.5&&em>.1){float va=h2(vec2(by*2.3,fl*1.9+sd)),ho=h2(vec2(by*5.1+sd*11.,fl*3.7));em*=step(.40,ho)*(.22+.55*va)*(.55+.6*fy);b=mix(b*.12,mix(vec3(1.,.83,.60),vec3(.86,.93,1.),step(.72,va)),step(.40,ho));if(fl<.5&&v<4.6){float an_=vn(vec2(u*9.,v*3.4+sd*20.)),re=step(.82,fract(v*1.9+.3))*step(v,2.1);b*=mix(1.,.45,re)*(.55+.75*an_);em*=.95;}else b*=.72+.4*step(.5,fract(fx*1.5+va*3.));}
   hh+=(vn(mu*9.)*.007+vn(mu*2.7)*.012)*(1.-vdr);if(vdr<.5)gR=max(gR,.6);}
  #endif
  if(H>0.)N=relieve(N,vP,hh,cer);
 }
 else if(m<3.5){
 #ifdef REAL
 b=mix(b,vec3(.52,.50,.47),.45)*(.72+.4*vn(g*.5+sd*9.)*.6+.24*vn(g*3.));
 #endif
 b*=.95+.08*SN(.62,vn(g*.16+sd*9.));vec2 q=abs(fract(g/4.+sd)-.5);float a=fwidth(g.x)+fwidth(g.y);b=mix(b,b*.7,ln(.5-max(q.x,q.y),.008,a)*step(a,.5));N=relieve(N,vP,vn(g*2.)*.03,smoothstep(80.,10.,D));gR=.7;id=.62+sd*.05;}

 #ifdef REAL
 else if(m<4.5){float n=vn(g*.16),n2=vn(g*1.1),bl=vn(g*vec2(19.,17.)),b2=h2(floor(g*vec2(34.,31.)));vec3 v1=vec3(.27,.36,.15),v2=vec3(.44,.45,.24),tr_=vec3(.42,.35,.26);b=mix(v1,v2,n*.7+n2*.3)*(.72+.42*bl+(b2-.5)*.36*cd);b=mix(b,tr_*(.8+.3*n2),smoothstep(.66,.80,vn(g*.42+8.))*.75);N=relieve(N,vP,vn(g*9.)*.05+vn(g*26.)*.02,smoothstep(40.,6.,D));gR=.95;id=.25;}
 #endif
 else if(m<4.5){float n=vn(g*.22);b=mix(b,b*vec3(.72,.86,.62),step(.55,n));float h=step(.8,h2(floor(g*vec2(2.6,1.6))))*step(D,70.);b=mix(b,b*vec3(1.35,1.3,.9),h*.6);N=relieve(N,vP,vn(g*3.4)*.08,smoothstep(60.,8.,D));id=.25;}
 else if(m<5.5){float hw;vec3 n=olas(g,hw);N=normalize(mix(vec3(0.,1.,0.),n,smoothstep(260.,20.,D)*.85+.15));b=mix(vec3(.05,.42,.52),vec3(.10,.56,.60),step(.0,hw));float cr=step(.40,hw+.20*vn(g*2.2+t*.3))*SN(.45,vn(g*5.-t*.4));b=mix(b,vec3(.93,.98,.95),cr);gR=mix(.05,.8,cr);gF=.10*(1.-cr);id=.4;}
 else if(m<6.5){vec2 q=fract(g/2.4);float a=fwidth(g.x)+fwidth(g.y);float k=mod(floor(g.x/2.4)+floor(g.y/2.4),2.);
 #ifdef REAL
 b=mix(b,vec3(.62,.58,.53),.6)*(.80+.2*vn(g*.4)+.12*vn(g*2.7));k*=.35;{float a2=max(fwidth(g.x),fwidth(g.y))/2.4;b*=1.-.32*(1.-smoothstep(.004,.004+a2,.5-max(abs(q.x-.5),abs(q.y-.5))))*smoothstep(.12,.02,a2);}N=relieve(N,vP,vn(g*8.)*.006,cd);gR=.72;
 #endif
 b*=mix(1.,.86,k*step(a,.9));id=.22;}
 else if(m<7.5){float c=vn(g*4.);b=mix(b,vec3(.36,.34,.44),step(.72,c)*.6*step(D,50.));em=mix(.12,.22,pint*noche);id=.1;
 #ifdef REAL
 em=0.;{float de=vn(g*7.)*.5+vn(g*21.)*.5;b=mix(b*.86,vec3(.36,.36,.37),smoothstep(.50,.72,de)*.75*md+.12);b*=.9+.2*vn(g*.8);gR=.7;}
 #endif
}
 else if(m<9.5){float n=vn(vec2(vU.y*.3,vP.y*.5));b*=.93+.13*step(.5,n);float es=SN(.64,vn(vec2(vU.y*1.3,vP.y*.18)));b=mix(b,b*.72,es*.6);N=relieve(N,vP,vn(vP.xz*4.+vP.y*3.)*.015,smoothstep(50.,8.,D));gR=.85;id=.7;}
 else if(m<10.5){float r=step(.5,fract((g.x*.8+g.y*.6)/2.4));b=mix(b,vec3(.42,.62,.24),r*.8);id=.27;}
 else if(m<11.5){id=.75+vA.y*.013;}
 else if(m<13.5){
 #ifdef REAL
 b=mix(b,vec3(1.,.88,.68),.6);
 #endif
 em=mix(.2,1.4,noche)*(.95+.05*step(.25,h1(floor(t*11.)+floor(vP.x))));id=.9;}
 else{float r=length(vU.xy);float k=(1.-r)*noche;if(k<.02||punto(.6,trama,k*.85)<.5)discard;b=vec3(1.,.80,.36)*.92;em=.9;id=.1;}
 vec3 c=tinta(b,N,ao,vS,vP,clamp(em,0.,1.2));
 gl_FragColor=vec4(c,fract(id+dot(floor(N0*2.+.5),vec3(.037,.071,.053)))*.98+.01);
}`;
export function matMundo() { return mat({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }); }
// personajes, bicis, autos, árboles
const VO = `varying vec3 vP,vN,vB; varying vec4 vS; uniform mat4 shM; uniform vec3 tono; varying float vI; varying float vH; varying vec3 vO; uniform float hoja; attribute vec3 cv; attribute vec4 iv; uniform float ondea,t;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vec3 b=cv*tono;float k=0.;
#ifdef USE_INSTANCING
 mat4 M=modelMatrix*instanceMatrix;k=iv.w;b=mix(b,iv.rgb,step(.985,cv.r)*step(cv.g,.02)*step(.985,cv.b));
#else
 mat4 M=modelMatrix;
#endif
 vO=position;vH=0.;
 #ifdef REAL
 if(hoja>.5&&cv.r>.98&&cv.g<.02){vH=1.;vec3 q=position*2.3;float f=fract(sin(dot(floor(q),vec3(12.9,78.2,37.7)))*43758.5)*.5+.5*sin(q.x*3.1+q.y*2.3)*sin(q.z*2.9);p.xyz+=n*(f-.15)*.34;}
 #endif
 vec4 w=M*p;if(ondea>0.){float f=floor(t*8.)/8.;w.x+=sin(f*1.7+w.z*.4)*.07*max(position.y-1.5,0.)*ondea;}
 vP=w.xyz;vN=normalize(mat3(M)*n);vB=b;vI=k;vS=shM*w;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FO = `varying vec3 vP,vN,vB; varying vec4 vS; varying float vI; varying float vH; varying vec3 vO; uniform float ide,brillo,luzp,hoja,mapa; uniform sampler2D tCara; uniform vec4 kC;` + COM + `
vec3 carta(vec3 b){if(mapa<.5)return b;vec4 q=texture2D(tCara,(vO.xy-kC.xy)/kC.zw+.5);return mapa>1.5?q.rgb:mix(b,q.rgb,smoothstep(.006,.040,vO.z)*step(abs(vO.x),.094));}

#ifdef REAL
void main(){vec3 N=normalize(vN),V=normalize(ojo-vP),b=carta(vB);float em=luzp,dv=distance(vP,ojo);if(b.r>.99&&b.g>.93&&b.b>.6&&b.b<.7){em=mix(.35,1.2,noche);b=vec3(1.,.97,.88);}if(b.r>.95&&b.g<.1&&b.b>.10&&b.b<.13)em=mix(.12,1.,noche);
 if(vH>.5){vec3 q=vO*7.;float n=vn(q.xz+q.y*1.7)*.5+vn(q.xy*1.9+q.z*2.3)*.5,ri=1.-abs(dot(N,V));if(n<.30+.26*ri*ri+(.10)*step(dv,60.))discard;vec3 c3=floor(vO*13.);vec3 rn=vec3(h2(c3.xy+c3.z),h2(c3.yz+c3.x+5.),h2(c3.zx+c3.y+9.))-.5;N=normalize(N+rn*1.25);float mo=max(b.r-b.g,0.);b=mix(vec3(.24,.34,.13)*(.6+1.1*dot(b,vec3(.33))),b*.8,step(.05,mo));b*=.55+.75*n+rn.x*.35;gT=1.;gR=.75;gF=0.;float ho=clamp(.75-N.y*.4,0.,.6);gl_FragColor=vec4(tinta(b,N,ho,vS,vP,0.),fract(ide+vI)*.98+.01);return;}
 gR=mix(.88,.20,smoothstep(.35,.95,brillo));gF=.10*step(.75,brillo);float vi=min(distance(b,vec3(.141,.224,.353)),min(distance(b,vec3(.149,.227,.353)),distance(b,vec3(.110,.149,.251))));if(vi<.03){gV=1.;b=vec3(.10,.11,.12);gR=.06;}

 if(brillo>1.5){if(brillo<2.15){gM=1.;gR=.11;gF=0.;}else if(brillo<2.45){gM=1.;gR=.36;gF=0.;}else if(brillo<2.8){float k=floor((brillo-2.6)/.02+.5);gF=.10;gR=.09;vec3 q=floor(vO*(k>.5?620.:1300.));float h_=h2(q.xy+q.z*7.13),cer=smoothstep(5.,1.5,dv);vec3 rn=vec3(h2(q.yz+3.),h2(q.zx+9.),h2(q.xy+17.+q.z))-.5;float g=pow(max(dot(normalize(N+rn*1.2),V),0.),5.),fl=step(k>.5?.80:.55,h_);vec3 hu=k<.5?b*1.9+.10:k<1.5?.55+.5*cos(6.283*(h_*17.+vec3(0.,.33,.67))):k<2.5?vec3(1.,.74,.25):k<3.5?vec3(.92,.95,1.):vec3(.20,.95,.42);b=b*mix(.62,1.22,pow(max(dot(N,V),0.),1.3));b=mix(b,hu,mix((k>.5?.10:.04),fl*g*(k>.5?.9:.42),cer));}else{gR=.60;gF=0.;}}
 #ifdef USE_INSTANCING
 else if(brillo>.85&&max(b.r,max(b.g,b.b))<.18){gR=.72;gF=.035;}else if(brillo>.85&&brillo<1.5&&(distance(b,vec3(.659,.408,.247))<.08||distance(b,vec3(.541,.322,.212))<.06)){gR=.6;gF=0.;}
 #endif
 if(distance(b,vec3(.416,.251,.188))<.03||distance(b,vec3(.541,.416,.290))<.03)b=vec3(.37,.32,.27)*(.7+.6*vn(vec2(vO.y*3.+vO.x*9.,vO.z*14.)));
 #ifndef USE_INSTANCING
 if(abs(brillo-.6)<.02&&dv<14.){float an=atan(vO.x,vO.z),fo=sin(an*3.+vO.y*13.+3.*vn(vec2(an*1.3,vO.y*4.)))*.5+.5,f2=vn(vec2(an*2.6+4.,vO.y*7.));N=relieve(N,vP,(fo*fo*.0045+f2*.0055),smoothstep(14.,4.,dv));b*=.90+.14*f2;}
 if(abs(brillo-.2)<.02&&dv<14.){float me=vn(vec2(vO.x*150.+vO.z*110.,vO.y*22.))*.6+vn(vec2(vO.x*60.-vO.z*70.,vO.y*40.))*.4;N=relieve(N,vP,me*.0045,smoothstep(14.,3.,dv));b*=.62+.75*me;gR=.62;}
 if(abs(brillo-.3)<.02){gR=.50;if(mapa>.5){N=relieve(N,vP,vn(vO.xy*1500.)*.00008+vn(vO.xy*520.)*.00010,smoothstep(5.,1.,dv));float la=exp(-pow(vO.x/.021,4.)-pow((vO.y+kC.w*0.+.0585)/.0085,4.));gR=mix(.47,.30,la*step(mapa,1.5));}else b*=.97+.05*vn(vO.xy*90.);}
 if(abs(brillo-.72)<.005){gR=.09;gF=.05;}
 #endif
 float ba=smoothstep(.55,.0,vO.y)*step(.72,brillo)*step(1.5,abs(vO.z)+abs(vO.x));b=mix(b,vec3(.40,.37,.33),ba*.25);
 vec3 c=tinta(b,N,0.,vS,vP,em);if(abs(brillo-.3)<.02){float w=dot(N,sol);c+=b*vec3(.15,.030,.012)*smoothstep(-.40,.08,w)*(1.-smoothstep(.08,.60,w))*(1.-noche*.8);}gl_FragColor=vec4(c,fract(ide+vI)*.98+.01);}
#else
void main(){vec3 N=normalize(vN);vec3 V=normalize(ojo-vP);float r=pow(1.-max(dot(N,V),0.),3.);float s=pow(max(dot(reflect(-sol,N),V),0.),24.);
 vec3 b=carta(vB);float em=luzp;if(b.r>.99&&b.g>.93&&b.b>.6&&b.b<.7)em=mix(.3,1.2,noche);if(b.r>.95&&b.g<.1&&b.b>.10&&b.b<.13)em=mix(.2,1.,noche);
 float dv=distance(vP,ojo);if(brillo<.25)N=relieve(N,vP,vn(vP.xz*6.+vP.y*5.)*.05,smoothstep(45.,8.,dv));gR=mix(.92,.12,smoothstep(.35,.95,brillo));gF=.14*step(.75,brillo);vec3 c=tinta(b,N,0.,vS,vP,em);c=mix(c,vec3(1.,.98,.92),step(.35,s)*min(brillo,1.)*(1.-noche*.6));c=mix(c,mix(luz,vec3(.4,.8,1.),noche),step(.62,r)*.38*min(brillo,1.));
 gl_FragColor=vec4(c,fract(ide+vI)*.98+.01);}
#endif
`;
export function matObj(c = 0xffffff, ide = .5, o = {}) { const q = matBase(c, ide, o); if (o.mapa) q.addEventListener('dispose', () => o.mapa.dispose()); return q; }
function matBase(c, ide, o) { return mat({ uniforms: { ...U, tono: { value: new THREE.Color(c) }, ide: { value: ide }, brillo: { value: o.brillo ?? .6 }, ondea: { value: o.ondea || 0 }, luzp: { value: o.luz || 0 }, hoja: { value: o.hoja || 0 }, mapa: { value: o.mapa ? o.todo ? 2 : 1 : 0 }, tCara: { value: o.mapa || null }, kC: { value: new THREE.Vector4(...(o.zona || [0, 0, 1, 1])) } }, vertexShader: VO, fragmentShader: FO, side: o.doble ? THREE.DoubleSide : THREE.FrontSide }); }

const KF = `varying vec2 v; uniform sampler2D tK; uniform vec2 px; uniform float t,esc;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}

#ifdef REAL
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec3 m=texture2D(tK,v).rgb,a=texture2D(tK,v+px*vec2(-1.,-1.)).rgb,b=texture2D(tK,v+px*vec2(1.,-1.)).rgb,c=texture2D(tK,v+px*vec2(-1.,1.)).rgb,d=texture2D(tK,v+px).rgb;float A=lu(a),B=lu(b),C=lu(c),D=lu(d),M=lu(m),mn=min(M,min(min(A,B),min(C,D))),mx=max(M,max(max(A,B),max(C,D)));vec3 o=m;
 if(mx-mn>max(.035,mx*.11)){vec2 q=vec2(-((A+B)-(C+D)),(A+C)-(B+D));float k=1./(min(abs(q.x),abs(q.y))+max((A+B+C+D)*.03125,.0078));q=clamp(q*k,-6.,6.)*px;vec3 e=.5*(texture2D(tK,v+q*(-1./6.)).rgb+texture2D(tK,v+q*(1./6.)).rgb),f=e*.5+.25*(texture2D(tK,v-q*.5).rgb+texture2D(tK,v+q*.5).rgb);float l=lu(f);o=l<mn||l>mx?e:f;}
 else o=m+(m-(a+b+c+d)*.25)*.22;
 o+=(h2(gl_FragCoord.xy+fract(t)*91.)-.5)*.011;gl_FragColor=vec4(o,1.);}
#else
void main(){vec2 r=px*esc;vec2 R=v/px/esc;float tk=floor(t*8.)*.37;
 float an=vn(R*.012+tk*.0)*6.2832;vec2 di=vec2(cos(an),sin(an));vec2 br=vec2(dot(R,di)*.05,dot(R,vec2(-di.y,di.x))*.55);float ce=vn(br);vec2 q=v+di*(ce-.5)*r*1.5;
 vec3 m[4];float s[4];for(int k=0;k<4;k++){vec2 d=vec2(k==0||k==2?-1.:1.,k<2?-1.:1.);vec3 a=vec3(0.),b=vec3(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 c=texture2D(tK,q+d*vec2(float(i),float(j))*r*1.25).rgb;a+=c;b+=c*c;}a/=9.;b=abs(b/9.-a*a);m[k]=a;s[k]=b.r+b.g+b.b;}
 vec3 c=vec3(0.);float w=0.;for(int k=0;k<4;k++){float g=1./(1.+pow(s[k]*900.,2.5));c+=m[k]*g;w+=g;}c/=max(w,1e-5);if(w<1e-4){c=m[0];float b=s[0];for(int k=1;k<4;k++)if(s[k]<b){b=s[k];c=m[k];}}
 vec3 o=texture2D(tK,v).rgb;float br0=max(o.r,max(o.g,o.b));c=mix(c,o,smoothstep(.75,1.,br0)*.35);c*=.965+.07*ce;c+=(h2(gl_FragCoord.xy)-.5)*.010;gl_FragColor=vec4(c,1.);}
#endif
`;
const BF = `varying vec2 v; uniform sampler2D tC,tA; uniform highp sampler2D tD; uniform vec2 dir,solP; uniform float modo,noche,solK;
void main(){if(modo<.5){vec3 c=vec3(0.);float s=0.;for(int i=0;i<4;i++){vec2 o=(vec2(mod(float(i),2.),floor(float(i)*.5))-.5)*dir;vec3 q=texture2D(tC,v+o).rgb;float d=texture2D(tD,v+o).r;float m=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b));float hi=smoothstep(mix(.93,.74,noche),mix(1.,.95,noche),m)*step(d,.99999)*mix(1.,smoothstep(.12,.4,m-mn*.55),noche);c+=q*hi;s+=step(.99999,d);}gl_FragColor=vec4(c*.25,s*.25*(1.-smoothstep(.0,.55,distance(v,solP))));}
else{vec4 a=vec4(0.);float w=0.;for(int i=-5;i<=5;i++){float f=float(i),g=exp(-f*f*.09);a.rgb+=texture2D(tA,v+dir*f*1.7).rgb*g;w+=g;}a.rgb/=w;float r=texture2D(tA,v).a;if(modo>1.5){r=0.;vec2 st=(solP-v)*.075;vec2 q=v;for(int i=0;i<12;i++){r+=texture2D(tA,q).a*(1.-float(i)*.06);q+=st;}r=r/8.*solK;}a.a=r;gl_FragColor=a;}}`;
const PV = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const PF = `varying vec2 v; uniform sampler2D tC; uniform highp sampler2D tD; uniform vec2 px; uniform float t,noche,vel,golpe,trama,near,far,lluvia,sep; uniform vec3 bru,cA,cB,cC,sol,fw,rt,up; uniform vec2 fov; uniform sampler2D tB; uniform vec3 ojo; uniform float mojado,pint,rafaga,alerta; uniform vec2 solP; uniform vec3 mv; uniform vec4 pj,rv[4]; uniform float pjz;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float punto(float a,float s,float q){if(pint>.5)return clamp(q,0.,1.);float c=cos(a),n=sin(a);vec2 g=fract(mat2(c,n,-n,c)*gl_FragCoord.xy/s)-.5;float r=sqrt(clamp(q,0.,1.))*.74,l=length(g),w=1.1/s;return 1.-smoothstep(r-w,r+w,l);}
float lin(float d){return near*far/(far-d*(far-near));}

#ifdef REAL
uniform vec3 solC,ambA,ambB,hzC,zeC; uniform float expo;
vec3 S3(vec3 c){return pow(max(c,0.),vec3(.4545));} vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 cielo(vec2 q){vec2 n=q*2.-1.;vec3 d=normalize(fw+rt*n.x*fov.x+up*n.y*fov.y);float y=max(d.y,0.),s=max(dot(d,sol),0.);vec3 c=mix(zeC,hzC,exp(-y*3.6))+solC*(.045*pow(s,6.)+.22*pow(s,60.))*(1.-noche);c+=mix(solC*9.,vec3(.9,.9,.85),noche)*smoothstep(mix(.99965,.99988,noche),mix(.99985,.99994,noche),dot(d,sol));
 if(d.y>.015){vec2 p=d.xz/(d.y+.10)*1.15+vec2(t*.004,t*.002);float f=vn(p)*.50+vn(p*2.1+3.)*.26+vn(p*4.3-t*.006)*.14+vn(p*9.)*.07+vn(p*19.)*.035;vec2 p2=p+sol.xz*.16;float f2=vn(p2)*.50+vn(p2*2.1+3.)*.26+vn(p2*4.3)*.14;float cu=smoothstep(.50,.70,f)*smoothstep(.015,.16,d.y),li=clamp(.62+(f-f2)*2.6,.18,1.15);vec3 nb=mix(ambA*.62+hzC*.18,solC*.34+ambA*.35,li)+solC*.25*pow(s,14.)*(1.-cu*.6);nb=mix(nb,hzC*.55+zeC,noche);c=mix(c,nb,cu*mix(.90,.55,noche));}
 if(noche>.5){vec2 sg=d.xz/(d.y+.35)*70.,g=floor(sg);c+=step(.990,h2(g))*smoothstep(.18,.0,length(fract(sg)-.5))*step(.16,d.y)*.05*h2(g+3.);}
 return S3(aces(c*expo));}
#else
vec3 cielo(vec2 q){vec2 n=q*2.-1.;vec3 d=normalize(fw+rt*n.x*fov.x+up*n.y*fov.y);float e=clamp(d.y*1.6,0.,1.);float b=e*5.;float k=floor(b)+punto(.6,trama*1.3,fract(b));k/=5.;vec3 c=k<.4?mix(bru,cA,k/.4):mix(cA,cB,(k-.4)/.6);
 float s=dot(d,sol);float D=acos(clamp(s,-1.,1.));vec3 sc=mix(vec3(1.,.93,.55),vec3(1.,.97,.85),noche);c=mix(c,mix(c,sc,.4),step(D,.19)*punto(.6,trama*1.6,.5));c=mix(c,sc,step(D,mix(.075,.05,noche)));
 vec2 cp=d.xz/max(d.y+.12,.05);float f=vn(cp*1.1+t*.008)*.6+vn(cp*2.7-t*.006)*.4;float m=smoothstep(.02,.2,d.y);float nu=step(.58,f)*m;c=mix(c,mix(cC,cC*.78,step(f,.63)*punto(.6,trama*1.2,.45)),nu*mix(1.,.55,noche));
 if(noche>.5){vec2 sg=d.xz/(d.y+.35)*46.,g=floor(sg);c+=(1.-pint*.85)*step(.982,h2(g))*step(length(fract(sg)-.5),.22)*step(.12,d.y)*(1.-nu)*.8;}return c;}
#endif
vec3 mira(vec2 q){float d=texture2D(tD,q).r;return d>=.99999?cielo(q):texture2D(tC,q).rgb;}
// el propio ciclista queda nítido: caja en pantalla más profundidad
uniform float sue;
bool propio(vec2 q){if(abs(q.x-pj.x)>pj.z||abs(q.y-pj.y)>pj.w)return false;float zz=lin(texture2D(tD,q).r);if(abs(zz-pjz)>1.15)return false;vec2 n=q*2.-1.;return ojo.y+(fw+rt*n.x*fov.x+up*n.y*fov.y).y*zz>sue;}
// barrido: cada punto se arrastra según lo que avanzó la cámara y qué tan cerca está
vec3 barrido(vec2 q,float z,vec3 a){if(rafaga<.01||propio(q))return a;vec2 n=q*2.-1.;vec3 d=fw+rt*n.x*fov.x+up*n.y*fov.y;vec3 P=d*min(z,900.);float k=1.;for(int i=0;i<4;i++){vec3 e=P+ojo-rv[i].xyz;if(rv[i].w>.5&&dot(e.xz,e.xz)<.9&&e.y<2.2&&e.y>.05)k=.12;}
 vec3 Q=P+mv*k;float zq=max(dot(Q,fw),.35);vec2 u=vec2(dot(Q,rt)/(zq*fov.x),dot(Q,up)/(zq*fov.y))*.5+.5;vec2 m=u-q;float l=length(m);if(l>.13)m*=.13/l;if(l<px.y*1.2)return a;
 float j=h2(gl_FragCoord.xy+t)-.5;vec3 s=a;float w=1.;for(int i=1;i<=11;i++){vec2 o=q-m*((float(i)+j)/11.-.35);if(o.x<0.||o.x>1.||o.y<0.||o.y>1.||propio(o))continue;s+=mira(o);w+=1.;}return s/w;}
void main(){float tk=floor(t*10.);vec2 w=(vec2(vn(v*vec2(38.,60.)+tk*3.1),vn(v*vec2(60.,38.)-tk*2.3))-.5)*px*1.5*(1.-pint);vec2 q=v+w;
 float d0=texture2D(tD,q).r,z=lin(d0);vec2 c0=v*2.-1.;float borde=dot(c0,c0);
 float se=sep*(clamp((z-14.)/160.,0.,1.)*1.5+borde*.55+vel*borde*1.7+golpe*5.);se*=mix(1.,.25,pint);vec2 o=vec2(se,se*.35)*px;

 #ifdef REAL
 vec3 a=mira(q),c=a;
 if(d0<.9999&&z<110.){vec3 P0=(fw+rt*c0.x*fov.x+up*c0.y*fov.y)*z;float an=h2(gl_FragCoord.xy)*6.2832,ra=clamp(.62/(z*fov.y),.004,.075),oc=0.;for(int i=0;i<9;i++){float f=(float(i)+.6)/9.,th=an+float(i)*2.4;vec2 u=v+vec2(cos(th)*fov.y/fov.x,sin(th))*ra*f;float zz=lin(texture2D(tD,u).r),df=z-zz;oc+=smoothstep(.03,.22,df)*smoothstep(1.7,.5,df);}c*=1.-.62*(oc/9.)*smoothstep(110.,45.,z);}
 #else
 vec3 a=mira(q),c=vec3(mira(q-o).r,a.g,mira(q+o).b);
 #endif
if(pint>.5)c=barrido(q,z,c);
// reflejo en charcos y agua: la escena se estira y se rompe con las ondas
 {float ia=texture2D(tC,v).a;float dp=texture2D(tD,v).r;bool as=abs(ia-.2472)<.0035,ag=abs(ia-.5412)<.0035;if(dp<.9999&&(as||ag)){float zz=lin(dp);if(zz<90.){vec3 P=ojo+(fw+rt*c0.x*fov.x+up*c0.y*fov.y)*zz;
#ifdef REAL
 float ch=ag?1.:mojado>.02?smoothstep(.54,.60,vn(P.xz*.22)):0.;float k=ag?.55:mix(mojado*.55,.80,ch);
#else
 float ch=ag?1.:step(mojado>.5?.56:2.,vn(P.xz*.22));float k=ag?.6:mix(mojado*mix(.34,.62,pint),.86,ch);
#endif
 if(k>.02){vec3 Vv=normalize(P-ojo);vec2 rp=vec2(vn(P.xz*5.+t*1.3),vn(P.zx*5.-t*1.1))-.5;vec3 Rr=normalize(reflect(Vv,normalize(vec3(rp.x*mix(.10,.05,pint),1.,rp.y*mix(.10,.16,pint)))));vec3 hit=vec3(-1.);float tt=.45;for(int i=0;i<11;i++){vec3 Q=P+Rr*tt-ojo;float zq=dot(Q,fw);if(zq<.4)break;vec2 uv=vec2(dot(Q,rt)/(zq*fov.x),dot(Q,up)/(zq*fov.y))*.5+.5;if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.)break;float ds=texture2D(tD,uv).r;float dl=lin(ds);if(ds<.9999&&dl<zq&&zq-dl<tt*.75+1.){hit=texture2D(tC,uv).rgb;break;}tt*=1.55;}if(hit.x<0.)hit=mix(bru,cA,clamp(Rr.y*2.,0.,1.));float f=.35+.65*pow(1.-clamp(-Vv.y,0.,1.),3.);
#ifdef REAL
 c=mix(c,hit*.92,clamp(k*f*.95,0.,.9)*smoothstep(90.,50.,zz));
#else
 c=mix(c,hit*mix(vec3(.80,.78,1.),vec3(1.),noche),k*f*smoothstep(90.,50.,zz));
#endif
}}}}
 float gr=mix(1.35,.8,smoothstep(8.,40.,z));vec2 e=px*gr;float i0=texture2D(tC,q).a;float d1=texture2D(tD,q+vec2(e.x,0.)).r,d2=texture2D(tD,q-vec2(e.x,0.)).r,d3=texture2D(tD,q+vec2(0.,e.y)).r,d4=texture2D(tD,q-vec2(0.,e.y)).r;
 float i1=texture2D(tC,q+vec2(e.x,0.)).a,i2=texture2D(tC,q-vec2(e.x,0.)).a,i3=texture2D(tC,q+vec2(0.,e.y)).a,i4=texture2D(tC,q-vec2(0.,e.y)).a;
 float lap=(abs(d1+d2-2.*d0)+abs(d3+d4-2.*d0))/max(1.-min(d0,.99999),1e-5);float eg=smoothstep(.05,.13,lap);
 float ei=step(.012,abs(i1-i0))+step(.012,abs(i2-i0))+step(.012,abs(i3-i0))+step(.012,abs(i4-i0));ei=min(ei*.5,1.)*step(d0,.9999);
 float ed=max(eg,ei*smoothstep(260.,40.,z));ed*=1.-smoothstep(140.,620.,z)*.75;ed*=step(min(min(d0,d1),min(d2,min(d3,d4))),.9999);
 vec3 ink=mix(vec3(.085,.045,.16),vec3(.03,.02,.10),noche);c=mix(c,ink,ed*.95*(1.-pint));
 // líneas de velocidad y lluvia
 float an=atan(c0.y,c0.x*1.2);float ra=length(c0);float sl=step(.80,h2(vec2(floor(an*46.),floor(t*14.))))*smoothstep(.62,1.15,ra+.18*h2(vec2(floor(an*46.),tk)));c=mix(c,mix(vec3(1.,.98,.9),ink,step(.6,h2(vec2(floor(an*46.),3.)))),sl*vel*.75*(1.-pint));
 if(lluvia>.5){vec2 r=gl_FragCoord.xy;float f=floor(t*14.);float x=r.x+r.y*.22;float k=floor(x/7.);float y=fract((r.y+h2(vec2(k,f))*900.)/520.);c=mix(c,vec3(.72,.86,1.),step(.9,h2(vec2(k,f*1.3)))*step(y,.16)*step(abs(fract(x/7.)-.5),.13)*.75);}
 // resplandor y rayos, también en puntos
 vec4 B=texture2D(tB,v);float bl=dot(B.rgb,vec3(.33));vec3 bc=B.rgb*(.62+.55*punto(.6,trama*1.35,bl*1.5));
 #ifdef REAL
 c=1.-(1.-c)*(1.-clamp(B.rgb*mix(.16,.74,noche),0.,1.));
  // destello horizontal de los focos
  if(noche>.2){vec3 an_=vec3(0.);for(int i=1;i<=6;i++){float f=float(i);vec2 o=vec2(f*f*.0052+f*.006,0.);float w=exp(-f*.42);an_+=(max(texture2D(tB,v+o).rgb-.10,0.)+max(texture2D(tB,v-o).rgb-.10,0.))*w;}c+=an_*vec3(.10,.24,.46)*noche*.55;}
 #else
 c=1.-(1.-c)*(1.-clamp(bc*mix(.32,mix(.95,1.45,pint),noche),0.,1.));
 #endif
float ry=(floor(B.a*4.)+punto(1.1,trama*1.2,fract(B.a*4.)))/4.;
 #ifdef REAL
 c+=vec3(1.,.90,.72)*B.a*.10*(1.-noche);
 #else
 c+=mix(vec3(1.,.86,.52),vec3(.5,.6,1.),noche)*ry*mix(.24,.12,noche);
 #endif

 #ifdef REAL
   // trazos de velocidad que salen del punto de fuga
  {float as=fov.x/fov.y,kv=clamp((rafaga-.10)*1.35,0.,1.);if(kv>.01){vec2 p=c0*vec2(as,1.);float A=atan(p.y,p.x)*30.,ce=floor(A),r0=length(p),h_=h2(vec2(ce,7.)),fa=h_*9.+t*(1.3+h_*1.9),n_=floor(fa),sp=fract(fa),r1=mix(.35,2.1,sp*sp),d=r0-r1,la=.05+.30*h2(vec2(ce,n_));float l_=smoothstep(0.,.02,d)*smoothstep(la,la*.55,d)*step(.50,h2(vec2(ce,n_+3.)))*smoothstep(.060/max(r0,.2)*.9,.0,abs(fract(A)-.5-(h_-.5)*.6)*.5);c+=mix(vec3(1.),vec3(.72,.90,1.),noche)*l_*kv*smoothstep(.45,.95,r0)*mix(.42,.80,noche);}}
  c=mix(c,a,0.);{float lr=dot(c,vec3(.3,.59,.11));c=mix(c,mix(c*vec3(.74,.99,1.26)+vec3(.0,.007,.020),c,smoothstep(.42,.92,lr)),noche*.62);c=mix(c,c*mix(vec3(.94,1.,1.06),vec3(1.05,1.005,.95),smoothstep(.1,.8,lr)),.7);c=mix(vec3(lr),c,.94);c=mix(c,c*c*(3.-2.*c),.22);c+=alerta*smoothstep(.45,1.8,borde)*mix(vec3(.8,.05,.08),vec3(.08,.18,.9),step(.5,fract(t*2.2+step(0.,c0.x)*.5)))*.32;c=mix(c,c*vec3(1.15,.72,.68),step(.35,golpe)*.7);c*=1.-.15*smoothstep(.8,2.,borde);gl_FragColor=vec4(clamp(c,0.,1.),1.);return;}
 #endif
 // color de cine: sombras frías, luces cálidas, curva suave
 float lm=dot(c,vec3(.3,.55,.15));c=mix(c,c*mix(vec3(.86,1.0,1.13),vec3(1.09,1.01,.90),smoothstep(.12,.78,lm)),.8);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.24);c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.08);
 c+=alerta*smoothstep(.35,1.7,borde)*mix(vec3(.9,.05,.10),vec3(.10,.22,1.),step(.5,fract(t*2.2+step(0.,c0.x)*.5)))*.55;
 if(golpe>.35)c=mix(c,vec3(1.,.93,.3)-c*.8,.75);
 float gn=h2(gl_FragCoord.xy+floor(t*8.))-.5;c+=gn*mix(.035,.012,pint);c*=1.-.14*smoothstep(.75,1.9,borde);
 gl_FragColor=vec4(c,1.);}`;
export class Comic {
  constructor(r) {
    this.r = r; this.esc = new THREE.Scene(); this.cam = new THREE.Camera(); this.u = { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, vel: { value: 0 }, golpe: { value: 0 }, near: { value: .3 }, far: { value: 1 }, lluvia: { value: 0 }, sep: { value: 1.35 }, cA: U.cA, cB: U.cB, cC: { value: new THREE.Color() }, fw: { value: new THREE.Vector3() }, rt: { value: new THREE.Vector3() }, up: { value: new THREE.Vector3() }, fov: { value: new THREE.Vector2() }, t: U.t, noche: U.noche, trama: U.trama, bru: U.bru, sol: U.sol, solC: U.solC, ambA: U.ambA, ambB: U.ambB, hzC: U.hzC, zeC: U.zeC, expo: U.expo };
    this.esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ uniforms: this.u, vertexShader: PV, fragmentShader: PF, depthTest: false, depthWrite: false }))); this.esc.children[0].frustumCulled = false;
    this.u.tB = { value: null }; this.u.pint = U.pint; for (const [k, v] of [['rafaga', 0], ['alerta', 0], ['pjz', 0], ['sue', 0]]) this.u[k] = { value: v }; this.u.mv = { value: new THREE.Vector3() }; this.u.pj = { value: new THREE.Vector4() }; this.u.rv = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }; this.ku = { tK: { value: null }, px: this.u.px, t: U.t, esc: { value: 1 } }; this.ke = new THREE.Scene(); this.ke.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ uniforms: this.ku, vertexShader: PV, fragmentShader: KF, depthTest: false, depthWrite: false }))); this.ke.children[0].frustumCulled = false; this.u.ojo = U.ojo; this.u.mojado = U.mojado; this.u.solP = { value: new THREE.Vector2() }; this.bu = { tC: this.u.tC, tD: this.u.tD, tA: { value: null }, dir: { value: new THREE.Vector2() }, solP: this.u.solP, modo: { value: 0 }, noche: U.noche, solK: { value: 0 } }; this.be = new THREE.Scene(); this.be.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ uniforms: this.bu, vertexShader: PV, fragmentShader: BF, depthTest: false, depthWrite: false }))); this.be.children[0].frustumCulled = false;
    const S = 1536; this.sh = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.sh.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); U.shT.value = this.sh.depthTexture;
    this.shc = new THREE.OrthographicCamera(-70, 70, 70, -70, 1, 420); this.shc.layers.set(1); this.shm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); U.rot.value = rotulos();
  }
  tam(w, h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.UnsignedByteType }); this.rt.texture.colorSpace = THREE.NoColorSpace; this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.u.tC.value = this.rt.texture; this.u.tD.value = this.rt.depthTexture; this.u.px.value.set(1 / w, 1 / h); this.r2?.dispose(); this.r2 = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); this.r2.texture.colorSpace = THREE.NoColorSpace; this.ku.tK.value = this.r2.texture; this.ku.esc.value = Math.max(.7, h / 1000); for (const k of ['b1', 'b2']) { this[k]?.dispose(); this[k] = new THREE.WebGLRenderTarget(Math.max(8, w >> 2), Math.max(8, h >> 2), { depthBuffer: false }); this[k].texture.colorSpace = THREE.NoColorSpace; } U.trama.value = Math.max(3.6, h / 190); }
  pinta(s, c, foco) {
    const r = this.r, V = THREE.Vector3;
    if (U.shOn.value > .5) { const k = 140 / 1536, d = U.sol.value; this.shc.position.copy(foco).addScaledVector(d, 200); this.shc.lookAt(foco); this.shc.updateMatrixWorld(); const p = foco.clone().applyMatrix4(this.shc.matrixWorldInverse); const mx = Math.round(p.x / k) * k - p.x; void mx; const e = this.shc.matrixWorld.elements, X = new V(e[0], e[1], e[2]), Y = new V(e[4], e[5], e[6]), fx = foco.dot(X), fy = foco.dot(Y); this.shc.position.addScaledVector(X, Math.round(fx / k) * k - fx).addScaledVector(Y, Math.round(fy / k) * k - fy); this.shc.updateMatrixWorld(); U.shM.value.multiplyMatrices(this.shc.projectionMatrix, this.shc.matrixWorldInverse); s.overrideMaterial = this.shm; r.setRenderTarget(this.sh); r.clear(); r.render(s, this.shc); s.overrideMaterial = null; }
    U.ojo.value.copy(c.position); this.u.near.value = c.near; this.u.far.value = c.far; const e = c.matrixWorld.elements; this.u.rt.value.set(e[0], e[1], e[2]); this.u.up.value.set(e[4], e[5], e[6]); this.u.fw.value.set(-e[8], -e[9], -e[10]); const f = Math.tan(c.fov * Math.PI / 360); this.u.fov.value.set(f * c.aspect, f);
    r.setRenderTarget(this.rt); r.clear(); r.render(s, c);
    const d = U.sol.value, z = d.dot(this.u.fw.value), B = this.bu, w = this.b1.width, q = this.b1.height; this.u.solP.value.set(d.dot(this.u.rt.value) / (Math.max(z, .05) * this.u.fov.value.x) * .5 + .5, d.dot(this.u.up.value) / (Math.max(z, .05) * this.u.fov.value.y) * .5 + .5); B.solK.value = Math.max(0, Math.min(1, z * 2.5 - .3));
    const pa = (o, a, m, x, y) => { B.tA.value = a; B.modo.value = m; B.dir.value.set(x, y); r.setRenderTarget(o); r.render(this.be, this.cam); }; pa(this.b1, this.b2.texture, 0, 2 / w, 2 / q); pa(this.b2, this.b1.texture, 1, 1 / w, 0); pa(this.b1, this.b2.texture, 2, 0, 1 / q); this.u.tB.value = this.b1.texture; if (U.pint.value > .5) { r.setRenderTarget(this.r2); r.render(this.esc, this.cam); r.setRenderTarget(null); r.render(this.ke, this.cam); } else { r.setRenderTarget(null); r.render(this.esc, this.cam); }
  }
}
// hora del día: 0 a 24
const HORAS = [ // hora, luz, sombra, bruma, cieloA, cieloB, nube, noche
  [0, 0xc0bce0, 0x74708e, 0x3a2872, 0x2417a0, 0x120a70, 0x2e2296, 1], [5.5, 0xc0b8e0, 0x787090, 0x5a2f7a, 0x3020a0, 0x180e74, 0x44309c, 1], [6.8, 0xffd0a0, 0x9c80dc, 0xffa477, 0xf56f8e, 0x6a5cc4, 0xffd9b0, .2], [9, 0xfff6dc, 0xb3a0f0, 0xffc98f, 0x7fd8ea, 0x2f9fd8, 0xffffff, 0],
  [15, 0xfff8e6, 0xb29cee, 0xffcf96, 0x7ad4ec, 0x2592d2, 0xffffff, 0], [17.6, 0xffdca0, 0xa678e0, 0xffb765, 0xff7f70, 0x7a58c8, 0xffe2a8, .05], [18.9, 0xffa88e, 0x7a58c8, 0xf4597f, 0xa83c9c, 0x3a2a86, 0xff9a86, .7], [19.8, 0xc4bee2, 0x787290, 0x452c78, 0x2a1aa6, 0x140b78, 0x34269c, 1], [24, 0xc0bce0, 0x74708e, 0x3a2872, 0x2417a0, 0x120a70, 0x2e2296, 1]];
const HREAL = [ // hora, sol, ambiente cielo, ambiente suelo, horizonte, cenit, exposición, noche
  [0, .040, .082, .165, .020, .042, .088, .017, .030, .056, .026, .066, .135, .005, .014, .040, 2.25, 1], [5.6, .040, .080, .160, .022, .043, .088, .018, .031, .056, .045, .075, .135, .007, .016, .042, 2.25, 1],
  [6.8, 1.9, 1.0, .5, .20, .24, .36, .16, .12, .10, .95, .56, .36, .16, .24, .44, 1.15, .12], [9, 3.0, 2.55, 2.0, .42, .55, .80, .30, .27, .23, .82, .88, .94, .15, .32, .70, .88, 0], [13, 3.4, 3.15, 2.8, .45, .60, .88, .36, .33, .28, .74, .86, 1.0, .11, .28, .68, .80, 0],
  [16.5, 3.1, 2.4, 1.6, .38, .47, .68, .32, .28, .22, .95, .84, .68, .16, .31, .62, .90, 0], [18.1, 2.2, 1.1, .5, .24, .26, .38, .20, .15, .12, 1.10, .58, .31, .16, .21, .42, 1.12, .12], [18.9, .35, .16, .12, .10, .10, .17, .09, .065, .055, .46, .25, .20, .055, .07, .16, 1.65, .75], [19.7, .040, .080, .160, .022, .043, .088, .018, .031, .056, .055, .078, .135, .007, .016, .042, 2.25, 1], [24, .040, .082, .165, .020, .042, .088, .017, .030, .056, .026, .066, .135, .005, .014, .040, 2.25, 1]];
const aces1 = x => { x = Math.max(0, x); return Math.min(1, (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)) ** .4545; };
function horaReal(h, post) {
  let i = 0; while (HREAL[i + 1][0] <= h && i < HREAL.length - 2) i++; const A = HREAL[i], B = HREAL[i + 1], k = (h - A[0]) / (B[0] - A[0]), v = n => A[n] + (B[n] - A[n]) * k; [U.solC, U.ambA, U.ambB, U.hzC, U.zeC].forEach((u, q) => u.value.set(v(1 + q * 3), v(2 + q * 3), v(3 + q * 3))); U.expo.value = v(16); U.noche.value = v(17);
  const z = U.hzC.value, y = U.zeC.value, e = v(16); U.bru.value.setRGB(aces1(z.x * e), aces1(z.y * e), aces1(z.z * e)); post.u.cA.value.copy(U.bru.value).lerp(post.u.cB.value.setRGB(aces1(y.x * e), aces1(y.y * e), aces1(y.z * e)), .5); U.luz.value.set(0xffffff); U.som.value.set(0x8a8f9a);
  const dia = h > 6.2 && h < 18.8, a = dia ? (h - 6.2) / 12.6 * Math.PI : ((h + (h < 12 ? 24 : 0)) - 18.8) / 11.4 * Math.PI; U.sol.value.set(Math.cos(a) * .85, Math.max(dia ? .20 : .42, Math.sin(a) * 1.1), .40).normalize();
}
export function hora(h, post) {
  if (U.dentro.value) { const q = EST.real; if (q && U.dentro.value > 1.5) { horaReal(22, post); U.solC.value.set(0, 0, 0); U.ambA.value.set(.24, .265, .30); U.ambB.value.set(.19, .195, .20); U.hzC.value.set(.05, .09, .17); U.zeC.value.set(.02, .035, .08); U.expo.value = 1.4; U.noche.value = .7; U.sol.value.set(.3, .9, .3).normalize(); return; } if (q) { horaReal(22, post); U.solC.value.set(0, 0, 0); U.ambA.value.set(.40, .355, .31); U.ambB.value.set(.20, .165, .14); U.hzC.value.set(.10, .085, .075); U.zeC.value.set(.05, .045, .045); U.expo.value = 1.12; U.noche.value = .5; U.sol.value.set(.3, .9, .3).normalize(); return; } h = 14; }
  if (EST.real) return horaReal((h % 24 + 24) % 24, post);
  h = (h % 24 + 24) % 24; let i = 0; while (HORAS[i + 1][0] <= h && i < HORAS.length - 2) i++; const A = HORAS[i], B = HORAS[i + 1], k = (h - A[0]) / (B[0] - A[0]), m = (u, n) => u.value.setHex(A[n]).lerp(new THREE.Color().setHex(B[n]), k);
  m(U.luz, 1); m(U.som, 2); m(U.bru, 3); m(post.u.cA, 4); m(post.u.cB, 5); m(post.u.cC, 6); U.noche.value = A[7] + (B[7] - A[7]) * k;
  const dia = h > 6.2 && h < 18.8, a = dia ? (h - 6.2) / 12.6 * Math.PI : ((h + (h < 12 ? 24 : 0)) - 18.8) / 11.4 * Math.PI, el = Math.max(.42, Math.sin(a) * 1.15); U.sol.value.set(Math.cos(a) * .8, el, .42).normalize();
}

// aire: conos de luz bajo las luminarias, halos y bruma flotando
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide };
const RU = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float punto(float a,float s,float q){float c=cos(a),n=sin(a);vec2 g=fract(mat2(c,n,-n,c)*gl_FragCoord.xy/s)-.5;float r=sqrt(clamp(q,0.,1.))*.74;return 1.-smoothstep(r-1./s,r+1./s,length(g));}';
export function aire(esc, n = 34) {
  const c = new THREE.CylinderGeometry(.25, 3.5, 8, 20, 6, true); c.translate(0, -4, 0);
  const cono = new THREE.InstancedMesh(c, mat({ uniforms: U, ...ADD, vertexShader: 'varying vec3 w,n;varying float k;void main(){mat4 M=modelMatrix*instanceMatrix;vec4 p=M*vec4(position,1.);w=p.xyz;n=normalize(mat3(M)*normal);k=-position.y/8.;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 w,n;varying float k;uniform vec3 ojo;uniform float noche,t,trama;' + RU + 'void main(){float f=pow(abs(dot(normalize(n),normalize(ojo-w))),1.6);float r=vn(vec2(w.x+w.z+t*.5,w.y*.6-t*.3)*.9);float a=pow(1.-k,1.35)*f*(.55+.75*r)*noche;\n#ifdef REAL\ngl_FragColor=vec4(vec3(1.,.80,.56)*a*.075,0.);\n#else\na=floor(a*4.)/4.*.7+a*punto(.6,trama*1.1,a)*.6;gl_FragColor=vec4(vec3(1.,.72,.34)*a*.42,0.);\n#endif\n}' }), n);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), mat({ uniforms: U, ...ADD, vertexShader: 'varying vec2 u;varying float z;void main(){vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);z=-p.z;p.xy+=position.xy*1.9;p.z+=.6;u=position.xy;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float z;uniform float noche,t,trama;' + RU + 'void main(){float r=length(u),a=atan(u.y,u.x);float ry=pow(abs(cos(a*4.+floor(t*8.)*.03)),22.)*.8+pow(abs(cos(a*7.+1.)),30.)*.4;float q=max(0.,1.-r);float v=(pow(q,3.)*1.3+ry*pow(q,1.6)*.7)*noche*(.94+.06*sin(t*13.+z));\n#ifdef REAL\nv=(pow(q,7.)*1.1+pow(q,2.4)*.13)*noche;gl_FragColor=vec4(vec3(1.,.84,.62)*v,0.);\n#else\nv=v*.55+v*punto(.6,trama,v)*.6;gl_FragColor=vec4(vec3(1.,.78,.42)*v*.8,0.);\n#endif\n}' }), n);
  const N = 170, P = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) P[i] = Math.random() * 26; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const polvo = new THREE.Points(g, mat({ uniforms: U, ...ADD, vertexShader: 'uniform vec3 ojo;uniform float t,trama;varying float a;void main(){vec3 q=position+vec3(t*.5+sin(t*.6+position.y),sin(t*.4+position.x)*.6+t*.08,t*.3);vec3 p=mod(q-ojo,26.)-13.+ojo;p.y=ojo.y+(p.y-ojo.y)*.35;vec4 v=viewMatrix*vec4(p,1.);a=smoothstep(13.,6.,-v.z)*smoothstep(.8,2.5,-v.z);gl_PointSize=trama*13./max(1.,-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;uniform float noche;void main(){\n#ifdef REAL\ngl_FragColor=vec4(0.);return;\n#endif\nfloat r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(mix(vec3(1.,.9,.6),vec3(1.,.8,.5),noche)*a*(.10+.22*noche),0.);}' }));
  for (const m of [cono, halo, polvo]) { m.frustumCulled = false; m.renderOrder = 5; esc.add(m); } cono.count = halo.count = 0; return { cono, halo, polvo };
}
