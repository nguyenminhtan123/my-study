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
        alpha = np.minimum(alpha, np.clip((0.06 - gi) / 0.04, 0, 1))
        # and only the hills themselves: the biggest piece (the faint ring round them goes)
        n_, lab, st, _ = cv2.connectedComponentsWithStats((alpha > 0.5).astype(np.uint8))
        alpha *= cv2.dilate((lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8), np.ones((5, 5), np.uint8))
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    if recolor is not None:  # a solid silhouette: its paper texture must not read as see-through
        alpha = np.clip((alpha - 0.15) / 0.5, 0, 1)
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

# colours taken from the master, kept clean like flat paper: each layer gets one colour fit to the master where it is
# the front-most thing, plus a very smooth light gradient (a quadratic in x and y: brighter towards the lamp), never
# colours copied from the master's pixels (those carry other layers' glow and shadows and smudge the paper)
ORDER = ["1-frame", "2-rings", "3-couple", "5-city", "4-eiffel", "6-hills"]  # front to back; the sky keeps its own colours
# (it is already the master's sky, and a fit seen only through the opening runs wild below the hills)
M = np.asarray(Image.open(f"{out}/master.webp").convert("RGB")).astype(float)
hh, ww = M.shape[:2]
yy, xx = np.mgrid[:hh, :ww]
X0, Y0 = xx / ww - 0.5, yy / hh - 0.5
POLY = np.stack([np.ones_like(X0), X0, Y0, X0 * X0, X0 * Y0, Y0 * Y0], axis=-1)

cover = np.zeros(M.shape[:2])
for n in ORDER:
    im = np.asarray(Image.open(f"{out}/{n}.webp").convert("RGBA")).astype(float)
    rgb, al = im[..., :3], im[..., 3] / 255
    if n != "7-sky":  # edges: the colour of the paper just inside them, not the green screen's spill
        edge = ((al > 0.02) & (al < 0.97)).astype(np.uint8) * 255
        rgb = cv2.inpaint(rgb.astype(np.uint8), cv2.dilate(edge, np.ones((3, 3), np.uint8)), 3, cv2.INPAINT_TELEA).astype(float)
    vis = al * (1 - cover)
    sel = cv2.erode((vis > 0.9).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0  # away from edges and their halos
    if n == "7-sky":  # only the sky seen through the opening (in the frame's leaf gaps the master is dark paper)
        sel &= ((xx - ww * 0.5) / (ww * 0.3)) ** 2 + ((yy - hh * 0.45) / (hh * 0.3)) ** 2 < 1
    X = np.c_[rgb[sel], np.ones(sel.sum())]
    A, *_ = np.linalg.lstsq(X, M[sel], rcond=None)
    fit = (np.c_[rgb.reshape(-1, 3), np.ones(hh * ww)] @ A).reshape(rgb.shape)
    # the light across the layer: a smooth quadratic fitted to what is left
    terms = POLY[..., [0, 2, 5]] if n == "7-sky" else POLY  # the sky: top-to-bottom only (no glare at its sides)
    B, *_ = np.linalg.lstsq(terms[sel], (M - fit)[sel], rcond=None)
    fit = np.clip(fit + terms @ B, 0, 255)
    Image.fromarray(np.dstack([fit, al * 255]).astype(np.uint8), "RGBA").save(f"{out}/{n}.webp", quality=90, method=6)
    cover = 1 - (1 - cover) * (1 - al)
    print("matched", n, int(sel.sum()))

# every layer cut to the box's inside (the front frame's outer edge), so nothing outside the box ever shows
BOX = (24, 120, 747, 1240)
for n in ["1-frame", "2-rings", "3-couple", "4-eiffel", "5-city", "6-hills", "7-sky"]:
    Image.open(f"{out}/{n}.webp").crop(BOX).save(f"{out}/{n}.webp", quality=90, method=6)

# the sky reaches 15% past the box on every side (its edges carried on), so tilting never shows its edge and the moon
# stays where the master has it; the page draws it 1.3x with the box's part in the middle
sky = np.asarray(Image.open(f"{out}/7-sky.webp").convert("RGB"))
ph, pw = round(sky.shape[0] * 0.15), round(sky.shape[1] * 0.15)
Image.fromarray(cv2.copyMakeBorder(sky, ph, ph, pw, pw, cv2.BORDER_REPLICATE)).save(f"{out}/7-sky.webp", quality=90, method=6)
