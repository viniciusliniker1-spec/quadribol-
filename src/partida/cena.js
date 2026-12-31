// Cena 3D da partida: liga o motor (sim) aos atletas, asas, efeitos e câmera
import * as T from 'three';import {carregarCeu} from '../mundo/ceu.js';import {Arena} from '../mundo/arena.js';import {geoPlanador,matPlanador,Asas} from '../mundo/planador.js';import {Particulas,Fitas,Faixas,Raio,Cometa,clima,Vento,orbe} from '../mundo/efeitos.js';import {Atleta,BORDA,BORDAF} from '../atletas/atleta.js';import {Animador} from '../atletas/anim.js';import {CAMPO} from './sim.js';import {clamp,lerp,damp,angd,suave,TAU,mix} from '../util.js';
const V=T.Vector3,_a=new V(),_b=new V(),_c=new V(),_d=new V(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler();
const CAMPOS=['x','y','z','vx','vy','vz','pitch','yr','esp','deriva','ta','carga'];
export function quadro(M){return{t:M.t,a:M.a.map(a=>({x:a.p.x,y:a.p.y,z:a.p.z,vx:a.v.x,vy:a.v.y,vz:a.v.z,yaw:a.yaw,pitch:a.pitch,yr:a.yr,esp:a.esp,turbo:a.turbo,deriva:a.deriva,acao:a.acao,ta:a.ta,da:a.da,ax:a.ad.x,ay:a.ad.y,az:a.ad.z,gs:a.giroS||1,carga:a.carregando?a.carga:0,brilho:a.brilho,tonto:a.at0>0,imp:a.imp>0,vac:a.vacuo})),b:{x:M.bola.p.x,y:M.bola.p.y,z:M.bola.p.z,dono:M.bola.dono?M.bola.dono.i:-1,tipo:M.bola.tipo,perf:M.bola.perf,dou:M.bola.dourado},c:{on:M.cometa.on,p:{...M.cometa.p},v:{...M.cometa.v}},r:M.raios.map(r=>({p:{...r.p},v:{...r.v}}))};}
function entre(A,B,k){const o={...B,a:B.a.map((b,i)=>{const a=A.a[i];if(Math.abs(a.x-b.x)+Math.abs(a.z-b.z)>9)return b;const r={...b};for(const c of CAMPOS)if(!(c==='ta'&&a.acao!==b.acao))r[c]=lerp(a[c],b[c],k);r.yaw=a.yaw+angd(a.yaw,b.yaw)*k;return r;})};const d=Math.abs(A.b.x-B.b.x)+Math.abs(A.b.y-B.b.y)+Math.abs(A.b.z-B.b.z);if(d<12)o.b={...B.b,x:lerp(A.b.x,B.b.x,k),y:lerp(A.b.y,B.b.y,k),z:lerp(A.b.z,B.b.z,k)};return o;}
export const QUAL=[{nome:'Leve',px:1,sombra:0,torc:0,vento:22},{nome:'Médio',px:1.5,sombra:1024,torc:1,vento:36},{nome:'Alto',px:2,sombra:2048,torc:2,vento:52}];
export class Cena{
 // o: {R, M, clima, times, q, prog(f,txt), semente, festa}
 static async criar(o){const S=new Cena();S.o=o;S.M=o.M;const R=S.R=o.R,q=o.q,Q=QUAL[q];const s=S.s=new T.Scene();const pg=o.prog||(()=>{});
  pg(.05,'Abrindo o céu');S.ceu=await carregarCeu(R,o.clima);const C=S.ceu.C;s.add(S.ceu.malha);s.environment=S.ceu.env;s.environmentIntensity=.55;s.fog=new T.Fog(C.neb,o.clima==='tormenta'||o.clima==='neve'?70:140,o.clima==='tormenta'||o.clima==='neve'?380:520);S.exp=C.exp;BORDA.value.set(C.borda);BORDAF.value=o.clima==='noite'?.55:.36;
  const l=S.sol=new T.DirectionalLight(C.corSol,C.int);s.add(l,l.target);s.add(new T.HemisphereLight(C.amb,C.chao,C.ambI));if(Q.sombra){R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;l.castShadow=true;l.shadow.mapSize.set(Q.sombra,Q.sombra);const k=l.shadow.camera;k.left=k.bottom=-24;k.right=k.top=24;k.near=10;k.far=190;l.shadow.bias=-.0006;l.shadow.normalBias=.035;}else R.shadowMap.enabled=false;
  pg(.14,'Levantando a arena');await pausa();S.arena=await Arena.criar({ceu:S.ceu,clima:o.clima,times:o.times.map(t=>t.t),q,semente:o.semente,festa:o.festa});s.add(S.arena.g);
  // atletas
  const n=S.M.a.length;S.at=[];S.gp=geoPlanador();S.mp=matPlanador();S.plan=new T.InstancedMesh(S.gp,S.mp,n);S.plan.frustumCulled=false;S.plan.castShadow=!!Q.sombra;s.add(S.plan);S.asas=new Asas(n,{sombra:!!Q.sombra});s.add(S.asas.m);S.faixas=new Faixas(n,8,{sombra:!!Q.sombra});s.add(S.faixas.m);
  for(let i=0;i<n;i++){const a=S.M.a[i],t=o.times[a.eq].t,eu=a===S.M.eu;pg(.2+.72*i/n,`Vestindo ${a.d.nome}`);
   const at=await Atleta.criar({dna:a.d.dna,idade:a.d.idade||20,time:t,num:a.d.num,nome:a.d.nome,niveis:eu?[q?0:1,1,2]:[1,2],tamPele:eu&&q?1024:512,tamKit:eu&&q?1024:512,sombra:!!Q.sombra,expr:eu,couro:i%5});
   const g=new T.Group();g.rotation.order='YXZ';g.add(at.grupo);s.add(g);const an=new Animador(at);S.at.push({at,g,an,eu,eq:a.eq,esc:clamp(at.altura/1.74,.76,1.12),bank:0,pit:0,roll:0,ex:{}});S.asas.cores(i,a.d.plan?.c1||t.c1,a.d.plan?.c2||t.c2);S.faixas.cores(i,lumi(t.c2)>.12?t.c2:t.c3,'#e8b64a');await pausa();}
  // sombra de contato no chão
  {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);S.blob=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,fog:false}),n+1);S.blob.frustumCulled=false;S.blob.renderOrder=1;s.add(S.blob);}
  S.bola=new T.Mesh(orbe(),S.mp);S.bola.castShadow=!!Q.sombra;s.add(S.bola);S.halo=new T.Sprite(new T.SpriteMaterial({color:'#59b8ff',blending:T.AdditiveBlending,depthWrite:false,transparent:true,map:(await import('../mundo/efeitos.js')).brilhoTx()}));S.halo.scale.setScalar(1.5);s.add(S.halo);
  S.pt=new Particulas(q?800:360);s.add(S.pt.m);S.rast=new Fitas(n*2,q?16:9,{larg:.022});for(let i=0;i<n;i++){const t=o.times[S.M.a[i].eq].t;for(let e=0;e<2;e++)S.rast.cor[i*2+e].set(mix(lumi(t.c1)>.2?t.c1:t.c2,'#ffffff',.35));}s.add(S.rast.m);S.rb=new Fitas(1,18,{larg:.17,forte:1});s.add(S.rb.m);S.rx=new Raio(6);s.add(S.rx.g);S.com=new Cometa();s.add(S.com.g);S.vento=new Vento(Q.vento);s.add(S.vento.m);
  if(o.clima==='tormenta')S.cl=clima('chuva',q?1500:600);else if(o.clima==='neve')S.cl=clima('neve',q?1100:500);else if(o.clima!=='noite')S.cl=clima('petala',q?90:40);if(S.cl)s.add(S.cl);
  // nuvens de carga: fôlego para todos, raio extra para a posição Raio
  S.nuv=S.M.nuvens.map(p=>{const g=new T.Group();g.position.set(p.x,p.y,p.z);for(let i=0;i<7;i++){const m=new T.Sprite(new T.SpriteMaterial({map:S.halo.material.map,color:i<5?'#6d7f9c':'#8fdcff',transparent:true,depthWrite:false,opacity:i<5?.75:.6,blending:i<5?T.NormalBlending:T.AdditiveBlending}));const a=i*1.3;m.position.set(Math.cos(a)*1.5*(i<5),Math.sin(a*2)*.6,Math.sin(a)*1.5*(i<5));m.scale.setScalar(i<5?4.2:3.2);g.add(m);}s.add(g);return g;});
  // marcador do jogador/alvo
  S.anel=new T.Mesh(new T.RingGeometry(.82,.95,40),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.0,depthTest:false,side:T.DoubleSide,fog:false}));S.anel.renderOrder=8;s.add(S.anel);
  S.cam=new T.PerspectiveCamera(66,1,.12,900);S.k={yaw:0,pitch:0,p:new V(),fov:66,tr:0,dist:6.4,ini:true};S.hist=[];S.tr=0;S.hype=[.25,.25];S.fala=0;S.modo='jogo';S.tm=0;S.sac=0;
  pg(.95,'Afinando os sinos');S.tamanho();S.atualizar(quadro(S.M),1/60);R.toneMappingExposure=S.exp;await R.compileAsync(s,S.cam);pg(1,'Pronto');return S;}
 tamanho(){const w=innerWidth,h=innerHeight;this.cam.aspect=w/h;this.cam.updateProjectionMatrix();const px=this.R.getPixelRatio()*h;this.pt.m.material.uniforms.h.value=px*.75;if(this.cl)this.cl.material.uniforms.h.value=px*.75;}
 lembrar(){this.hist.push(quadro(this.M));if(this.hist.length>330)this.hist.shift();}
 // ----------------------------------------------- corpo de cada atleta
 atualizar(Q,dt){this.Q=Q;const M=this.M,n=Q.a.length;this.t=(this.t||0)+dt;const bw=_c.set(Q.b.x,Q.b.y,Q.b.z).clone();this.rast.tique(dt);
  for(let i=0;i<n;i++){const o=Q.a[i],A=this.at[i],g=A.g,guard=M.a[i].pos==='guardiao';const d=this.cam?_a.set(o.x,o.y,o.z).distanceTo(this.cam.position):10;
   let bank=-Math.tanh(o.yr*.34)*.80*(1+.22*o.deriva);if(guard){const lx=o.vx*Math.cos(o.yaw)-o.vz*Math.sin(o.yaw);bank=clamp(-lx*.045,-.6,.6);}
   A.bank=damp(A.bank,bank,8,dt);A.pit=damp(A.pit,o.pitch,16,dt);let roll=0;if(o.acao==='giro'){const u=clamp(o.ta/o.da),e=u<.5?2*u*u:1-2*(1-u)*(1-u);roll=-o.gs*TAU*e;}else if(o.tonto){A.giro=(A.giro||0)+dt*(o.acao==='atingido'?7:0);roll=Math.sin(o.ta*9)*.55*Math.max(0,1-o.ta/(o.da||1));}
   g.position.set(o.x,o.y,o.z);g.rotation.set(-A.pit-(o.acao==='atingido'?.35*Math.sin(o.ta*6)*(1-o.ta/o.da):0),o.yaw,A.bank+roll);g.updateMatrix();g.updateMatrixWorld(true);
   // LOD e corte por campo de visão
   A.bs??=new T.Sphere(new V(),2.6);A.bs.center.copy(g.position);const ve=!this.fru||this.fru.intersectsSphere(A.bs)||(this.foco&&g.position.distanceTo(this.foco)<20);A.at.grupo.visible=ve&&!M.a[i].off;
   const nv=A.eu&&A.at.lods.length>2?(d<14?0:d<30?1:2):(d<20?0:1);A.at.nivel(this.modo!=='jogo'&&d<12?0:nv);const perto=d<75;
   // entrada da animação
   const inv=_q.copy(g.quaternion).invert();const e=A.ex;e.esp=o.esp;e.turbo=o.turbo||o.imp;e.freio=o.deriva>.45||(guard&&!o.acao&&false);e.yr=guard?clamp(-(o.vx*Math.cos(o.yaw)-o.vz*Math.sin(o.yaw))*.10,-2,2)*-1:o.yr;e.pitch=o.pitch;e.tem=Q.b.dono===i;e.carga=o.carga;e.acao=o.acao==='giro'?null:o.acao;e.ta=o.ta;e.da=o.da;(e.dir??=new V()).set(o.ax,o.ay,o.az);if(e.dir.lengthSq()>1e-6)e.dir.normalize().applyQuaternion(inv);
   const ol=(e.olhar??=new V());if(Q.c.on&&M.a[i].pos==='cacador')ol.set(Q.c.p.x-o.x,Q.c.p.y-o.y,Q.c.p.z-o.z);else if(e.tem)ol.set(CAMPO.ARCOS[0].x*0,24-o.y,(M.a[i].eq?-1:1)*CAMPO.Z-o.z);else ol.set(bw.x-o.x,bw.y-o.y,bw.z-o.z);if(this.foto===i)ol.copy(this.cam.position).sub(_d.set(o.x,o.y,o.z));ol.normalize().applyQuaternion(inv);if(ol.z<-.2&&this.foto!==i){ol.set(clamp(ol.x*2,-1,1),ol.y,.5).normalize();}
   (e.gv??=new V()).set(-o.vx,-o.vy,-o.vz).applyQuaternion(inv);e.humor=o.acao?.startsWith('com')?1:o.acao==='lamenta'?-1:0;e.esforco=o.turbo||o.carga>.3?.8:0;
   if(perto||i%3===(this.fr||0)%3)A.an.atualizar(e,perto?dt:dt*3);
   // planador
   const sc=A.esc;this.plan.setMatrixAt(i,_m.compose(g.position,g.quaternion,_a.set(sc,sc,sc)));
   const ab=o.acao==='giro'?.05:o.deriva>.4||guard?1:o.turbo?.10:clamp(.72-o.esp*.012+Math.max(0,o.pitch)*.3,.3,1),su=o.pitch>.15||o.esp<14||guard;this.asas.atualizar(i,_m,{ab:o.brilho>0?Math.max(ab,.55):ab,amp:o.imp?.55:o.turbo?.05:su?.30:.10,freq:o.imp?26:guard?11:su?13:6,br:o.brilho>0?1.5:o.turbo?.30:o.imp?.8:0,tor:clamp(o.yr*.35,-1,1),dE:clamp(o.yr*.10,-.3,.3),dD:clamp(-o.yr*.10,-.3,.3)},dt);
   // faixa da cintura presa ao quadril
   const qd=A.at.ossos[0];qd.updateWorldMatrix(true,false);if(perto)this.faixas.atualizar(i,qd.matrixWorld,dt,A.at.altura/1.75);
   const pw=this.asas.est[i].pontas,al=(o.turbo?.42:o.imp?.8:clamp((o.esp-20)*.03,0,.10))*(o.brilho>0?1.8:1);for(let k=0;k<2;k++)this.rast.empurra(i*2+k,pw[k].x,pw[k].y,pw[k].z,al);
   if(o.brilho>0&&Math.random()<dt*46)this.pt.solta(pw[Math.random()<.5?0:1],_a.set((Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2),'#ffcf4a',.22,.8,1);
   const h=clamp(1-o.y/46);this.blob.setMatrixAt(i,_m.makeScale(2.2+o.y*.05,1,2.2+o.y*.05).setPosition(o.x-this.ceu.sol.x*o.y*.25,.06+i*.002,o.z-this.ceu.sol.z*o.y*.25));this.blob.setColorAt&&0;A.h=h;}
  this.fr=(this.fr||0)+1;this.plan.instanceMatrix.needsUpdate=true;this.asas.fim();this.faixas.fim();
  // bola
  const b=this.bola;if(Q.b.dono>=0){const A=this.at[Q.b.dono];b.position.copy(A.an.palmaD).applyMatrix4(A.g.matrixWorld);b.scale.setScalar(1);}else{_a.set(Q.b.x,Q.b.y,Q.b.z);if(b.position.distanceTo(_a)<3.5&&Q.b.tipo!=='gol')b.position.lerp(_a,1-Math.exp(-26*dt));else b.position.copy(_a);b.scale.setScalar(1.18);}
  b.rotation.x+=dt*(Q.b.dono>=0?.8:13);b.rotation.y+=dt*3;this.halo.position.copy(b.position);const forte=Q.b.tipo==='arremesso';this.halo.material.color.set(Q.b.dou?'#ffc640':forte&&Q.b.perf?'#ffb347':'#59b8ff');this.halo.scale.setScalar(Q.b.dono>=0?1.1:forte?2.6:1.9);this.blob.setMatrixAt(n,_m.makeScale(1,1,1).setPosition(b.position.x,.09,b.position.z));this.blob.instanceMatrix.needsUpdate=true;
  this.rb.tique(dt,1/60);this.rb.cor[0].set(Q.b.dou?'#ffb326':Q.b.perf&&forte?'#ff8f2e':'#4fb4ff');this.rb.larg[0]=forte?.24:.13;this.rb.empurra(0,b.position.x,b.position.y,b.position.z,Q.b.dono>=0?.0:.9);if(forte&&(Q.b.perf||Q.b.dou)&&Math.random()<dt*90)this.pt.solta(b.position,_a.set((Math.random()-.5)*3,(Math.random()-.5)*3,(Math.random()-.5)*3),'#ffb347',.3,.5,2);
  this.nuv.forEach((g,i)=>{const v=M.nuvT[i]<=M.t,k=g.k=damp(g.k??1,v?1:0,3,dt);g.visible=k>.03;g.scale.setScalar(k*(1+.06*Math.sin(this.t*3+i)));g.children[5].material.opacity=g.children[6].material.opacity=Math.random()<.12?.95:.18;});
  this.arena.atualizar(dt,this.hype);this.pt.atualizar(dt);
 }
 // desenha o que depende da câmera e renderiza
 desenhar(dt){const c=this.cam;this.rast.desenha(c.position);this.rb.desenha(c.position);this.rx.atualizar(this.Q.r,dt,c.position);this.com.atualizar(this.Q.c,dt,c.position,this.pt);if(this.cl)this.cl.atualizar(dt,c.position,this.k.v||_a.set(0,0,0));
  if(this.sol.castShadow){const f=this.foco||c.position;const s=2*24/this.sol.shadow.mapSize.x*4;_a.set(Math.round(f.x/s)*s,Math.max(0,f.y-9),Math.round(f.z/s)*s);this.sol.target.position.copy(_a);this.sol.position.copy(_a).addScaledVector(this.ceu.sol,95);}else this.sol.position.copy(this.ceu.sol).multiplyScalar(90);
  if(this.o.clima==='tormenta'){this.rel=(this.rel??4)-dt;let v=0;if(this.rel<0){v=this.rel>-.07||(this.rel<-.14&&this.rel>-.22)?1:Math.max(0,1+this.rel*2.2)*.4;if(this.rel<-.6){this.rel=6+Math.random()*9;}if(!this.trov){this.trov=1;this.o.som?.('trovao');}}else this.trov=0;this.ceu.clarao(v*1.4);this.R.toneMappingExposure=this.exp*(1+v*.5);}
  c.updateMatrixWorld();(this.fru??=new T.Frustum()).setFromProjectionMatrix(_m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));this.R.render(this.s,c);}
 // ----------------------------------------------- câmeras
 tremer(f){this.sac=Math.min(1.2,this.sac+f);}
 camJogo(dt,voo){const o=this.Q.a[this.M.eu.i],k=this.k,ret=innerHeight>innerWidth,g=this.M.eu.pos==='guardiao';
  // de linha: a câmera é a do voo, sempre atrás, sem puxar para a bola. Guardião: olha o campo e acompanha a bola
  let yaw=voo.yaw,pit=voo.cam;if(g){const s=this.M.dirZ(this.M.eu.eq);const dx=this.Q.b.x-o.x,dz=Math.max(12,Math.abs(this.Q.b.z-o.z));yaw=(s>0?0:Math.PI)+Math.atan2(dx*s*.45,dz)*s*1;pit=clamp((this.Q.b.y-o.y)/dz*.4,-.2,.25);}
  if(k.ini){k.yaw=yaw;k.pitch=pit;k.p.set(o.x,o.y,o.z);k.ini=false;k.v=new V();}
  if(g){k.yaw+=angd(k.yaw,yaw)*(1-Math.exp(-5*dt));k.pitch=damp(k.pitch,pit,5,dt);}else{k.yaw=yaw;k.pitch=pit;}
  k.p.x=damp(k.p.x,o.x,22,dt);k.p.y=damp(k.p.y,o.y,16,dt);k.p.z=damp(k.p.z,o.z,22,dt);k.v.set(o.vx,o.vy,o.vz);
  const tb=o.turbo||o.imp?1:0;k.tr=damp(k.tr,tb,4,dt);k.dist=damp(k.dist,(g?7.4:ret?6.7:6.0)+k.tr*.9+(o.carga>0?-1.0:0),4.5,dt);const fov=(ret?70:58)+k.tr*13+clamp(o.esp-20,0,16)*.35-(o.carga>0?6:0);k.fov=damp(k.fov,fov,4.5,dt);
  const cp=Math.cos(k.pitch),dx=Math.sin(k.yaw)*cp,dy=Math.sin(k.pitch),dz=Math.cos(k.yaw)*cp;const alt=g?1.6:ret?2.35:1.95;const c=this.cam;c.position.set(k.p.x-dx*k.dist,k.p.y-dy*k.dist+alt,k.p.z-dz*k.dist);
  // não atravessa o chão nem a arquibancada
  c.position.y=Math.max(1.2,c.position.y);const q=(c.position.x/61)**2+(c.position.z/103)**2;if(q>1){const s=1/Math.sqrt(q);c.position.x*=s;c.position.z*=s;}
  for(const f of this.arena.fach)f.f.visible=!(Math.abs(c.position.z)>CAMPO.Z-.8&&Math.sign(c.position.z)===f.s&&Math.abs(c.position.x)<20);
  this.sac=Math.max(0,this.sac-dt*2.6);const s2=this.sac*this.sac*.35+k.tr*.012,t=this.t*31;c.position.x+=Math.sin(t*1.1)*s2;c.position.y+=Math.sin(t*1.7+1)*s2;
  _a.set(k.p.x+dx*13,k.p.y+dy*13+(g?(ret?1:.7):ret?-1.7:-.3),k.p.z+dz*13);c.up.set(0,1,0);c.lookAt(_a);const A=this.at[this.M.eu.i];k.rz=damp(k.rz||0,A.bank*(g?.03:.09),5,dt);c.rotateZ(k.rz);c.fov=k.fov;c.updateProjectionMatrix();this.foco=_b.set(k.p.x+dx*10,k.p.y,k.p.z+dz*10).clone();this.vento.atualizar(dt,c,o.esp,k.tr*(o.esp>24?1:.3));this.foto=-1;}
 // enquadramento de um atleta de frente, para apresentação e comemoração
 camAtleta(i,t,dt,o={}){const a=this.Q.a[i],c=this.cam,g=this.at[i],w=(o.ang??.5)+t*(o.gira??.25),d=(o.dist??2.5)*(innerHeight>innerWidth?1.18:1);_a.set(Math.sin(a.yaw+w)*d,(o.alt??.45)+Math.sin(t*.7)*.08,Math.cos(a.yaw+w)*d);c.position.set(a.x+_a.x,Math.max(1.3,a.y+_a.y),a.z+_a.z);c.up.set(0,1,0);const h=g.an.g.peito.p.y;c.lookAt(a.x,a.y+h*.85+(o.sobe??.1),a.z);c.fov=o.fov??38;c.updateProjectionMatrix();this.foto=o.olha===false?-1:i;this.foco=_b.set(a.x,a.y,a.z).clone();this.vento.m.visible=false;for(const f of this.arena.fach)f.f.visible=true;this.k.ini=true;}
 // último recurso em aparelho lento: abre mão da sombra dinâmica
 aliviar(){if(!this.sol.castShadow)return false;this.sol.castShadow=false;return true;}
 camLivre(p,a,f=50){const c=this.cam;c.position.copy(p);c.up.set(0,1,0);c.lookAt(a);c.fov=f;c.updateProjectionMatrix();this.foco=new V().copy(a);this.vento.m.visible=false;this.foto=-1;for(const x of this.arena.fach)x.f.visible=true;this.k.ini=true;}
 camRepete(Q,t,G){ // atrás e ao lado da bola, olhando para o sino
  const b=Q.b,s=Math.sign(G.z),c=this.cam;const k=suave(0,1,t);const ld=G.x>=0?1:-1;_a.set(lerp(b.x+5*ld,G.x+15*ld,k),lerp(b.y+3,G.y+4,k),lerp(b.z-s*10,G.z-s*31,k));const qe=(_a.x/58)**2;if(qe>1)_a.x/=Math.sqrt(qe);if(this.modoAnt!=='repete')c.position.copy(_a);else c.position.lerp(_a,.12);c.up.set(0,1,0);const wl=lerp(.35,.72,k);_b.set(lerp(b.x,G.x,wl),lerp(b.y,G.y,wl),lerp(b.z,G.z,wl));c.lookAt(_b);c.fov=damp(c.fov,innerHeight>innerWidth?58:44,3,.016);c.updateProjectionMatrix();this.foco=_b.clone();this.vento.m.visible=false;this.foto=-1;for(const f of this.arena.fach)f.f.visible=true;this.k.ini=true;}
 emHist(t){const h=this.hist;if(h.length<2)return null;for(let i=h.length-1;i>0;i--)if(h[i-1].t<=t)return entre(h[i-1],h[i],clamp((t-h[i-1].t)/((h[i].t-h[i-1].t)||1)));return h[0];}
 interpolado(A,k){return entre(A,quadro(this.M),k);}
 // ----------------------------------------------- reações a eventos
 evento(e){const M=this.M,p=e.a?.p,cor=e.a?this.o.times[e.a.eq].t:null;const eu=M.eu;
  if(e.t==='gol'){const at=_a.set(e.x,e.y,e.z).clone();this.arena.tocarSino(Math.sign(e.z),e.i,1.4);this.pt.explode(at,90,['#ffd23f',this.o.times[e.eq].t.c1,this.o.times[e.eq].t.c2,'#ffffff'],19,.62,1.5,7);this.hype[e.eq===0?0:1]=1;this.hype[e.eq===0?1:0]=.05;this.tremer(.5);this.fogos=5;}
  else if(e.t==='trave'){this.pt.explode(_a.set(e.x,e.y,e.z),26,['#ffd98a','#ffffff'],10,.35,.6,8);const i=CAMPO.ARCOS.findIndex(r=>Math.hypot(r.x-e.x,r.y-e.y)<r.r+1);this.arena.tocarSino(Math.sign(e.z),i,.35);}
  else if(e.t==='fora'&&e.parede)this.pt.explode(_a.set(e.x,e.y,e.z),16,['#e9dfca','#b9ab93'],6,.5,.7,8);
  else if(e.t==='defesa')this.pt.explode(p,26,['#bfe6ff','#ffffff',cor.c1],9,.4,.6,3);
  else if(e.t==='desarme'||e.t==='tranco')this.pt.explode(p,16,['#ffffff',cor.c1],7,.32,.45,4);
  else if(e.t==='atingido'){if(e.tipo==='raio')this.pt.explode(p,40,['#7fd8ff','#ffffff','#3aa0ff'],13,.4,.6,2);if(e.a===eu)this.tremer(.9);}
  else if(e.t==='impulso'&&e.a===eu){this.pt.explode(p,18,['#ffe08a','#ffffff'],6,.3,.5,0);this.tremer(.15);}
  else if(e.t==='captura'){this.pt.explode(_a.set(e.x,e.y,e.z),120,['#ffd23f','#ff7a1a','#ffffff'],20,.6,1.4,3);this.hype[e.eq===0?0:1]=1;this.tremer(.4);}
  else if(e.t==='arremesso'){if(e.a===eu)this.tremer(e.perf?.35:.15);if(e.perf)this.pt.explode(p,14,['#ffb347','#ffe9b8'],7,.3,.4,0);}
  else if(e.t==='dourado')this.pt.explode(p,70,['#ffcf4a','#fff1c4'],12,.45,1,0);}
 fogosTick(dt){if(!(this.fogos>0))return;this.fogos-=dt;if(Math.random()<dt*2.6){const a=Math.random()*TAU;const c=[['#ff5a5a','#ffd23f'],['#58c7ff','#ffffff'],['#8dff9a','#fff1c4'],['#ff9ae0','#ffd23f']][Math.random()*4|0];this.pt.explode(_a.set(Math.cos(a)*46,42+Math.random()*16,Math.sin(a)*80),44,c,16,.7,1.5,5);this.o.som?.('fogo');}}
 descartar(){for(const a of this.at)a.at.descartar();this.arena.descartar();this.ceu.descartar();this.s.traverse(m=>{m.geometry?.dispose?.();if(m.isInstancedMesh)m.dispose();});this.R.renderLists.dispose();}
}
const lumi=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;};
const pausa=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});
