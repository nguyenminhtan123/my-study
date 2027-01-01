"""Mẫu 22 paper-cut light box, 8 sheets from the owner's Gemini set: every sheet covers the whole box (only its own
opening cut out), so tilting never shows a gap. This keys each sheet (green screen), paints out Gemini's sparkle,
places the tower (made landscape) and lowers the hills (made too high) to where the master picture has them, matches
each sheet's colours to the master (one colour fit + a smooth light gradient, flat like paper), cuts everything to the
box, and lets the sky carry on 15% past it.
python -I build.py <in dir: 1-frame.png … 8-sky.png, master.png> <out dir>"""
import sys

import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]
W, H = 768, 1376
SHEETS = ["1-frame", "2-ring-a", "3-ring-b", "4-couple", "5-city", "6-eiffel", "7-hills", "8-sky"]  # front to back


def load(name):
    a = np.asarray(Image.open(f"{src}/{name}.png").convert("RGB")).copy()
    h, w = a.shape[:2]
    m = np.zeros((h, w), np.uint8)  # Gemini's sparkle: always at the same place near the bottom-right corner
    cv2.circle(m, (round(w * 0.844), round(h * 0.912)), round(min(w, h) * 0.04), 255, -1)
    return cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)


def key(a, solid=False):
    a = a.astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = np.clip(1 - ((g - np.maximum(r, b)) - 40) / 90, 0, 1)
    if solid:  # a silhouette: its paper texture must not read as see-through
        alpha = np.clip((alpha - 0.15) / 0.5, 0, 1)
    alpha *= np.clip(1 - ((g - np.maximum(r, b)) / (g + 40) - 0.08) / 0.06, 0, 1)  # nothing greenish is paper here
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    # edges: the paper's own colour just inside them, not the green screen's spill
    edge = ((alpha > 0.02) & (alpha < 0.97)).astype(np.uint8) * 255
    a = cv2.inpaint(a.astype(np.uint8), cv2.dilate(edge, np.ones((3, 3), np.uint8)), 3, cv2.INPAINT_TELEA).astype(float)
    return np.dstack([a, cv2.GaussianBlur(alpha, (0, 0), 0.6) * 255])


layers = {}
for n in ["1-frame", "2-ring-a", "3-ring-b", "5-city"]:
    layers[n] = key(load(n))
layers["4-couple"] = key(load("4-couple"), solid=True)
# the couple came out bigger than in the master: shrink them (not the ground strip) standing where they stood
cp = layers["4-couple"]
GROUND_Y = 1032  # the top of the ground strip in the picture
fig = cp[:GROUND_Y].copy()
cols = np.where((fig[..., 3] > 200).any(axis=0))[0]
cx = (cols[0] + cols[-1]) / 2
k = 0.72
small = cv2.resize(fig, (round(W * k), round(GROUND_Y * k)), interpolation=cv2.INTER_AREA)
top = np.zeros((GROUND_Y, W, 4))
ox, oy = round(cx - cx * k), GROUND_Y - small.shape[0]
top[oy:, ox : ox + small.shape[1]] = small[:, : W - ox]
cp[:GROUND_Y] = top
layers["8-sky"] = np.dstack([load("8-sky").astype(float), np.full((H, W), 255.0)])

# the tower came out landscape: scale it so its tip and first platform sit where the master has them, centred
t = key(load("6-eiffel"), solid=True)
s = (760 - 340) / (515 - 18)
t = cv2.resize(t, (round(t.shape[1] * s), round(t.shape[0] * s)), interpolation=cv2.INTER_AREA)
x0, y0 = round(384 - 688 * s), round(340 - 18 * s)
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
img.paste(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8), "RGBA"), (x0, y0))
canvas = np.asarray(img).astype(float).copy()
canvas[round(y0 + 650 * s) :] = 0  # Gemini's straight pillars under the arch go: the town hides the tower's foot
layers["6-eiffel"] = canvas

# the hills came out too high (they would hide the moon): lowered so their highest ridge is where the master's is
hl = key(load("7-hills"))
top = np.where((hl[..., 3] > 200).any(axis=1))[0][0]
dy = 590 - top
low = np.zeros_like(hl)
low[dy:] = hl[: H - dy]
layers["7-hills"] = low

# colours from the master, kept flat like paper: per sheet one colour fit where it is the front-most thing in the
# master, plus a smooth quadratic light gradient (brighter towards the lamp); the sky keeps its own colours
M = np.asarray(Image.open(f"{src}/master.png").convert("RGB")).astype(float)
yy, xx = np.mgrid[:H, :W]
X0, Y0 = xx / W - 0.5, yy / H - 0.5
POLY = np.stack([np.ones_like(X0), X0, Y0, X0 * X0, X0 * Y0, Y0 * Y0], axis=-1)
cover = np.zeros((H, W))
SILHOUETTE = np.array([50, 31, 43], float)  # the master's couple and tower: dark plum paper
for n in SHEETS[:-1]:
    rgb, al = layers[n][..., :3], layers[n][..., 3] / 255
    sel = cv2.erode(((al * (1 - cover)) > 0.9).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    if n in ("4-couple", "6-eiffel"):  # drawn in another pose than the master: one flat colour, its own texture
        lum = rgb.mean(axis=2, keepdims=True)
        layers[n][..., :3] = SILHOUETTE * (0.9 + 0.2 * (lum / max(lum[al > 0.5].mean(), 1) - 1))
    elif sel.sum() < 15000:  # only a thin rim shows: shift its colour to the master's there, nothing more
        layers[n][..., :3] = np.clip(rgb + (M[sel].mean(axis=0) - rgb[sel].mean(axis=0)), 0, 255)
    else:
        A, *_ = np.linalg.lstsq(np.c_[rgb[sel], np.ones(sel.sum())], M[sel], rcond=None)
        fit = (np.c_[rgb.reshape(-1, 3), np.ones(H * W)] @ A).reshape(rgb.shape)
        B, *_ = np.linalg.lstsq(POLY[sel], (M - fit)[sel], rcond=None)
        layers[n][..., :3] = np.clip(fit + POLY @ B, 0, 255)
    cover = 1 - (1 - cover) * (1 - al)
    print("matched", n, int(sel.sum()))

# cut to the box (the front frame's outer edge) and save; the sky reaches 15% past the box on every side
BOX = (24, 120, 747, 1240)
for n in SHEETS:
    im = layers[n][BOX[1] : BOX[3], BOX[0] : BOX[2]].astype(np.uint8)
    if n == "8-sky":
        ph, pw = round(im.shape[0] * 0.15), round(im.shape[1] * 0.15)
        im = cv2.copyMakeBorder(im, ph, ph, pw, pw, cv2.BORDER_REPLICATE)
    Image.fromarray(im, "RGBA").save(f"{out}/{n}.webp", quality=90, method=6)
Image.fromarray(load("master")).save(f"{out}/master.webp", quality=88, method=6)
print("ok")
