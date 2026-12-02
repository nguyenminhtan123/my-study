"""Mẫu 22 depth dummy, photo-only set: green-screen pieces keyed WITH their real shadow on the green floor (kept as a
soft dark see-through layer), Gemini's sparkle removed, each cropped to object + shadow; anchors.json gives where the
object's feet are in each crop (ax, ay as fractions) and the object's own height in the crop (oh), so the page can
stand it on the ground. Ground textures (grass, runner) get the sparkle painted out.
python -I build.py <in dir> <out dir>"""
import json
import sys

import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]
anchors = {}


def sparkle(a):
    """paint out Gemini's sparkle (bottom-right corner) from an RGB uint8 array"""
    h, w = a.shape[:2]
    reg = a[int(h * 0.75):, int(w * 0.82):].astype(float)
    m = np.zeros((h, w), np.uint8)
    sub = (reg.max(axis=2) - reg.min(axis=2) < 40) & (reg.mean(axis=2) > 120)  # whitish grey, low saturation
    m[int(h * 0.75):, int(w * 0.82):] = sub.astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((9, 9), np.uint8))
    return cv2.inpaint(a, m, 7, cv2.INPAINT_TELEA), m


def piece(name, maxh=700, hue_key=False):
    rgb = np.asarray(Image.open(f"{src}/{name}.png").convert("RGB")).copy()
    rgb, spark = sparkle(rgb)
    a = rgb.astype(float)
    h, w = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = np.clip(1 - ((g - np.maximum(r, b)) - 40) / 90, 0, 1)
    if hue_key:  # a floor lit unevenly (pale yellow-green in the sun): key on how green it is relative to its brightness
        gi = (g - np.maximum(r, b)) / (g + 40)  # +40: dark pixels (a black suit) are not counted as green
        hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(float)  # hue 0-180
        hue_bg = ((hsv[..., 0] > 33) & (hsv[..., 0] < 85) & (hsv[..., 1] > 70) & (hsv[..., 2] > 60)).astype(float)
        alpha = np.clip((0.2 - gi) / 0.1, 0, 1) * (1 - cv2.GaussianBlur(hue_bg, (0, 0), 0.8))
    m = (alpha > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    obj = cv2.dilate((lab == big).astype(np.uint8), np.ones((11, 11), np.uint8))
    alpha *= obj
    ys, xs = np.where(alpha > 0.5)
    top, bottom = ys.min(), ys.max()
    # the floor's own brightness where it is lit: fill the object, take the largest nearby value, smooth
    G = g.copy()
    G[obj > 0] = 0
    floor = cv2.GaussianBlur(cv2.dilate(G, np.ones((121, 121), np.uint8)), (0, 0), 40)
    ratio = np.clip(G / np.maximum(floor, 1), 0, 1)
    shadow = np.clip((1 - ratio - 0.07) / 0.45, 0, 1) * 0.78
    greenish = (g > r + 15) & (g > b + 15)
    rows = np.arange(h)[:, None]
    shadow *= greenish * (rows > bottom - 0.06 * (bottom - top)) * (obj == 0)
    # only shadow that touches the object (the floor's vignette and gradients are not shadows)
    sm = (shadow > 0.12).astype(np.uint8)
    n2, lab2, _, _ = cv2.connectedComponentsWithStats(sm)
    near = cv2.dilate(obj, np.ones((31, 31), np.uint8)) > 0
    keep = np.isin(lab2, [i for i in np.unique(lab2[near & (sm > 0)]) if i])
    shadow *= cv2.dilate(keep.astype(np.uint8), np.ones((9, 9), np.uint8))
    shadow = cv2.GaussianBlur(shadow, (0, 0), 1.5)
    # the object's edges: no green spill; the shadow: a warm near-black
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    sh_rgb = np.array([28, 20, 12], float)
    tot = np.maximum(alpha, shadow)
    wobj = np.where(tot > 0, alpha / np.maximum(tot, 1e-6), 0)[..., None]
    col = a * wobj + sh_rgb * (1 - wobj)
    yy, xx = np.where(tot > 0.04)
    box = (xx.min(), yy.min(), xx.max() + 1, yy.max() + 1)
    im = Image.fromarray(np.dstack([col, tot * 255]).astype(np.uint8), "RGBA").crop(box)
    cx = (xs.min() + xs.max()) / 2  # the object's middle, by its own pixels
    s = min(1, maxh / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(f"{out}/{name}.webp", quality=88, method=6)
    anchors[name] = {"ax": float(round((cx - box[0]) / (box[2] - box[0]), 4)), "ay": float(round((bottom - box[1]) / (box[3] - box[1]), 4)),
                     "oh": float(round((bottom - top) / (box[3] - box[1]), 4)), "aspect": round(im.width / im.height, 4)}
    print(name, im.size, anchors[name])


for p in ["arch", "gate", "lamp"]:
    piece(p)
piece("couple", hue_key=True)

# ground textures
g, _ = sparkle(np.asarray(Image.open(f"{src}/grass.png").convert("RGB")).copy())
Image.fromarray(g).resize((768, 768), Image.LANCZOS).save(f"{out}/lawn.webp", quality=86, method=6)
rn, _ = sparkle(np.asarray(Image.open(f"{src}/runner.png").convert("RGB")).copy())
Image.fromarray(rn).save(f"{out}/runner.webp", quality=86, method=6)
json.dump(anchors, open(f"{out}/anchors.json", "w"), indent=1)
