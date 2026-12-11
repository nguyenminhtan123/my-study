"""Measure the colour mix of screenshots (mockup strip or template shots): the 6 main colours and
their share, plus the checks from docs/design-guide.md (background share, a bright and warm main colour,
background that is not flat). The owner has said many times: no cold, greyish, washed-out colours (in Vietnam
they read as a funeral); the main colour must be bright and warm. Run: python3 scripts/design/palette.py <image> [<image> ...]
"""

import colorsys
import sys

import numpy as np
from PIL import Image


def main(paths):
    # drop the right 15% of each image: floating buttons live there
    pixels = []
    for path in paths:
        im = Image.open(path).convert("RGB")
        w, h = im.size
        im = im.crop((0, 0, int(w * 0.85), h)).resize((200, max(1, int(200 * h / w))))
        pixels.append(np.asarray(im).reshape(-1, 3))
    px = np.concatenate(pixels)
    img = Image.fromarray(px.reshape(-1, 1, 3).astype("uint8"))
    q = img.quantize(6, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:18]
    counts = np.bincount(np.asarray(q).ravel(), minlength=6)
    share = counts / counts.sum()

    rows = []
    for i in np.argsort(-counts):
        r, g, b = pal[i * 3 : i * 3 + 3]
        hue, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        rows.append((share[i], f"#{r:02x}{g:02x}{b:02x}", light, sat, hue * 360))
        print(f"  #{r:02x}{g:02x}{b:02x}  {share[i] * 100:5.1f}%  sáng {light:.2f}  bão hoà {sat:.2f}")

    # group the background shades (close to the most common colour) together
    base = np.array(pal[np.argmax(counts) * 3 : np.argmax(counts) * 3 + 3], float)
    near = np.linalg.norm(px - base, axis=1) < 40
    bg = near.mean()
    spread = px[near].std(axis=0).mean()
    accents = [r for r in rows if r[0] >= 0.03 and np.linalg.norm(np.array([int(r[1][i : i + 2], 16) for i in (1, 3, 5)]) - base) >= 40]
    main_sat = accents[0][3] if accents else 0
    main_hue = accents[0][4] if accents else 0
    # warm: reds, pinks that lean to red or coral, oranges, yellows (not mauve, lilac, blue-grey)
    warm = main_hue <= 60 or main_hue >= 340
    bg_hue = colorsys.rgb_to_hls(*(base / 255))[0] * 360
    bg_sat = colorsys.rgb_to_hls(*(base / 255))[2]
    bg_warm = bg_sat < 0.08 and base.mean() > 245 or bg_hue <= 60 or bg_hue >= 340

    print()
    print(f"  Nền (các sắc gần màu chủ đạo): {bg * 100:.0f}%   (mục tiêu 65-90%; nhóm E mảng màu: 30-50%)")
    print(f"  Độ dao động màu nền: {spread:.1f}   (mục tiêu >= 1.5: nền có vân, không phẳng)")
    ok = "ĐẠT" if main_sat >= 0.45 and warm else "KHÔNG ĐẠT"
    print(f"  Màu chính: bão hoà {main_sat:.2f}, sắc {main_hue:.0f}°   (mục tiêu: bão hoà >= 0.45 và tông ấm, sắc <= 60° hoặc >= 340°) {ok}")
    print(f"  Nền: sắc {bg_hue:.0f}°   ({'ấm' if bg_warm else 'LẠNH, chỉnh ấm lên'}: kem, hồng đào, vàng nhạt; không xám, không tím, không xanh)")
    if not (main_sat >= 0.45 and warm and bg_warm):
        print("  >> Tông lạnh hoặc nhạt nhoà: chủ repo đã nói nhiều lần, nhìn như đồ tang. Sửa trước khi gửi.")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1:])
