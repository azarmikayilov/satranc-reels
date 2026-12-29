import * as THREE from 'three';
import { makeGeos } from './pieces.js';
import { makeGeos25 } from './pieces25.js';
const W=1080,H=1920,P=window.PUZZLE;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}, sss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*t*(t*(6*t-15)+10);}, lerp=(a,b,t)=>a+(b-a)*t;
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
// ---- ZAMANLAMA ----
const T=window.T,FLAT=P.style==='2.5d';   // 2.5d: duz siluet taslar, tepeden okunakli tahta
const flip=P.whiteToSolve?1:-1;
const sq=s=>new THREE.Vector3((s.charCodeAt(0)-97-3.5)*flip,0,(3.5-(s.charCodeAt(1)-49))*flip);

const gl=document.createElement('canvas');
const R=new THREE.WebGLRenderer({canvas:gl,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,W/H,.3,90);
// ---- ORTAM (stüdyo ışıkları) ----
{const e=new THREE.Scene();const box=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m);};
 e.add(new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.MeshBasicMaterial({color:new THREE.Color('#1a2648').multiplyScalar(.9),side:1})));
 box('#fff0d8',9,7,4,0,11,4);box('#fff0d8',5,2,8,-9,7,5);box('#2f7dff',11,3,12,-12,4,-6);box('#ff3fa8',10,3,12,12,4,-6);box('#ffd9a0',3,14,2,0,3,13);box('#6fa0ff',3,12,1.2,0,6,-13);
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(e,.02).texture;scene.environmentIntensity=.62;}
const key=new THREE.DirectionalLight('#fff0d6',2.35);key.position.set(-5,11,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-6.6,right:6.6,top:6.6,bottom:-6.6,near:1,far:26});key.shadow.radius=4.5;key.shadow.bias=-.0006;key.shadow.normalBias=.02;scene.add(key);
const rb=new THREE.DirectionalLight('#3f8bff',2.6);rb.position.set(-9,4,-8);scene.add(rb);
const rp=new THREE.DirectionalLight('#ff4db0',1.7);rp.position.set(9,4,-8);scene.add(rp);
if(FLAT){rb.intensity=.9;rp.intensity=.6;key.intensity=2.5;key.position.set(-5,11,-5);scene.environmentIntensity=.5;}
const burst=new THREE.PointLight('#ffd27a',0,14,1.6);scene.add(burst);
// ---- TAHTA ----
function noiseTex(){const n=256,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rnd();return(x,y)=>{x=((x%n)+n)%n;y=((y%n)+n)%n;const i=x|0,j=y|0,f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),I=(i+1)%n,J=(j+1)%n;return lerp(lerp(a[i+j*n],a[I+j*n],u),lerp(a[i+J*n],a[I+J*n],u),v);};}
{const S=2048,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S),n=noiseTex(),d=im.data,q=S/8;
 const off=[...Array(64)].map(()=>[rnd()*200,rnd()*200,.9+rnd()*.2]);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const f=i/q|0,r=j/q|0,o=off[f+r*8],dk=(f+r)&1,u=(i%q)/q,v=(j%q)/q;
  const wx=n(o[0]+u*2,o[1]+v*1.2)*5,g=n(o[0]+u*9+wx,o[1]+v*1.1),fi=n(o[0]+u*70,o[1]+v*5),ring=.5+.5*Math.sin((u*4+wx+g*1.4)*6.3);
  let k=FLAT?.95+(dk?.10:.04)*(ring-.5)+(fi-.5)*(dk?.09:.04):(dk?.62:.86)+(dk?.42:.13)*ring*.8+(fi-.5)*(dk?.32:.10);k*=FLAT?1:o[2]*.5+.5;
  const e=Math.min(u,v,1-u,1-v)*q;if(FLAT){if(e<1.5)k*=.8;}else if(e<3.2)k*=.35;else if(e<6)k*=dk?1.35:1.08;
  const C=FLAT?(dk?[146,93,57]:[234,208,162]):dk?[104,66,36]:[216,184,128],p=(i+j*S)*4;d[p]=C[0]*k;d[p+1]=C[1]*k;d[p+2]=C[2]*k;d[p+3]=255;}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({map:t,roughness:FLAT?.7:.34,metalness:0,envMapIntensity:.55}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;scene.add(m);
 // çerçeve
 const gold=new THREE.MeshStandardMaterial({color:'#e8a93c',metalness:1,roughness:.27}),dark=new THREE.MeshStandardMaterial({color:'#2a1710',roughness:.35});
 const fr=(i,o,y0,h,mat,b=.03)=>{const s=new THREE.Shape();s.moveTo(-o,-o);s.lineTo(o,-o);s.lineTo(o,o);s.lineTo(-o,o);s.closePath();const k=new THREE.Path();k.moveTo(-i,-i);k.lineTo(-i,i);k.lineTo(i,i);k.lineTo(i,-i);k.closePath();s.holes.push(k);
  const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3});g.rotateX(-Math.PI/2);g.translate(0,y0,0);const w=new THREE.Mesh(g,mat);w.castShadow=w.receiveShadow=true;scene.add(w);};
 if(FLAT)fr(4.05,4.15,-.42,.44,gold,.04);else{fr(4.03,4.07,-.10,.12,gold,.028);fr(4.10,4.46,-.30,.29,dark,.02);fr(4.50,4.62,-.42,.46,gold,.04);}
 const bt=new THREE.Mesh(new THREE.BoxGeometry(FLAT?8.2:9.2,.3,FLAT?8.2:9.2),dark);bt.position.y=-.35;scene.add(bt);
 // koordinatlar
 const lab=(ch,px,pz,col='#ffd98a',sz=.34)=>{const k=document.createElement('canvas');k.width=k.height=96;const y=k.getContext('2d');y.font='72px Anton';y.fillStyle=col;y.textAlign='center';y.textBaseline='middle';y.fillText(ch,48,52);const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(sz,sz),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(px,FLAT?.004:.028,pz);scene.add(m);};
 if(FLAT)for(let i=0;i<8;i++){const c=k=>k?'#8d5427':'#f3dcb0',a=flip>0?i:7-i;lab('abcdefgh'[a],i-3.5+.40,3.5+.39,c(i&1),.2);lab(''+(flip>0?8-i:i+1),-3.5-.41,i-3.5-.38,c(!(i&1)),.2);}
 else for(let i=0;i<8;i++){lab('abcdefgh'[i],sq('abcdefgh'[i]+'1').x,4.28);lab(''+(i+1),-4.28,sq('a'+(i+1)).z);}
}
// ---- TASLAR ----
const G=FLAT?makeGeos25():makeGeos(window.MODELS);
const mat={w:new THREE.MeshStandardMaterial({color:'#ffe8c0',roughness:.34,envMapIntensity:.85}),b:new THREE.MeshStandardMaterial({color:'#0a0b11',roughness:.17,envMapIntensity:1.9}),
 g:new THREE.MeshStandardMaterial({color:'#ffca5c',metalness:.9,roughness:.3,envMapIntensity:1.7,emissive:'#a86a10',emissiveIntensity:.5})};
