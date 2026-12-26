#!/usr/bin/env bash
# Records the t33 guide video (see rec.mjs) and its cover into <outDir>. About two minutes.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../../.." && pwd); out=$(realpath -m "$1"); mkdir -p "$out"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; cd "$tmp"; mkdir m all
# the meadow as pictures (Chromium here plays no mp4), and the sample photos as the couple would pick them, warmed
curl -sSf -o meadow.mp4 https://pguaakunmaryjgfhfqzf.supabase.co/storage/v1/object/public/media/templates/t33/meadow-loop.mp4
ffmpeg -v error -i meadow.mp4 -vf scale=540:-2 -q:v 3 m/%03d.jpg
warm="colorbalance=rm=.06:bm=-.07:rh=.05:bh=-.06,eq=saturation=1.08:brightness=0.015"
gold="colorbalance=rs=.12:bs=-.14:rm=.2:gm=.05:bm=-.22:rh=.16:gh=.06:bh=-.22,eq=saturation=1.15:brightness=0.07:gamma=1.15"
for f in album1 album2 album3 album4 cover destiny; do
  v=$warm; [ $f = album4 ] && v=$gold
  ffmpeg -v error -i "$root/my-wed/src/static/t33/demo/$f.webp" -vf "$v" -q:v 2 $f.jpg
done
pids=(); for g in hook,home look swap fill,make guest,open more slide,end; do node "$here/rec.mjs" $g & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
i=0; for k in hook home look swap fill make guest open more slide end; do for f in fr/$k/*.jpg; do ln -s "../$f" "all/$(printf %05d $i).jpg"; i=$((i+1)); done; done
ffmpeg -v error -y -framerate 30 -i all/%05d.jpg -vf "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libx264 -preset fast -crf 18 -movflags +faststart "$out/t33-huong-dan.mp4"

# the cover: the last frame of the opening, warmed
ffmpeg -v error -y -i "$out/t33-huong-dan.mp4" -vf "select=eq(n\,126),eq=gamma=1.28:saturation=1.12,colorbalance=rs=.20:gs=.02:bs=-.10:rm=.14:bm=-.12:rh=.05:bh=-.05" -frames:v 1 -q:v 1 cover-frame.jpg
node "$here/cover.mjs" cover-frame.jpg "$out/t33-huong-dan-cover.jpg"
