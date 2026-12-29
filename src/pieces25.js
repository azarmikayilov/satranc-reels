// 2.5D taslar: ozgun siluetler, uc katman (kontur + dolgu + altin). Birim: 100 = bir kare
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const rr=(x,y,w,h,r)=>`M${x+r},${y} H${x+w-r} Q${x+w},${y} ${x+w},${y+r} V${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} H${x+r} Q${x},${y+h} ${x},${y+h-r} V${y+r} Q${x},${y} ${x+r},${y} Z`;
const ci=(x,y,r)=>`M${x-r},${y} A${r},${r} 0 1 1 ${x+r},${y} A${r},${r} 0 1 1 ${x-r},${y} Z`;
const base=(x,w)=>rr(x,80,w,12,4);
const D={
 p:{f:[ci(50,30,15.5),rr(33,48.5,34,7,3.2),'M42,59 H58 C60,66 65,70 69,76.5 H31 C35,70 40,66 42,59 Z',base(23,54)],g:[]},
 r:{f:['M25,13 H36.5 V20.5 H44 V13 H56 V20.5 H63.5 V13 H75 V32 L69,38 H31 L25,32 Z','M34,41.5 H66 L69.5,76.5 H30.5 Z',base(21,58)],g:[rr(33,65.5,34,4.5,1.5)]},
 b:{f:['M50,18.5 C60,26 68.5,36 67.5,47 C67,53 62.5,57 57.5,58.5 H42.5 C37.5,57 33,53 32.5,47 C31.5,36 40,26 50,18.5 Z M52.6,30 L49.6,32.6 L59,44.4 L62.4,41.6 Z',rr(34,62,32,6,2.8),'M41,71.5 H59 L66,76.5 H34 Z',base(21,58)],g:[ci(50,11,5.6)]},
 n:{f:['M75,76.5 H31 C31.5,65 40,58.5 46.5,49 C41,52.5 36.5,53 32.5,57 C28.5,61.5 23,63 18.8,58 C14.5,53 16,47.5 19,43.5 C24,37 26,31.5 31,25.5 C33,21.5 34.5,17.5 34,9 C40,11.5 44,14.5 47.5,18 C66,19.5 80.5,36 81,58 C81.2,65 79,71 75,76.5 Z M33.2,33.2 A3.3,3.3 0 1 0 39.8,33.2 A3.3,3.3 0 1 0 33.2,33.2 Z','M0,0'],g:[],extra:[base(21,60)],cut:['M52.5,25.5 C65,30 72.5,43 72,60 L75.4,60 C76.2,41 68,27 53.5,22 Z','M22.5,51.5 A1.9,1.9 0 1 0 26.3,51.5 A1.9,1.9 0 1 0 22.5,51.5 Z']},
 q:{f:['M16.5,33 L30.5,49 L32.6,24 L43.8,45.5 L50,19 L56.2,45.5 L67.4,24 L69.5,49 L83.5,33 L75,64 H25 Z','M27.5,71.5 H72.5 L75,76.5 H25 Z',base(19,62)],g:[ci(15.5,27.5,5.2),ci(32,17.5,5.2),ci(50,12,5.6),ci(68,17.5,5.2),ci(84.5,27.5,5.2),rr(27,65.8,46,4,1.6)]},
 k:{f:['M50,42 C55,30 72,26.5 81,36 C89.5,46.5 79.5,57 74,64 H26 C20.5,57 10.5,46.5 19,36 C28,26.5 45,30 50,42 Z','M27.5,71.5 H72.5 L75,76.5 H25 Z',base(19,62)],g:['M46,5 H54 V11.5 H61 V19 H54 V31 L50,35 L46,31 V19 H39 V11.5 H46 Z',rr(27,65.8,46,4,1.6)]},
};
const L=new SVGLoader();
const shapes=ds=>ds.filter(d=>d.length>6).flatMap(d=>L.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`).paths.flatMap(p=>SVGLoader.createShapes(p)));
const ex=(sh,z,depth,bev,off)=>{if(!sh.length)return null;const g=mergeGeometries(sh.map(s=>{const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelOffset:off-bev,bevelSegments:4,curveSegments:14});g.deleteAttribute('uv');return g;}));
 // svg (y asagi) -> taban y=0'da, yukari +y, kalinlik +z
 g.applyMatrix4(new THREE.Matrix4().makeScale(.01,-.01,.01));const p=g.attributes.position,i=g.index;if(i){for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+1));i.setX(k+1,a);}}else for(let k=0;k<p.count;k+=3)for(const at of[p,g.attributes.normal])for(const c of['X','Y','Z']){const a=at['get'+c](k),b=at['get'+c](k+1);at['set'+c](k,b);at['set'+c](k+1,a);}
 g.translate(-.5,.92,z);return g;};
const solid=ss=>ss.map(s=>{const o=s.clone();o.holes=[];return o;});
export function makeGeos25(){const G={};for(const t in D){const d=D[t],all=[...d.f,...(d.extra||[]),...d.g];const fill=shapes([...d.f,...(d.extra||[])]);
 G[t]={h:.92,r:.30,line:ex(solid(shapes(all)),.02,9,1.4,3.6),body:ex(fill,.115,3.2,1.5,0),gold:d.g.length?ex(shapes(d.g),.115,4.2,1.5,0):null,cut:d.cut?ex(shapes(d.cut),.150,2.0,.2,0):null};}
 return G;}
