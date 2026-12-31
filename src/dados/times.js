// Ninhos da Academia, clubes e seleções. Tudo inventado para o Asas de Ouro.
// ave: [bico, crista, máscara]
const t=(id,nome,curto,sigla,c1,c2,c3,calca,desenho,ave,extra={})=>({id,nome,curto,sigla,c1,c2,c3,calca,desenho,ave,...extra});
export const NINHOS=[
 t('harpia','Ninho Harpia','Harpia','HAR','#2b2f38','#e9e2d2','#c8322f','#d9d2c2','asas',['gancho','dupla','#d8d2c6'],{lema:'Pressão sem piedade',forca:72,estilo:'pressao'}),
 t('arara','Ninho Arara','Arara','ARA','#1450b4','#f6b51c','#ffffff','#f1e7cf','metades',['curvo','lisa','#f6d56a'],{lema:'Jogo bonito e barulho',forca:70,estilo:'toque'}),
 t('tucano','Ninho Tucano','Tucano','TUC','#17181c','#ff7a1a','#f7f3e8','#2a2b30','chevron',['tucano','lisa','#fff3da'],{lema:'Um chute, um sino',forca:71,estilo:'chute'}),
 t('colibri','Ninho Colibri','Colibri','COL','#0c7f5c','#e0388a','#d8f5d0','#eef0e4','degrade',['agulha','lisa','#e0388a'],{lema:'Ninguém pega o que não para',forca:70,estilo:'velocidade'}),
 t('guara','Ninho Guará','Guará','GUA','#d8361f','#f2dcb8','#5b1410','#f2e2c8','listras',['longo','leque','#f2b59a'],{lema:'O bando sobe junto',forca:71,estilo:'toque'}),
 t('suindara','Ninho Suindara','Suindara','SUI','#5b4b8a','#efe3c4','#d9a441','#3c3357','azulejo',['coruja','lisa','#fff6df'],{lema:'Ver antes de voar',forca:73,estilo:'defesa'})];
export const CLUBES=[
 t('andorinhas','Andorinhas de Campinas','Campinas','CPS','#10346b','#ffffff','#e5b437','#ffffff','asas',['curto','lisa','#c5532c'],{serie:1,forca:82,estilo:'velocidade'}),
 t('carcaras','Carcarás do Recife','Recife','REC','#a3161f','#111216','#f2c14e','#17181d','metades',['gancho','topete','#f3e6cf'],{serie:1,forca:84,estilo:'pressao'}),
 t('fragatas','Fragatas de Floripa','Floripa','FLN','#0e5f73','#f0efe6','#ff5a3c','#f0efe6','ondas',['longo','lisa','#ff5a3c'],{serie:1,forca:81,estilo:'toque'}),
 t('uirapurus','Uirapurus de Manaus','Manaus','MAO','#1c6b3a','#f04e23','#ffe08a','#12331f','degrade',['curto','topete','#f04e23'],{serie:1,forca:80,estilo:'toque'}),
 t('acauas','Acauãs de Fortaleza','Fortaleza','FOR','#f4f1e8','#1c1c1f','#e4572e','#1c1c1f','listras',['gancho','lisa','#1c1c1f'],{serie:1,forca:80,estilo:'defesa'}),
 t('sabias','Sabiás de Ouro Preto','Ouro Preto','OPR','#7a2f12','#f3d9a4','#d9a02b','#f3e6cc','azulejo',['curto','lisa','#e07b2e'],{serie:1,forca:86,estilo:'toque'}),
 t('albatrozes','Albatrozes do Rio','Rio','RIO','#f7f7f2','#0a4fa8','#111827','#0a4fa8','ondas',['longo','lisa','#ffffff'],{serie:1,forca:85,estilo:'chute'}),
 t('noctivagos','Noctívagos de Brasília','Brasília','BSB','#1a1446','#8f7bff','#f5e663','#120e30','raios',['coruja','dupla','#cfc6ff'],{serie:1,forca:83,estilo:'defesa'}),
 t('tuiuius','Tuiuiús do Pantanal','Pantanal','PAN','#f5f2ea','#c1121f','#101014','#101014','chevron',['longo','lisa','#c1121f'],{serie:2,forca:74,estilo:'defesa'}),
 t('jandaias','Jandaias de Natal','Natal','NAT','#f5b700','#1e8e5a','#e4521b','#1e5f42','metades',['curvo','lisa','#ff8a3c'],{serie:2,forca:73,estilo:'velocidade'}),
 t('queroqueros','Quero-Queros de Porto Alegre','Porto Alegre','POA','#6e7681','#e8e6df','#c8372d','#2c3036','faixa',['curto','topete','#f0eee6'],{serie:2,forca:76,estilo:'pressao'}),
 t('seriemas','Seriemas de Goiânia','Goiânia','GYN','#c99a4a','#4a2a14','#f7e9c8','#4a2a14','listras',['curto','leque','#e9cf9a'],{serie:2,forca:73,estilo:'pressao'}),
 t('gralhas','Gralhas de Curitiba','Curitiba','CWB','#1767c5','#0e1320','#e9f1ff','#0e1320','raios',['curto','topete','#2a86ff'],{serie:2,forca:77,estilo:'chute'}),
 t('bemtevis','Bem-te-vis de Salvador','Salvador','SSA','#ffd23f','#5a3416','#ffffff','#5a3416','faixa',['curto','lisa','#ffffff'],{serie:2,forca:75,estilo:'toque'}),
 t('maritacas','Maritacas de Santos','Santos','SAN','#4aa52e','#ffffff','#0f2f1a','#ffffff','chevron',['curvo','lisa','#8fd16a'],{serie:2,forca:74,estilo:'velocidade'}),
 t('urutaus','Urutaus de Belém','Belém','BEL','#4b4037','#c7b299','#e0862d','#2f2822','degrade',['coruja','topete','#c7b299'],{serie:2,forca:75,estilo:'defesa'})];
