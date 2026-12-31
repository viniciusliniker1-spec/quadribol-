// Inteligência dos atletas: cada função pensa diferente
import {clamp,angd,lerp} from '../util.js';
import {CAMPO,dist} from './sim.js';
const f=s=>(s-70)/30;
const N=[{vel:.89,reac:.55,erro:.35,press:.65,giro:.18,dec:.5},{vel:.935,reac:.42,erro:.23,press:.82,giro:.45,dec:.34},{vel:.975,reac:.29,erro:.13,press:1.02,giro:.7,dec:.26},{vel:1.015,reac:.17,erro:.04,press:1.3,giro:.9,dec:.2}];
// companheiros do jogador têm preparo próprio, um pouco acima do rival no Fácil e no Normal
const NC=[{vel:.96,reac:.34,erro:.18,press:1,giro:.5,dec:.32},{vel:.965,reac:.32,erro:.17,press:1.05,giro:.5,dec:.32},{vel:.98,reac:.28,erro:.13,press:1.08,giro:.55,dec:.3},{vel:.995,reac:.24,erro:.1,press:1.12,giro:.65,dec:.27}];
const nv=(M,a)=>M.eu&&a.eq===M.eu.eq?NC[M.nivel]:N[M.nivelDe(a)];
export function pensar(M,a,dt){
 const n=nv(M,a);a.mult=n.vel;const c=a.pos==='guardiao'?guardiao(M,a,dt,n):a.pos==='cacador'&&M.cometa.on?cacar(M,a,n):jogar(M,a,dt,n);
 if(a.ouro>=1&&M.bola.dono===a&&M.r()<dt*.8)M.dourar(a);
 // desvia de raio chegando
 for(const r of M.raios)if(r.alvo===a&&dist(r.p,a.p)<11&&a.cdG<=0&&a.fol>.15&&!r.viu){r.viu=1;if(M.r()<n.giro*.7)M.girar(a,M.r()<.5?-1:1,M.r()-.5);}
 return c;}
function guardiao(M,a,dt,n){const b=M.bola,s=M.dirZ(a.eq),g=a.ia;
 const at=Math.atan2(b.p.x-a.p.x,Math.max(8,Math.abs(b.p.z-a.p.z))*s),yaw=clamp(angd(a.yaw,at)*3,-1,1);
 if(b.dono===a){if(M.t>(g.pensa||0)){const t=M.escolherPasse(a,{x:0,y:0,z:s});if(t&&(M.aberto(a,t)>.45||M.t>g.pensa+1.4))M.passar(a,{x:t.p.x-a.p.x,y:t.p.y-a.p.y,z:t.p.z-a.p.z},false);}const q=M.pontoGuarda(a);return{yaw,pitch:0,gas:0,freio:true,lat:{x:(q.x-a.p.x)*1.5,y:(q.y-a.p.y)*1.5,z:(q.z-a.p.z)*2}};}
 if(b.tipo==='arremesso'&&b.cruza&&b.ult.eq!==a.eq&&(b.p.z*-s)>-10){ // reage ao arremesso
  if(M.t>=(g.reac||0)){const tx=b.cruza.x+(g.fe||0),ty=b.cruza.y+(g.fe||0)*.5,dx=tx-a.p.x,dy=ty-a.p.y,d=Math.hypot(dx,dy);const falta=b.cruza.t-M.t;const vm=(18+3.5*f(a.at.def))*n.vel;if(d>2.4&&a.cdD<=0&&falta<.62){M.mergulhar(a,dx,dy);}return{yaw,pitch:0,gas:0,freio:true,lat:{x:clamp(dx*6,-vm,vm),y:clamp(dy*6,-vm*.85,vm*.85),z:(-s*(CAMPO.Z-3.2)-a.p.z)*3}};}
 }
 if(b.tipo==='solta'&&!b.dono&&dist(a.p,b.p)<15&&Math.abs(b.p.z)>62){let livre=true;for(const e of M.eq[1-a.eq])if(dist(e.p,b.p)<dist(a.p,b.p)*.85)livre=false;if(livre){const k=15;const d=dist(a.p,b.p)||1;return{yaw,pitch:0,gas:0,freio:true,lat:{x:(b.p.x-a.p.x)/d*k,y:(b.p.y-a.p.y)/d*k,z:(b.p.z-a.p.z)/d*k}};}}
 const q=M.pontoGuarda(a),vm=14*n.vel;return{yaw,pitch:0,gas:0,freio:true,lat:{x:clamp((q.x-a.p.x)*2.4,-vm,vm),y:clamp((q.y-a.p.y)*2.4,-vm,vm),z:(q.z-a.p.z)*2.5}};}
