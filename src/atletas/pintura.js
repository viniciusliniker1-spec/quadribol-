// Pinta em canvas a pele de cada pessoa e o uniforme de cada time
import * as T from 'three';
import {COR_CABELO} from './dna.js';import {rng,mix,lum,clamp,hex} from '../util.js';import {emblemaCanvas} from '../dados/emblemas.js';import {malha} from './malha.js';
const cache={};export let BASE='assets/tex/';
export const setBase=b=>BASE=b;
export function img(n){return cache[n]||(cache[n]=new Promise((ok,er)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>er(Error('textura '+n));i.src=BASE+n+'.webp';}));}
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
let mask=null;
async function mascaras(){if(mask)return mask;const i=await img('mascara'),c=cv(512),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,512,512);const d=x.getImageData(0,0,512,512).data;return mask={d};}
export async function pele(d,idade,tam=512){
 const g=d.sexo,c=cv(tam),x=c.getContext('2d'),es=[['ca',d.ca],['as',d.as],['af',d.af]].filter(e=>e[1]>.04).sort((a,b)=>b[1]-a[1]);
 const cam=async(fx,al)=>{let s=0;for(const [e,w] of es){s+=w;x.globalAlpha=al*(s===w?1:w/s);x.drawImage(await img(`pele_${g}_${e}_${fx}`),0,0,tam,tam);}};
 await cam('jovem',1);const meia=clamp((idade-24)/24)*.85,velho=clamp((idade-36)/40)*.8;if(meia>.03)await cam('meia',meia);if(velho>.03)await cam('velho',velho);
 x.globalAlpha=1;const t=d.tom||0;x.globalCompositeOperation=t<0?'soft-light':'soft-light';x.globalAlpha=Math.abs(t)*.7;x.fillStyle=t<0?'#2a1408':'#ffe9d2';x.fillRect(0,0,tam,tam);x.globalAlpha=1;x.globalCompositeOperation='source-over';
 const m=(await mascaras()).d,r=rng((d.semente||1)+77),cor=COR_CABELO[d.corCabelo]||'#222',[hr,hg,hb]=hex(cor),k=tam/512;
 // couro cabeludo, barba e sardas por pontos
 const ov=cv(512),o=ov.getContext('2d'),im=o.createImageData(512,512),D=im.data,barba=idade>=16?(d.barba||0)*clamp((idade-15)/6):0;
 const rasp=d.cabelo==='raspado';for(let i=0;i<512*512;i++){const R=m[i*4]/255,B=m[i*4+2]/255;if(!R&&!B)continue;const n=r();let a=0;if(B>.05)a=B*(rasp?.62+.3*n:.55+.35*n);if(R*barba>.03)a=Math.max(a,R*clamp(barba*1.25-n*.55,0,.86));D[i*4]=hr*.8;D[i*4+1]=hg*.8;D[i*4+2]=hb*.8;D[i*4+3]=a*255;}
 o.putImageData(im,0,0);x.drawImage(ov,0,0,tam,tam);
 if(d.sardas){x.fillStyle=d.af>.4?'#3a1c10':'#8a4a26';for(let i=0;i<900;i++){const px=r.int(150,260),py=r.int(110,400),v=m[(py*512+px)*4+1]/255;if(r()<v*d.sardas){x.globalAlpha=.16+.3*r();x.beginPath();x.arc(px*k,py*k,(.5+r()*.9)*k,0,7);x.fill();}}x.globalAlpha=1;}
 x.drawImage(await img('olho_'+d.olho),.56*tam,.57*tam,.43*tam,.43*tam);
 const tx=new T.CanvasTexture(c);tx.flipY=false;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
}
const claro=c=>lum(c)>.55;
export function desenhoFundo(x,t,w,h,des=t.desenho){ // pinta uma faixa de tecido w×h com o desenho do time
 x.fillStyle=t.c1;x.fillRect(0,0,w,h);x.save();x.beginPath();x.rect(0,0,w,h);x.clip();const P=(c,f)=>{x.fillStyle=c;x.beginPath();f();x.fill();};
 if(des==='metades'){P(t.c2,()=>{x.moveTo(w*.5,0);x.lineTo(w,0);x.lineTo(w,h);x.lineTo(w*.5,h);});P(t.c3,()=>x.rect(w*.485,0,w*.03,h));}
 if(des==='chevron')for(let i=0;i<3;i++)P(i%2?t.c3:t.c2,()=>{const y=h*(.20+i*.105),e=h*(i%2?.03:.075);x.moveTo(0,y-h*.06);x.lineTo(w/2,y+h*.10);x.lineTo(w,y-h*.06);x.lineTo(w,y+e-h*.06);x.lineTo(w/2,y+e+h*.10);x.lineTo(0,y+e-h*.06);});
 if(des==='listras')for(let i=0;i<7;i+=2)P(t.c2,()=>x.rect(w*(i+.5)/7.5,0,w/9,h));
 if(des==='faixa'){P(t.c2,()=>{x.moveTo(-w*.1,h*.10);x.lineTo(w*.12,-h*.02);x.lineTo(w*1.1,h*.56);x.lineTo(w*1.1,h*.74);});P(t.c3,()=>{x.moveTo(-w*.1,h*.125);x.lineTo(-w*.1,h*.15);x.lineTo(w*1.1,h*.80);x.lineTo(w*1.1,h*.77);});}
 if(des==='degrade'){const g=x.createLinearGradient(0,0,0,h*.75);g.addColorStop(.15,t.c2);g.addColorStop(.62,t.c1);x.fillStyle=g;x.fillRect(0,0,w,h);x.globalAlpha=.5;for(let r=0;r<9;r++)for(let i=0;i<14;i++){const s=(1-r/9)*w*.022;P(t.c1,()=>x.arc(w*(i+(r%2)/2)/13,h*(.24+r*.04),w*.03-s,0,7));}x.globalAlpha=1;}
 if(des==='asas')for(const s of[-1,1])for(let i=0;i<7;i++)P(i%2?t.c3:t.c2,()=>{const a=.18+i*.045;x.moveTo(w*(.5+s*.05),h*(a+.03));x.quadraticCurveTo(w*(.5+s*.28),h*(a-.05),w*(.5+s*.62),h*(a-.16+i*.012));x.lineTo(w*(.5+s*.62),h*(a-.125+i*.012));x.quadraticCurveTo(w*(.5+s*.30),h*(a+.0),w*(.5+s*.05),h*(a+.055));});
 if(des==='azulejo'){const s=w/6;for(let i=0;i<7;i++)for(let j=0;j<12;j++){const cx=(i+.5)*s,cy=(j+.5)*s;x.globalAlpha=.9*clamp(1.15-j/9);P(t.c2,()=>{x.moveTo(cx,cy-s*.42);x.quadraticCurveTo(cx,cy,cx+s*.42,cy);x.quadraticCurveTo(cx,cy,cx,cy+s*.42);x.quadraticCurveTo(cx,cy,cx-s*.42,cy);x.quadraticCurveTo(cx,cy,cx,cy-s*.42);});P(t.c3,()=>x.arc(cx-s/2,cy-s/2,s*.12,0,7));}x.globalAlpha=1;}
 if(des==='ondas')for(let i=0;i<5;i++)P(i%2?t.c3:t.c2,()=>{const y=h*(.34+i*.075),e=h*(i%2?.018:.05);x.moveTo(0,y);for(let k=0;k<=24;k++)x.lineTo(w*k/24,y+Math.sin(k/24*Math.PI*4+i)*h*.03);for(let k=24;k>=0;k--)x.lineTo(w*k/24,y+e+Math.sin(k/24*Math.PI*4+i)*h*.03);});
 if(des==='raios'){for(const s of[-1,1])for(let i=0;i<3;i++)P(i===1?t.c3:t.c2,()=>{const o=i*.10,q=v=>.5+s*v;x.moveTo(w*q(.16+o),0);x.lineTo(w*q(.30+o),h*.26);x.lineTo(w*q(.22+o),h*.27);x.lineTo(w*q(.42+o),h*.68);x.lineTo(w*q(.28+o),h*.33);x.lineTo(w*q(.345+o),h*.32);x.lineTo(w*q(.19+o),0);});}
 x.restore();
}
const COURO=['#4a2c18','#2a1b14','#6b4423','#1d1a1a','#7d5a36'];
export async function uniforme(t,p,tam=512){ // t: time, p:{num,nome,couro,metal}
 const R=malha().rect,c=cv(tam),x=c.getContext('2d'),S=tam,box=(n,f)=>{const [a,b,d,e]=R[n];x.save();x.translate(a*S-1,b*S-1);x.beginPath();x.rect(0,0,(d-a)*S+2,(e-b)*S+2);x.clip();f((d-a)*S+2,(e-b)*S+2);x.restore();};
 x.fillStyle=t.c1;x.fillRect(0,0,S,S);const couro=COURO[(p.couro??t.nome.length)%COURO.length],metal=p.metal||'#d8a53a',escu=mix(t.c1,'#000000',.35);
 const num=(w,h,cy,s,cor,borda)=>{x.font=`italic 900 ${h*s}px "Barlow Condensed","Arial Narrow",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=h*s*.12;x.strokeStyle=borda;x.strokeText(p.num,w/2,h*cy);x.fillStyle=cor;x.fillText(p.num,w/2,h*cy);};
 const numCor=claro(t.c1)?(claro(t.c2)?'#15161a':t.c2):(claro(t.c2)?t.c2:'#ffffff'),bor=claro(numCor)?mix(t.c1,'#000000',.45):'#ffffff';
 for(const n of['frente','costas'])box(n,(w,h)=>{const cin=h*.71;x.save();if(n==='costas'&&t.desenho==='metades'){x.translate(w,0);x.scale(-1,1);}desenhoFundo(x,t,w,h);
  for(const s of[0,1]){x.fillStyle=t.desenho==='metades'&&s?t.c2:t.c1;const X=s?w:0,g=s?-1:1;x.beginPath();x.moveTo(X,0);x.lineTo(X+g*w*.13,0);x.bezierCurveTo(X+g*w*.17,h*.14,X+g*w*.155,h*.30,X,h*.46);x.fill();}x.restore();x.fillStyle=t.calca;x.fillRect(0,cin,w,h-cin);x.fillStyle=t.c2;x.fillRect(0,cin-h*.02,w,h*.02);
  if(n==='costas'){num(w,h,.39,.30,numCor,bor);x.font=`700 ${h*.062}px "Barlow Condensed","Arial Narrow",sans-serif`;x.textAlign='center';x.fillStyle=numCor;x.strokeStyle=bor;x.lineWidth=h*.012;const nm=(p.nome||'').toUpperCase().slice(0,12);x.strokeText(nm,w/2,h*.185,w*.62);x.fillText(nm,w/2,h*.185,w*.62);}
  else{emblemaCanvas(x,t,w*.58,h*.19,w*.15);x.save();x.translate(-w*.17,0);num(w,h,.25,.10,numCor,bor);x.restore();}});
 for(const n of['bracoE','bracoD'])box(n,(w,h)=>{x.fillStyle=t.desenho==='metades'&&n==='bracoE'?t.c2:t.c1;x.fillRect(0,0,w,h);x.fillStyle=t.c2===x.fillStyle?t.c1:t.c2;x.fillRect(0,h*.30,w,h*.045);x.fillStyle=t.c3;x.fillRect(0,h*.355,w,h*.014);x.fillStyle=t.c2;x.globalAlpha=.9;x.fillRect(w*.46,h*.40,w*.08,h*.5);x.globalAlpha=1;});
 for(const n of['pernaE','pernaD'])box(n,(w,h)=>{x.fillStyle=t.calca;x.fillRect(0,0,w,h);x.fillStyle=t.c1===t.calca?t.c2:t.c1;x.fillRect(w*.43,0,w*.14,h);x.fillStyle=t.c3;x.fillRect(w*.43,0,w*.018,h);x.fillRect(w*.552,0,w*.018,h);x.fillStyle=mix(t.calca,'#6b5a45',claro(t.calca)?.28:.1);x.beginPath();x.ellipse(0,h*.36,w*.22,h*.17,0,0,7);x.ellipse(w,h*.36,w*.22,h*.17,0,0,7);x.fill();});
 const cor=(n,q)=>box(n,(w,h)=>{x.fillStyle=q;x.fillRect(0,0,w,h);});
 cor('bota',couro);cor('luva',mix(couro,'#000000',.15));cor('couro',mix(couro,'#000000',.1));cor('touca',mix(couro,t.c1,.12));cor('sola','#1a1614');cor('cinto',mix(couro,'#000000',.3));cor('gola',t.c2);cor('ombreira',mix(t.c1,'#101014',.15));cor('joelheira',mix(t.c1,'#101014',.35));cor('placa',mix(t.c2,'#101014',claro(t.c2)?.12:.0));cor('bracal',mix(couro,'#000000',.05));cor('metal',metal);cor('vidro','#0b1a22');
 box('gola',(w,h)=>{x.fillStyle=t.c3;x.fillRect(0,h*.62,w,h*.12);});box('ombreira',(w,h)=>{for(let k=0;k<3;k++){const y=h*k/3,z=h/3;x.fillStyle=k===1?t.c2:mix(t.c1,'#101014',.15);x.fillRect(0,y,w,z);x.fillStyle=metal;x.fillRect(0,y+z*.90,w,z*.10);x.fillRect(0,y,w,z*.08);}});box('placa',(w,h)=>{x.fillStyle=metal;x.fillRect(w*.465,0,w*.07,h);});
 box('bracal',(w,h)=>{x.fillStyle=metal;x.fillRect(0,h*.05,w,h*.1);x.fillRect(0,h*.85,w,h*.1);});box('cinto',(w,h)=>{x.fillStyle=metal;x.fillRect(w*.465,h*.08,w*.07,h*.84);x.fillStyle='#1d120a';x.fillRect(w*.478,h*.28,w*.044,h*.44);});box('bota',(w,h)=>{x.fillStyle=metal;for(const k of[.18,.34,.72])x.fillRect(w*.455,h*(k-.022),w*.09,h*.044);x.fillStyle=t.c1;x.fillRect(0,0,w,h*.07);});
 box('vidro',(w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,mix(t.c3,'#ffcf70',.5));g.addColorStop(.5,'#6b3d10');g.addColorStop(1,'#120a06');x.fillStyle=g;x.fillRect(0,0,w,h);});
 x.globalCompositeOperation='multiply';x.drawImage(await img('kit_sombra'),0,0,S,S);x.globalCompositeOperation='source-over';
 const tx=new T.CanvasTexture(c);tx.flipY=false;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
}
export async function textura(n,srgb=true,rep=0){const i=await img(n),t=new T.Texture(i);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);}t.anisotropy=4;t.needsUpdate=true;return t;}
