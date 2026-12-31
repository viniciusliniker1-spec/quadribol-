// Monta um atleta completo: pele, uniforme, cabelo, óculos, em três níveis de detalhe
import * as T from 'three';
import {geometria,esqueleto,formar,pesos,malha} from './malha.js';import {pele,uniforme,textura} from './pintura.js';import {COR_CABELO} from './dna.js';import {mix} from '../util.js';
let C=null;
export const BORDA={value:new T.Color('#9fc4ff')},BORDAF={value:.34};
export async function comum(){if(C)return C;const [n,o,p]=await Promise.all([textura('kit_normal',false),textura('kit_orm',false),textura('pele_poros',false,26)]);return C={n,o,p};}
const borda=s=>{s.uniforms.bordaC=BORDA;s.uniforms.bordaF=BORDAF;s.fragmentShader='uniform vec3 bordaC;uniform float bordaF;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float bd=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),3.2);outgoingLight+=bordaC*bd*bordaF*(.45+.55*saturate(normal.y+.35));\n#include <opaque_fragment>');};
export function matPele(map){const m=new T.MeshStandardMaterial({map,normalMap:C.p,normalScale:new T.Vector2(.45,-.45),roughness:.56,metalness:0,envMapIntensity:.55});
 m.onBeforeCompile=s=>{borda(s);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float olho=step(.556,vMapUv.x)*step(.565,vMapUv.y);float roughnessFactor=mix(roughness,.06,olho);')
  .replace('#include <normal_fragment_maps>','vec3 nLiso=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nLiso,olho));')
  .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float crua=dot(geometryNormal,directLight.direction);vec3 irradiance=(vec3(dotNL)+vec3(.30,.085,.045)*(smoothstep(-.45,.25,crua)*(1.-smoothstep(.0,.75,crua))))*directLight.color;'));};m.customProgramCacheKey=()=>'pele';return m;}
export function matKit(map){const m=new T.MeshStandardMaterial({map,normalMap:C.n,normalScale:new T.Vector2(1.15,-1.15),roughnessMap:C.o,metalnessMap:C.o,aoMap:C.o,roughness:1,metalness:1,aoMapIntensity:.8,envMapIntensity:1,side:T.DoubleSide});m.onBeforeCompile=borda;m.customProgramCacheKey=()=>'kit';return m;}
export function matCabelo(map,cor){const m=new T.MeshStandardMaterial({map,color:new T.Color(cor),roughness:.52,metalness:.0,side:T.DoubleSide,alphaTest:.3,envMapIntensity:.5});
 m.onBeforeCompile=s=>{borda(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);float sob=step(.875,vMapUv.y);float l=tx.r;diffuseColor.rgb*=mix(.28+l*l*2.1,.42,sob);diffuseColor.a*=mix(tx.a,tx.a*1.25,sob);');};m.customProgramCacheKey=()=>'cabelo';return m;}
const BASEKIT=['traje','ombreiraE','ombreiraD','joelheira','cotoveleira','bracal','cinto','gola','luva','sapato','cano'];
export class Atleta{
 // o: {dna, idade, time, num, nome, niveis:[0|1|2], tamPele, tamKit, expr}
 static async criar(o){const a=new Atleta();await comum();const d=o.dna;a.o=o;const {P,J}=formar(pesos(d,o.idade||20));a.J=J;a.grupo=new T.Group();
  let pe=0;const b=malha().P.sapato;for(let i=0;i<b.nw;i++){const y=P[b.i[i*3]*3+1];if(y<pe)pe=y;}a.pe=pe-.03;a.altura=0;for(let i=1;i<P.length;i+=3)if(P[i]>a.altura)a.altura=P[i];a.altura-=a.pe;
  const B=esqueleto(J);a.ossos=B;a.b={};malha().ossos.forEach(([n],i)=>a.b[n]=B[i]);B[0].updateMatrixWorld(true);a.esq=new T.Skeleton(B);a.grupo.add(B[0]);
  const touca=d.touca&&!['afro01'].includes(d.cabelo),cab=touca?(['ponytail01','braid01','long01'].includes(d.cabelo)?null:null):d.cabelo;
  const cn=cab&&cab!=='raspado'?'cab_'+cab:'cab_nada',cor=COR_CABELO[d.corCabelo]||'#222',gris=Math.max(0,((o.idade||20)-33)/14)*.55;
  const [tp,tk,tc]=await Promise.all([pele(touca&&d.cabelo!=='raspado'?d:d,o.idade||20,o.tamPele||512),o.texKit||uniforme(o.time,{num:o.num,nome:o.nome||d.sobrenome,couro:o.couro,metal:o.metal},o.tamKit||512),textura(cn)]);
  a.mat={pele:matPele(tp),kit:matKit(tk),cabelo:matCabelo(tc,mix(cor,'#a9a6a0',gris))};
  const L={pele:['cabeca','dedos','olhos'],kit:[...BASEKIT,...(o.dorsal?['dorsal']:[]),...(touca?['touca']:[]),...(d.oculos&&!(cab==='afro01'&&d.oculos==='testa')?['oculos']:[])],cabelo:[...(cn!=='cab_nada'?[cn]:[]),'sob_'+(d.sobr||1),'cilios']};
  if(o.partes)Object.assign(L,o.partes);a.testa=d.oculos==='testa';a.lods=[];a.expr=o.expr?['ex.piscar','ex.sorriso','ex.esforco','ex.espanto']:null;
  // óculos na testa: gira as posições antes de montar
  for(const n of o.niveis||[1]){const g=new T.Group();for(const k in L){const G=geometria(P,d.sexo,L[k],n,1,k!=='kit'?a.expr:null);if(!G.index.count)continue;if(k==='kit'&&a.testa&&L.kit.includes('oculos'))subirOculos(G,L.kit,n,J);const m=new T.SkinnedMesh(G,a.mat[k]);m.bind(a.esq,new T.Matrix4());m.frustumCulled=false;m.castShadow=!!o.sombra;m.receiveShadow=!!o.recebe;m.name=k;g.add(m);if(a.expr&&k!=='kit'){m.morphTargetInfluences=[0,0,0,0];(a.faces??=[]).push(m);}}a.lods.push({n,g});a.grupo.add(g);}
  a.nivel(0);return a;}
 nivel(i){if(i===this.at)return;this.at=i;this.lods.forEach((l,k)=>l.g.visible=k===Math.min(i,this.lods.length-1));}
 rosto(k,v){if(this.faces)for(const m of this.faces)m.morphTargetInfluences[k]=v;}
 descartar(){this.lods.forEach(l=>l.g.traverse(m=>m.geometry?.dispose()));for(const k in this.mat){this.mat[k].map?.dispose();this.mat[k].dispose();}this.esq.dispose();}
}
function subirOculos(G,nomes,lod,J){ // desloca a peça "oculos" para a testa (última peça montada)
 const P=malha().P.oculos,L=P.l[lod],s=new Set(L);const n=s.size,p=G.attributes.position,N=G.attributes.normal,o=p.count-n,h=J[5],a=-.36,c=Math.cos(a),si=Math.sin(a);const cy=h[1]+.075,cz=h[2]+.03;
 for(let i=o;i<p.count;i++){let y=p.getY(i)-cy,z=p.getZ(i)-cz;const fr=Math.max(0,z)/.12;p.setY(i,cy+y*c-z*si+.004);p.setZ(i,cz+y*si+z*c+.010*fr);p.setX(i,p.getX(i)*1.02);const ny=N.getY(i),nz=N.getZ(i);N.setY(i,ny*c-nz*si);N.setZ(i,ny*si+nz*c);}
}