mat.b.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float f=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);vec3 rc=mix(vec3(.16,.42,1.),vec3(1.,.30,.72),smoothstep(-.35,.55,normal.x));totalEmissiveRadiance+=rc*(pow(f,2.8)*.42+.006);}`);};
const SC=FLAT?1.04:1.12;
const fm=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.5,envMapIntensity:.8,...o});
const F2={w:{line:fm('#2b150a'),body:fm('#fff6e2')},b:{line:fm('#f0dcb4'),body:fm('#14161f',{roughness:.38,envMapIntensity:1.1})},gold:fm('#ffc23d',{metalness:.55,roughness:.34,envMapIntensity:1.3,emissive:'#a86a10',emissiveIntensity:.45})};
const body=(type,white)=>{const i=new THREE.Group(),q=G[type];
 if(FLAT){const m=white?F2.w:F2.b;for(const[a,t]of[[q.line,m.line],[q.body,m.body],[q.gold,F2.gold],[q.cut,m.line]])if(a){const x=new THREE.Mesh(a,t);x.castShadow=x.receiveShadow=true;i.add(x);}i.scale.setScalar(SC);return i;}
 for(const[a,m]of[[q.body,white?mat.w:mat.b],[q.gold,mat.g]]){const x=new THREE.Mesh(a,m);x.castShadow=x.receiveShadow=true;i.add(x);}
 i.scale.setScalar(SC);if(type=='n')i.rotation.y=white===P.whiteToSolve?.62:Math.PI-.62;if(type=='b')i.rotation.y=-.5;return i;};
const pcs=P.pieces.map(p=>{const g=new THREE.Group(),i=body(p.type,p.white);g.add(i);scene.add(g);const pm=P.moves.find(m=>m.piece===p.id&&m.promo),j=pm&&body(pm.promo,p.white);if(j){j.visible=false;g.add(j);}return{...p,g,i,j,promo:pm&&pm.promo,geo:G[p.type]};});
// ---- KARE PARLAMASI ----
const glow=(add=true)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{c:{value:new THREE.Color()},a:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float a;void main(){float d=max(abs(u.x),abs(u.y));float e=smoothstep(.80,.95,d)*smoothstep(1.,.975,d);gl_FragColor=vec4(c*(.40+1.5*e+.32*d*d)*a,clamp(.62*a,0.,.8));}'}));
 m.rotation.x=-Math.PI/2;m.position.y=.006;m.visible=false;scene.add(m);return m;};
const GL=[...Array(12)].map(()=>glow());
// ---- PARCACIKLAR ----
const ptMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float s;attribute vec3 k;varying vec3 c;void main(){c=k;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(s*6200./-p.z,0.,70.);}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c*(a*a*.8+pow(a,8.)*1.6),1.);}'});
const pts=n=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('k',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('s',new THREE.BufferAttribute(new Float32Array(n),1));const m=new THREE.Points(g,ptMat());m.frustumCulled=false;scene.add(m);return m;};
const ND=330,dust=pts(ND),dd=[...Array(ND)].map(()=>({x:rnd()*18-9,y:rnd()*9-1.5,z:rnd()*18-9,v:.05+rnd()*.16,p:rnd()*6.3,f:.5+rnd()*1.6,s:Math.pow(rnd(),3)*.030+.008}));
const NS=230,TR=10,spk=pts(NS*TR),sk=[...Array(NS)].map(()=>{const a=rnd()*6.283,e=.12+rnd()*1.25,v=2.2+rnd()*6.2;return{x:Math.cos(a)*Math.cos(e)*v,y:Math.sin(e)*v,z:Math.sin(a)*Math.cos(e)*v,l:.55+rnd()*1.15,s:.009+rnd()*.015,w:rnd()};});
const ring=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{r:{value:0},a:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float r,a;void main(){float d=length(u);float w=exp(-pow((d-r)/.035,2.))+.35*smoothstep(r,0.,d)*step(d,r)*.6;gl_FragColor=vec4(vec3(1.,.72,.28)*w*a*2.2,1.);}'}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;scene.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.42,.55,9,40,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{a:{value:0}},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying vec3 n,v;uniform float a;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),3.6);gl_FragColor=vec4(vec3(1.,.55,.14)*f*pow(1.-u.y,1.3)*a,1.);}'}));beam.position.y=4.5;scene.add(beam);
// ---- POST ----
const opt={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
const rt=new THREE.WebGLRenderTarget(W,H,{...opt,samples:4});rt.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
const mk=k=>[new THREE.WebGLRenderTarget(W/k,H/k,{...opt,depthBuffer:false}),new THREE.WebGLRenderTarget(W/k,H/k,{...opt,depthBuffer:false})];
const half=mk(3)[0],B1=mk(4),B2=mk(10),B3=mk(24);
const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const M=(u,f)=>new THREE.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),vertexShader:VS,fragmentShader:'varying vec2 u;\n'+f,depthTest:false,depthWrite:false});
const mBright=M({t:null,k:1.05,px:new THREE.Vector2(1/W,1/H)},'uniform sampler2D t;uniform float k;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=min(texture2D(t,u+vec2(i,j)*px).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(k,k+.9,l),1.);}');
const mBlur=M({t:null,d:new THREE.Vector2()},'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.1964;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.2969;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.0945;c+=(texture2D(t,u+d*5.18).rgb+texture2D(t,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
const mCopy=M({t:null},'uniform sampler2D t;void main(){gl_FragColor=min(texture2D(t,u),vec4(20.));}');
const acc=new THREE.WebGLRenderTarget(W,H,{...opt,depthBuffer:false});
const mAcc=M({t:null,z:null,w:1},`uniform sampler2D t,z;uniform float w;void main(){float d=texture2D(z,u).r;vec3 c=min(texture2D(t,u).rgb,vec3(40.));
 vec2 q=(u-vec2(.5,.52))*vec2(1.,1.35);float g=exp(-dot(q,q)*4.2);
 if(d>=.99999){vec3 bg=mix(vec3(.0022,.0040,.0135),vec3(.012,.026,.085),g);bg+=vec3(.0,.012,.05)*exp(-pow(length((u-vec2(.02,.72))*vec2(1.,1.4)),2.)*9.)+vec3(.035,.004,.026)*exp(-pow(length((u-vec2(1.,.66))*vec2(1.,1.4)),2.)*9.);c+=bg;}
 gl_FragColor=vec4(c*w,1.);}`);mAcc.transparent=true;mAcc.blending=THREE.CustomBlending;mAcc.blendSrc=mAcc.blendDst=THREE.OneFactor;
const mFin=M({t:null,h:null,z:null,b1:null,b2:null,b3:null,fd:10,ap:0,flash:0,dim:0,tm:0,ab:0,gc:new THREE.Vector2(.5,.5)},`uniform sampler2D t,h,z,b1,b2,b3;uniform float fd,ap,flash,dim,tm,ab;uniform vec2 gc;
vec3 aces(vec3 c){c*=1./.6;const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+tm)*43758.5453);}
void main(){float d=texture2D(z,u).r;float n=.3,f=90.;float vz=n*f/(f-d*(f-n));
 vec3 c=texture2D(t,u).rgb;
 if(ap>0.){float co=clamp(abs(vz-fd)/vz*ap,0.,1.);if(d>=.99999)co=0.;if(co>.02){vec3 s=vec3(0.);float a=ha(gl_FragCoord.xy)*.9;for(int i=0;i<14;i++){float r=sqrt((float(i)+.5)/14.)*co*.021;a+=2.39996;s+=min(texture2D(h,u+vec2(cos(a),sin(a)*.5625)*r).rgb,vec3(6.));}c=mix(c,s/14.,smoothstep(.02,.14,co));}}
 if(ab>0.){vec2 o=(u-.5)*ab;c.r=texture2D(t,u+o).r;c.b=texture2D(t,u-o).b;}
 c+=texture2D(b1,u).rgb*.30+texture2D(b2,u).rgb*.26+texture2D(b3,u).rgb*.20;
 float v=smoothstep(1.15,.35,length((u-.5)*vec2(1.,1.15))*1.25);c*=mix(.45,1.,v);
 c*=1.-dim;
 vec2 e=(u-gc)*vec2(.5625,1.);c+=vec3(1.,.80,.46)*flash*(.16+2.0*exp(-dot(e,e)*16.));
 c=aces(c*1.12);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(ha(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c,1.);}`);
const pass=(m,u,o)=>{for(const k in u)m.uniforms[k].value=u[k];qm.material=m;R.setRenderTarget(o);R.render(qs,qc);};
const v2=(x,y)=>new THREE.Vector2(x,y);
const bl=(src,b)=>{const w=b[0].width,h=b[0].height;pass(mBlur,{t:src,d:v2(1/w,0)},b[1]);pass(mBlur,{t:b[1].texture,d:v2(0,1/h)},b[0]);pass(mBlur,{t:b[0].texture,d:v2(2/w,0)},b[1]);pass(mBlur,{t:b[1].texture,d:v2(0,2/h)},b[0]);};
// ---- KAMERA ----
const mv=P.moves,NM=mv.length,last=mv[NM-1],HIT=sq(last.to),K0=sq(P.king),KF=sq(P.finalKing);
const C3=(x,y,z)=>new THREE.Vector3(x,y,z),RAD=Math.PI/180;
// k yarim hamleden sonra tahtadaki taslar
const occ=k=>{const m=new Map(pcs.map(p=>[p.id,{id:p.id,sq:p.sq,type:p.type,white:p.white}]));mv.slice(0,k).forEach(e=>{if(e.capture!=null)m.delete(e.capture);const o=m.get(e.piece);o.sq=e.to;if(e.promo)o.type=e.promo;if(e.rook)m.get(e.rook[0]).sq=e.rook[2];});return[...m.values()].map(o=>{const p=sq(o.sq);return{...o,x:p.x,z:p.z,h:G[o.type].h*SC,r:G[o.type].r*SC*.8};});};
const END=occ(NM);
// kameradan bakinca hedefin ne kadari kapaniyor (0-1)
function hidden(cp,tgt,list){let bad=0,tot=0;for(const f of[.2,.45,.7,.95]){const y=tgt.h*f,w=.6+f;tot+=w;const dx=tgt.x-cp.x,dz=tgt.z-cp.z,L=Math.hypot(dx,dz);
  if(list.some(o=>{if(o.id===tgt.id)return false;const u=((o.x-cp.x)*dx+(o.z-cp.z)*dz)/(L*L);if(u<=.05||u>=.98)return false;const d=Math.hypot(cp.x+dx*u-o.x,cp.z+dz*u-o.z);return d<o.r&&cp.y+(y-cp.y)*u<o.h;}))bad+=w;}return bad/tot;}
const orb=(q,d,az,el,f=40)=>({p:C3(q.x+d*Math.sin(az*RAD)*Math.cos(el*RAD),q.y+d*Math.sin(el*RAD),q.z+d*Math.cos(az*RAD)*Math.cos(el*RAD)),q,f});
const wd=(span,f=40)=>span/2/(Math.tan(f*RAD/2)*.5625);
// verilen noktalari ekran kutusuna sigdir
const tc=new THREE.PerspectiveCamera(40,W/H,.1,200);
function fit(pts,az,el,bx,minSpan,f=40){let q=pts.reduce((a,p)=>a.add(p),C3(0,0,0)).divideScalar(pts.length),d=wd(minSpan,f)*1.4;
 for(let i=0;i<30;i++){const o=orb(q,d,az,el,f);tc.fov=f;tc.updateProjectionMatrix();tc.position.copy(o.p);tc.lookAt(q);tc.updateMatrixWorld();let a=[9,-9,9,-9];for(const p of pts){const v=p.clone().project(tc);a=[Math.min(a[0],v.x),Math.max(a[1],v.x),Math.min(a[2],v.y),Math.max(a[3],v.y)];}
  const k=Math.max((a[1]-a[0])/(bx[1]-bx[0]),(a[3]-a[2])/(bx[3]-bx[2]));const T2=Math.tan(f*RAD/2),R1=C3(1,0,0).applyQuaternion(tc.quaternion),U1=C3(0,1,0).applyQuaternion(tc.quaternion);
  q=q.clone().addScaledVector(R1,((a[0]+a[1])/2-(bx[0]+bx[1])/2)*d*T2*.5625*.8).addScaledVector(U1,((a[2]+a[3])/2-(bx[2]+bx[3])/2)*d*T2*.8);d=Math.max(wd(minSpan,f),d*(1+(k-1)*.6));}
 return{q,d,az,el,f};}
const go=(o,k=1,da=0,de=0)=>orb(o.q,o.d*k,o.az+da,o.el+de,o.f);
// sahin devrilecegi yon: en bos taraf
const FALL=(()=>{let b={s:-9};const L=G.k.h*SC,K=END.find(o=>o.type==='k'&&o.white!==P.whiteToSolve);for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);let lim=1.665;for(const o of END){if(o===K)continue;const u=(o.x-KF.x)*dx+(o.z-KF.z)*dz,v=Math.abs((o.x-KF.x)*dz-(o.z-KF.z)*dx);if(u<=.2||u>L+.35||v>o.r+.28)continue;lim=Math.min(lim,Math.atan(Math.max(u-o.r-.30,.06)/o.h));}
  const ex=KF.x+dx*L,ez=KF.z+dz*L,off=Math.max(Math.abs(ex)-4.3,Math.abs(ez)-4.3,0);const s=lim-off*.25+(Math.abs(dx)>.9?.12:Math.abs(dx)<.1?-.12:0)-(dz>.5?.05:0);if(s>b.s)b={s,dx,dz,lim};}return b;})();
const tip=C3(KF.x+FALL.dx*(G.k.h*SC+.25)*Math.sin(FALL.lim),.35,KF.z+FALL.dz*G.k.h*SC*Math.sin(FALL.lim));
const up=(v,y)=>C3(v.x,y,v.z);
// 2.5D: sah kendi duzleminde bos tarafa devrilir
const LAY=(()=>{const n=d=>{const x=KF.x+d;return Math.abs(x)>3.6?2:END.some(o=>Math.abs(o.x-x)<.1&&Math.abs(o.z-KF.z)<.1)?1:0;};return n(-1)<=n(1)?-1:1;})();
const shots=FLAT?(()=>{
 const F=T.fin,cor=[C3(-4.1,0,-4.1),C3(4.1,0,-4.1),C3(-4.1,0,4.1),C3(4.1,0,4.1)],w=fit(cor,0,77,[-.968,.968,-.535,.545],6,34),out=[];
 const sd=K0.x>0?1:-1,h=orb(C3(K0.x-.25*sd,.42,K0.z-.55),wd(3.9,34),12*sd,47,34);
 out.push({t:0,...h,ap:.35,fq:up(K0,.3)},{t:2,...orb(h.q,wd(3.35,34),7*sd,45,34),ap:.35,fq:up(K0,.3),e:'lin'},{t:3,...go(w),ap:0},{t:T.stop+.4,...go(w,.992),ap:0,e:'lin'});
 const add=(pt,v)=>pt.push(C3(v.x-.5,0,v.z+.5),C3(v.x+.5,0,v.z+.5),C3(v.x-.5,.4,v.z-.6),C3(v.x+.5,.4,v.z-.6));
 if(NM>2){const pt=[];mv.slice(1).forEach((m,i)=>{add(pt,sq(m.to));if(i)add(pt,sq(m.frm));if(m.check&&i<NM-2)add(pt,sq(m.check));});add(pt,KF);const o=fit(pt,-3,62,[-.90,.90,-.72,.42],5.4,34);
  out.push({t:Math.min(T.stop+2.3,T.moves[3]?T.moves[3][0]:99),...go(o,1.03),ap:0},{t:F-.2,...go(o,.98,3),ap:0,e:'lin'});}
 const p1=[];add(p1,HIT);if(P.mate)add(p1,KF);else add(p1,sq(last.frm));const o1=fit(p1,-7,50,[-.80,.80,-.50,.22],4.3,34);
 out.push({t:F+.75,...go(o1),ap:0},{t:T.hit+.45,...go(o1,.97,3),ap:0,e:'lin'});
 const p2=[];add(p2,HIT);if(P.mate){add(p2,KF);add(p2,C3(KF.x+LAY,0,KF.z));}else add(p2,sq(last.frm));const o2=fit(p2,2,54,[-.84,.84,-.24,.24],4.8,34);
 out.push({t:T.hit+1.35,...go(o2),ap:0,e:'s'},{t:T.end,...go(o2,.96,7),ap:0,e:'lin'});return out;})():(()=>{
 const wide={p:C3(0,21.6,12.6),q:C3(0,0,.05),f:38},F=T.fin;
 // kanca: sahi en acik gosteren aci
 const s0=occ(0),K=s0.find(o=>o.type==='k'&&o.sq===P.king),def=K0.x>1.2?37:-37;let h={s:9};
 for(const az of[-52,-44,-37,-28,-18,18,28,37,44,52])for(const el of[24,30,36]){const sg=az<0?1:-1,q=C3(K0.x+.5*sg,1.95,K0.z),c=orb(q,wd(3.5,38),az,el,38);const s=hidden(c.p,K,s0)*1.6+Math.abs(az-def)*.004+(Math.sign(az)!==Math.sign(def)?.1:0)+(el-24)*.012;if(s<h.s)h={s,az,el,q};}
 const fx=up(K0,1.3),out=[{t:0,...orb(h.q,wd(3.7,38),h.az,h.el,38),ap:.9,fq:fx},{t:2,...orb(h.q,wd(3.2,38),h.az-Math.sign(h.az)*6,h.el-2,38),ap:.9,fq:fx,e:'lin'},{t:3,...wide,ap:0}];
 // cozum
 const box=[-.78,.78,-.80,.33];
 if(NM>2){out.push({t:T.stop+.6,p:C3(0,21.2,12.4),q:C3(0,0,.05),f:38,ap:0,e:'lin'});const pt=[];const add=s=>{const v=sq(s);pt.push(up(v,0),up(v,1.7));};mv.slice(1).forEach((m,i)=>{add(m.to);if(i)add(m.frm);if(m.check&&i<NM-2)add(m.check);});add(P.finalKing);
  const o=fit(pt,-5,47,box,5.0);out.push({t:Math.min(T.stop+2.5,T.moves[3]?T.moves[3][0]:99),...go(o,1.05),ap:0},{t:F-.2,...go(o,.97,-2,-2),ap:0,e:'lin'});}
 else out.push({t:T.sol-.3,p:C3(0,21.2,12.4),q:C3(0,0,.05),f:38,ap:0,e:'lin'});
 // final: vuran tas ve sah gorunsun
 const H=END.find(o=>o.id===last.piece),FK=END.find(o=>o.type==='k'&&o.white!==P.whiteToSolve);
 const near=HIT.z>.6,ee=near?24:30,best=(pts,bx,ms,azs,els,def)=>{let b={s:9};for(const az of azs)for(const el of els){const o=fit(pts,az,el,bx,ms),c=go(o).p,s=hidden(c,H,END)*1.5+(P.mate?hidden(c,FK,END):0)+Math.abs(az-def)*.006+Math.abs(el-ee)*.010;if(s<b.s)b={s,o};}return b.o;};
 const fp=[up(HIT,0),up(HIT,H.h),...(P.mate?[up(KF,0),up(KF,G.k.h*SC)]:[up(sq(last.frm),0)])];
 const o1=best(fp,[-.68,.68,-.50,.27],4.2,[-34,-24,-14,0,14,24,34],near?[22,26,32]:[30,36,42],-14);
 out.push({t:F+.75,...go(o1),ap:.3},{t:T.hit+.45,...go(o1,.97,3,-1),ap:.3,e:'lin'});
 const cp=[up(HIT,0),up(HIT,H.h),...(P.mate?[up(KF,.1),tip,up(tip,.9)]:[up(sq(last.frm),0)])];
 const o2=fit(cp,Math.max(-12,Math.min(12,o1.az+9)),near?o1.el:Math.max(33,o1.el),near?[-.74,.74,-.27,.14]:[-.74,.74,-.20,.27],5.0);
 out.push({t:T.hit+1.35,...go(o2),ap:.3,e:'s'},{t:T.end,...go(o2,.96,9),ap:.3,e:'lin'});
 return out;})();
let PITCH=0;
function camera(t,ts=t){let a=shots[0],b=shots[0];for(let i=0;i<shots.length;i++){if(t>=shots[i].t)a=shots[i],b=shots[i+1]||shots[i];}
 const k=a===b?0:(b.e==='lin'?clamp((t-a.t)/(b.t-a.t)):b.e==='s'?ss(a.t,b.t,t):sss(a.t,b.t,t));
 const p=a.p.clone().lerp(b.p,k),q=a.q.clone().lerp(b.q,k),f=lerp(a.f,b.f,k);
 p.x+=Math.sin(t*.7)*(FLAT?.02:.05);p.y+=Math.sin(t*.9+1)*.04;
 const s=ts-T.hit;if(s>=0&&s<.8){const m=Math.pow(1-s/.8,2)*.30;p.x+=Math.sin(s*71)*m;p.y+=Math.sin(s*83+1)*m;q.x+=Math.sin(s*67+2)*m*.7;q.y+=Math.cos(s*79)*m*.7;}
 PITCH=FLAT?Math.max(0,(Math.PI/2-Math.asin(clamp((p.y-q.y)/p.distanceTo(q))))*.80-.08):0;cam.position.copy(p);cam.fov=f;cam.updateProjectionMatrix();cam.lookAt(q);if(s>=0&&s<.6)cam.rotateZ(Math.sin(s*60)*.012*(1-s/.6));cam.updateMatrixWorld();
 return{ap:lerp(a.ap||0,b.ap||0,k),fd:(a.fq||a.q).clone().lerp(b.fq||b.q,k).distanceTo(p)};}

// ---- DURUM ----
const KP=pcs.find(p=>p.type==='k'&&p.white!==P.whiteToSolve),AX=C3(FALL.dz,0,-FALL.dx),KN=(()=>{const a=sq(last.frm),d=C3(HIT.x-a.x,0,HIT.z-a.z).normalize();return d;})();
// 2.5D: taslar tahtaya yatik durur, kamera egildikce ayaga kalkar
const lean=(p,roll=0,lift=0)=>{for(const i of[p.i,p.j])if(i){const c=Math.cos(PITCH);i.rotation.set(-Math.PI/2+PITCH,0,0);i.position.set(0,.012+lift,.455*c*SC+.18*(1-c));if(roll){i.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(C3(0,0,1),roll));}}};
function state(t){
 if(FLAT)pcs.forEach(p=>lean(p));
 pcs.forEach(p=>{p.g.position.copy(sq(p.sq));p.g.rotation.set(0,0,0);p.g.visible=true;p.g.scale.setScalar(1);p.i.visible=true;if(p.j)p.j.visible=false;p.dead=false;});
 mv.forEach((m,i)=>{const w=T.moves[i],p=pcs[m.piece],a=sq(m.frm),b=sq(m.to),fin=i===NM-1;if(t<w[0])return;
  if(fin){ // son darbe: yuksel, gokten in
   const u=ss(w[0],w[0]+.62,t);if(t<T.drop){p.g.position.set(a.x,u*u*8.5,a.z);p.g.rotation.y=FLAT?0:u*2.4;}
   else{const k=clamp((t-T.drop)/(T.hit-T.drop));p.g.position.set(b.x,(1-k*k)*8.5,b.z);p.g.rotation.y=FLAT?0:(1-k)*3;}
   if(t>=T.hit){const s=t-T.hit;p.g.position.copy(b);p.g.rotation.y=0;const q=Math.exp(-s*9)*Math.cos(s*34)*.10;p.g.scale.set(1+q,1-q*1.3,1+q);}
  }else{const k=sss(w[0],w[1],t),d=a.distanceTo(b);p.g.position.lerpVectors(a,b,k);p.g.position.y=Math.sin(Math.PI*k)*Math.min(.45+d*.16,1.25);const s=t-w[1];if(s>0){const q=Math.exp(-s*12)*Math.cos(s*38)*.05;p.g.scale.set(1+q,1-q,1+q);}}
  if(m.promo&&p.j){const on=fin?t>=T.drop:t>=w[1]-.05;p.j.visible=on;p.i.visible=!on;}
  if(m.rook&&t>=w[0]){const r=pcs[m.rook[0]];r.g.position.lerpVectors(sq(m.rook[1]),sq(m.rook[2]),sss(w[0]+.1,w[1],t));}
  if(m.capture!=null){const c=pcs[m.capture],e=fin?T.hit:w[1]-.08,s=t-e;if(s>=0){c.dead=true;
   if(fin){const o=sq(c.sq).copy(c.g.position);c.g.position.set(o.x+KN.x*s*3.4,Math.max(s*5.6-s*s*6.2,-2),o.z+KN.z*s*3.4);c.g.rotation.set(KN.z*s*7,0,-KN.x*s*7);c.g.scale.setScalar(1-ss(.55,.95,s));c.g.visible=s<.95;}
   else{const k=clamp(s/.35);c.g.visible=k<1;c.g.scale.setScalar(1-k);c.g.position.y=k*.8;}}}
 });
 if(P.mate&&FLAT){const s=t-T.fall;if(s>0){const D=.5,q=s/D,mx=1.62,a=q<1?mx*q*q*(.35+.65*q):mx-Math.abs(Math.sin((s-D)*11))*.16*Math.exp(-(s-D)*6),e=ss(0,mx,a);
  lean(KP,-LAY*a,.17*e);const v=.42*e;KP.i.position.x=-LAY*.42*SC+(LAY*.36*e)+LAY*.42*SC*(1-e);KP.i.position.z-=v*.9*Math.cos(PITCH);KP.i.position.y+=v*.9*Math.sin(PITCH);}}
 else if(P.mate){const s=t-T.fall;if(s>0){const r=G.k.r*SC*.96,mx=FALL.lim,D=.62*Math.sqrt(clamp(mx/1.665,.25,1)),q=s/D;
  let a;if(q<1)a=mx*q*q*(.35+.65*q);else{const u=s-D;a=mx-Math.abs(Math.sin(u*11))*.13*(mx/1.665)*Math.exp(-u*6);}
  const roll=(mx>1.5?ss(D,D+.9,s)*.06:0)*(FALL.dx>=0?-1:1);KP.g.quaternion.setFromAxisAngle(C3(0,1,0),roll).multiply(new THREE.Quaternion().setFromAxisAngle(AX,a));
  const off=C3(FALL.dx*r*(1-Math.cos(a)),r*Math.sin(a),FALL.dz*r*(1-Math.cos(a)));KP.g.position.copy(KF).add(off);}}
}
// dogrulama: k. yarim hamleden sonra sahnedeki taslar (3D konumdan okunur)
window.boardAt=k=>{const w=T.moves[k],e=k===NM-1?T.hit+.28:Math.min(w[1]+.36,(T.moves[k+1]||[99])[0]-.001);state(e);const g=[...Array(8)].map(()=>Array(8).fill(0));let clash=0;
 pcs.forEach(p=>{if(p.dead)return;const x=Math.round(p.g.position.x*flip+3.5),r=Math.round(3.5-p.g.position.z*flip);if(g[7-r][x])clash=1;const ty=p.j&&p.j.visible?p.promo:p.type;g[7-r][x]=p.white?ty.toUpperCase():ty;});
 return clash?'CAKISMA':g.map(r=>r.map(c=>c||'1').join('').replace(/1+/g,m=>m.length)).join('/');};

let gi=0;const sqGlow=(s,c,a)=>{if(a<=.003)return;const g=GL[gi++];if(!g)return;const p=sq(s);g.visible=true;g.position.x=p.x;g.position.z=p.z;g.material.uniforms.c.value.set(c);g.material.uniforms.a.value=a;};
function fx(t){
 GL.forEach(g=>g.visible=false);gi=0;
 const pulse=.6+.4*Math.sin(t*9);
 if(P.startCheck)sqGlow(P.startCheck,'#ff1f2e',(1-ss(T.moves[0][0],T.moves[0][0]+.3,t))*pulse*1.5);
 mv.forEach((m,i)=>{const w=T.moves[i],e=i+1<mv.length?T.moves[i+1][0]:99,fin=i===NM-1;const at=fin?T.hit:w[1];
  const out=i===0?1-ss(T.quiz+1.4,T.quiz+2.2,t):1-ss(e,e+.35,t);const c=i===0?'#4aa8ff':'#ffc21a',st=i===0?.62:1.05;
  sqGlow(m.frm,c,ss(w[0],w[0]+.2,t)*out*st*.6);sqGlow(m.to,c,(fin?ss(at-.05,at+.05,t):ss(w[0]+.1,at,t))*out*st*(1+.9*Math.exp(-Math.max(t-at,0)*5)*(t>=at)));
  if(m.check&&!fin)sqGlow(m.check,'#ff1f2e',ss(at,at+.15,t)*(1-ss(e,e+.25,t))*pulse*1.4);
  if(fin&&P.mate)sqGlow(P.finalKing,'#ff1f2e',ss(at,at+.1,t)*(.8+.2*pulse)*1.3);
 });
 const a=dust.geometry.attributes;dd.forEach((d,i)=>{const y=((d.y+1.5+t*d.v)%9)-1.5,tw=.35+.65*Math.pow(.5+.5*Math.sin(t*d.f*2+d.p),2);a.position.setXYZ(i,d.x+Math.sin(t*.35+d.p)*.35,y,d.z+Math.cos(t*.3+d.p)*.35);const k=tw*ss(-1.5,-.5,y)*(1-ss(6,7.4,y));a.k.setXYZ(i,1.5*k,.85*k,.2*k);a.s.setX(i,d.s);});for(const k in a)a[k].needsUpdate=true;
 const s=t-T.hit,on=s>=0&&s<2.2;spk.visible=on;if(on){const b=spk.geometry.attributes;sk.forEach((p,i)=>{for(let j=0;j<TR;j++){const u=Math.max(s-j*.0075,0),n=i*TR+j,g=5.2,dr=(1-Math.exp(-u*1.5))/1.5;let y=.12+p.y*dr-g*u*u*.5;if(y<.03)y=.03+Math.abs(Math.sin(u*9+p.w*6))*.05;const l=clamp(1-s/p.l),k=l*l*(1-j/TR)*2.2;b.position.setXYZ(n,HIT.x+p.x*dr,y,HIT.z+p.z*dr);b.k.setXYZ(n,k*1.1,k*(.36+.30*p.w),k*(.05+.14*p.w*p.w));b.s.setX(n,p.s*(1-.08*j));}});for(const k in b)b[k].needsUpdate=true;}
 ring.visible=s>=0&&s<.6;if(ring.visible){ring.position.x=HIT.x;ring.position.z=HIT.z;ring.material.uniforms.r.value=(FLAT?.36:.62)*(1-Math.pow(1-s/.6,3));ring.material.uniforms.a.value=Math.pow(1-s/.6,1.6);}
 const bm=(ss(T.moves[mv.length-1][0]+.3,T.hit-.15,t)*.34*(t<T.hit)+(s>=0?1.1*Math.exp(-s*3.4):0));beam.visible=bm>.004;beam.position.x=HIT.x;beam.position.z=HIT.z;beam.material.uniforms.a.value=bm;
 burst.position.set(HIT.x,.9,HIT.z+.3);burst.intensity=s>=0?(FLAT?30:95)*Math.exp(-s*4.2)+3*Math.exp(-s*.8):0;
}
const cv=document.createElement('canvas');cv.width=W;cv.height=H;document.body.append(cv);const x2=cv.getContext('2d',{willReadFrequently:true,alpha:false});
// hareket bulanikligi: hizli karelerde cok ornek, duragan karelerde tek ornek
const SH=1/60,MB=window.MAXSUB??24,ref=[C3(-4,0,-4),C3(4,0,-4),C3(-4,0,4),C3(4,0,4),C3(0,0,0)];
const snap=(t,ts)=>{camera(t,ts);state(t);const v=[];ref.forEach(r=>v.push(r.clone().project(cam)));pcs.forEach(p=>v.push(p.g.visible?C3(0,1,0).applyMatrix4((p.g.updateMatrixWorld(),p.g.matrixWorld)).project(cam):null));return v;};
let skey='';
window.draw=(t)=>{
 const A=snap(t,t),B=snap(t+SH,t);let mx=0;A.forEach((a,i)=>{const b=B[i];if(a&&b&&Math.min(Math.abs(a.x),Math.abs(b.x))<1.3&&Math.min(Math.abs(a.y),Math.abs(b.y))<1.3)mx=Math.max(mx,Math.hypot((a.x-b.x)*W/2,(a.y-b.y)*H/2));});
 const n=Math.max(1,Math.min(MB,Math.ceil(mx/9)));fx(t);let c;
 R.setRenderTarget(acc);R.setClearColor(0,0);R.clear();
 for(let i=0;i<n;i++){const u=t+SH*i/n;c=camera(u,t);state(u);
  const k=pcs.map(p=>p.g.visible?p.g.position.toArray().concat(p.g.quaternion.toArray(),p.g.scale.y,FLAT?p.i.quaternion.toArray():[],FLAT?p.i.position.toArray():[]).flat().map(v=>v.toFixed(3)).join():'-').join('|');if(k!==skey){R.shadowMap.needsUpdate=true;skey=k;}
  R.autoClear=true;R.setRenderTarget(rt);R.render(scene,cam);R.autoClear=false;pass(mAcc,{t:rt.texture,z:rt.depthTexture,w:1/n},acc);}
 R.autoClear=true;
 pass(mBright,{t:acc.texture},B1[0]);bl(B1[0].texture,B1);pass(mCopy,{t:B1[0].texture},B2[0]);bl(B2[0].texture,B2);pass(mCopy,{t:B2[0].texture},B3[0]);bl(B3[0].texture,B3);
 if(c.ap>0)pass(mCopy,{t:acc.texture},half);
 const s=t-T.hit,hp=C3(HIT.x,.5,HIT.z).project(cam);
 pass(mFin,{t:acc.texture,h:half.texture,z:rt.depthTexture,b1:B1[0].texture,b2:B2[0].texture,b3:B3[0].texture,fd:c.fd,ap:c.ap,tm:(Math.round(t*30)%61)*.37,
  flash:s>=0?(FLAT?.6:1)*Math.exp(-s*11):0,ab:s>=0?.012*Math.exp(-s*6):0,dim:window.dimAt(t),gc:v2(hp.x*.5+.5,hp.y*.5+.5)},null);
 x2.drawImage(gl,0,0);window.overlay(x2,t);return n;
};
window.frame=(t,q=.93)=>{window.draw(t);return cv.toDataURL('image/jpeg',q).slice(23);};
window.READY=true;