function cacar(M,a,n){const c=M.cometa,d=dist(a.p,c.p),rv=M.eq[1-a.eq][5];
 if(M.bola.dono===a){const t=M.escolherPasse(a,null);if(t)M.passar(a,{x:t.p.x-a.p.x,y:t.p.y-a.p.y,z:t.p.z-a.p.z},false);}
 const L=clamp(d/34,.05,.9),e=n.erro*9*Math.sin(M.t*2.3+a.i);const t={x:c.p.x+c.v.x*L+e,y:c.p.y+c.v.y*L-e*.5,z:c.p.z+c.v.z*L};
 if(dist(a.p,rv.p)<4&&M.r()<.02*n.press&&rv.at0<=0&&M.cometa.sync[1-a.eq]>.5)return M.irPara(a,rv.p,1,{turbo:true,raio:.1});
 return M.irPara(a,t,1,{turbo:d>5||c.sync[a.eq]>.8,raio:.5});}
// postura muda com o placar e o relógio
export function postura(M,eq){const base=M.o.times[eq].estilo||M.o.times[eq].t.estilo,d=M.placar[eq]-M.placar[1-eq],fim=M.rel<M.dur*.3;if(M.o.treino)return base;if(fim&&d<=-1)return'pressao';if(M.rel<M.dur*.18&&d>=2)return'defesa';return base;}
function jogar(M,a,dt,n){const b=M.bola,s=M.dirZ(a.eq),g=a.ia,E=M.eq[a.eq],R=M.eq[1-a.eq],est=postura(M,a.eq);
 if(b.dono===a)return conduzir(M,a,dt,n,est);
 // raio: escolhe alvo
 if(a.pos==='raio'&&a.cargas>0&&M.t>(g.tr||0)){g.tr=M.t+.35+n.reac+M.r()*.5;let alvo=null;if(b.dono&&b.dono.eq!==a.eq&&b.dono.pos!=='guardiao')alvo=b.dono;else if(M.cometa.on&&M.cometa.sync[1-a.eq]>.35)alvo=R[5];if(alvo){const d=dist(a.p,alvo.p);if(d<42&&d>4&&M.t-(alvo.golpe??-99)>M.folga(alvo)&&!M.raios.some(r=>r.alvo===alvo)&&M.r()<.30+.22*M.nivelDe(a)&&alvo.at0<=0)M.lancarRaio(a,alvo);}}
 if(!b.dono){
  if(b.tipo==='passe'){if(b.alvo===a){const k=.25;return M.irPara(a,{x:b.p.x+b.v.x*k,y:b.p.y+b.v.y*k,z:b.p.z+b.v.z*k},.9,{raio:4});}
   if(b.alvo&&b.alvo.eq!==a.eq&&dist(a.p,b.p)<15)return M.irPara(a,{x:b.p.x+b.v.x*.3,y:b.p.y+b.v.y*.3,z:b.p.z+b.v.z*.3},1,{turbo:true});}
  else if(b.tipo==='solta'){let o=0;const da=dist(a.p,b.p);for(const e of E)if(e!==a&&e.pos!=='guardiao'&&e.at0<=0&&dist(e.p,b.p)<da)o++;if(o<(da<25?2:1)){const L=clamp(da/30,.05,.6);return M.irPara(a,{x:b.p.x+b.v.x*L,y:b.p.y+b.v.y*L,z:b.p.z+b.v.z*L},1,{turbo:a.fol>.25&&da>5,raio:.4});}}}
 const nos=b.dono?b.dono.eq===a.eq:(b.ult?b.ult.eq===a.eq:false);
 return nos?apoiar(M,a,n,est):marcar(M,a,dt,n,est);}
