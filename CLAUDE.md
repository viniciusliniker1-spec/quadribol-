# Asas de Ouro: guia para continuar

Responda em português do Brasil. Leia o README e rode `npm test` antes da primeira alteração e depois da última.

## Regras do projeto

- **Mundo próprio.** Nada de nomes, escolas, casas, personagens ou objetos de Harry Potter, nem elementos visuais que os lembrem. O universo é o dos campanários: Academia Alto-Vento, seis ninhos, clubes de cidades brasileiras.
- **Sem redesenhar o que existe.** Emblemas, ícones e atletas já têm forma definida. Ajuste, não substitua.
- **Celular primeiro.** Retrato 400×860 é a referência; confira também deitado (860×400).
- **Não quebre o salvamento** `asasdeouro.v1`. Campo novo na carreira precisa de valor padrão para saves antigos.
- **`jogo.js` e `sw.js` são gerados.** Edite `src/` e rode `npm run build` antes do commit.

## Como as partes conversam

- `partida/sim.js` não conhece três.js nem DOM. Roda a 60 Hz fixos, com semente. É isso que permite simular em Node; mantenha assim.
- O motor publica acontecimentos em `M.ev` (`{t:'gol',...}`). `partida/jogo.js` lê e transforma em som, legenda, câmera e efeito. O campo `t` é o tipo: não o reutilize para outra coisa.
- Equipe 0 ataca +Z. `M.dirZ(eq)` dá o sentido. A tela inverte X quando a câmera olha para +Z, então direções laterais são tratadas em `sim.js`, não na entrada.
- `partida/voo.js` transforma manche e arrasto em rumo, altura e câmera. Regra de ouro: **sem toque, nada vira sozinho**, e a câmera fica atrás do atleta. Não volte a puxar câmera ou nariz para a bola; o Foco é um toque, não um estado.
- `testes/polegar.mjs` é o robô de validação. Ele só usa o que a pessoa vê e toca, com atraso e imprecisão. Não valide jogabilidade com robô que use a IA ou deixe o manche parado: isso já escondeu um piloto automático que atrapalhava o jogo.
- `carreira/estado.js` são funções puras sobre o objeto `C`, que é o próprio salvamento.
- Overall: `overall(at,pos)` pesa os atributos por posição. Os atributos, não o overall, é que mudam o jogo.
- No navegador, `window.__app` expõe o aplicativo e `window.__app.J` a partida em andamento.

## Balanceamento de referência

Partidas de 5 minutos entre IAs: 5 a 12 gols. Posse média acima de 1 s por atleta. Robô de polegar: vence perto de 100% no Fácil, 75% no Normal, 40% no Difícil e 10% no Lenda. Overall típico: 47 aos 11, 70 a 82 aos 18, pico entre 28 e 34, queda leve até os 40. Mexeu em `sim.js`, `voo.js` ou `ia.js`? Rode `npm test`, que confere esses limites.

## Pendências conhecidas

- Medir FPS em Android real, nos três níveis de qualidade, numa partida inteira.
- Ouvir a mistura de sons e a narração em aparelho real.
- Grama com volume e cena de premiação em 3D.
- Títulos e prêmios da carreira ainda saem com facilidade para quem evolui rápido.
