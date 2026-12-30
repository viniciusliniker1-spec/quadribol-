// O planador: haste de madeira laqueada com asas mecânicas douradas articuladas
import * as T from 'three';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lerp,clamp,damp,mix} from '../util.js';
const C=c=>new T.Color(c);
function pinta(g,cor,met,rug,time=0){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,c=C(cor),a=new Float32Array(n*3),m=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;m[i*3]=met;m[i*3+1]=rug;m[i*3+2]=time;}g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('mrt',new T.BufferAttribute(m,3));g.deleteAttribute('uv');return g;}
const eixo=(z)=>{const t=(z+1.05)/2.1;return[0,-.10+.12*Math.sin(t*Math.PI*.95)-.09*t*t+.10*Math.pow(t,6),z];}; // curva da haste
function haste(){const seg=26,rad=10,p=[],idx=[],g=new T.BufferGeometry();for(let i=0;i<=seg;i++){const z=-1.05+2.15*i/seg,[x,y]=eixo(z),t=i/seg,r=.030+.012*Math.sin(t*Math.PI)-.010*Math.pow(t,8)+(i===0?-.02:0);for(let k=0;k<rad;k++){const a=k/rad*Math.PI*2;p.push(x+Math.cos(a)*r*1.05,y+Math.sin(a)*r*1.2,z);}}for(let i=0;i<seg;i++)for(let k=0;k<rad;k++){const a=i*rad+k,b=i*rad+(k+1)%rad;idx.push(a,b,a+rad,b,b+rad,a+rad);}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return g;}
const em=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));return g;};
export const PUNHO={x:.235,y:.075,z:.60},PEDAL={x:.155,y:-.27,z:-.40},ASSENTO={y:.115,z:-.12},RAIZ={x:.055,y:.02,z:-.62};
export function geoPlanador(){const L=[];const ouro='#e0a63a',cou='#3a2114',mad='#5a1f14';
 L.push(pinta(haste(),mad,.0,.28,.0));
 for(const z of[-.9,-.44,.18,.40,.74,.98]){const [x,y]=eixo(z);L.push(pinta(em(new T.TorusGeometry(.043,.010,6,14),x,y,z,0,0,0,1,1.15,1),ouro,1,.25));}
 // proa: bico de ave
 {const [x,y]=eixo(1.05);const s=new T.Shape();s.moveTo(-.06,-.03);s.quadraticCurveTo(.02,.09,.16,.03);s.quadraticCurveTo(.28,-.02,.27,-.12);s.quadraticCurveTo(.20,-.05,.10,-.05);s.quadraticCurveTo(.02,-.06,-.06,-.03);L.push(pinta(em(new T.ExtrudeGeometry(s,{depth:.026,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:2,curveSegments:8}),x+.013,y+.01,.98,0,-Math.PI/2,0),ouro,1,.25));for(const k of[-1,1])L.push(pinta(em(new T.SphereGeometry(.016,8,6),k*.03,y+.045,1.06),'#8fe3ff',0,.05,2));}
 // guidão com punhos de couro
 {const [,y]=eixo(.60);L.push(pinta(em(new T.CylinderGeometry(.012,.012,.56,8),0,PUNHO.y,.60,0,0,Math.PI/2),'#b8892f',1,.3));L.push(pinta(em(new T.CylinderGeometry(.014,.018,PUNHO.y-y+.02,8),0,(PUNHO.y+y)/2,.60),ouro,1,.3));for(const k of[-1,1]){L.push(pinta(em(new T.CylinderGeometry(.021,.021,.13,10),k*PUNHO.x,PUNHO.y,.60,0,0,Math.PI/2),cou,0,.8));L.push(pinta(em(new T.SphereGeometry(.024,8,6),k*.305,PUNHO.y,.60),ouro,1,.25));}}
 // sela
 {const g=new T.SphereGeometry(1,16,10);const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(.075+.035*clamp(-z)),y*.034+z*z*.035,z*.21);}g.computeVertexNormals();L.push(pinta(em(g,0,.035,-.12),cou,0,.55));L.push(pinta(em(new T.TorusGeometry(.085,.007,5,16,Math.PI),0,.03,-.315,-.3,0,0,1,.55,1),ouro,1,.3));}
 // pedais
 L.push(pinta(em(new T.CylinderGeometry(.010,.010,.42,6),0,PEDAL.y,PEDAL.z,0,0,Math.PI/2),'#b8892f',1,.35));for(const k of[-1,1])L.push(pinta(em(new T.BoxGeometry(.012,.30,.022),k*.045,-.13,PEDAL.z+.02,.12,0,k*.13),ouro,1,.3));
 // cubo das asas
 L.push(pinta(em(new T.CylinderGeometry(.062,.062,.12,16),0,RAIZ.y,RAIZ.z,0,0,Math.PI/2),'#c98f2c',1,.28));for(const k of[-1,1]){L.push(pinta(em(new T.TorusGeometry(.05,.012,6,16),k*.066,RAIZ.y,RAIZ.z,0,Math.PI/2,0),'#ffd675',1,.2));L.push(pinta(em(new T.SphereGeometry(.024,10,8),k*.07,RAIZ.y,RAIZ.z),'#8fe3ff',0,.1,2));}
 // cauda de três penas rígidas
 for(const k of[-1,0,1])L.push(pinta(em(pena(),0,-.09,-1.0,.12+Math.abs(k)*.02,k*.42,k*.5,.62,1,.55),ouro,1,.32,1));
 const g=mergeGeometries(L);g.computeBoundingSphere();return g;}
