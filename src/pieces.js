import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(x,y)=>new THREE.Vector2(x,y);
const lathe=(pts,seg=56)=>new THREE.LatheGeometry(pts.map(p=>V(...p)),seg);
function curve(pts,n=26){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal');return c.getPoints(n).map(p=>[Math.max(p.x,0),p.y]);}
const base=(r)=>[[0,0],[r-.02,0],[r,.02],[r,.06],[r-.015,.085],[r-.05,.10],[r-.05,.115],...curve([[r-.05,.115],[r-.04,.145],[r-.06,.175],[r-.12,.20]],8)];
const torus=(R,r,y)=>{const g=new THREE.TorusGeometry(R,r,12,56);g.rotateX(Math.PI/2);g.translate(0,y,0);return g;};
const sphere=(r,x,y,z)=>{const g=new THREE.SphereGeometry(r,24,18);g.translate(x,y,z);return g;};
const clean=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);return g;};
const merge=a=>mergeGeometries(a.map(clean));
function dec(m){const b=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(b(m.p,Float32Array),3));g.setAttribute('normal',new THREE.BufferAttribute(b(m.n,Float32Array),3));g.setIndex(new THREE.BufferAttribute(b(m.i,Uint32Array),1));return g;}
export function makeGeos(models){
  const G={};
  G.p={h:.86,r:.29,body:merge([lathe([...base(.29),...curve([[.17,.20],[.125,.29],[.095,.42],[.09,.50]],14),[.17,.505],[.185,.525],[.17,.55],[.10,.56]]),sphere(.175,0,.70,0)]),gold:merge([torus(.245,.017,.108)])};
  // KALE
  const rk=[lathe([...base(.34),...curve([[.22,.20],[.185,.32],[.175,.50],[.185,.64]],14),[.25,.67],[.27,.70],[.27,.86],[.185,.86],[.185,.78],[0,.78]])];
  for(let i=0;i<6;i++){const s=new THREE.Shape(),a=i*Math.PI/3,w=.36;s.absarc(0,0,.262,a-w,a+w,false);s.absarc(0,0,.193,a+w,a-w,true);
    const g=new THREE.ExtrudeGeometry(s,{depth:.13,bevelEnabled:true,bevelSize:.008,bevelThickness:.012,bevelSegments:2,curveSegments:10});g.rotateX(-Math.PI/2);g.translate(0,.85,0);rk.push(g);}
  G.r={h:1.0,r:.34,body:merge(rk),gold:merge([torus(.292,.018,.108),torus(.262,.017,.685),torus(.268,.016,.855)])};
  // AT
  G.n={h:1.36,r:.34,body:merge([lathe([...base(.34),[.0,.215]]),dec(models.knight)]),gold:merge([torus(.292,.018,.108),sphere(.028,.165,.925,.118),sphere(.028,.165,.925,-.118)])};
  // FIL
  G.b={h:1.42,r:.32,body:merge([lathe([...base(.32),...curve([[.19,.20],[.135,.32],[.10,.52],[.095,.72]],16),[.19,.735],[.205,.76],[.19,.785],[.12,.80],[.12,.84]]),dec(models.bishop)]),
    gold:merge([torus(.272,.018,.108),torus(.195,.017,.76),sphere(.048,0,1.365,0)])};
  // VEZIR
  const q=lathe([...base(.37),...curve([[.24,.20],[.165,.36],[.12,.62],[.115,.92]],18),[.215,.935],[.235,.965],[.215,.995],[.13,1.01],...curve([[.13,1.02],[.15,1.12],[.20,1.25],[.285,1.38]],12),[.265,1.395],[.23,1.36],...curve([[.23,1.36],[.16,1.36],[.08,1.42],[0,1.44]],8)],96);
  {const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(y>1.2&&r>.17){const a=Math.atan2(z,x),k=Math.min((y-1.2)/.18,1);const c=Math.pow(Math.abs(Math.sin(a*4)),.8);p.setY(i,y+k*(.10*(1-c)-.03));p.setX(i,x*(1+k*.07*(1-c)));p.setZ(i,z*(1+k*.07*(1-c)));}}q.computeVertexNormals();}
  const qg=[torus(.322,.019,.108),torus(.225,.018,.965),sphere(.068,0,1.50,0)];
  for(let i=0;i<8;i++){const a=i*Math.PI/4;qg.push(sphere(.032,Math.cos(a)*.30,1.475,Math.sin(a)*.30));}
  G.q={h:1.56,r:.37,body:merge([q]),gold:merge(qg)};
  // SAH
  const k=lathe([...base(.38),...curve([[.25,.20],[.175,.38],[.135,.66],[.13,1.0]],18),[.23,1.015],[.25,1.05],[.23,1.085],[.145,1.10],...curve([[.145,1.11],[.17,1.22],[.215,1.36],[.245,1.44]],10),[.25,1.47],[.235,1.50],...curve([[.235,1.50],[.16,1.56],[.07,1.59],[0,1.60]],8)]);
  const s=new THREE.Shape();const a=.045,b=.085,L=.17,H=.38;
  [[-b,0],[-a,.13],[-L,.10],[-L,.28],[-a,.25],[-b,H],[b,H],[a,.25],[L,.28],[L,.10],[a,.13],[b,0]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));
  const c=new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.018,bevelThickness:.035,bevelSegments:4});c.translate(0,1.58,-.025);c.rotateX(-.22);c.translate(0,.04,.35);
  G.k={h:1.89,r:.38,body:merge([k]),gold:merge([torus(.332,.020,.108),torus(.24,.019,1.05),torus(.245,.017,1.47),c])};
  return G;
}
