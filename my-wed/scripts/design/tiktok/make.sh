#!/usr/bin/env bash
# One template's TikTok set: phone video, cover, caption. See docs/TIKTOK.md for the flow and the reasons behind it.
# Run from my-wed with the dev server up (zmp start -nF -P 3100):
#   scripts/design/tiktok/make.sh <tNN> "<mẫu name for the caption>" <outDir> [background image|video] [intro ms] [holds json]
# background: a scene that suits the template (Mẫu 2: the meadow video, Mẫu 4: the aisle). Default: the template's own
# opened cover. intro: how long the opening plays before the scrolling starts (default 7000); the video starts 1.5 s
# before that, on the finished cover. holds: a longer stop on some sections, e.g. '{".t32-when": 3800}' to watch
# Mẫu 3's bouquet turn into the heart of roses round the date.
# HIDE_GIFT=".k-gift": hide only the gift box, not its whole section (Mẫu 11 has its "Thank you" in there).
# SECTIONS="<selector>": the stops, for a template whose sections are not .tNN-sec (e.g. Mẫu 11: ".t13-root > section").
# PREROLL (s): how long the finished cover shows before the scrolling starts (default 1.5); Mẫu 22 takes 6 so its
# lenticular cover rocks through its three photos.
# PHONE_ARGS="--dy 340": extra phone.py options (a smaller, lower phone leaves room for captions above it).
# HOLD / GLIDE (ms): the stop on each section and the scroll between two; default 1000 / 1100. Slower, as the owner
# asked for Mẫu 23: HOLD=1800 GLIDE=2000.
set -euo pipefail
id=$1; name=$2; out=$3; bg=${4:-}; intro=${5:-7000}; holds=${6:-"{}"}
start=$(python3 -c "print(max(0, $intro / 1000 - ${PREROLL:-1.5}))")
here=$(cd "$(dirname "$0")" && pwd)
py=${PYTHON:-python3}
ff=node_modules/ffmpeg-static/ffmpeg
mkdir -p "$out"
tmp=$(mktemp -d)

# 1. record the card at an iPhone's full screen, section by section, frame by frame on a virtual clock (smooth on
#    any machine); hide what TikTok removes as personal data (bank account and QR in the gift box, the street address)
sections=${SECTIONS:-".$id-sec, .$id-thanks, .$id-foot, footer"}
echo "{\"intro\":$intro,\"sections\":\"$sections\",\"hold\":${HOLD:-1000},\"glide\":${GLIDE:-1100},\"end\":1500,\"holds\":$holds}" > "$tmp/plan.json"
# the page thinks it is a date before every demo wedding, so the countdowns run (demo dates are in late 2026)
TIKTOK_NOW=${TIKTOK_NOW:-2026-09-18T09:00:00+07:00} TIKTOK_HIDE_ADDRESS=1 \
TIKTOK_CSS="${HIDE_GIFT:-section:has(.k-gift)},.k-gift,[class*=\"-addr\"]{display:none!important}" \
  TIKTOK_VIEW=393x852 TIKTOK_DPR=2 node scripts/design/tiktok-frames.mjs "$id" "$tmp/rec.mp4" "$tmp/plan.json"

# 2. background: the given scene, or the opened cover itself
if [ -z "$bg" ]; then
  bg="$tmp/bg.png"
  "$ff" -v error -y -ss "$start" -i "$tmp/rec.mp4" -frames:v 1 "$bg"
fi

# 3. the video: 1 s of the background alone, the phone fades in, the card is scrolled part by part
# shellcheck disable=SC2086 # PHONE_ARGS is a list of extra phone.py options, e.g. "--dy 340" (room above the phone
# for on-screen captions, as the voice-over videos need)
turn=()
[ -f "$tmp/rec.mp4.turn.json" ] && turn=(--turn "$tmp/rec.mp4.turn.json") # a lenticular card: the phone tilts with it
"$py" "$here/phone.py" "$tmp/rec.mp4" "$start" "$bg" "" "$tmp/phone.mp4" --intro 1.0 --rise 0.9 ${PHONE_ARGS:-} "${turn[@]}"
cp "$tmp/phone.mp4" "$out/$id-video.mp4"

# 4. the cover: the phone at 2.6 s (COVER_AT), inside the part of the cover the profile grid shows
# (the same --dy the video was made with, or the phone is cut from the wrong place; COVER_PH: the phone's height there)
dy=$(grep -oE -- '--dy [0-9]+' <<<"${PHONE_ARGS:-}" | grep -oE '[0-9]+' || echo 28)
"$py" "$here/cover.py" "$out/$id-video.mp4" ${COVER_AT:-2.6} "$bg" "$out/$id-cover.jpg" --dy "$dy" --ph "${COVER_PH:-1330}"

# 5. caption with hashtags
echo "thiệp cưới online $name #thiepcuoionline #thiepcuoidientu #thiepcuoi #damcuoi" > "$out/$id-caption.txt"
rm -rf "$tmp"
echo "done: $out/$id-video.mp4 $out/$id-cover.jpg $out/$id-caption.txt"
