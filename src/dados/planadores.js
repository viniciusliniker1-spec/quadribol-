// Planadores: cada modelo muda a física (vel, ace, man, est, fre, eco, res, mer de -1 a 1)
const p=(id,nome,preco,min,c1,c2,txt,vel,ace,man,est,fre,eco,res,mer)=>({id,nome,preco,min,c1,c2,txt,s:{vel,ace,man,est,fre,eco,res,mer}});
export const PLANADORES=[
 p('aprendiz','Aprendiz da Academia',0,0,'#c9b28a','#8a6a3c','Manso e previsível. O primeiro planador de todo aluno.',-.5,-.3,-.1,.5,.1,.3,.2,-.4),
 p('sanhaco','Sanhaço 2',180,50,'#5fa8d8','#2d5f8c','Leve nas curvas, bom para aprender a derrapar.',-.2,.1,.4,.1,.3,.1,-.3,-.1),
 p('bemteve','Bem-te-Vi Sport',420,58,'#f2c230','#6b4218','Arranca rápido e gasta pouco. O preferido dos alas.',.0,.5,.2,.0,.1,.4,-.2,.0),
 p('jatoba','Jatobá Blindado',640,62,'#7a3b20','#d9a441','Pesado, firme no tranco. Feito para o Raio e o Guardião.',-.1,-.1,-.2,.7,.4,.0,.9,.1),
 p('andorinhao','Andorinhão',1200,70,'#1d2a44','#9fd0ff','Mergulha como pedra e sai da curva voando.',.4,.2,.3,-.1,.0,.0,-.2,.8),
 p('tesourao','Tesourão R',2400,76,'#111418','#e23b2e','Velocidade pura em linha reta. Exige mão firme.',.8,.3,-.1,-.2,-.1,-.2,.0,.5),
 p('cambacica','Cambacica X',3800,82,'#0c8a62','#ffd84d','Vira dentro do próprio rastro.',.3,.6,.9,.0,.6,.1,-.3,.1),
 p('asadeouro','Asa de Ouro',9000,88,'#ffcf4a','#fff3cf','Feito à mão em Ouro Preto. Poucos no mundo têm um.',.8,.7,.7,.4,.5,.4,.3,.7)];
export const plano=id=>PLANADORES.find(x=>x.id===id)||PLANADORES[0];
export const PECAS={asas:{nome:'Asas',txt:'Velocidade e mergulho',k:['vel','mer']},haste:{nome:'Haste',txt:'Estabilidade e resistência',k:['est','res']},cubo:{nome:'Cubo',txt:'Arranque e economia',k:['ace','eco']},leme:{nome:'Leme',txt:'Curva e freio',k:['man','fre']}};
export function fisica(id,up={}){const s={...plano(id).s};for(const p in PECAS)for(const k of PECAS[p].k)s[k]=Math.min(1.2,s[k]+(up[p]||0)*.13);return s;}
export const precoPeca=(id,n)=>Math.round((60+plano(id).preco*.12)*(n+1));
export const NOMES={vel:'Velocidade',ace:'Arranque',man:'Curva',est:'Estabilidade',fre:'Freio',eco:'Economia',res:'Resistência',mer:'Mergulho'};
