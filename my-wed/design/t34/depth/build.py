"""Mẫu 22 depth dummy D, the owner's Gemini set: key the green-screen pieces (dropping Gemini's sparkle in the
bottom-right corner), crop each to its content, and make the backdrop and a grass tile from the landscape.
python -I build.py <in dir> <out dir>"""
import sys
import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]


def key(name, single=True, maxw=900):
    a = np.asarray(Image.open(f"{src}/{name}.png").convert("RGB")).astype(float)
    h, w = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = np.clip(1 - ((g - np.maximum(r, b)) - 40) / 90, 0, 1)
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    alpha[int(h * 0.75):, int(w * 0.86):] = 0  # Gemini's sparkle
    if single:  # keep the object, drop stray specks
        m = (alpha > 0.5).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        alpha *= cv2.dilate((lab == big).astype(np.uint8), np.ones((15, 15), np.uint8))
    else:  # many pieces (a garland): keep everything but specks
        m = (alpha > 0.5).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keep = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 60])
        alpha *= cv2.dilate(keep.astype(np.uint8), np.ones((7, 7), np.uint8))
    ys, xs = np.where(alpha > 0.05)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    im = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), "RGBA").crop(box)
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(f"{out}/{name}.webp", quality=88, method=6)
    print(name, im.size)


key("couple")
key("gate")
key("table")
key("garland", single=False, maxw=1400)

# the landscape: paint out the sparkle, then the backdrop and a strip of near grass for the ground
land = cv2.imread(f"{src}/land.png")
h, w = land.shape[:2]
mask = np.zeros((h, w), np.uint8)
cv2.circle(mask, (int(w * 0.931), int(h * 0.795)), 34, 255, -1)
land = cv2.inpaint(land, mask, 9, cv2.INPAINT_TELEA)
Image.fromarray(cv2.cvtColor(land, cv2.COLOR_BGR2RGB)).save(f"{out}/land.webp", quality=88, method=6)
grass = land[int(h * 0.80):, :]
Image.fromarray(cv2.cvtColor(grass, cv2.COLOR_BGR2RGB)).resize((900, round(grass.shape[0] * 900 / w))).save(f"{out}/grass.webp", quality=85, method=6)
print("land", land.shape, "grass", grass.shape)
