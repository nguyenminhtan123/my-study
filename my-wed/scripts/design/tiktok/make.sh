#!/usr/bin/env bash
# One template's TikTok set: phone video, cover, caption. See docs/TIKTOK.md for the flow and the reasons behind it.
# Run from my-wed with the dev server up (zmp start -nF -P 3100):
#   scripts/design/tiktok/make.sh <tNN> "<mẫu name for the caption>" <outDir> [background image|video] [start s] [intro ms]
# background: a scene that suits the template (Mẫu 2: the meadow video, Mẫu 4: the aisle). Default: the template's own
# opened cover. start: the second of the recording where the cover is complete (default 6.8). intro: how long the
# recording waits on the opening before scrolling (default 7500).
set -euo pipefail
id=$1; name=$2; out=$3; bg=${4:-}; start=${5:-6.8}; intro=${6:-7500}
here=$(cd "$(dirname "$0")" && pwd)
py=${PYTHON:-python3}
ff=node_modules/ffmpeg-static/ffmpeg
mkdir -p "$out"
tmp=$(mktemp -d)

# 1. record the card at an iPhone's full screen, section by section; hide what TikTok removes as personal data
#    (bank account and QR in the gift box, the street address)
echo "[{\"intro\":$intro},{\"sections\":\".$id-sec, .$id-thanks\",\"hold\":1000,\"glide\":1100}]" > "$tmp/stops.json"
TIKTOK_CSS='section:has(.k-gift),.k-gift,[class*="-address"]{display:none!important}' \
  TIKTOK_VIEW=393x852 TIKTOK_DPR=2 node scripts/design/tiktok.mjs "$id" "$tmp/rec.mp4" "$tmp/stops.json"

# 2. background: the given scene, or the opened cover itself
if [ -z "$bg" ]; then
  bg="$tmp/bg.png"
  "$ff" -v error -y -ss "$start" -i "$tmp/rec.mp4" -frames:v 1 "$bg"
fi

# 3. the video: 1 s of the background alone, the phone fades in, the card is scrolled part by part, the end held
"$py" "$here/phone.py" "$tmp/rec.mp4" "$start" "$bg" "" "$tmp/phone.mp4" --intro 1.0 --rise 0.9
"$ff" -v error -y -i "$tmp/phone.mp4" -vf "tpad=stop_mode=clone:stop_duration=1.3" \
  -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -movflags +faststart "$out/$id-video.mp4"

# 4. the cover: the phone at 2.6 s, inside the part of the cover the profile grid shows
"$py" "$here/cover.py" "$out/$id-video.mp4" 2.6 "$bg" "$out/$id-cover.jpg"

# 5. caption with hashtags
echo "thiệp cưới $name #thiepcuoionline #thiepcuoi #thiepcuoidep #damcuoi #chuanbicuoi #wedding" > "$out/$id-caption.txt"
rm -rf "$tmp"
echo "done: $out/$id-video.mp4 $out/$id-cover.jpg $out/$id-caption.txt"
