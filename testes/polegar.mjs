// Robô de polegar: joga só com o que a pessoa vê e toca. 0,2 s de reação, dedo impreciso, sem acesso ao piloto da IA.
import {Partida,CAMPO,dist} from '../src/partida/sim.js';import {Voo} from '../src/partida/voo.js';import {CLUBES} from '../src/dados/times.js';import {elencoLivre} from '../src/carreira/estado.js';import {clamp,rng,angd} from '../src/util.js';
export const nova=(n=0,o={})=>new Partida({times:[elencoLivre(CLUBES[n%8]),elencoLivre(CLUBES[(n+3)%8])],dur:300,nivel:1,semente:n*17+3,eu:{eq:0,i:1},...o});
export function polegar(M,{semente=1,ajuda=1}={}){
 const r=rng(semente),V=new Voo(),e={sx:0,sy:0,ox:0,oy:0,x:0,y:0,gas:1},fila=[];let ve=0,dedo={x:0,y:0},solta=0,ap=0,refoco=0;V.iniciar(M.eu.yaw);
 return{V,e,passo(dt){const a=M.eu,b=M.bola,s=M.dirZ(a.eq),tem=b.dono===a,g=a.pos==='guardiao';e.aP=e.giro=e.ouro=e.b=e.focoP=false;e.raioAlvo=null;e.ox=e.oy=0;e.guarda=true;
  for(const x of M.ev)if(x.t==='reinicio')V.iniciar(a.yaw);
  // o jogo calcula o ponto de interesse; a pessoa decide aonde quer ir
  let alvo,quer;const d=b.dono;
  if(tem){const i=e.arco=M.melhorArco(a,true,V.yaw),R=CAMPO.ARCOS[i];alvo=quer={x:R.x,y:R.y,z:s*CAMPO.Z};}
  else if(a.pos==='cacador'&&M.cometa.on){const c=M.cometa,L=clamp(dist(a.p,c.p)/40,.05,.6);alvo=quer={x:c.p.x+c.v.x*L,y:c.p.y+c.v.y*L,z:c.p.z+c.v.z*L};}
  else{const p=d?d.p:b.p,v=d?d.v:b.v,L=d&&d.eq===a.eq?0:clamp(dist(a.p,p)/34,.05,.7);alvo=quer={x:p.x+v.x*L,y:p.y+v.y*L,z:p.z+v.z*L};if(d&&d.eq===a.eq)quer={x:clamp((a.p.x>=0?1:-1)*20,-26,26),y:25,z:clamp(p.z*s+20,-60,48)*s};}
  // olho -> dedo, com atraso
  if((ve-=dt)<=0){ve=.1;const ang=-angd(V.yaw,Math.atan2(quer.x-a.p.x,quer.z-a.p.z)),D=Math.hypot(quer.x-a.p.x,quer.z-a.p.z);fila.push({t:M.t+.2,ang,D,al:-angd(V.yaw,Math.atan2(alvo.x-a.p.x,alvo.z-a.p.z))});}
  while(fila.length&&fila[0].t<=M.t){const q=fila.shift();const t=clamp(q.ang*1.35,-Math.PI,Math.PI)+r.gauss()*.13,m=q.D<4&&!tem?.5:1;dedo={x:Math.sin(t)*m,y:Math.cos(t)*m};if(Math.abs(q.al)>1.7&&M.t>refoco&&r()<.5){e.focoP=true;refoco=M.t+1.2;}}
  e.sx+=clamp(dedo.x-e.sx,-dt*9,dt*9);e.sy+=clamp(dedo.y-e.sy,-dt*9,dt*9);e.turbo=a.fol>.35&&!e.a;const reage=(M.t*4.3|0)!==((M.t-dt)*4.3|0);
  if(tem){const D=s*CAMPO.Z-a.p.z,z=D*s,an=Math.abs(angd(a.yaw,Math.atan2(alvo.x-a.p.x,alvo.z-a.p.z)));if(!g&&!e.a&&z<46&&z>20&&an<.7&&r()<.06){e.a=true;solta=.8+r.gauss()*.13;}if(e.a&&a.carga>=solta)e.a=false;
   if(!e.a&&reage){if(g){if(r()<.3)e.b=true;}else{let q=99;for(const x of M.eq[1-a.eq])if(x.at0<=0)q=Math.min(q,dist(x.p,a.p));if(q<7&&r()<.35)e.b=true;else if(q<5&&r()<.3)e.giro=true;}}}
  else{e.a=false;if(g){e.sx=e.sy=0;if(b.tipo==='arremesso'&&b.cruza&&b.ult.eq!==a.eq){if(!ap)ap=M.t+.22+r()*.12;if(M.t>ap){const dx=b.cruza.x-a.p.x,dy=b.cruza.y-a.p.y,l=Math.hypot(dx,dy)||1;e.sx=clamp(-dx/l*s+r.gauss()*.25,-1,1);e.sy=clamp(dy/l,-1,1);if(l>2.2&&a.cdD<=0)e.aP=true;}}else ap=0;}
   else if(a.pos==='cacador'&&M.cometa.on){if(M.cometa.sync[a.eq]>=1&&dist(a.p,M.cometa.p)<4.8&&reage)e.aP=true;}
   else if(d&&d.eq!==a.eq&&dist(d.p,a.p)<5.5&&reage&&r()<.75)e.aP=true;
   if(a.pos==='raio'&&a.cargas>0&&reage&&d&&d.eq!==a.eq&&d.pos!=='guardiao'&&d.at0<=0){const dx=d.p.x-a.p.x,dz=d.p.z-a.p.z,D=Math.hypot(dx,dz)||1;if(D<48&&D>7&&(dx*Math.sin(V.yaw)+dz*Math.cos(V.yaw))/D>.55&&r()<.4){e.raioAlvo=d;e.aP=true;}}}
  if(a.ouro>=1&&tem)e.ouro=true;e.x=-Math.sign(e.sx)*Math.abs(e.sx)**1.25;e.y=Math.sign(e.sy)*Math.abs(e.sy)**1.25;V.passo(dt,e,a,alvo,{ajuda,saida:M.fase==='saida',sino:e.a&&!g?alvo:null,ima:a.pos==='cacador'&&M.cometa.on&&!tem?1.6:1});return e;}};}
