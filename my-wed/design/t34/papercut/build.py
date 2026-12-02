"""Mẫu 22 paper-cut light box, from the owner's Gemini set (a master picture and its layers on green): key each layer,
paint out Gemini's sparkle, give the couple and the tower the master's plum paper colour (they came out green-tinted).
python -I build.py <in dir> <out dir>"""
import sys
import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]


def sparkle(a):
    h, w = a.shape[:2]
    y0, x0 = int(h * 0.85), int(w * 0.75)
    reg = a[y0:, x0:].astype(float)
    sub = (reg.max(axis=2) - reg.min(axis=2) < 60) & (reg.mean(axis=2) > 150)
    m = np.zeros((h, w), np.uint8)
    m[y0:, x0:] = sub.astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((11, 11), np.uint8))
    return cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)


def layer(name, recolor=None, hue=False):
    a = sparkle(np.asarray(Image.open(f"{src}/{name}.png").convert("RGB")).copy()).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = np.clip(1 - ((g - np.maximum(r, b)) - 40) / 90, 0, 1)
    if hue:  # pale greens (a ghost ring) go too
        gi = (g - np.maximum(r, b)) / (g + 40)
        alpha = np.minimum(alpha, np.clip((0.16 - gi) / 0.08, 0, 1))
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    if recolor is not None:  # flat paper: the target colour, keeping a little of the paper's own texture
        lum = a.mean(axis=2, keepdims=True)
        a = np.array(recolor, float) * (0.85 + 0.3 * (lum / max(lum.mean(), 1) - 1))
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
    Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype(np.uint8), "RGBA").save(f"{out}/{name}.webp", quality=90, method=6)
    print(name)


layer("1-frame")
layer("2-rings")
layer("3-couple", recolor=(58, 34, 48))
layer("4-eiffel", recolor=(74, 46, 84))
layer("5-city")
layer("6-hills", hue=True)
Image.fromarray(sparkle(np.asarray(Image.open(f"{src}/7-sky.png").convert("RGB")).copy())).save(f"{out}/7-sky.webp", quality=90, method=6)
Image.fromarray(sparkle(np.asarray(Image.open(f"{src}/master.png").convert("RGB")).copy())).save(f"{out}/master.webp", quality=88, method=6)

# every layer cut to the box's inside (the front frame's outer edge), so nothing outside the box ever shows
BOX = (24, 120, 747, 1240)
for n in ["1-frame", "2-rings", "3-couple", "4-eiffel", "5-city", "6-hills", "7-sky"]:
    Image.open(f"{out}/{n}.webp").crop(BOX).save(f"{out}/{n}.webp", quality=90, method=6)
