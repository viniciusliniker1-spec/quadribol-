// Movimento do corpo inteiro: poses por molas + cinemática inversa de braços, pernas, mãos e cabeça
import * as T from 'three';import {clamp,lerp,damp,suave} from '../util.js';import {PUNHO,PEDAL,ASSENTO} from '../mundo/planador.js';
const V=T.Vector3,Q=T.Quaternion;const v=()=>new V(),q=()=>new Q();
const _a=v(),_b=v(),_c=v(),_d=v(),_e=v(),_f=v(),_m=new T.Matrix4(),_q=q(),_r=q(),_eu=new T.Euler();
// canais: [nome,frequência,amortecimento]
const CAN=[['hx',9,.9],['hy',9,.85],['hz',9,.9],['hp',9,.9],['hw',9,.9],['hr',9,.85],['sp',10,.82],['sy',11,.72],['sr',9,.78],
 ['Ex',17,.85],['Ey',17,.85],['Ez',17,.85],['Eg',13,1],['Dx',19,.80],['Dy',19,.80],['Dz',19,.80],['Dg',13,1],
 ['Fx',11,.8],['Fy',11,.8],['Fz',11,.8],['Fg',11,1],['Gx',11,.8],['Gy',11,.8],['Gz',11,.8],['Gg',11,1],['cE',14,1],['cD',14,1],['cab',9,1],['lx',12,.9],['ly',12,.9]];
const I={};CAN.forEach((c,i)=>I[c[0]]=i);const NC=CAN.length;
function base(f,n,out){ // matriz de base a partir da direção f e normal n
 _d.crossVectors(n,f).normalize();_e.crossVectors(f,_d).normalize();return out.setFromRotationMatrix(_m.makeBasis(_d,_e,f));}
