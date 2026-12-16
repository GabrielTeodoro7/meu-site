#!/usr/bin/env bash
# Rode da raiz do repositório. Requer g++, ImageMagick e FFmpeg com libvpx e x264.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
convert tools/serra/ceu.webp -depth 8 "rgb:$dir/sky.rgb"
g++ -std=c++17 -O3 -ffast-math -fopenmp tools/serra/voo.cpp -o "$dir/render"
for key in 0 1; do
  name=vale
  if [[ "$key" = 1 ]]; then name=cume; fi
  "$dir/render" "$dir/sky.rgb" 1260 840 315 "$key" 1 |
    ffmpeg -v error -y -f rawvideo -pixel_format rgb24 -video_size 1260x840 -framerate 30 -i pipe:0 \
      -an -threads 4 -pix_fmt yuv420p -c:v libx264 -preset fast -crf 16 "$dir/master.mp4"
  ffmpeg -v error -y -i "$dir/master.mp4" -frames:v 1 -quality 84 "media/$name.webp"
  ffmpeg -v error -y -i "$dir/master.mp4" -threads 5 -c:v libx264 -preset medium -crf 23 -g 52 \
    -an -movflags +faststart "media/$name.mp4"
  ffmpeg -v error -y -i "$dir/master.mp4" -threads 5 -c:v libvpx-vp9 -pix_fmt yuv420p -an \
    -b:v 0 -crf 29 -row-mt 1 -cpu-used 4 -g 52 "media/$name.webm"
  du -h media/"$name".*
done
