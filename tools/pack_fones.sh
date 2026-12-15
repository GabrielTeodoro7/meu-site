#!/usr/bin/env bash
# A partir da raiz do repositório, após render_fones.py. Requer ImageMagick 6.
set -euo pipefail
dest=assets/serra
for i in {0..5}; do
  files=()
  for ((n=i*8;n<i*8+8;n++)); do files+=("$(printf '%s/%02d.png' "$1" "$n")"); done
  montage "${files[@]}" -background none -tile 4x2 -geometry '448x448+0+0' png:- |
    convert - -define webp:method=5 -define webp:alpha-quality=72 -quality 70 "$dest/fones-$i.webp"
done
