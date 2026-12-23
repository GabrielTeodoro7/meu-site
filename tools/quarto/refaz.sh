#!/usr/bin/env bash
# Recalcula a luz do quarto e as fotos. Rode depois de mudar uma peça, uma luz ou uma parada.
# Precisa de node, gcc, python3 com numpy e Pillow e, para as fotos, do Playwright com o Chromium.
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd);amostras=${1:-2400}
mesa=$(mktemp -d);trap 'rm -rf "$mesa"' EXIT;cd "$mesa"
gcc -O3 -march=native -ffast-math -fopenmp "$aqui/luz.c" -o luz -lm
node "$aqui/exporta.mjs"
./luz "$amostras" sondas.txt > sondas.json
python3 "$aqui/codifica.py"
node "$aqui/fotos.cjs"