export class Animador{
 constructor(at){this.at=at;const J=at.J,O={};at.esq.bones.forEach((b,i)=>O[b.name]=i);this.J={};for(const n in O)this.J[n]=new V(...J[O[n]]);this.x=new Float32Array(NC);this.u=new Float32Array(NC);this.alvo=new Float32Array(NC);this.t=Math.random()*9;this.ini=true;
  const j=this.J;this.esc=at.altura/1.75;this.lados=[['E',1],['D',-1]].map(([S,sg])=>{const o={S,sg};o.L1=j['antebraco'+S].distanceTo(j['braco'+S]);o.L2=j['mao'+S].distanceTo(j['antebraco'+S]);o.d1=v().subVectors(j['antebraco'+S],j['braco'+S]).normalize();o.d2=v().subVectors(j['mao'+S],j['antebraco'+S]).normalize();o.h=v().crossVectors(o.d1,o.d2);if(o.h.length()<.05)o.h.set(sg*-.5,0,.8);o.h.normalize();o.b1=base(o.d1,o.h,q());o.b2=base(o.d2,o.h,q());
   o.f=v().subVectors(j['dedosA'+S],j['mao'+S]).normalize();const lat=v().subVectors(j['polegar'+S],j['mao'+S]);lat.addScaledVector(o.f,-lat.dot(o.f)).normalize();o.n=v().crossVectors(o.f,lat).normalize();if(o.n.x*-sg-o.n.y<0)o.n.negate();o.bm=base(o.f,o.n,q());o.cur=v().crossVectors(o.f,o.n).normalize();o.lat=lat;o.pal=j['dedosA'+S].distanceTo(j['mao'+S]);
   o.P1=j['canela'+S].distanceTo(j['coxa'+S]);o.P2=j['pe'+S].distanceTo(j['canela'+S]);o.e1=v().subVectors(j['canela'+S],j['coxa'+S]).normalize();o.e2=v().subVectors(j['pe'+S],j['canela'+S]).normalize();o.jh=new V(1,0,0);o.c1=base(o.e1,o.jh,q());o.c2=base(o.e2,o.jh,q());o.bp=base(new V(0,0,1),new V(0,1,0),q());return o;});
  this.g={};for(const b of at.esq.bones)this.g[b.name]={q:q(),p:v()};this.palmaD=v();this.palmaE=v();this.cv=[v(),v()];this.cp=[0,0];this.olho=new V(0,0,1);this.pisca=2;this.tc=[new V(0,-1,-.2),new V(0,-1,-.2)];}
 // e: {esp,turbo,freio,yr,pitch,tem,carga,acao,ta,da,dir(V local),olhar(V local),gv(V local: vento),espera,pe}
 atualizar(e,dt){this.t+=dt;const A=this.alvo,t=this.t;const S=(k,x)=>{A[I[k]]=x;};const tb=e.turbo?1:0,fr=e.freio?1:0,vel=clamp(e.esp/24,0,1.6);
  if(e.emPe)this.emPe(e,S,t);else this.montado(e,S,t,tb,fr,vel);
  // molas
  const n=Math.min(4,Math.ceil(dt/.011)),h=dt/n;for(let s=0;s<n;s++)for(let i=0;i<NC;i++){const w=CAN[i][1]*(this.pressa||1),a=(A[i]-this.x[i])*w*w-2*CAN[i][2]*w*this.u[i];this.u[i]+=a*h;this.x[i]+=this.u[i]*h;}
  if(this.ini){this.x.set(A);this.u.fill(0);this.ini=false;}
  this.resolver(e,dt);}
 montado(e,S,t,tb,fr,vel){const k=this.esc,yr=clamp(e.yr/2.6,-1.3,1.3),resp=Math.sin(t*2.1)*.012,trep=tb*(Math.sin(t*31)*.006+Math.sin(t*23)*.005),sobe=clamp(e.pitch,-1,1);this.pressa=1;
  const ag=tb*.55+(1-tb)*clamp(vel*.18);
  S('hx',yr*.045);S('hy',(ASSENTO.y+.055+.05*tb-.01*fr)*1+trep);S('hz',ASSENTO.z-.03-.07*tb-.09*fr);S('hp',.42+.30*tb-.34*fr+sobe*.10);S('hw',yr*.10);S('hr',-yr*.16);
  S('sp',.62+.52*tb-.62*fr+resp+Math.max(0,sobe)*.16-Math.max(0,-sobe)*.05);S('sy',yr*.26);S('sr',-yr*.22);S('Eg',1);S('Dg',e.tem?0:1);S('Fg',1);S('Gg',1);S('cE',1);S('cD',e.tem?.42:1);S('cab',0);S('lx',yr*.7);S('ly',0);
  S('Ex',.3);S('Ey',-.3);S('Ez',.6);S('Fx',.1);S('Fy',-.5);S('Fz',-.6);S('Gx',.1);S('Gy',-.5);S('Gz',-.6);
  if(e.tem){S('Dx',.20);S('Dy',-.70);S('Dz',.34+.12*tb);S('sr',-yr*.22-.05);}else{S('Dx',.3);S('Dy',-.3);S('Dz',.6);}
  if(fr&&Math.abs(yr)>.25){const o=yr>0?'F':'G';S(o+'g',.15);S(o+'x',.55);S(o+'y',-.72);S(o+'z',-.05);S('hr',-yr*.42);} // pé para fora na derrapagem
  if(e.tem&&e.carga>0){const c=clamp(e.carga/.8);this.pressa=1.15;S('Dx',lerp(.35,.52,c));S('Dy',lerp(-.1,.40,c));S('Dz',lerp(-.1,-.62,c)+Math.sin(t*34)*.012*c);S('sy',yr*.1-.62*c);S('sp',.34-.12*c);S('hp',.26);S('sr',-.16*c);S('hy',ASSENTO.y+.08);}
  const ac=e.acao;if(!ac)return;const T0=e.ta,D=e.da,u=clamp(T0/D),d=e.dir||_f.set(0,0,1),lx=clamp(d.x,-1,1),ly=clamp(d.y,-1,1),lz=d.z,vol=suave(1,.62,u); // vol: volta à pose no fim
  const mis=(kk,x)=>{A[I[kk]]=lerp(A[I[kk]],x,vol);},A=this.alvo;
  if(ac==='arremesso'){this.pressa=1.7;S('Dg',0);const s=T0<.11?1:0;S('cD',.1);if(T0<.26){S('Dx',s?.12:-.30);S('Dy',s?.42:-.22);S('Dz',s?.98:.86);S('sy',s?.35:.72);S('sp',s?.75:.95);S('sr',.12);S('hp',.55);}else{mis('Dx',-.2);mis('Dy',-.45);mis('Dz',.55);mis('sy',.35);}}
  else if(ac==='passe'){this.pressa=1.8;S('Dg',0);S('cD',.15);const c=T0<.07;S('Dx',c?.5:(lx>0?-.55:.72)*Math.abs(lx)+.15);S('Dy',c?-.35:.05+ly*.6);S('Dz',c?-.15:.35+.6*Math.max(0,lz));S('sy',c?-.45:clamp(lx*.95+.25,-.7,1));S('sp',.5);S('lx',lx);}
  else if(ac==='recebe'){this.pressa=1.5;S('Dg',0);S('Dx',.35);S('Dy',lerp(.2,-.5,u));S('Dz',.55);S('cD',lerp(0,.42,u));S('sy',-.25*(1-u));}
  else if(ac==='desarme'){this.pressa=1.6;const o=lx>=0?'E':'D',L=lx>=0?'G':'F';mis(o+'g',0);mis(o+'x',Math.abs(lx)*.9+.05);mis(o+'y',ly*.85+.1);mis(o+'z',.35+.65*Math.max(.1,lz));mis('c'+o,.0);mis('sy',clamp(lx*1.1,-1,1));mis('sp',.72-ly*.3);mis('sr',-lx*.35);mis('hx',lx*.12);mis('hr',-lx*.35);mis(L+'g',0);mis(L+'x',.45);mis(L+'y',-.25);mis(L+'z',-.92);}
  else if(ac==='atingido'){const b=Math.sin(T0*17)*(1-u);this.pressa=1.5;mis('Dg',0);mis('Eg',T0<.5?.0:1);mis('Dx',.9);mis('Dy',.35+b*.4);mis('Dz',-.2);mis('Ex',.85);mis('Ey',.45-b*.4);mis('Ez',.0);mis('sp',-.42+b*.3);mis('sr',b*.7);mis('sy',b*.5);mis('hp',-.1);mis('Fg',.1);mis('Gg',.3);mis('Fx',.5);mis('Fy',-.7);mis('Fz',.35);mis('Gx',.4);mis('Gy',-.75);mis('Gz',.2);mis('cD',.1);mis('cE',.1);mis('cab',1);}
  else if(ac==='mergulho'){this.pressa=1.9;const o=lx>=0?'E':'D',p=lx>=0?'D':'E';mis(o+'g',0);mis(o+'x',Math.abs(lx)*1.0);mis(o+'y',ly*.95+.22);mis(o+'z',.28);mis('c'+o,.05);mis('hx',lx*.34);mis('hy',ASSENTO.y+.10+ly*.22);mis('hr',-lx*1.05);mis('hp',.12);mis('sp',.18);mis('sr',-lx*.50);mis('sy',lx*.2);if(Math.abs(lx)<.45||ly>.7){mis(p+'g',0);mis(p+'x',.15);mis(p+'y',.95);mis(p+'z',.3);mis('c'+p,.05);}const L=lx>=0?'G':'F';mis(L+'g',0);mis(L+'x',.55);mis(L+'y',-.80);mis(L+'z',-.15);}
  else if(ac==='defende'){this.pressa=1.8;for(const o of'ED'){mis(o+'g',0);mis(o+'x',.02+Math.max(0,lx*(o==='E'?1:-1))*.4);mis(o+'y',.12+ly*.55);mis(o+'z',.72);mis('c'+o,.25);}mis('sp',.10);mis('hp',.1);mis('hz',ASSENTO.z-.12*(1-u));}
  else if(ac==='agarra'){this.pressa=1.7;const o=lx>0?'E':'D';mis(o+'g',0);mis(o+'x',Math.abs(lx)*.7);mis(o+'y',ly*.8+.25);mis(o+'z',.88);mis('c'+o,u<.4?0:.95);mis('sp',.95);mis('hy',ASSENTO.y+.17);mis('hz',ASSENTO.z+.14);mis('sy',lx*.7);}
  else if(ac==='raio'){this.pressa=1.8;mis('Eg',0);const c=T0<.10;mis('Ex',c?.4:lx*.8+.05);mis('Ey',c?.1:ly*.8+.12);mis('Ez',c?-.35:.92*Math.max(.25,lz));mis('cE',0);mis('sy',c?.45:-.42+lx*.5);mis('sp',.42);mis('sr',c?.1:-.12);}
  else if(ac==='comemora1'){this.pressa=1.2;const b=Math.sin(T0*9);S('Dg',0);S('Dx',.18);S('Dy',.72+b*.22);S('Dz',.18);S('cD',1);S('sp',.02);S('hp',.02);S('sy',b*.15);S('cab',.0);S('hy',ASSENTO.y+.10+Math.max(0,b)*.05);S('ly',.35);}
  else if(ac==='comemora2'){this.pressa=1;S('Dg',0);S('Eg',0);const b=Math.sin(T0*3.2)*.12;for(const o of'ED'){S(o+'x',.98);S(o+'y',.18+b*(o==='E'?1:-1));S(o+'z',.08);S('c'+o,.0);}S('hy',ASSENTO.y+.34*k);S('hz',ASSENTO.z-.02);S('hp',-.05);S('sp',-.24);S('sr',b*1.5);S('ly',.6);}
  else if(ac==='comemora3'){this.pressa=1;const s=suave(0,.25,u)*suave(1,.85,u),b=Math.sin(T0*2.6);S('Dg',1-s>.5?1:0);S('Eg',1-s>.5?1:0);for(const o of'ED'){S(o+'x',.85);S(o+'y',.10+b*.3*(o==='E'?1:-1));S(o+'z',.2);S('c'+o,.1);}S('hy',lerp(ASSENTO.y+.05,.86*k,s));S('hz',lerp(-.14,-.08,s));S('hw',-.9*s);S('hp',.12);S('sp',.15);S('sy',.5*s);S('sr',b*.12);S('Fg',1-s);S('Gg',1-s);S('Fx',.05);S('Fy',-.80);S('Fz',.36);S('Gx',.05);S('Gy',-.80);S('Gz',-.42);this.surf=s;}
  else if(ac==='comemora4'){this.pressa=1.2;const c=T0%1.2<.6;S('Dg',0);S('Dx',c?-.35:.35);S('Dy',c?-.25:.35);S('Dz',c?.38:.9);S('cD',c?1:.55);S('sp',.05);S('hp',.05);S('sy',c?.2:-.35);S('ly',.25);S('hy',ASSENTO.y+.09);}
  else if(ac==='lamenta'){S('Dg',0);S('Dx',-.05);S('Dy',.30);S('Dz',.35);S('cD',.4);S('sp',.75);S('hp',.35);S('cab',.8);S('ly',-.8);}
  if(ac!=='comemora3')this.surf=0;}
 emPe(e,S,t){const p=e.pose||'orgulho',k=this.esc,r=Math.sin(t*1.7)*.012,b=Math.sin(t*.55);const h=-(this.at.pe)-.012;this.pressa=.55;S('hx',b*.022);S('hy',h+r*.3);S('hz',0);S('hp',.0);S('hw',b*.05);S('hr',b*.025);S('sp',-.02+r);S('sy',-b*.04);S('sr',-b*.04);S('Eg',0);S('Dg',0);S('Fg',0);S('Gg',0);S('cE',.35);S('cD',.35);S('cab',0);S('lx',Math.sin(t*.31)*.18);S('ly',Math.sin(t*.23)*.05);
  S('Ex',.17);S('Ey',-.93);S('Ez',.10);S('Dx',.17);S('Dy',-.93);S('Dz',.10);S('Fx',.10);S('Gx',.10);S('Fy',0);S('Gy',0);S('Fz',.05);S('Gz',-.04);
  if(p==='segura'){S('Ex',.34);S('Ey',-.46);S('Ez',.42);S('cE',.95);}
  if(p==='cintura'){S('Ex',.30);S('Ey',-.60);S('Ez',.02);S('cE',.5);S('hw',.12);S('hr',.05);}
  if(p==='cruzado'){S('Ex',-.32);S('Ey',-.42);S('Ez',.42);S('Dx',-.30);S('Dy',-.36);S('Dz',.50);S('cE',.4);S('cD',.4);S('sp',-.06);}
  if(p==='bola'){S('Dx',.14);S('Dy',-.42);S('Dz',.55);S('cD',.35);}
  if(p==='vitoria'){const w=Math.sin(t*7)*.08;S('Dx',.2);S('Dy',.85+w);S('Dz',.1);S('cD',1);S('Ex',.2);S('Ey',.80-w);S('Ez',.12);S('cE',1);S('ly',.35);S('hy',h+Math.abs(Math.sin(t*3.5))*.03);}
  if(p==='triste'){S('sp',.28);S('ly',-.7);S('Ey',-.95);S('Dy',-.95);}
  if(p==='aceno'){S('Dx',.42);S('Dy',.55);S('Dz',.22+Math.sin(t*8)*.12);S('cD',.05);}}
 resolver(e,dt){const X=this.x,g=this.g,J=this.J,j=k=>X[I[k]],b=this.at.b;
  // quadril e coluna
  const H=g.quadril;H.p.set(j('hx'),j('hy'),j('hz'));H.q.setFromEuler(_eu.set(j('hp'),j('hw'),j('hr'),'YXZ'));
  const cad=(n,p,rx,ry,rz)=>{const G=g[n],P=g[p];G.p.subVectors(J[n],J[p]).applyQuaternion(P.q).add(P.p);G.q.copy(P.q).multiply(_q.setFromEuler(_eu.set(rx,ry,rz,'YXZ')));};
  const sp=j('sp'),sy=j('sy'),sr=j('sr');cad('lombar','quadril',sp*.36,sy*.28,sr*.3);cad('torax','lombar',sp*.36,sy*.34,sr*.35);cad('peito','torax',sp*.28,sy*.38,sr*.35);
  // cabeça olha para o alvo
  cad('pescoco','peito',0,0,0);const o=_a.copy(e.olhar||_b.set(0,0,1)).normalize();this.olho.lerp(o,1-Math.exp(-7*dt)).normalize();const yaw=clamp(Math.atan2(this.olho.x,this.olho.z)+j('lx')*.5,-1.25,1.25),pit=clamp(-Math.asin(clamp(this.olho.y,-1,1))-j('ly')*.6,-1,.9);
  _r.setFromEuler(_eu.set(pit+(e.emPe?0:.10),yaw,j('hr')*.35+(j('cab')>.5?Math.sin(this.t*13)*.2:0),'YXZ'));g.pescoco.q.copy(g.peito.q).slerp(_r,.45);const C=g.cabeca;C.p.subVectors(J.cabeca,J.pescoco).applyQuaternion(g.pescoco.q).add(g.pescoco.p);C.q.copy(_r);if(g.peito.q.angleTo(C.q)>1.75)C.q.copy(g.peito.q).slerp(_r,1.75/g.peito.q.angleTo(_r));
  // braços
  for(const L of this.lados){const s=L.S,sg=L.sg,gr=clamp(j(s+'g')),cl=g['clav'+s],ub=g['braco'+s],fa=g['antebraco'+s],ha=g['mao'+s],AL=L.L1+L.L2;
   const ax=j(s+'x')*sg,ay=j(s+'y'),az=j(s+'z');
   cl.p.subVectors(J['clav'+s],J.peito).applyQuaternion(g.peito.q).add(g.peito.p);cl.q.copy(g.peito.q).multiply(_q.setFromEuler(_eu.set(0,-sg*clamp(az*.22,-.2,.25)*(1-gr)-sg*.22*gr,sg*clamp(ay*.38,-.05,.42)*(1-gr),'YXZ')));
   ub.p.subVectors(J['braco'+s],J['clav'+s]).applyQuaternion(cl.q).add(cl.p);
   // alvo livre (no espaço do peito) misturado com o punho do guidão
   _a.set(ax,ay,az).multiplyScalar(AL*.98).applyQuaternion(e.emPe?H.q:_q.copy(H.q).slerp(g.peito.q,.62)).add(ub.p);const gz=PUNHO.z*lerp(.86,1,clamp(this.esc));_b.set(PUNHO.x*sg*lerp(.9,1,clamp(this.esc)),PUNHO.y+.030,gz-.085);_a.lerp(_b,gr);
   _c.set(sg*lerp(.75,1,gr),lerp(-.55,-.28,gr),lerp(-.55,-.35,gr)).applyQuaternion(g.peito.q);
   this.doisOssos(ub.p,_a,L.L1,L.L2,_c,L.b1,L.b2,ub.q,fa,ha.p,1,sg);
   // mão
   _d.subVectors(ha.p,fa.p).normalize();const f=_e.copy(_d),n=_f;if(gr>.5){f.set(0,-.30,.95).applyQuaternion(_q.identity());n.set(0,-.95,-.30);}else{const c=this.at.esq&&j('c'+s);if(e.emPe&&ay<-.3)n.set(-sg,-.1,-.25).applyQuaternion(g.peito.q);else n.set(-sg*.75,-.45,.35).applyQuaternion(g.peito.q);if(s==='D'&&e.tem)n.set(.55,.55,.35).applyQuaternion(g.peito.q);n.addScaledVector(f,-n.dot(f)).normalize();}
   base(f.clone(),n.clone(),_q).multiply(_r.copy(L.bm).invert());ha.q.copy(_q);
   const cu=clamp(j('c'+s),0,1.1);const da=g['dedosA'+s],db=g['dedosB'+s],po=g['polegar'+s];
   da.p.subVectors(J['dedosA'+s],J['mao'+s]).applyQuaternion(ha.q).add(ha.p);da.q.copy(ha.q).multiply(_q.setFromAxisAngle(L.cur,.12+cu*1.30));db.p.subVectors(J['dedosB'+s],J['dedosA'+s]).applyQuaternion(da.q).add(da.p);db.q.copy(da.q).multiply(_q.setFromAxisAngle(L.cur,.12+cu*1.35));
   po.p.subVectors(J['polegar'+s],J['mao'+s]).applyQuaternion(ha.q).add(ha.p);po.q.copy(ha.q).multiply(_q.setFromAxisAngle(L.cur,cu*.5));
   (s==='D'?this.palmaD:this.palmaE).copy(L.f).multiplyScalar(L.pal*1.05).addScaledVector(L.n,.155).applyQuaternion(ha.q).add(ha.p);}
  // pernas
  for(const L of this.lados){const s=L.S,sg=L.sg,K=s==='E'?'F':'G',gr=clamp(j(K+'g')),th=g['coxa'+s],sh=g['canela'+s],ft=g['pe'+s],PL=L.P1+L.P2;th.p.subVectors(J['coxa'+s],J.quadril).applyQuaternion(H.q).add(H.p);
   if(e.emPe){_a.set(sg*(j(K+'x')+.02)+j('hx')*.0,-this.at.pe*0+(J['pe'+s].y-this.at.pe),j(K+'z'));_c.set(sg*.18,0,1);}
   else{_a.set(j(K+'x')*sg,j(K+'y'),j(K+'z')).multiplyScalar(PL*.98).applyQuaternion(H.q).add(th.p);if(this.surf>.3)_a.set(sg*.02,.20,j(K+'z')*PL*.95);_b.set(PEDAL.x*sg,PEDAL.y+.085,PEDAL.z-.055);_a.lerp(_b,gr);_c.set(sg*.42,.35,1);if(this.surf>.3)_c.set(sg*.8,.2,.8);}
   this.doisOssos(th.p,_a,L.P1,L.P2,_c,L.c1,L.c2,th.q,sh,ft.p,-1,sg);
   if(e.emPe)ft.q.setFromAxisAngle(_b.set(0,1,0),sg*.16+(s==='E'?.1:-.12));else if(this.surf>.3)ft.q.setFromEuler(_eu.set(0,sg*.5+j('hw')*.6,0));else{_d.subVectors(ft.p,sh.p).normalize();_e.set(sg*.10,-.80,-.30).lerp(_d,.45*(1-gr)+.15).normalize();_f.crossVectors(_e,_b.set(1,0,0)).normalize();if(_f.dot(_c.set(0,.4,1))<0)_f.negate();base(_e.clone(),_f.clone(),_q);ft.q.copy(_q).multiply(_r.copy(L.bp).invert());}}
  // cabelo: segue vento e gravidade
  const w=e.gv||_b.set(0,0,-e.esp);for(let i=0;i<2;i++){const c=this.tc[i];_c.set(0,-1,0).addScaledVector(w,.085*(1+i*.4));_c.y+=Math.sin(this.t*(9+i*4)+i)*.10*Math.min(1,w.length()/20);_c.x+=Math.sin(this.t*(6.5+i*3))*.10*Math.min(1,w.length()/20);_c.normalize();c.lerp(_c,1-Math.exp(-(9-i*3)*dt)).normalize();}
  const c1=g.cabelo1,c2=g.cabelo2;c1.p.subVectors(J.cabelo1,J.cabeca).applyQuaternion(C.q).add(C.p);const d0=_a.subVectors(J.cabelo2,J.cabelo1).normalize();_q.setFromUnitVectors(d0,_b.copy(this.tc[0]).applyQuaternion(_r.copy(C.q).invert()));if(_q.w<.62){const an=2*Math.acos(clamp(_q.w,-1,1));_q.slerp(_r.identity(),1-1.8/an);}c1.q.copy(C.q).multiply(_q);c2.p.subVectors(J.cabelo2,J.cabelo1).applyQuaternion(c1.q).add(c1.p);_q.setFromUnitVectors(d0,_b.copy(this.tc[1]).applyQuaternion(_r.copy(c1.q).invert()));if(_q.w<.8){const an=2*Math.acos(clamp(_q.w,-1,1));_q.slerp(_r.identity(),1-1.28/an);}c2.q.copy(c1.q).multiply(_q);
  // escreve nos ossos (local = pai⁻¹ · global)
  for(const B of this.at.esq.bones){const G=g[B.name],P=B.parent&&g[B.parent.name];if(P)B.quaternion.copy(_q.copy(P.q).invert()).multiply(G.q);else{B.quaternion.copy(G.q);B.position.copy(G.p);}}
  // rosto
  if(this.at.faces){this.pisca-=dt;const p=this.pisca<0?1:0;if(this.pisca<-.11)this.pisca=1.5+Math.random()*3.5;this.at.rosto(0,p);const hum=e.humor||0;this.at.rosto(1,clamp(hum));this.at.rosto(2,clamp(e.esforco||0));this.at.rosto(3,clamp(-hum)*.5);}}
 doisOssos(S,Tg,L1,L2,polo,b1,b2,q1,G2,out,sent,sg){ // S raiz, Tg alvo; preenche q1, G2.{p,q} e a ponta
  _d.subVectors(Tg,S);let D=_d.length();const mx=(L1+L2)*.995,mn=Math.abs(L1-L2)*1.05+.02;const dc=clamp(D,mn,mx);_d.divideScalar(D||1);const a=(L1*L1-L2*L2+dc*dc)/(2*dc),h=Math.sqrt(Math.max(0,L1*L1-a*a));const pl=_e.copy(polo).addScaledVector(_d,-polo.dot(_d)).normalize();
  G2.p.copy(S).addScaledVector(_d,a).addScaledVector(pl,h);out.copy(S).addScaledVector(_d,dc);
  const d1=new V().subVectors(G2.p,S).normalize(),d2=new V().subVectors(out,G2.p).normalize();const hx=new V().crossVectors(d1,d2);if(hx.lengthSq()<1e-5)hx.crossVectors(pl,_d);hx.normalize();if(sent<0){hx.negate();if(hx.x<0&&0)hx.negate();hx.negate();}
  base(d1,hx,q1).multiply(_r.copy(b1).invert());base(d2,hx,G2.q).multiply(_r.copy(b2).invert());}
}