export const SELECOES=[
 t('bra','Brasil','Brasil','BRA','#ffd52b','#0b8a45','#103a9b','#103a9b','asas',['curvo','leque','#0b8a45'],{forca:88,estilo:'toque'}),
 t('por','Portugal','Portugal','POR','#b01428','#0b6b3a','#f2c230','#0b6b3a','azulejo',['gancho','lisa','#f0e6d2'],{forca:85,estilo:'chute'}),
 t('jpn','Japão','Japão','JPN','#f5f5f5','#c4122f','#1b1b22','#1b1b22','ondas',['longo','leque','#c4122f'],{forca:84,estilo:'velocidade'}),
 t('nga','Nigéria','Nigéria','NGA','#0a7a4a','#f4f4ee','#0b0d0c','#f4f4ee','raios',['gancho','dupla','#f4f4ee'],{forca:85,estilo:'pressao'}),
 t('ita','Itália','Itália','ITA','#1b57b8','#ffffff','#d6b25c','#ffffff','faixa',['curto','lisa','#ffffff'],{forca:83,estilo:'defesa'}),
 t('arg','Argentina','Argentina','ARG','#8fc4ea','#ffffff','#15264d','#15264d','listras',['gancho','topete','#ffffff'],{forca:86,estilo:'toque'}),
 t('mex','México','México','MEX','#0f6b4a','#c81d34','#f5ecd9','#f5ecd9','chevron',['gancho','leque','#f5ecd9'],{forca:82,estilo:'pressao'}),
 t('ind','Índia','Índia','IND','#f58a1f','#17357a','#ffffff','#17357a','degrade',['curvo','leque','#39b6c9'],{forca:81,estilo:'chute'})];
export const TODOS=[...NINHOS,...CLUBES,...SELECOES];
export const time=id=>TODOS.find(t=>t.id===id);
export const ESTILOS={pressao:'Pressão alta',toque:'Troca de passes',chute:'Arremesso de longe',velocidade:'Contra-ataque',defesa:'Bloco fechado'};
export const ESCOLAS=[
 t('maraberto','Colégio Mar Aberto','Mar Aberto','MAB','#0b6fa4','#ffe9b0','#ff6b4a','#ffe9b0','ondas',['longo','lisa','#ff6b4a'],{forca:71,estilo:'toque'}),
 t('dunas','Liceu das Dunas','Dunas','DUN','#e0a24a','#7a2d1d','#fff2d6','#7a2d1d','faixa',['curto','topete','#fff2d6'],{forca:70,estilo:'velocidade'}),
 t('pampa','Escola Pampa Livre','Pampa','PAM','#2f6b46','#e9e4cf','#b8342b','#e9e4cf','chevron',['gancho','lisa','#e9e4cf'],{forca:73,estilo:'pressao'}),
 t('rionegro','Instituto Rio Negro','Rio Negro','RNE','#15211d','#37b27a','#f2c84b','#15211d','degrade',['curvo','leque','#37b27a'],{forca:74,estilo:'toque'}),
 t('cordilheira','Academia Cordilheira','Cordilheira','COR','#8a1f3d','#dfe7ee','#3d6fb0','#dfe7ee','raios',['gancho','dupla','#dfe7ee'],{forca:75,estilo:'defesa'}),
 t('alisios','Escola dos Alísios','Alísios','ALI','#1f9aa8','#ffffff','#f5b82e','#0f4b57','listras',['longo','leque','#f5b82e'],{forca:74,estilo:'chute'}),
 t('aurora','Colégio Aurora Austral','Aurora','AUR','#3a2a78','#8ff0d0','#ffffff','#1e1546','azulejo',['coruja','topete','#8ff0d0'],{forca:76,estilo:'defesa'})];
TODOS.push(...ESCOLAS);
