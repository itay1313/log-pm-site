#!/usr/bin/env bash
# Turns a walk along a street into the home page's street (src/home/street.js, "תחומי פעילות").
#
#   tools/street-film.sh <source.mp4> [start=0] [length=24] [centre-x=0.5]
#
# What to film: one steady walk forward down the middle of a real street with shops, homes, trees and people, at dusk
# when the windows are lit and the sky is still blue. Phone sideways, 4K, 60 frames a second, on a gimbal, 40 seconds or
# more, eyes on the end of the street: the page's signs come out of the point the street runs to, so it should stay in
# the middle of the picture, a little above half way down.
#
# In order: steadies the walk, grades it (street-grade.py), crossfades the last second into the first so it can go round,
# and writes two cuts into assets/video/: street-walk-1920.mp4 for wide windows and street-walk-810.mp4, a standing cut
# round <centre-x>, for phones, each with a poster. 60 frames a second, because at rest the film runs at half speed; a
# keyframe twice a second, because scrolling back up walks back.
set -euo pipefail

src=${1:?source clip}; start=${2:-0}; len=${3:-24}; cx=${4:-0.5}
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/../wp-content/themes/log/assets/video"; name=street-walk
fade=1; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
off=$(python3 -c "print($len - 2 * $fade)"); body=$(python3 -c "print($len - $fade)")

python3 "$here/street-grade.py" "$tmp/night.cube"
ffmpeg -v error -y -ss "$start" -t "$len" -i "$src" -an -vf "vidstabdetect=shakiness=4:accuracy=10:result=$tmp/walk.trf" -f null -
ffmpeg -v error -y -ss "$start" -t "$len" -i "$src" -an -filter_complex "\
[0:v]vidstabtransform=input=$tmp/walk.trf:smoothing=75:crop=black:optzoom=1:interpol=bicubic,scale=2560:1440:force_original_aspect_ratio=increase:flags=lanczos,crop=2560:1440,\
fps=60,hqdn3d=1.5:1.5:5:5,lut3d=$tmp/night.cube:interp=tetrahedral,format=yuv420p,split[a][b];\
[a]trim=start=$fade,setpts=PTS-STARTPTS[body];[b]trim=duration=$fade,setpts=PTS-STARTPTS[head];\
[body][head]xfade=transition=fade:duration=$fade:offset=$off,format=yuv420p[v]" \
  -map '[v]' -c:v libx264 -preset ultrafast -crf 10 -t "$body" "$tmp/master.mp4"

enc() { # width filter crf maxrate keyframe-every
  ffmpeg -v error -y -i "$tmp/master.mp4" -vf "$2" -an -c:v libx264 -profile:v high -preset slower -crf "$3" -maxrate "$4" -bufsize 5000k \
    -g "$5" -keyint_min "$5" -sc_threshold 0 -pix_fmt yuv420p -movflags +faststart "$out/$name-$1.mp4"
  ffmpeg -v error -y -i "$out/$name-$1.mp4" -frames:v 1 -q:v 7 "$out/$name-$1.jpg"
}
enc 1920 "scale=1920:1080:flags=lanczos" 32 3300k 30
enc 810 "crop=810:1440:(iw-810)*$cx:0" 31 2000k 24
ls -l "$out/$name"-*