function apoiar(M,a,n,est){const b=M.bola,s=M.dirZ(a.eq),pr=b.p.z*s;const lado=a.k===1?-1:a.k===2?1:a.k===3?0:a.k===4?-.55:.55,w=Math.sin(M.t*.7+a.i*1.9),amp=est==='toque'?.8:1;
 let z=pr+[0,17,17,8,-9,-4][a.k]*(est==='velocidade'?1.35:1),x=lado*(27+4*w)*amp,y=24+[0,3,-1,9,-4,4][a.k]+w*4;
 if(a.k===3){x=clamp(-b.p.x*.6,-20,20)+w*6;}
 z=clamp(z,-60,CAMPO.Z-27+(a.k===3?-6:0));if(pr>48){z=Math.min(z,CAMPO.Z-28-(a.k%2)*7);x*=.72;y=24+(a.k===3?7:w*3);}
 // abre linha de passe
 if(b.dono&&b.dono!==a&&M.aberto(b.dono,a)<.35){x+=(a.i%2?1:-1)*8;y+=6*w;}
 if(b.dono===M.eu&&M.eu?.pedido&&0)x*=1;
 const t={x,y,z:z*s},d=dist(a.p,t);return M.irPara(a,t,1,{turbo:d>16&&a.fol>.35,raio:7});}
function marcar(M,a,dt,n,est){const b=M.bola,s=M.dirZ(a.eq),R=M.eq[1-a.eq],E=M.eq[a.eq],g=a.ia,c=b.dono;
 if(c&&c.eq!==a.eq&&c.pos!=='guardiao'){ // quem pressiona
  const press=E.filter(e=>e.pos!=='guardiao'&&!(e.pos==='cacador'&&M.cometa.on)&&e.at0<=0&&e!==M.eu).map(e=>({e,d:dist(e.p,c.p)+(((c.p.z-e.p.z)*s>0)?7:0)})).sort((p,q)=>p.d-q.d);
  const np=(est==='pressao'?2:1)+(M.eu&&M.eu.eq===a.eq?0:n.press>1.2?1:0),r=press.findIndex(p=>p.e===a);
  if(r>=0&&r<np){const d=dist(a.p,c.p),L=clamp(d/32,.05,.7),t={x:c.p.x+c.v.x*L,y:c.p.y+c.v.y*L,z:c.p.z+c.v.z*L-(r?s*4:0)};
   if(d<5.2&&a.cdD<=0&&M.t>(g.tb||0)&&(c.resp||0)<M.t+.1){g.tb=M.t+.2+n.reac*(.8+M.r());if(M.r()<.62*n.press*(1+(a.pe.dur||0)*.35))M.desarmar(a);}
   return M.irPara(a,t,1,{turbo:d>5&&a.fol>.18,raio:.6});}}
 // marcação individual do lado do gol
 const al=R[[0,2,1,3,4,5][a.k]],q=al&&al.pos!=='guardiao'?al:R[3],gx=0,gz=-s*CAMPO.Z,k=est==='defesa'?.31:.25;
 const t={x:lerp(q.p.x,gx,k),y:lerp(q.p.y,24,k),z:lerp(q.p.z,gz,k)};if((t.z-b.p.z)*s>6)t.z=b.p.z-s*4;const d=dist(a.p,t);return M.irPara(a,t,1,{turbo:d>18&&a.fol>.4,raio:5});}
