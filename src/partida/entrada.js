// Toque, teclado e controle de videogame -> um só estado de entrada
import {clamp} from '../util.js';
const T={KeyW:'cima',ArrowUp:'cima',KeyS:'baixo',ArrowDown:'baixo',KeyA:'esq',ArrowLeft:'esq',KeyD:'dir',ArrowRight:'dir',Space:'a',KeyJ:'a',KeyE:'b',KeyK:'b',ShiftLeft:'turbo',ShiftRight:'turbo',KeyQ:'giro',KeyL:'giro',KeyF:'freio',ControlLeft:'freio',KeyC:'foco',KeyR:'ouro',KeyT:'troca',KeyP:'pausa',Escape:'pausa'};
export class Entrada{
 constructor(el,cfg){this.el=el;this.cfg=cfg;this.k={};this.bt={};this.just={};this.st={x:0,y:0,id:null};this.ar={dx:0,dy:0,id:null};this.pit=0;this.foco=true;this.tipo='toque';this.ab=new AbortController();const o={signal:this.ab.signal,passive:false};
  el.addEventListener('pointerdown',e=>this.desce(e),o);addEventListener('pointermove',e=>this.move(e),o);for(const n of['pointerup','pointercancel'])addEventListener(n,e=>this.sobe(e),o);el.addEventListener('contextmenu',e=>e.preventDefault(),o);el.addEventListener('touchstart',e=>{if(e.target.closest('.hud'))e.preventDefault();},o);
  addEventListener('keydown',e=>{const a=T[e.code];if(!a||e.repeat)return;this.tipo='teclado';this.k[a]=1;this.aperta(a);if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();},o);addEventListener('keyup',e=>{const a=T[e.code];if(a)this.k[a]=0;},o);addEventListener('blur',()=>{this.k={};this.bt={};this.st.id=null;this.st.x=this.st.y=0;},o);}
 aperta(a){this.just[a]=1;}
 desce(e){if(this.travado)return;this.tipo='toque';const b=e.target.closest('[data-b]');if(b){e.preventDefault();const n=b.dataset.b;b.classList.add('on');this.bt[n]={id:e.pointerId,el:b,x:e.clientX,y:e.clientY,t:performance.now()};this.aperta(n);if(navigator.vibrate&&this.cfg.vibra)navigator.vibrate(8);return;}
  if(e.target.closest('button'))return;const esq=this.cfg.canhoto?e.clientX>innerWidth*.5:e.clientX<innerWidth*.5;if(esq&&e.clientY>innerHeight*.32&&this.st.id===null){this.st.id=e.pointerId;this.st.ox=e.clientX;this.st.oy=e.clientY;this.manche(e.clientX,e.clientY,1);}else if(!esq&&this.ar.id===null){this.ar.id=e.pointerId;this.ar.px=e.clientX;this.ar.py=e.clientY;}e.preventDefault();}
 move(e){if(e.pointerId===this.st.id){const R=58;let dx=e.clientX-this.st.ox,dy=e.clientY-this.st.oy;const l=Math.hypot(dx,dy);if(l>R*1.5){this.st.ox+=dx*(1-R*1.5/l);this.st.oy+=dy*(1-R*1.5/l);dx=e.clientX-this.st.ox;dy=e.clientY-this.st.oy;}const m=Math.min(1,l/R),z=m<.12?0:(m-.12)/.88,q=l?z/l:0;this.st.x=dx*q;this.st.y=-dy*q;this.manche(e.clientX,e.clientY,1,dx,dy);e.preventDefault();}
  else if(e.pointerId===this.ar.id){this.ar.dx+=e.clientX-this.ar.px;this.ar.dy+=e.clientY-this.ar.py;this.ar.px=e.clientX;this.ar.py=e.clientY;e.preventDefault();}}
 sobe(e){if(e.pointerId===this.st.id){this.st.id=null;this.st.x=this.st.y=0;this.manche(0,0,0);}if(e.pointerId===this.ar.id)this.ar.id=null;for(const n in this.bt){const b=this.bt[n];if(b&&b.id===e.pointerId){b.el.classList.remove('on');this.bt[n]=null;(this.solto??={})[n]=performance.now()-b.t;}}}
 manche(x,y,on,dx=0,dy=0){const m=this.mEl??=this.el.querySelector('.manche');if(!m)return;m.classList.toggle('on',!!on);if(on){m.style.left=this.st.ox+'px';m.style.top=this.st.oy+'px';const l=Math.hypot(dx,dy)||1,k=Math.min(1,52/l);m.firstElementChild.style.transform=`translate(${dx*k}px,${dy*k}px)`;}else{m.style.left=m.style.top='';m.firstElementChild.style.transform='';}}
 ler(dt){const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected),k=this.k,b=this.bt,o={};let x=this.st.x,y=this.st.y;if(k.esq)x=-1;if(k.dir)x=1;if(k.cima)y=1;if(k.baixo)y=-1;let dy=0,dp=0;const s=.0052*(this.cfg.sens||1);dy=-this.ar.dx*s;const ap=-this.ar.dy*s;this.ar.dx=this.ar.dy=0;
  let A=!!(k.a||b.a),B=!!(k.b||b.b),tb=!!(k.turbo||b.turbo),fr=!!(k.freio||b.freio);
  if(g){const z=v=>Math.abs(v)<.16?0:v;const gx=z(g.axes[0]),gy=z(g.axes[1]);if(gx||gy){x=gx;y=-gy;this.tipo='controle';}dy-=z(g.axes[2]||0)*dt*2.4;this.pit+=0;const P=i=>g.buttons[i]?.pressed,q=this.gp??={};const bt={a:P(7)||P(2),b:P(0),turbo:P(6)||P(5),freio:P(4),giro:P(1),foco:P(11),ouro:P(3),troca:P(12),pausa:P(9)};for(const n in bt){if(bt[n]&&!q[n]){this.aperta(n);this.tipo='controle';}q[n]=bt[n];}A||=bt.a;B||=bt.b;tb||=bt.turbo;fr||=bt.freio;}
  const j=this.just;this.just={};const st=this.solto||{};this.solto=null;
  if(this.cfg.inverte)y=-y;const cur=v=>Math.sign(v)*Math.pow(Math.abs(v),1.25);
  if(this.cfg.avancado){this.pit=clamp(this.pit+ap*1.5,-1,1);if(!ap)this.pit*=Math.exp(-dt*.25);o.y=this.pit;o.gas=y>=0?.62+.38*y:.62+.5*y;}else{this.pit=clamp(this.pit+ap*2,-1,1)*Math.exp(-dt*2.2);o.y=clamp(cur(y)+this.pit,-1,1);o.gas=1;}
  o.x=-cur(x)*1;o.telaX=x;o.dy=dy;o.dp=0;o.a=A;o.aP=!!j.a;o.turbo=tb;o.freio=fr;o.giro=!!j.giro;o.ouro=!!j.ouro;o.troca=!!j.troca;o.pausa=!!j.pausa;if(j.foco)this.foco=!this.foco;o.foco=this.foco;
  // passe: toque curto = rápido, segurar = alto
  if(j.b)this.tb=performance.now();o.b=false;o.bl=false;if(this.tb&&!B){const d=performance.now()-this.tb;o.b=true;o.bl=d>240;this.tb=0;}o.bSeg=B&&this.tb?Math.min(1,(performance.now()-this.tb)/240):0;
  return o;}
 fim(){this.ab.abort();}
}
