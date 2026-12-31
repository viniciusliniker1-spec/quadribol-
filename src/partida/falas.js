// Narração original: textos curtos por acontecimento
const d=l=>l[Math.floor(Math.random()*l.length)];
export const FALAS={
 gol:(a,o)=>o.alto?d([`No sino alto! ${a} fez dois pontos de uma vez!`,`Que pontaria! ${a} acerta o sino lá de cima!`,`Tocou o sino maior! Golaço de ${a}!`]):o.prim?d([`De primeira! Que golaço de ${a}!`,`Recebeu e bateu! ${a} faz o sino cantar!`]):o.dou?d([`Asas douradas e gol! ${a} está voando demais!`]):d([`Gooool de ${a}!`,`Bateu no sino, é gol! ${a}!`,`O campanário tocou! Gol de ${a}!`,`${a} não perdoa! Gol!`,`Olha o sino! ${a} marcou!`]),
 golContra:(t)=>d([`Gol do ${t}. É hora de reagir.`,`O ${t} chega ao gol.`]),
 defesa:(a,o)=>o.agarra?d([`Segurou firme! ${a}!`,`Defesaça de ${a}!`,`${a} fecha o campanário!`]):d([`Espalmou ${a}!`,`${a} salva o time!`]),
 trave:()=>d(['No aro! Quase!','Bateu no metal e voltou!','Raspou o sino!']),fora:()=>d(['Passou longe do sino.','Bateu na parede.','Faltou direção.']),
 desarme:a=>d([`${a} rouba a bola!`,`Desarme limpo de ${a}!`,`${a} tomou!`]),intercepta:a=>d([`${a} leu o passe!`,`Interceptou ${a}!`]),
 cometa:()=>d(['Olha o cometa! Caçadores no ar!','O cometa entrou em campo! Vale três pontos!']),captura:a=>d([`${a} agarrou o cometa! Três pontos!`,`Que perseguição! O cometa é de ${a}!`]),cometaFoi:()=>'O cometa escapou.',
 raio:a=>d([`Raio certeiro de ${a}!`,`${a} derrubou o adversário!`]),dourado:a=>d([`${a} abriu as asas douradas!`]),
 extra:()=>'Tudo igual! Um minuto de sino de ouro: quem marcar, vence!',ultimo:()=>'Último minuto!',
 fim:(v)=>v?`Fim de jogo! Vitória do ${v}!`:'Fim de jogo! Tudo igual!'};
