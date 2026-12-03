"""A photo -> a cut-out sticker for Mẫu 35 (dâu rể hồi bé): the people cut out of the background (rembg), a clean
white sticker edge round them and a soft shadow, as a transparent WebP. Kept as a tool for cut-out photo
stickers (t35 first used it; it now shows childhood photos in drawn frames instead).
Needs Pillow, numpy, opencv and rembg (the scratchpad venv has them).
Run: python scripts/design/sticker.py <photo> <out.webp> [--edge 13] [--max 900]"""
import argparse

import cv2
import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

ap = argparse.ArgumentParser()
ap.add_argument("photo")
ap.add_argument("out")
ap.add_argument("--edge", type=int, default=13, help="width of the white edge, px at the output size")
ap.add_argument("--max", type=int, default=900, help="longest side of the output")
a = ap.parse_args()

im = Image.open(a.photo).convert("RGB")
im.thumbnail((a.max, a.max), Image.LANCZOS)
cut = np.asarray(remove(im, session=new_session("u2net"))).astype(float)
al = cut[..., 3] / 255
# keep the people, drop specks of background the model let through
m = (al > 0.5).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
big = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.02 * m.sum()]
al *= cv2.dilate(np.isin(lab, big).astype(np.uint8), np.ones((5, 5), np.uint8))

pad = a.edge + 30
al = np.pad(al, pad)
rgb = np.pad(cut[..., :3], ((pad, pad), (pad, pad), (0, 0)))
r = a.edge
edge = cv2.dilate((al > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
edge = cv2.GaussianBlur(edge.astype(float), (0, 0), 1.2)
paper = np.array([252, 250, 246], float)
out_rgb = rgb * al[..., None] + paper * (1 - al[..., None])
alpha = np.maximum(edge, al)
sticker = Image.fromarray(np.dstack([out_rgb, alpha * 255]).astype(np.uint8), "RGBA")
shadow = Image.new("RGBA", sticker.size, (50, 25, 20, 0))
shadow.putalpha(Image.fromarray((alpha * 80).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)))
canvas = Image.new("RGBA", sticker.size, (0, 0, 0, 0))
canvas.alpha_composite(shadow, (5, 8))
canvas.alpha_composite(sticker)
canvas = canvas.crop(canvas.getbbox())
canvas.save(a.out, quality=90, method=6)
print(a.out, canvas.size)
