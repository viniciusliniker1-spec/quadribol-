import {emblemaSVG} from '../dados/emblemas.js';import {som} from '../audio.js';
export const S=(p,o='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" ${o}>${p}</svg>`;
export const IC={volta:S('<path d="M15 5l-7 7 7 7"/>'),som:S('<path d="M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 0 1 0 8"/>'),aj:S('<circle cx="12" cy="12" r="3.200"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),cheia:S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),dado:S('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01"/>')};
export const ov=(n,cl='')=>`<span class="ov ${cl} ${n>=90?'e1':n>=80?'o1':n>=65?'p1':'b1x'}" style="--p:${n}">${n}</span>`;
export const emb=emblemaSVG;
export function html(pai,cls,h){const d=document.createElement('div');d.className=cls;d.innerHTML=h;pai.append(d);return d;}
export const topo=(t,x='')=>`<div class="topo"><button class="redondo" data-a="volta" aria-label="Voltar">${IC.volta}</button><h2>${t}</h2>${x}</div>`;
export const seg=(n,ops,v)=>`<div class="seg" data-seg="${n}">${ops.map(([k,t])=>`<button data-v="${k}" class="${String(k)===String(v)?'on':''}">${t}</button>`).join('')}</div>`;
// liga cliques por data-a e segmentos por data-seg
export function ligar(el,mapa){el.addEventListener('click',e=>{const s=e.target.closest('[data-seg] [data-v]');if(s&&el.contains(s)){const g=s.closest('[data-seg]');g.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));s.classList.add('on');som('toque');mapa.seg?.(g.dataset.seg,s.dataset.v,s);return;}const b=e.target.closest('[data-a]');if(!b||!el.contains(b))return;som(b.classList.contains('b1')?'ok':'toque');const [n,...a]=b.dataset.a.split(':');mapa[n]?.(...a,b);});return el;}
export function dialogo(pai,h,mapa={}){const d=html(pai,'dial',`<div class="folha rola">${h}</div>`);const f=()=>d.remove();ligar(d,new Proxy(mapa,{get:(m,k)=>k==='fecha'?f:typeof m[k]==='function'?(...a)=>m[k](...a,f):undefined}));return d;}
export function toast(t,ms=2600,ac){document.querySelector('.toast')?.remove();const d=html(document.body,'toast',`<span>${t}</span>`);if(ac){const b=document.createElement('button');b.textContent=ac[0];b.onclick=()=>{ac[1]();d.remove();};d.append(b);}if(ms)setTimeout(()=>d.remove(),ms);}
export const din=n=>'R$ '+(n>=1000?(n/1000).toFixed(n>=10000?0:1).replace('.',',')+' mi':Math.round(n)+' mil');
export const esc=s=>String(s??'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
