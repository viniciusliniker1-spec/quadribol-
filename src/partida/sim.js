// Motor da partida (sem gráficos). Metros, segundos, radianos. Equipe 0 ataca +z.
import {rng,clamp,lerp,damp,angd,suave} from '../util.js';
import {pensar} from './ia.js';
export const CAMPO={L:94,W:54,Y0:4,Y1:58,Z:80,ARCOS:[{x:-9.5,y:23,r:3.5,v:1},{x:9.5,y:23,r:3.5,v:1},{x:0,y:33.5,r:2.35,v:2}]};
export const POS={ala:'Ala',raio:'Raio',cacador:'Caçador',guardiao:'Guardião'};
export const FORMACAO=['guardiao','ala','ala','ala','raio','cacador'];
export const COMETA_VALE=3;
const V=(x=0,y=0,z=0)=>({x,y,z});
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const f=s=>(s-70)/30; // 40..99 -> -1..~1
export class Partida{
 // o:{times:[{t,atletas:[{pos,at,nome,...}]}x2], eu:{eq,i}|null, dur, nivel 0..3, semente, treino}
 constructor(o){this.o=o;this.r=rng(o.semente??(Math.random()*1e9|0));this.dur=o.dur||210;this.t=0;this.rel=this.dur;this.placar=[0,0];this.fase='saida';this.tf=0;this.ev=[];this.a=[];this.raios=[];this.nivel=o.nivel??1;this.extra=false;this.fim=false;this.sint=[0,0];this.moral=[.5,.5];this.atrito=o.clima==='neve'?.86:o.clima==='tormenta'?.93:1;this.placar=[...(o.placar||[0,0])];this.posseT=[0,0];
  o.times.forEach((T,eq)=>T.atletas.forEach((d,k)=>{const a={i:this.a.length,eq,k,pos:d.pos,d,at:{...d.at},p:V(),v:V(),yaw:0,pitch:0,esp:0,fol:1,turbo:false,deriva:0,dv:0,imp:0,acao:null,ta:0,da:0,ad:V(),cdG:0,cdD:0,at0:0,inv:0,carga:0,brilho:0,ouro:0,cargas:2,tc:0,yr:0,pr:0,ia:{},pl:{vel:0,ace:0,man:0,est:0,fre:0,eco:0,res:0,mer:0,...(d.plano||{})},pe:d.perso||{},s:{gols:0,pts:0,arr:0,passes:0,assist:0,desarmes:0,defesas:0,cometas:0,raios:0,perdas:0,sofridos:0,recup:0}};this.a.push(a);}));
  this.eq=[this.a.filter(a=>a.eq===0),this.a.filter(a=>a.eq===1)];this.eu=o.eu?this.eq[o.eu.eq][o.eu.i]:null;
  this.bola={p:V(0,20,0),v:V(),dono:null,ult:null,tipo:'solta',alvo:null,t:0,ass:null,tent:{},giro:0};
  this.cometa={on:false,t:0,p:V(0,30,0),v:V(),sync:[0,0],pt:[]};this.janelas=o.treino?(o.treino==='cometa'?[.01]:[]):[.34,.79].map(k=>k*this.dur);
  this.nuvens=[-1,1].flatMap(s=>[V(s*30,34,s*14),V(-s*26,16,s*38)]);this.nuvT=[0,0,0,0];
  this.posicionar(null);}
 emit(t,d={}){this.ev.push({t,...d});}
 guard(eq){return this.eq[eq][0];}
 dirZ(eq){return eq===0?1:-1;}
 posicionar(sai){ // sai: equipe que recomeça com a bola (ou null = bola ao alto)
  const L=[[0,24,-76],[-16,22,-16],[16,22,-16],[0,26,-9],[0,15,-34],[0,34,-34]];
  for(const a of this.a){if(a.off)continue;const s=this.dirZ(a.eq),q=L[a.k];a.p.x=q[0]*s;a.p.y=q[1];a.p.z=q[2]*s;if(sai===a.eq&&a.k===3){a.p.z=0;a.p.x=0;a.p.y=24;}a.v.x=a.v.y=a.v.z=0;a.esp=0;a.yaw=a.eq===0?0:Math.PI;a.pitch=0;a.acao=null;a.at0=0;a.carga=0;a.turbo=false;a.deriva=0;a.imp=0;a.fol=Math.max(a.fol,.85);a.carregando=false;}
  const b=this.bola;b.v.x=b.v.y=b.v.z=0;b.alvo=null;b.tent={};b.ass=null;this.raios.length=0;
  if(sai==null){b.dono=null;b.p.x=0;b.p.z=0;b.p.y=8;b.tipo='solta';b.ult=null;}else{const d=this.eq[sai][3];b.dono=d;b.ult=d;b.tipo='posse';this.colar(b);}
  this.fase='saida';this.tf=0;}
 colar(b){const a=b.dono,c=Math.cos(a.yaw),s=Math.sin(a.yaw);b.p.x=a.p.x-c*.42+s*.25;b.p.y=a.p.y+.05;b.p.z=a.p.z+s*.42+c*.25;}
 acao(a,n,d,dir){a.acao=n;a.ta=0;a.da=d;if(dir){a.ad.x=dir.x;a.ad.y=dir.y;a.ad.z=dir.z;}}
 passo(dt,ent){
  this.t+=dt;this.tf+=dt;
  if(this.fase==='saida'){if(this.tf>(this.o.treino?1:2.6)){this.fase='jogo';this.tf=0;if(!this.bola.dono){this.bola.v.y=24;}this.emit('apito');}}
  else if(this.fase==='gol'){if(this.tf>(this.o.treino?1.6:4.6)){if(this.o.treino){this.posicionar(0);}else{this.posicionar(1-this.golEq);}this.emit('reinicio');}}
  const jogo=this.fase==='jogo';
  if(this.o.adapta&&this.eu){const d=this.placar[this.eu.eq]-this.placar[1-this.eu.eq];this.nivel=clamp(Math.round(this.o.nivel+(d>=4?1:d<=-4?-1:0)),0,3);}
  if(jogo&&!this.o.treino){this.rel-=dt;if(this.bola.dono)this.posseT[this.bola.dono.eq]+=dt;
   if(this.rel<=0){this.rel=0;if(this.placar[0]!==this.placar[1]){if(!(this.bola.tipo==='arremesso'&&!this.bola.dono))return this.acabar();}else if(!this.extra){this.extra=true;this.rel=60;this.emit('extra');this.janelas=[59];this.cometa.on=false;}else if(this.rel<=0&&!this.cometa.on){this.rel=.01;this.abrirCometa();}}}
  for(const a of this.a)if(!a.off)this.atualizar(a,dt,a===this.eu?ent:null,jogo);
  this.colisoes(dt);
  if(this.fase!=='saida'||this.bola.dono)this.moverBola(dt,jogo);else{this.bola.p.y=8+Math.sin(this.tf*3)*.3;}
  this.moverRaios(dt);this.moverCometa(dt,jogo);
  for(let e=0;e<2;e++)this.sint[e]=Math.max(0,this.sint[e]-dt*.05);
 }
 // treino: tira gente de campo e devolve a bola
 tirar(f){for(const a of this.a)if(f(a)){a.off=true;a.at0=1e9;a.p.x=0;a.p.y=-300;a.p.z=0;a.v.x=a.v.y=a.v.z=0;}}
 darBola(a){const b=this.bola;b.dono=a;b.ult=a;b.tipo='posse';b.alvo=null;b.cruza=null;b.tent={};b.ass=null;a.carga=0;a.carregando=false;this.fase='jogo';this.tf=20;this.colar(b);}
 acabar(){this.fim=true;this.fase='fim';this.tf=0;this.emit('fim',{venc:this.placar[0]>this.placar[1]?0:this.placar[1]>this.placar[0]?1:-1});}
 // ---------------------------------------------------------- voo
 atualizar(a,dt,ent,jogo){
  a.cdG=Math.max(0,a.cdG-dt);a.cdD=Math.max(0,a.cdD-dt);a.inv=Math.max(0,a.inv-dt);a.brilho=Math.max(0,a.brilho-dt);a.desloc=0;
  if(a.pos==='raio'&&a.cargas<3){a.tc+=dt;if(a.tc>8.5-1.5*f(a.at.arr)){a.tc=0;a.cargas++;if(a===this.eu)this.emit('carga');}}
  if(a.acao){a.ta+=dt;if(a.ta>=a.da)a.acao=null;}
  let c;const travado=!jogo&&this.fase!=='gol'&&this.fase!=='fim';
  if(a.at0>0){a.at0-=dt;c={yaw:Math.sin(this.t*9+a.i)*.5,pitch:-.12,gas:.35,turbo:false,freio:false};}
  else if(travado)c={yaw:0,pitch:0,gas:0,turbo:false,freio:true};
  else if(this.fase==='gol'||this.fase==='fim')c=this.festa(a);
  else if(ent){c=this.humano(a,ent,dt);}
  else c=pensar(this,a,dt);
  const ouro=a.brilho>0,tem=this.bola.dono===a;
  let turbo=c.turbo&&(a.fol>.02||ouro)&&!(c.freio);if(a.semFol){turbo=false;if(a.fol>.22)a.semFol=false;}
  a.turbo=turbo;
  // vácuo atrás de adversário
  let vac=false;if(jogo&&a.esp>15)for(const b of this.a)if(b.eq!==a.eq&&b.esp>15){const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,d=Math.hypot(dx,dy,dz);if(d>2.5&&d<13){const k=(dx*b.v.x+dy*b.v.y+dz*b.v.z)/(d*(b.esp||1));if(k>.90){vac=true;break;}}}
  a.vacuo=vac;
  if(turbo&&!ouro){a.fol-=dt*(.235-.05*f(a.at.fol))*(1-.22*a.pl.eco)*(a.pos==='cacador'&&this.cometa.on?.65:1);if(a.fol<=0){a.fol=0;a.semFol=true;}}else a.fol=Math.min(1,a.fol+dt*(vac?.30:.115+.03*f(a.at.fol))*(c.gas<.5?1.5:1));
  if(vac&&turbo)a.fol=Math.min(1,a.fol+dt*.16);
  const vm=(21.5+2.3*f(a.at.vel)+1.5*a.pl.vel)*(1-Math.sin(a.pitch)*(.17+.06*(a.pitch<0?a.pl.mer:-a.pl.mer)))*(turbo?1.58:1)*(tem?.955:1)*(ouro?1.12:1)*(vac?1.06:1)*(a.mult||1);
  let alvo=vm*c.gas;if(c.freio)alvo=Math.min(alvo,a.pos==='guardiao'?0:9);
  if(a.imp>0){a.imp-=dt;alvo=Math.max(alvo,vm)+13*clamp(a.imp*2.2);}
  const ac=(alvo>a.esp?(turbo||a.imp>0?44:24)*(1+.30*a.pl.ace):(c.freio?40*(1+.35*a.pl.fre):20))*this.atrito;a.esp+=clamp(alvo-a.esp,-ac*dt,ac*dt);
  // derrapagem: gira forte mantendo o embalo; ao soltar dá um impulso
  if(c.freio&&a.v.x*a.v.x+a.v.z*a.v.z>60&&a.pos!=='guardiao'){a.dv+=dt*(.4+Math.abs(c.yaw));a.deriva=damp(a.deriva,1,12,dt);}else{if(a.dv>.55&&!c.freio){a.imp=Math.min(1.1,.35+a.dv*.45);a.esp=Math.max(a.esp,18);this.emit('impulso',{a,f:a.dv});}a.dv=0;a.deriva=damp(a.deriva,0,8,dt);}
  const man=1+.16*f(a.at.man)+.12*a.pl.man,mxY=(2.55*(turbo?.72:1)+1.9*a.deriva)*man;const dir=c.err!=null;if(dir){const mx=mxY*1.5;a.yr=damp(a.yr,clamp(c.err*8.5,-mx,mx),24,dt);}else a.yr=damp(a.yr,clamp(c.yaw,-1.3,1.3)*mxY,14,dt);a.yaw+=a.yr*dt;
  const tp=clamp(c.pitch,-1.15,1.15);a.pr=damp(a.pr,(tp-a.pitch)*6.5*man,16,dt);a.pitch=clamp(a.pitch+a.pr*dt,-1.2,1.2);
  const cp=Math.cos(a.pitch),hx=Math.sin(a.yaw)*cp,hy=Math.sin(a.pitch),hz=Math.cos(a.yaw)*cp;
  const g=lerp((dir?9:6.5)*(1+.30*a.pl.est),dir?1.9:1.35,a.deriva)*man*this.atrito,k=1-Math.exp(-g*dt);let e=a.esp;
  a.v.x+=(hx*e-a.v.x)*k;a.v.y+=(hy*e-a.v.y)*k;a.v.z+=(hz*e-a.v.z)*k;
  if(c.lat){a.v.x+=(c.lat.x-a.v.x)*Math.min(1,dt*7);a.v.y+=(c.lat.y-a.v.y)*Math.min(1,dt*7);a.v.z+=(c.lat.z-a.v.z)*Math.min(1,dt*7);}
  let ex=0,ey=0,ez=0;
  if(a.acao==='giro'){const s=Math.sin(Math.PI*clamp(a.ta/a.da));ex=a.ad.x*17*s;ey=a.ad.y*17*s;ez=a.ad.z*17*s;}
  if(a.acao==='desarme'&&a.ta<.32){ex=a.ad.x*17;ey=a.ad.y*17;ez=a.ad.z*17;}
  if(a.acao==='mergulho'&&a.ta<.42){const s=1-a.ta/.42*.55;ex=a.ad.x*s;ey=a.ad.y*s;ez=a.ad.z*s;}
  a.p.x+=(a.v.x+ex)*dt;a.p.y+=(a.v.y+ey)*dt;a.p.z+=(a.v.z+ez)*dt;
  // limites: cúpula de vento
  const q=(a.p.x/CAMPO.W)**2+(a.p.z/CAMPO.L)**2;if(q>1){const s=1/Math.sqrt(q);a.p.x*=s;a.p.z*=s;const nx=a.p.x/CAMPO.W**2,nz=a.p.z/CAMPO.L**2,l=Math.hypot(nx,nz),d=(a.v.x*nx+a.v.z*nz)/l;if(d>0){a.v.x-=nx/l*d*1.2;a.v.z-=nz/l*d*1.2;}a.borda=1;}else a.borda=0;
  if(a.p.y<CAMPO.Y0){a.p.y=CAMPO.Y0;if(a.v.y<0)a.v.y*=-.2;if(a.pitch<0)a.pitch*=1-Math.min(1,dt*10);}if(a.p.y>CAMPO.Y1){a.p.y=CAMPO.Y1;if(a.v.y>0)a.v.y*=-.1;if(a.pitch>0)a.pitch*=1-Math.min(1,dt*10);}
  if(this.o.clima==='tormenta'&&jogo&&a.pos!=='guardiao'){const w=Math.sin(this.t*.5)*Math.sin(this.t*.23+1)*7*(1-.4*a.pl.est);a.p.x+=w*dt*.45;}
  // vento do sino: empurra quem tenta ficar em cima do campanário
  if(a.pos!=='guardiao'&&Math.abs(a.p.z)>CAMPO.Z-23&&Math.abs(a.p.x)<21&&a.p.y>10&&a.p.y<44&&Math.sign(a.p.z)===this.dirZ(a.eq)){const k=clamp((Math.abs(a.p.z)-(CAMPO.Z-23))/11);a.v.z-=Math.sign(a.p.z)*k*110*dt;a.vento=k;}else a.vento=0;
  // nuvens de carga
  if(jogo&&a.pos!=='guardiao')for(let i=0;i<this.nuvens.length;i++)if(this.nuvT[i]<=this.t&&dist(this.nuvens[i],a.p)<5.5&&(a.pos==='raio'?a.cargas<3:a.fol<.75)){this.nuvT[i]=this.t+10;if(a.pos==='raio')a.cargas=Math.min(3,a.cargas+1);a.fol=Math.min(1,a.fol+.45);a.semFol=false;this.emit('nuvem',{a,i});}
 }
 festa(a){const eq=this.golEq;const heroi=this.heroi;if(this.fase==='gol'&&heroi){if(a===heroi){const c=this.irPara(a,{x:Math.sin(this.tf*1.3)*26,y:27+Math.sin(this.tf*2)*3,z:this.dirZ(eq)*46},.8);if(this.tf>.35&&!a.acao&&!a.com){a.com=1;this.acao(a,'comemora'+(1+(a.i+this.placar[0]+this.placar[1])%4),3.6);}return c;}
   if(a.eq===eq&&a.pos!=='guardiao'){if(this.tf>.7&&!a.acao&&!a.com){a.com=1;this.acao(a,'comemora'+(1+a.i%4),3);}return this.irPara(a,{x:heroi.p.x+Math.sin(a.i*2)*4,y:heroi.p.y+Math.cos(a.i*2)*3,z:heroi.p.z-this.dirZ(eq)*4},.9);}
   if(this.tf>.6&&!a.acao&&!a.com){a.com=1;this.acao(a,'lamenta',2.6);}return{yaw:Math.sin(this.t*.6+a.i)*.3,pitch:-.05,gas:.35};}
  const v=this.placar[0]===this.placar[1]?-1:this.placar[0]>this.placar[1]?0:1;if(this.fase==='fim'&&!a.acao){if(v===a.eq)this.acao(a,'comemora'+(1+(a.i+(this.t|0))%4),3.4);else this.acao(a,'lamenta',3);}
  return{yaw:.35*(a.i%2?1:-1),pitch:Math.sin(this.t+a.i)*.1,gas:.5};}
 irPara(a,t,gas=1,o={}){const dx=t.x-a.p.x,dy=t.y-a.p.y,dz=t.z-a.p.z,dh=Math.hypot(dx,dz),d=Math.hypot(dh,dy),e=angd(a.yaw,Math.atan2(dx,dz));const p=Math.atan2(dy,Math.max(dh,1.5));
  let g=gas;if(d<(o.raio??6))g*=clamp(d/(o.raio??6),.12,1);if(Math.abs(e)>1.5&&d<16)g*=.45;
  return{yaw:clamp(e*2.6,-1,1),pitch:clamp(p,-1,1),gas:g,turbo:!!o.turbo&&Math.abs(e)<.9,freio:!!o.turbo&&Math.abs(e)>1.9&&a.esp>17,d,e};}
 // ---------------------------------------------------------- jogador humano
 humano(a,n,dt){
  const b=this.bola,tem=b.dono===a,g=a.pos==='guardiao';
  if(g&&!n.solto)return this.humanoGuardiao(a,n,dt);
  // dois modos: direto (rumo e altura prontos, vindos de voo.js) e avião (manche vira e inclina, sempre em frente)
  let yaw=n.x,pitch=n.y*.95,err=null;if(n.rumo!=null){err=angd(a.yaw,n.rumo);yaw=clamp(err*2,-1,1);pitch=n.arfa;}
  if(n.giro&&a.cdG<=0&&a.fol>.12)this.girar(a,Math.abs(n.x)>.25?n.x:(this.r()<.5?1:-1),n.rumo!=null?0:n.y,n.base);
  if(n.ouro&&a.ouro>=1)this.dourar(a);
  let gas=n.gas??1;
  if(tem){a.desarmar=0;
   if(n.a){a.carga=Math.min(1.35,a.carga+dt*(1.15+.15*f(a.at.arr)));a.carregando=true;}
   else if(a.carregando){a.carregando=false;const c=a.carga;a.carga=0;this.arremessar(a,n.arco??this.melhorArco(a,true),c,Math.abs(n.x)>.35?n.x:0);}
   if(n.b&&!a.carregando){this.passar(a,n.mira,n.bl);}
  }else{a.carga=0;a.carregando=false;
   if(n.aP){if(a.pos==='cacador'&&this.cometa.on&&dist(a.p,this.cometa.p)<9)this.agarrar(a);else if(a.pos==='raio'&&n.raioAlvo&&(!b.dono||b.dono.eq===a.eq||dist(b.dono.p,a.p)>7)&&a.cargas>0)this.lancarRaio(a,n.raioAlvo);else this.desarmar(a);}
   if(n.b&&b.dono&&b.dono.eq===a.eq)b.dono.pedido=this.t;}
  return{yaw,pitch,gas:a.carregando?gas*.8:gas,turbo:n.turbo&&!a.carregando,freio:n.freio,err};}
 humanoGuardiao(a,n,dt){ // voa no plano do campanário, sempre de frente para o campo
  const s=this.dirZ(a.eq),b=this.bola,tem=b.dono===a;const z=-s*(CAMPO.Z-3.2);
  if(tem){if(n.a){a.carga=Math.min(1.2,a.carga+dt*1.2);a.carregando=true;}else if(a.carregando){a.carregando=false;a.carga=0;this.passar(a,n.mira,true);}else if(n.b)this.passar(a,n.mira,false);}
  else if(n.aP&&a.cdD<=0){const l=Math.hypot(n.x,n.y);let dx=n.x*s,dy=n.y;if(l<.25&&b.tipo==='arremesso'&&b.cruza){dx=b.cruza.x-a.p.x;dy=b.cruza.y-a.p.y;const q=Math.hypot(dx,dy)||1;dx/=q;dy/=q;}this.mergulhar(a,dx,dy);}
  if(n.giro&&a.cdG<=0)this.girar(a,n.x,n.y);if(n.ouro&&a.ouro>=1)this.dourar(a);
  const vm=15.5*(n.turbo&&a.fol>.03?1.45:1)*(1+.1*f(a.at.vel));let vx=n.x*s*vm,vy=n.y*vm;
  if(n.guarda&&(n.livreS??9)>1.1){const q=this.pontoGuarda(a);vx=clamp((q.x-a.p.x)*2.2,-9,9)*.6;vy=clamp((q.y-a.p.y)*2.2,-9,9)*.6;}
  if((a.p.x>19&&vx>0)||(a.p.x<-19&&vx<0))vx=0;if((a.p.y>40&&vy>0)||(a.p.y<12&&vy<0))vy=0;
  const at=Math.atan2(b.p.x-a.p.x,Math.max(8,Math.abs(b.p.z-a.p.z))*s),e=angd(a.yaw,at);
  return{yaw:clamp(e*3,-1,1),pitch:0,gas:0,turbo:n.turbo&&Math.hypot(n.x,n.y)>.3,freio:true,lat:{x:vx,y:vy,z:(z-a.p.z)*3}};}
 pontoGuarda(a){const s=this.dirZ(a.eq),b=this.bola,zg=-s*CAMPO.Z,d=Math.max(6,Math.abs(b.p.z-zg));let x=clamp(b.p.x*.42*clamp(40/d+.35,0,1.3),-8.5,8.5),y=25.5+clamp((b.p.y-24)*.22,-2.5,4.5),sai=0;
  // fecha o ângulo: sai do gol quando o atacante chega perto e lê o braço de quem carrega o arremesso
  const c=b.dono;if(c&&c.eq!==a.eq&&d<48&&a!==this.eu){sai=clamp((48-d)/30)*2.4;const k=sai/d;x=lerp(x,b.p.x,k*.9);y=lerp(y,b.p.y,k*.6);if(c.carregando){const i=c===this.eu?this.melhorArco(c,true):c.ia.arco??0,r=CAMPO.ARCOS[i],w=clamp((c.carga-.25)*1.1)*(.30+.10*this.nivelDe(a));x=lerp(x,r.x,w);y=lerp(y,r.y,w);}}
  return{x,y,z:-s*(CAMPO.Z-3.2-sai)};}
 dourar(a){a.ouro=0;a.brilho=6.5;a.fol=1;a.semFol=false;this.emit('dourado',{a});}
 girar(a,x,y,base=a.yaw){const c=Math.cos(base),s=Math.sin(base);let lx=x,ly=y;const l=Math.hypot(lx,ly);if(l<.2){lx=1;ly=0;}else{lx/=l;ly/=l;}const g=1;a.cdG=1.35;a.fol=Math.max(0,a.fol-.12);a.inv=.5;this.acao(a,'giro',.58,{x:g*lx*c*1,y:ly,z:-g*lx*s*1});a.giroS=lx>=0?1:-1;this.emit('giro',{a});}
 ganhar(a,v){if(a.brilho<=0){const antes=a.ouro;a.ouro=Math.min(1,a.ouro+v);if(antes<1&&a.ouro>=1&&a===this.eu)this.emit('ouroPronto');}}
 // ---------------------------------------------------------- bola
 melhorArco(a,mira,yaw=a.yaw){const s=this.dirZ(a.eq),g=this.guard(1-a.eq);let m=0,mv=-9;CAMPO.ARCOS.forEach((r,i)=>{const dx=r.x-a.p.x,dz=s*CAMPO.Z-a.p.z,e=Math.abs(angd(yaw,Math.atan2(dx,dz)));let v=-e*(mira?3.2:1.1)+Math.hypot(g.p.x-r.x,g.p.y-r.y)*.09+(r.v===2?-.35:0);if(v>mv){mv=v;m=i;}});return m;}
 xg(a,i,q=.75){ // chance estimada
  const s=this.dirZ(a.eq),r=CAMPO.ARCOS[i],g=this.guard(1-a.eq),d=Math.hypot(r.x-a.p.x,r.y-a.p.y,s*CAMPO.Z-a.p.z);if((s*CAMPO.Z-a.p.z)*s<4)return 0;const t=d/52+.05,cob=Math.hypot(g.p.x-r.x,g.p.y-r.y)-(2.4+Math.max(0,t-.24)*(13.5+3.5*f(g.at.def)));const err=this.erro(a,d,q);return clamp(.5+cob*.13)*clamp(1.12-err/r.r*.62);}
 erro(a,d,q){let pr=0;for(const b of this.a)if(b.eq!==a.eq&&b.pos!=='guardiao'){const k=dist(a.p,b.p);if(k<5)pr=Math.max(pr,1-k/5);}return(.75+d*.062)*(1-.33*f(a.at.arr))*lerp(1.75,.42,q)*(1+.35*pr)*(a.brilho>0?.35:1);}
 arremessar(a,i,c,ef=0){
  const s=this.dirZ(a.eq),r=CAMPO.ARCOS[i],dz=s*CAMPO.Z-a.p.z;let q=c<.72?c/.72*.62:c<=.92?1:Math.max(.25,1-(c-.92)*2.1);const perf=c>=.72&&c<=.92;const prim=this.t-(a.recebeu||-9)<1.0;if(prim)q=Math.min(1,q+.18);
  const d=Math.hypot(r.x-a.p.x,r.y-a.p.y,dz),pot=clamp(c/.8,.25,1);let vel=(38+13*pot)*(1+.08*f(a.at.arr))*(perf?1.07:1)*(prim?1.05:1)*(1+.05*this.sint[a.eq])*(a.pos==='raio'||a.pos==='cacador'?.94:1);if(a.brilho>0)vel*=1.15;
  const e=this.erro(a,d,q),ex=this.r.gauss()*e*.62,ey=this.r.gauss()*e*.62;const t=d/vel,tx=r.x+ex,ty=r.y+ey+.5*5*t*t;
  const b=this.bola;b.dono=null;b.ult=a;b.tipo='arremesso';b.perf=perf;b.prim=prim;b.t=0;b.tent={};b.alvo=null;b.arco=i;b.v.x=(tx-b.p.x)/t;b.v.y=(ty-b.p.y)/t;b.v.z=dz/t;b.cruza={x:r.x+ex,y:r.y+ey,t:this.t+t};b.dourado=a.brilho>0;
  b.curva=0;if(ef&&t>.25){const sg=Math.cos(a.yaw)>0?1:-1,k=ef*sg*clamp(t/.7)*30;b.curva=k;b.v.x-=.5*k*t;}
  a.s.arr++;this.acao(a,'arremesso',.62,{x:b.v.x,y:b.v.y,z:b.v.z});this.emit('arremesso',{a,perf,prim,q,c});
  const g=this.guard(1-a.eq);g.ia.reac=this.t+(.235-.07*f(g.at.rea)-[-.05,.0,.015,.03][this.nivelDe(g)]+this.r()*.10+(prim?.05:0));g.ia.fe=this.r.gauss()*(1.0-.4*f(g.at.def))*(perf?1.3:1)-(b.curva||0)*.075;}
 nivelDe(a){return this.eu&&a.eq===this.eu.eq?[1,1,2,2][this.nivel]:this.nivel;}
 aberto(a,b){ // quão livre está b para receber de a
  let m=1;const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,L=Math.hypot(dx,dy,dz)||1;for(const c of this.a)if(c.eq!==a.eq&&c.at0<=0){const k=((c.p.x-a.p.x)*dx+(c.p.y-a.p.y)*dy+(c.p.z-a.p.z)*dz)/(L*L);if(k>.05&&k<1.12){const d=Math.hypot(a.p.x+dx*k-c.p.x,a.p.y+dy*k-c.p.y,a.p.z+dz*k-c.p.z);m=Math.min(m,clamp((d-1)/6));}}return m;}
 escolherPasse(a,m){const s=this.dirZ(a.eq);let best=null,bv=-1e9;for(const b of this.eq[a.eq])if(b!==a&&b.at0<=0&&(b.pos!=='guardiao'||a.p.z*s<-45)){const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,d=Math.hypot(dx,dy,dz);if(d>72)continue;let v=this.aberto(a,b)*1.0+(dz*s)*.012-Math.abs(d-24)*.006-(b.pos==='guardiao'?1.2:0);if(m){const l=Math.hypot(m.x,m.y,m.z)||1;v+=2.6*((dx*m.x+dy*m.y+dz*m.z)/(d*l));}if(v>bv){bv=v;best=b;}}return best;}
 passar(a,mira,longo){const b=this.bola;if(b.dono!==a)return;const t=this.escolherPasse(a,mira);if(!t)return;
  const d=dist(a.p,t.p),vel=clamp(28+d*.42,30,48)*(1+.07*f(a.at.pas))*(longo?.9:1),tt=d/vel,lead=longo?1.5:1;const err=(1-.45*f(a.at.pas))*d*.012;
  const x=t.p.x+t.v.x*tt*lead+this.r.gauss()*err,y=t.p.y+t.v.y*tt*lead+this.r.gauss()*err,z=t.p.z+t.v.z*tt*lead+this.r.gauss()*err;const D=Math.hypot(x-b.p.x,y-b.p.y,z-b.p.z)||1,T=D/vel;
  b.dono=null;b.ult=a;b.tipo='passe';b.alvo=t;b.t=0;b.tent={};b.perf=false;b.v.x=(x-b.p.x)/T;b.v.y=(y-b.p.y)/T+.5*5*T;b.v.z=(z-b.p.z)/T;b.cruza=null;b.alto=!!longo;if(longo)b.v.y+=9;a.s.passes++;a.carregando=false;a.carga=0;
  this.acao(a,'passe',.42,{x:b.v.x,y:b.v.y,z:b.v.z});this.emit('passe',{a,para:t});}
 pegar(a,como){const b=this.bola,ant=b.ult;b.dono=a;b.alvo=null;b.cruza=null;const mesmo=ant&&ant.eq===a.eq&&ant!==a;
  if(b.tipo==='passe'&&mesmo){a.recebeu=this.t;b.ass=ant;this.sint[a.eq]=Math.min(1,this.sint[a.eq]+.22);this.ganhar(ant,.05);this.emit('recebe',{a,de:ant});}
  else{if(ant&&ant.eq!==a.eq){this.sint[1-a.eq]=0;if(b.tipo==='passe'){a.s.recup++;ant.s.perdas++;this.emit('intercepta',{a});this.ganhar(a,.12);}}if(!mesmo)b.ass=null;this.emit('pega',{a,como});}
  b.ult=a;b.tipo='posse';b.v.x=b.v.y=b.v.z=0;if(!a.acao||a.acao==='desarme')this.acao(a,'recebe',.34);a.ia.pensa=this.t+.3;a.desde=this.t;/* respiro: quem acabou de dominar não é desarmado na hora */a.resp=this.t+(a===this.eu?[1.3,1.05,.85,.6][this.nivel]:.45);}
 soltar(a,f0=6){const b=this.bola;if(b.dono!==a)return;b.dono=null;b.ult=a;b.tipo='solta';b.t=0;b.tent={[a.i]:1};b.v.x=a.v.x*.5+this.r.gauss()*f0;b.v.y=4+this.r()*f0;b.v.z=a.v.z*.5+this.r.gauss()*f0;b.alvo=null;b.ass=null;a.s.perdas++;a.carga=0;a.carregando=false;}
 moverBola(dt,jogo){const b=this.bola;b.t+=dt;b.giro+=dt*6;if(b.dono){this.colar(b);return;}
  const z0=b.p.z;
  if(b.tipo==='passe'&&b.alvo){const t=b.alvo,dx=t.p.x-b.p.x,dy=t.p.y-b.p.y,dz=t.p.z-b.p.z,d=Math.hypot(dx,dy,dz)||1,sp=Math.hypot(b.v.x,b.v.y,b.v.z),k=Math.min(1,dt*(b.t>.12?5.2:1.5));b.v.x+=(dx/d*sp-b.v.x)*k;b.v.y+=(dy/d*sp-b.v.y)*k;b.v.z+=(dz/d*sp-b.v.z)*k;if(b.t>3){b.tipo='solta';b.alvo=null;}}
  else{b.v.y-=5*dt;if(b.tipo==='arremesso'&&b.curva)b.v.x+=b.curva*dt;if(b.tipo==='solta'){const k=Math.exp(-dt*.9);b.v.x*=k;b.v.z*=k;b.v.y*=Math.exp(-dt*.5);if(b.p.y<14)b.v.y+=9*dt;}}
  b.p.x+=b.v.x*dt;b.p.y+=b.v.y*dt;b.p.z+=b.v.z*dt;
  const q=(b.p.x/CAMPO.W)**2+(b.p.z/(CAMPO.L+3))**2;if(q>1){const s=1/Math.sqrt(q);b.p.x*=s;b.p.z*=s;const nx=b.p.x/CAMPO.W**2,nz=b.p.z/CAMPO.L**2,l=Math.hypot(nx,nz),d=(b.v.x*nx+b.v.z*nz)/l;if(d>0){b.v.x-=nx/l*d*1.6;b.v.z-=nz/l*d*1.6;}if(b.tipo==='arremesso'){b.tipo='solta';b.cruza=null;}}
  if(b.p.y<3.5){b.p.y=3.5;b.v.y=Math.abs(b.v.y)*.6+3;if(b.tipo==='arremesso')b.tipo='solta';}if(b.p.y>60){b.p.y=60;b.v.y*=-.5;}
  if(!jogo)return;
  // plano dos sinos
  for(const s of[-1,1]){const pz=s*CAMPO.Z;if((z0-pz)*s<0&&(b.p.z-pz)*s>=0){const k=(pz-z0)/(b.p.z-z0||1e-6),x=b.p.x-b.v.x*dt*(1-k),y=b.p.y-b.v.y*dt*(1-k);
   for(let i=0;i<3;i++){const r=CAMPO.ARCOS[i],d=Math.hypot(x-r.x,y-r.y);if(d<r.r-.12&&b.ult){this.gol(s>0?0:1,i);return;}if(d<r.r+.55){b.v.z*=-.45;b.v.x+=(x-r.x)*3;b.v.y+=(y-r.y)*3;b.p.z=pz-s*.4;b.tipo='solta';b.cruza=null;b.tent={};this.emit('trave',{x,y,z:pz,a:b.ult});return;}}
   const ax=Math.abs(x);if((ax<17&&y<14.5)||(ax<15&&y<29.5)||(ax<4.6&&y<38)){const eraArr=b.tipo==='arremesso';b.p.z=pz-s*.5;b.v.z*=-.42;b.v.x*=.6;b.v.y=b.v.y*.5+2;b.tipo='solta';b.alvo=null;b.cruza=null;b.tent={};this.emit(eraArr?'fora':'parede',{x,y,z:pz,a:b.ult,parede:1});return;}
   if(b.tipo==='arremesso'){this.emit('fora',{a:b.ult});}b.tipo='saiu';b.sai=this.t+.7;b.def=s>0?1:0;b.cruza=null;}}
  if(b.tipo==='saiu'&&this.t>b.sai){const g=this.guard(b.def);b.tipo='solta';b.p.x=g.p.x;b.p.y=g.p.y;b.p.z=g.p.z;b.ult=null;this.pegar(g,'meta');g.ia.pensa=this.t+.7;return;}
  if(b.tipo==='saiu')return;
  // guardião defende
  if(b.tipo==='arremesso'){const g=this.guard(1-b.ult.eq);if(!b.tent[g.i]&&g.at0<=0){const d=dist(g.p,b.p);const al=(g.acao==='mergulho'?3.3:2.4)+.35*f(g.at.def)+(g.brilho>0?1.3:0)+(g===this.eu?.45:0);if(d<al){b.tent[g.i]=1;const sp=Math.hypot(b.v.x,b.v.y,b.v.z);g.s.defesas++;this.ganhar(g,.30);const agarra=this.r()<clamp(.78-(sp-42)*.022-(b.perf?.22:0)+.2*f(g.at.def));this.emit('defesa',{a:g,de:b.ult,agarra,perf:b.perf});if(g.acao!=='mergulho')this.acao(g,'defende',.5,{x:b.p.x-g.p.x,y:b.p.y-g.p.y,z:0});if(agarra){this.pegar(g,'defesa');g.ia.pensa=this.t+.8;}else{b.tipo='solta';b.v.x=b.v.x*-.15+this.r.gauss()*11;b.v.y=5+this.r()*8;b.v.z*=-.32;b.tent={[g.i]:1};b.cruza=null;}return;}}}
  // recepção, interceptação e sobras
  let best=null,bd=9;for(const a of this.a){if(a.at0>0||(a===b.ult&&b.t<.45))continue;const d=dist(a.p,b.p);let r=2.1+.35*f(a.at.rea);if(b.tipo==='passe'){if(a===b.alvo)r=3.3;else if(a.eq===b.ult.eq)r=1.6;else r=(2.0+.5*f(a.at.rea)+(a===this.eu?.8:0)+(a.acao==='desarme'?1.1:0))*(b.alto?.62:1);}else if(b.tipo==='arremesso'){if(a.eq===b.ult.eq||a.pos==='guardiao')continue;r=1.35+(a===this.eu?.4:0);}else if(a===this.eu)r+=.9;
   if(d<r){if(b.tent[a.i])continue;if(b.tipo==='passe'&&a.eq!==b.ult.eq){b.tent[a.i]=1;if(this.r()>.42+.25*f(a.at.rea)+(a===this.eu?.35:0)-(b.t<.15?.3:0))continue;}if(b.tipo==='arremesso'){b.tent[a.i]=1;if(this.r()>.4)continue;b.tipo='solta';b.v.x*=-.1;b.v.z*=-.1;b.v.y=6;b.cruza=null;this.emit('bloqueio',{a});this.acao(a,'defende',.4,{x:0,y:1,z:0});return;}if(d<bd){bd=d;best=a;}}}
  if(best)this.pegar(best,'sobra');}
 gol(eq,i){const b=this.bola,r=CAMPO.ARCOS[i],a=b.ult,contra=a.eq!==eq;this.placar[eq]+=r.v;this.golEq=eq;if(!contra){a.s.gols++;a.s.pts+=r.v;this.ganhar(a,.35);if(b.ass&&b.ass!==a&&b.ass.eq===eq){b.ass.s.assist++;this.ganhar(b.ass,.22);}}this.guard(1-eq).s.sofridos++;
  this.heroi=contra?this.eq[eq][3]:a;for(const x of this.a){x.com=0;x.carregando=false;x.carga=0;}this.sint=[0,0];this.moral[eq]=clamp(this.moral[eq]+.12);this.moral[1-eq]=clamp(this.moral[1-eq]-.1);
  this.emit('gol',{eq,i,v:r.v,a:this.heroi,ass:!contra&&b.ass&&b.ass!==a?b.ass:null,perf:b.perf,prim:b.prim,contra,x:r.x,y:r.y,z:(eq===0?1:-1)*CAMPO.Z,dourado:b.dourado});
  b.tipo='gol';b.v.x*=.25;b.v.z*=.35;b.ult=null;if(this.extra&&!this.o.treino){this.acabar();return;}this.fase='gol';this.tf=0;}
 // ---------------------------------------------------------- disputas
 desarmar(a){if(a.cdD>0||a.at0>0)return;const b=this.bola,t=b.dono&&b.dono.eq!==a.eq?b.dono:null,q=t?t.p:b.p;let dx=Math.sin(a.yaw)*Math.cos(a.pitch),dy=Math.sin(a.pitch),dz=Math.cos(a.yaw)*Math.cos(a.pitch);const ex=q.x-a.p.x,ey=q.y-a.p.y,ez=q.z-a.p.z,d=Math.hypot(ex,ey,ez)||1;if(d<12&&(ex*dx+ey*dy+ez*dz)/d>.1){dx=ex/d;dy=ey/d;dz=ez/d;}
  a.cdD=1.15;a.bote=0;this.acao(a,'desarme',.46,{x:dx,y:dy,z:dz});this.emit('bote',{a});}
 // segundos entre um golpe e outro no mesmo atleta: evita ficar tonto em sequência
 folga(a){return a===this.eu?[20,15,11,8][this.nivel]:4;}
 mergulhar(a,x,y){const l=Math.hypot(x,y)||1;a.cdD=.95;const v=28+5*f(a.at.def);this.acao(a,'mergulho',.62,{x:x/l*v,y:y/l*v,z:0});this.emit('mergulho',{a});}
 atingir(a,t,por,tipo){if(a.inv>0||a.at0>0||a.brilho>0)return false;a.golpe=this.t;t*=1-.28*a.pl.res;a.at0=t;a.inv=t+.9;this.acao(a,'atingido',t+.25,{x:0,y:0,z:0});if(this.bola.dono===a)this.soltar(a,7);this.emit('atingido',{a,por,tipo});return true;}
 colisoes(dt){const b=this.bola,jogo=this.fase==='jogo';
  for(const a of this.a)if(jogo&&a.acao==='desarme'&&!a.bote&&b.dono&&b.dono.eq!==a.eq&&(b.dono.resp||0)<this.t){const c=b.dono;if(dist(a.p,c.p)<2.9){a.bote=1;if(c.inv>0){if(c===this.eu||a===this.eu)this.emit('escapou',{a:c,de:a});this.ganhar(c,.14);a.at0=.35;}
    else if(c.pos==='guardiao'){}else{const fr=-(Math.sin(a.yaw)*Math.sin(c.yaw)+Math.cos(a.yaw)*Math.cos(c.yaw));let p=.58+.22*(f(a.at.def)-f(c.at.man))+.12*fr+(c.brilho>0?-.6:0);if(a===this.eu)p+=.2;else if(c===this.eu)p+=[-.32,-.22,-.10,0][this.nivel];if(this.r()<p){a.s.desarmes++;this.ganhar(a,.2);c.s.perdas++;c.carga=0;c.carregando=false;c.at0=.28;c.inv=.8;this.sint[c.eq]=0;if(this.r()<.68){b.dono=null;b.tipo='solta';b.ult=c;this.emit('desarme',{a,de:c});this.pegar(a,'desarme');a.inv=.55;}else{this.emit('desarme',{a,de:c});this.soltar(c,6);}}else{a.at0=.22;this.emit('resiste',{a:c,de:a});}}}}
  for(let i=0;i<this.a.length;i++)for(let j=i+1;j<this.a.length;j++){const A=this.a[i],B=this.a[j];if(A.off||B.off)continue;const dx=B.p.x-A.p.x,dy=B.p.y-A.p.y,dz=B.p.z-A.p.z,d=Math.hypot(dx,dy,dz);if(d<1.7&&d>1e-4){const m=(1.7-d)/2/d;A.p.x-=dx*m;A.p.y-=dy*m;A.p.z-=dz*m;B.p.x+=dx*m;B.p.y+=dy*m;B.p.z+=dz*m;
    if(A.eq!==B.eq&&jogo){const rv=Math.hypot(A.v.x-B.v.x,A.v.y-B.v.y,A.v.z-B.v.z);for(const [x,y] of[[A,B],[B,A]])if(x.turbo&&!y.turbo&&rv>(y===this.eu?14:11)&&y.pos!=='guardiao'&&this.t-(y.golpe??-99)>this.folga(y)&&this.r()<((b.dono===y||(this.cometa.on&&y.pos==='cacador'))?.38+.2*f(x.at.def):x===this.eu?.5:.05)){if(this.atingir(y,.38,x,'tranco'))this.emit('tranco',{a:x,de:y});break;}}}}}
 lancarRaio(a,t){if(a.cargas<=0||a.at0>0||(a.tr||0)>this.t)return false;const VR=t===this.eu?[34,38,43,48][this.nivel]:50;a.cargas--;a.tr=this.t+.8;const dx=t.p.x-a.p.x,dy=t.p.y-a.p.y,dz=t.p.z-a.p.z,d=Math.hypot(dx,dy,dz)||1;this.raios.push({p:{x:a.p.x+dx/d*1.2,y:a.p.y+.4+dy/d*1.2,z:a.p.z+dz/d*1.2},v:V(dx/d*VR,dy/d*VR,dz/d*VR),de:a,alvo:t,t:0,vr:VR});this.acao(a,'raio',.6,{x:dx/d,y:dy/d,z:dz/d});this.emit('raio',{a,alvo:t});return true;}
 moverRaios(dt){for(let i=this.raios.length-1;i>=0;i--){const r=this.raios[i],t=r.alvo;r.t+=dt;const dx=t.p.x-r.p.x,dy=t.p.y-r.p.y,dz=t.p.z-r.p.z,d=Math.hypot(dx,dy,dz)||1,k=Math.min(1,dt*(3.6+1.2*f(r.de.at.arr))*(t.inv>0?0:1));r.v.x+=(dx/d*r.vr-r.v.x)*k;r.v.y+=(dy/d*r.vr-r.v.y)*k;r.v.z+=(dz/d*r.vr-r.v.z)*k;r.p.x+=r.v.x*dt;r.p.y+=r.v.y*dt;r.p.z+=r.v.z*dt;
   if(d<2.1){if(t.inv>0||t.brilho>0){if(t.inv>0){this.emit('escapou',{a:t,de:r.de});this.ganhar(t,.15);}}else if(this.atingir(t,1.05,r.de,'raio')){r.de.s.raios++;this.ganhar(r.de,.24);}this.raios.splice(i,1);}else if(r.t>1.9*50/r.vr)this.raios.splice(i,1);}}
 // ---------------------------------------------------------- cometa
 abrirCometa(){const c=this.cometa;c.on=true;c.t=0;c.sync=[0,0];const s=this.r()<.5?-1:1;c.p.x=s*20;c.p.y=36;c.p.z=(this.r()-.5)*40;c.v.x=-s*20;c.v.y=0;c.v.z=10;c.w=this.r()*9;this.emit('cometa');}
 moverCometa(dt,jogo){const c=this.cometa;if(!jogo)return;if(this.janelas.length&&(this.extra?this.rel<this.janelas[0]:this.o.treino==='cometa'?this.t>1.5:this.dur-this.rel>this.janelas[0])&&!c.on){this.janelas.shift();this.abrirCometa();}
  if(!c.on)return;c.t+=dt;const T=c.t+c.w;let ax=Math.sin(T*1.1)*30+Math.sin(T*2.7+1)*22,ay=Math.sin(T*1.7+2)*18+Math.sin(T*3.1)*9,az=Math.cos(T*.9+1)*34+Math.cos(T*2.3)*20;
  let perto=99;for(let e=0;e<2;e++){const h=this.eq[e][5],d=dist(h.p,c.p);perto=Math.min(perto,d);if(d<14){const k=(14-d)*1.5/d;ax+=(c.p.x-h.p.x)*k;ay+=(c.p.y-h.p.y)*k*.6;az+=(c.p.z-h.p.z)*k;}
   const meu=h===this.eu,duelo=!meu&&this.eu===this.eq[1-e][5],alinh=h.at0<=0?clamp(((meu?16:13)-d)/6):0;c.sync[e]=clamp(c.sync[e]+dt*(alinh>0?alinh*(.34+.07*f(h.at.rea))*(meu?1.4:duelo?[.5,.72,.9,1.05][this.nivel]:1):meu?-.02:-.04));}
  const q=(c.p.x/38)**2+(c.p.z/66)**2;if(q>1){ax-=c.p.x*2.2;az-=c.p.z*1.4;}if(c.p.y<13)ay+=60;if(c.p.y>50)ay-=60;
  c.v.x+=ax*dt;c.v.y+=ay*dt;c.v.z+=az*dt;const sp=Math.hypot(c.v.x,c.v.y,c.v.z)||1,al=(perto<9?27.5:24)*(this.o.treino?.94:1);c.v.x*=al/sp;c.v.y*=al/sp;c.v.z*=al/sp;c.p.x+=c.v.x*dt;c.p.y+=c.v.y*dt;c.p.z+=c.v.z*dt;
  for(let e=0;e<2;e++){const h=this.eq[e][5];if(h!==this.eu&&c.sync[e]>=1&&dist(h.p,c.p)<4.4&&h.at0<=0&&this.r()<dt*(this.eu===this.eq[1-e][5]?[.35,.7,1.3,2.2]:[1.2,2.0,2.8,3.6])[this.nivelDe(h)])this.capturar(h);if(!c.on)return;}
  if(c.t>30&&!this.extra){c.on=false;this.emit('cometaFoi');if(this.o.treino==='cometa')this.janelas=[0];}}
 agarrar(a){const c=this.cometa,d=dist(a.p,c.p);this.acao(a,'agarra',.5,{x:c.p.x-a.p.x,y:c.p.y-a.p.y,z:c.p.z-a.p.z});if((a.tg||0)>this.t)return;a.tg=this.t+.55;if(c.sync[a.eq]>=1&&d<5.8)this.capturar(a);else{this.emit('escapaCometa',{a,cedo:c.sync[a.eq]<1});if(d<5.2)c.sync[a.eq]=Math.max(0,c.sync[a.eq]-.18);}}
 capturar(a){const c=this.cometa;c.on=false;a.s.cometas++;this.placar[a.eq]+=COMETA_VALE;a.s.pts+=COMETA_VALE;this.ganhar(a,.6);this.acao(a,'agarra',.5,{x:c.p.x-a.p.x,y:c.p.y-a.p.y,z:c.p.z-a.p.z});this.emit('captura',{a,eq:a.eq,x:c.p.x,y:c.p.y,z:c.p.z});if(this.o.treino==='cometa')this.janelas=[0];if(this.extra)this.acabar();}
 // ---------------------------------------------------------- nota final
 nota(a){const s=a.s;let n=6+s.gols*.62+s.assist*.5+s.desarmes*.22+s.recup*.16+s.cometas*1.15+s.raios*.11+s.passes*.018-s.perdas*.09-(s.arr-s.gols)*.07;if(a.pos==='guardiao')n+=s.defesas*.27-s.sofridos*.21+.45;const v=this.placar[a.eq]-this.placar[1-a.eq];n+=clamp(v*.12,-.7,.7);return clamp(n,3,10);}
}
