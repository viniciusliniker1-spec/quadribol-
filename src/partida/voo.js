// Do dedo ao voo: transforma manche e arrasto em rumo, altura e câmera. Sem DOM e sem three.js, para poder simular.
// Regra de ouro: sem toque, nada vira sozinho. O manche aponta para onde ir na TELA, e a câmera segue o atleta.
import {clamp,lerp,angd} from '../util.js';
const GR=Math.PI/180,CURVA=[[0,0],[30,21],[90,66],[135,112],[180,180]];
// ângulo do dedo -> ângulo de voo. Perto do centro é mais fino, para mirar com calma
export function curva(t){const g=Math.abs(t)/GR;for(let i=1;i<CURVA.length;i++)if(g<=CURVA[i][0]){const [a,b]=CURVA[i-1],[c,d]=CURVA[i];return Math.sign(t)*GR*lerp(b,d,(g-a)/(c-a));}return t;}
const IMA=[.15,.4,.65],VOLTA=[1e9,1.7,.8]; // por nível de ajuda: quanto puxa para o alvo e em quantos segundos a altura volta a ser assistida
export class Voo{
 constructor(){this.iniciar(0);}
 iniciar(yaw){this.yaw=yaw;this.arfa=0;this.cam=0;this.man=0;this.meia=null;this.centro=0;this.parado=9;this.ocup=0;}
 // e: entrada já lida (sx, sy na tela; ox, oy do arrasto em radianos). a: atleta. alvo: ponto de interesse. Escreve em e: rumo, arfa, gas, mira
 passo(dt,e,a,alvo,{ajuda=1,saida=false,sino=null,ima=1}={}){
  const m=Math.min(1,Math.hypot(e.sx,e.sy)),th=Math.atan2(e.sx,e.sy);this.parado=m>.05?0:this.parado+dt;
  const dx=alvo?alvo.x-a.p.x:0,dy=alvo?alvo.y-a.p.y:0,dz=alvo?alvo.z-a.p.z:0,dh=Math.hypot(dx,dz),para=Math.atan2(dx,dz);
  // arrasto: olha em volta e assume a altura
  if(e.ox||e.oy){this.yaw-=e.ox;if(this.man<=0)this.livre=this.arfa;this.livre=clamp(this.livre+e.oy,-1.05,1.05);if(Math.abs(e.oy)>1e-4)this.man=VOLTA[ajuda];this.ocup=.3;}else{this.man-=dt;this.ocup-=dt;}
  // Foco: um toque vira a câmera para o lance e devolve a ajuda de altura
  if(e.focoP&&alvo){this.centro=.45;this.man=0;this.meia=null;}
  if(this.centro>0&&alvo){this.centro-=dt;this.yaw+=angd(this.yaw,para)*(1-Math.exp(-11*dt));}
  if(sino&&m<.35&&this.ocup<=0)this.yaw+=angd(this.yaw,Math.atan2(sino.x-a.p.x,sino.z-a.p.z))*(1-Math.exp(-3.5*dt));
  // rumo
  let rumo=this.yaw;const g=Math.abs(th)/GR;
  if(m>.05){if(!this.meia&&g>140)this.meia={r:this.yaw+Math.PI,t:th,l:Math.sign(th)||1};else if(this.meia&&g<112)this.meia=null;
   rumo=this.meia?this.meia.r-angd(this.meia.t,th)*.75:this.yaw-curva(th);
   if(alvo&&ajuda>=0&&dh>3){const er=angd(rumo,para),f=26*GR;if(Math.abs(er)<f)rumo+=er*Math.min(.85,IMA[ajuda]*ima)*(1-Math.abs(er)/f);}}
  else this.meia=null;
  e.rumo=rumo;const vira=Math.abs(angd(a.yaw,rumo));
  e.gas=m>.05?lerp(.5,1,clamp(m/.85))*(1-.5*clamp((vira-.7)/1.7)):e.turbo?1:0;
  // altura: assistida só enquanto voa na direção do lance; fora disso mantém o nível
  let ar=0;if(this.man>0)ar=this.livre;else if(alvo&&e.gas>0){const er=Math.abs(angd(rumo,para)),w=clamp(1.6-er/(34*GR));ar=clamp(Math.atan2(dy,Math.max(dh,5)),-.95,.95)*w;}
  this.arfa+=(ar-this.arfa)*(1-Math.exp(-(this.man>0?22:7)*dt));e.arfa=this.arfa;
  // câmera: atrás do nariz, no ritmo da curva
  if(saida){if(this.ocup<=0&&m<.05)this.yaw+=angd(this.yaw,a.yaw)*(1-Math.exp(-9*dt));}
  else if(this.centro<=0&&this.ocup<=0&&a.at0<=0&&(m>.05||e.turbo)){const d=angd(this.yaw,a.yaw);this.yaw+=clamp(d*2.3,-2.7,2.7)*dt;}
  this.cam+=(this.arfa*.78-this.cam)*(1-Math.exp(-9*dt));
  const c=Math.cos(this.arfa);e.mira={x:Math.sin(rumo)*c,y:Math.sin(this.arfa),z:Math.cos(rumo)*c};e.base=this.yaw;e.livreS=this.parado;
  return e;}
}