function pena(){ // pena apontando para −z, comprimento 1
 const n=5,p=[],ix=[];const w=t=>.105*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.62)*(1-.25*t);for(let i=0;i<=n;i++){const t=i/n,W=i===n?.012:w(t),y=-.05*t*t;p.push(-W*.8,y-.012,-t, 0,y+.012*(1-t),-t, W*1.15,y-.020,-t);}
 for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=i*3+k;ix.push(a,a+1,a+3,a+1,a+4,a+3);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g;}
export function matPlanador(){const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,side:T.DoubleSide,envMapIntensity:1.25});
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 mrt;varying vec3 vM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=mrt;');s.fragmentShader='varying vec3 vM;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.x;').replace('#include <emissivemap_fragment>','if(vM.z>1.5)totalEmissiveRadiance+=diffuseColor.rgb*2.2;');};m.customProgramCacheKey=()=>'plan';return m;}
// uma só malha instanciada desenha as penas de todos os planadores
const NP=11,NS=8,NC=7,PORASA=NP+NS+NC;
export class Asas{
 constructor(n,o={}){this.n=n;const g=pena();const m=new T.MeshStandardMaterial({metalness:.92,roughness:.30,side:T.DoubleSide,envMapIntensity:1.35,color:'#ffffff'});this.brilho={value:new Float32Array(n)};
  g.setAttribute('ib',new T.InstancedBufferAttribute(new Float32Array(n*PORASA*2),1));
  m.onBeforeCompile=s=>{s.vertexShader='attribute float ib;varying float vB;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=ib;vT=-position.z;');s.fragmentShader='varying float vB;varying float vT;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vB*(.25+1.5*vT*vT);');};
  this.m=new T.InstancedMesh(g,m,n*PORASA*2);this.m.frustumCulled=false;this.m.castShadow=!!o.sombra;this.m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.est=[];for(let i=0;i<n;i++)this.est.push({ab:.5,fl:0,amp:.2,fase:i*1.7,br:0,tor:0,dE:0,dD:0});
  const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<this.m.count;i++)this.m.setMatrixAt(i,z);}
 cores(i,c1,c2){const g=['#ffcf6b','#f0b546','#ffd987'];for(let s=0;s<2;s++)for(let k=0;k<PORASA;k++){const o=(i*2+s)*PORASA+k;const c=k<NP?C(k%2?g[0]:g[1]).lerp(C(c1),.0):k<NP+NS?C(g[2]):C(c1).lerp(C('#ffd987'),.18);if(k<NP&&k>NP-4)c.lerp(C(c2),.55);this.m.setColorAt(o,c);}this.m.instanceColor.needsUpdate=true;}
 // abertura 0..1, batida, brilho; base = matriz do planador
 atualizar(i,base,o,dt){const e=this.est[i];e.ab=damp(e.ab,o.ab,9,dt);e.amp=damp(e.amp,o.amp,6,dt);e.fase+=dt*o.freq;e.br=damp(e.br,o.br||0,8,dt);e.tor=damp(e.tor,o.tor||0,9,dt);e.dE=damp(e.dE,o.dE||0,8,dt);e.dD=damp(e.dD,o.dD||0,8,dt);const esc=o.esc||1,ib=this.m.geometry.attributes.ib;
  for(let s=0;s<2;s++){const sg=s?-1:1;const ab=clamp(e.ab+(s?e.dD:e.dE),0,1.15);const bat=Math.sin(e.fase)*e.amp,batP=Math.sin(e.fase-.75)*e.amp;const die=.16+.22*ab+bat,die2=die*.55+batP*1.05-.05;
   // braço -> punho da asa
   const a1=lerp(1.22,.18,ab),a2=lerp(1.42,.50,ab),L1=.40*esc,L2=.46*esc; // ângulo para trás
   const x0=RAIZ.x+.02,y0=RAIZ.y,z0=RAIZ.z;const x1=x0+Math.cos(a1)*Math.cos(die)*L1,y1=y0+Math.sin(die)*L1,z1=z0-Math.sin(a1)*L1;const x2=x1+Math.cos(a2)*Math.cos(die2)*L2,y2=y1+Math.sin(die2)*L2,z2=z1-Math.sin(a2)*L2;
   for(let k=0;k<PORASA;k++){const id=(i*2+s)*PORASA+k;let u,ang,len,wid,px,py,pz,d,up=0;
    if(k<NP){u=k/(NP-1);const t=.10+.90*u;px=lerp(x1,x2,t);py=lerp(y1,y2,t);pz=lerp(z1,z2,t);ang=lerp(lerp(1.52,1.50,ab),lerp(1.50,.34,ab),Math.pow(u,1.15));len=(.62+.34*Math.sin(u*2.2))*esc;wid=.95;d=die2;up=.004*k;}
    else if(k<NP+NS){u=(k-NP)/(NS-1);px=lerp(x0,x1,u);py=lerp(y0,y1,u);pz=lerp(z0,z1,u);ang=lerp(1.60,1.50,u);len=(.40+.18*u)*esc;wid=1.0;d=die;up=-.004;}
    else{u=(k-NP-NS)/(NC-1);const t=u*1.75;px=t<1?lerp(x0,x1,t):lerp(x1,x2,t-1);py=t<1?lerp(y0,y1,t):lerp(y1,y2,t-1);pz=t<1?lerp(z0,z1,t):lerp(z1,z2,t-1);ang=lerp(1.60,lerp(1.5,.95,ab),u);len=(.27+.05*u)*esc;wid=1.15;d=lerp(die,die2,u);up=.018;pz+=.03;}
    // direção da pena no plano da asa, com diedro
    const dx=Math.cos(ang)*Math.cos(d),dy=Math.cos(ang)*Math.sin(d)-e.tor*.25*sg-.04,dz=-Math.sin(ang);const l=Math.hypot(dx,dy,dz);
    _z.set(-sg*dx/l,-dy/l,-dz/l);_y.set(-sg*Math.sin(d),Math.cos(d),0);_x.crossVectors(_y,_z).normalize();_y.crossVectors(_z,_x);
    _m.set(_x.x*wid*esc,_y.x,_z.x*len,sg*px,_x.y*wid*esc,_y.y,_z.y*len,py+up,_x.z*wid*esc,_y.z,_z.z*len,pz,0,0,0,1);_m.premultiply(base);this.m.setMatrixAt(id,_m);ib.array[id]=e.br*(k<NP?1:.55);}
   (e.pontas??=[new T.Vector3(),new T.Vector3()])[s].set(sg*(x2+.45*Math.cos(.34)*ab*esc),y2+.1*ab,z2-.55*esc).applyMatrix4(base);}
  this.sujo=true;}
 fim(){this.m.instanceMatrix.needsUpdate=true;this.m.geometry.attributes.ib.needsUpdate=true;}
}
const _x=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3(),_m=new T.Matrix4();
