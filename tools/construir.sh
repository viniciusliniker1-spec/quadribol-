#!/usr/bin/env bash
# Gera jogo.js a partir de src/. Precisa de Node 20+: npm i três e esbuild (package.json)
set -e
cd "$(dirname "$0")/.."
npx esbuild src/principal.js --bundle --format=esm --minify --target=es2021 --outfile=jogo.js --log-level=warning --legal-comments=none
node tools/sw.mjs
