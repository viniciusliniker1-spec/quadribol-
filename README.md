# Asas de Ouro

Esporte aéreo em terceira pessoa para celular, em 3D, feito como PWA: abre no navegador, instala na tela de início e funciona sem internet depois da primeira abertura. As partidas são locais, contra a IA.

**Jogar:** <https://viniciusliniker1-spec.github.io/quadribol-/> (depende do GitHub Pages ligado em *Settings → Pages*, branch `main`, pasta `/ (root)`).

## O jogo

Dois times de seis voam em planadores alados e tentam tocar os sinos do campanário adversário.

| Lance | Vale |
| --- | --- |
| Sino baixo (dois) | 1 |
| Sino alto | 2 |
| Cometa capturado pelo Caçador | 3 |

O cometa aparece duas vezes por jogo e não encerra a partida. Empate leva ao sino de ouro: o próximo ponto vence.

| Posição | Papel |
| --- | --- |
| Ala | Passa, tabela e arremessa |
| Raio | Dispara raios e derruba quem leva a bola |
| Caçador | Persegue e captura o cometa |
| Guardião | Defende os três sinos |

### Controles

| Ação | Celular | Teclado |
| --- | --- | --- |
| Voar | Aponte o manche para onde quer ir; solte para planar e parar | WASD |
| Olhar, subir e descer | Arraste o lado direito, ou deslize sem soltar o Turbo | Setas |
| Turbo | Turbo | Shift |
| Arremesso, defesa, raio ou desarme | Botão dourado: segure e solte no verde; deslize para escolher o sino | Espaço |
| Passe ou pedir a bola | Passe: vai para o nome marcado em verde | E |
| Giro | Giro | Q |
| Derrapagem | Derrapa | F ou Ctrl |
| Asas de Ouro (com a barra cheia) | Asas | R |
| Virar a câmera para o lance | Foco (pulsa quando ele está fora da vista) | C |
| Trocar de atleta (partida rápida) | Trocar | T |
| Pausa | Pausa | P ou Esc |

A tela *Como jogar* e o botão *Controles* da pausa trazem a lista completa. Controle de videogame também é reconhecido.

A assistência ajuda só na altura e puxa de leve quando você já voa na direção do lance. Sem toque, o atleta não vira nem anda sozinho. Em *Ajustes* dá para mudar a força da ajuda, voltar ao voo antigo (*Avião*) e mostrar os quadros por segundo.

### Modos

- **Carreira:** da Academia, aos 11 anos, à aposentadoria aos 40, com overall de 40 a 99 por posição, potencial, treinos, contratos, lesões, seleção, Copa do Mundo e prêmios. Depois dá para virar técnico.
- **Partida rápida**, **Copa** e **Treino** (cinco desafios com medalha e voo livre).

## Rodar no computador

```sh
npx http-server -p 8000 .
```

Abra <http://127.0.0.1:8000/>. Precisa de WebGL 2. Abrir o `index.html` direto do disco não funciona, porque o navegador bloqueia os recursos.

## Mudar o jogo

O navegador carrega `jogo.js`, que é gerado. Edite `src/` e reconstrua:

```sh
npm install
npm run build   # gera jogo.js e sw.js
npm test        # regras, carreira e pacote offline
```

O `sw.js` leva uma versão calculada do conteúdo. Sem rodar o build, quem já instalou continua na versão antiga.

| Pasta | Conteúdo |
| --- | --- |
| `src/partida` | Regras e física (`sim.js`), do dedo ao voo (`voo.js`), IA (`ia.js`), câmera e cena, entradas, HUD |
| `src/atletas` | Malha, variação de corpo e rosto, pintura, animação |
| `src/mundo` | Arena, céus, planador, efeitos |
| `src/carreira` | Calendário, evolução, contratos, eventos |
| `src/dados` | Times, atributos, planadores, emblemas |
| `src/ui` | Menus, vitrine 3D, telas da carreira |
| `assets` | Atletas compactados, texturas, céus, ícones, fontes |
| `tools` | Geração dos recursos (ver `tools/LEIA.md`) |

## O que foi e o que não foi verificado

Verificado em simulação e em Chrome sem placa de vídeo: regras, doze carreiras completas, menus, as quatro posições, cinco treinos, copa, pausa, replay, toque com dois dedos, salvamento e abertura offline.

Não verificado: quadros por segundo e temperatura em celular real, sensação do toque, som, narração e controle de videogame. Se pesar, troque a qualidade em *Ajustes*.

## Salvamento

Tudo fica no aparelho, em `localStorage`, na chave `asasdeouro.v1`. Limpar os dados do site apaga a carreira.

Créditos em [CREDITOS.md](CREDITOS.md).
