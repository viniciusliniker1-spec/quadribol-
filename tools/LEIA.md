# Geração dos recursos

Só é preciso para mudar corpos, tecidos ou céus. Para mexer no jogo, basta `npm run build`.

1. Crie `trabalho/ext` na raiz (ou aponte `TRAB` para outra pasta) com os dados CC0 do MakeHuman: o repositório `makehuman` em `trabalho/ext/mh` e `makehuman-core` em `trabalho/ext/makehuman-core`. Confira se as imagens de `skins` são arquivos reais e não ponteiros do Git LFS.
2. Python com `numpy`, `scipy`, `opencv-python` e `pillow`.
3. Na pasta `tools`, em ordem: `build_atletas.py`, `build_texturas.py`, `build_uniforme.py`, `node lod.mjs`. O resultado vai para `assets/`.
4. `npm run build`.

`estudio/` guarda as páginas usadas para assar os céus, a torcida e os ícones em um navegador. São ferramentas de laboratório: os caminhos podem precisar de ajuste.