function conduzir(M,a,dt,n,est){const s=M.dirZ(a.eq),g=a.ia,R=M.eq[1-a.eq],zg=CAMPO.Z,pz=a.p.z*s;
 let ini=null,di=99;for(const e of R)if(e.at0<=0&&e.pos!=='guardiao'){const d=dist(e.p,a.p);if(d<di){di=d;ini=e;}}
 if(ini&&di<5.5&&(ini.acao==='desarme')&&a.cdG<=0&&a.fol>.15&&g.viu!==ini.ta&&ini.ta<.2){g.viu=ini.ta;if(M.r()<n.giro*.55)M.girar(a,M.r()<.5?-1:1,(M.r()-.5)*.8);}
 if(a.carregando){a.carga+=dt*1.2;if(a.carga>=g.solta){a.carregando=false;const c=a.carga;a.carga=0;M.arremessar(a,g.arco,c);}const r=CAMPO.ARCOS[g.arco];return M.irPara(a,{x:r.x,y:r.y,z:s*zg},.8,{raio:2});}
 if(M.t>(g.pensa||0)){g.pensa=M.t+n.dec*(.8+M.r()*.7);
  const dg=Math.hypot(a.p.x,zg-pz);let best=0,arc=0;if(pz<zg-21&&dg<64)for(let i=0;i<3;i++){const v=M.xg(a,i,.75)*(i===2?1.5:1);if(v>best){best=v;arc=i;}}
  const lim=(est==='chute'?.36:.44)+(dg<33?-.12:0)+(M.r()-.5)*.16-(a.pe.arr||0)*.09+(M.tf<8?9:Math.max(0,1-M.tf/18)*.5);
  if(best>lim){a.carregando=true;a.carga=.12;g.arco=arc;g.solta=M.r()<.10+.09*M.nivelDe(a)+.10*f(a.at.arr)?.8:M.r()<.7?.50+M.r()*.2:.94+M.r()*.2;}
  else{const ped=M.eu&&M.eu.eq===a.eq&&M.eu!==a&&M.eu.pedido>M.t-1.4&&M.eu.pos!=='guardiao';let t=ped?M.eu:M.escolherPasse(a,{x:0,y:0,z:s*.35});if(!ped&&M.eu&&M.eu.eq===a.eq&&M.eu!==a&&M.eu.pos!=='guardiao'&&M.eu.at0<=0&&M.aberto(a,M.eu)>.55&&dist(a.p,M.eu.p)<46&&(M.eu.p.z-a.p.z)*s>-14&&M.r()<.55)t=M.eu;
   if(t){const ab=M.aberto(a,t),av=(t.p.z-a.p.z)*s;let v=ab*.8+av*.018+(di<7?.45:0)+(est==='toque'?.18:est==='velocidade'&&av>14?.2:0)+(ped?.7:0)-.62+(a.pe.pas||0)*.16;if(t===M.eu)v+=.34;if(dg<34&&!ped)v+=.08;/* conduz antes de tocar: sem isso vira pingue-pongue */const pos=M.t-(a.desde??-9);if(!ped)v-=di<6.5?.55*clamp(1-pos/.6):.62*clamp(1-pos/(est==='toque'?1.9:2.6));if(ab>.28&&v+(M.r()-.5)*.35>.12)M.passar(a,{x:t.p.x-a.p.x,y:t.p.y-a.p.y,z:t.p.z-a.p.z},av>26);}}}
 if(M.bola.dono!==a)return M.irPara(a,{x:0,y:24,z:s*zg},.7);
 // rota: rumo ao campanário, escapando do marcador
 let tx=clamp(a.p.x*.75,-22,22)*(pz>30?.55:1),ty=25+Math.sin(M.t*.8+a.i)*5,tz=s*(zg-27);if(ini&&di<16){const ex=a.p.x-ini.p.x,ey=a.p.y-ini.p.y,fr=(ini.p.z-a.p.z)*s;if(fr>-3){tx+=Math.sign(ex||1)*(18-di)*1.5;ty+=Math.sign(ey||1)*(16-di)*.8;}}
 if(pz>zg-28){tz=s*(zg-42);tx=a.p.x>0?-14:14;}
 const fuga=di<14||pz<15;return M.irPara(a,{x:tx,y:clamp(ty,9,50),z:tz},1,{turbo:fuga&&a.fol>.2,raio:1});}
