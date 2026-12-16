#!/usr/bin/env bash
# Montagem da vinheta. O último plano e a faixa de chuva são da versão original de TH.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
git cat-file blob 4c7750ef0a8cda47028b5a0db719fe1149c97983 > "$dir/original.mp4"
convert tools/serra/ceu.webp -depth 8 "rgb:$dir/sky.rgb"
g++ -std=c++17 -O3 -ffast-math -fopenmp tools/serra/voo.cpp -o "$dir/render"
render() {
  convert -background black -fill white -font ./assets/serra/anton.woff2 -pointsize 590 -kerning 18 \
    "label:$1" -trim +repage -resize '2048x512!' -depth 8 "gray:$dir/type"
  "$dir/render" "$dir/sky.rgb" 1920 1080 "$2" "$3" 1 "$dir/type"
}
# 184 quadros de voo, sobreposição de 12 quadros sobre o som do trovão.
{
  render 'UNIVERSO GT' 84 1
  render 'TH' 100 0
} | ffmpeg -v error -y -f rawvideo -pixel_format rgb24 -video_size 1920x1080 -framerate 30 -i pipe:0 \
  -i "$dir/original.mp4" -filter_complex_threads 3 -filter_complex \
  "[0:v]format=yuv444p,setpts=PTS-STARTPTS,fps=30,fade=in:0:12[a];[1:v]trim=start_frame=172,format=yuv444p,setpts=PTS-STARTPTS,fps=30[b];[a][b]xfade=transition=fade:duration=0.4:offset=5.733333,format=yuv420p[out]" \
  -map '[out]' -map 1:a -c:a copy -c:v libx264 -threads 6 -crf 21 -preset fast -t 12 -movflags +faststart media/th-abertura.mp4
ffmpeg -v error -y -i media/th-abertura.mp4 -c:a libopus -b:a 96k -threads 6 -c:v libvpx-vp9 \
  -pix_fmt yuv420p -b:v 0 -crf 30 -row-mt 1 -cpu-used 4 media/th-abertura.webm
