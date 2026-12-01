"""Build the 4 parallax layers of Mẫu 22's demo cover from the owner's Gemini edits of one photo.
python layers.py <dir> : reads full.png, bg.png, sky-green.png, front-green.png; writes far/mid/couple/front .webp"""
import sys

import numpy as np
from PIL import Image, ImageFilter

d = sys.argv[1]
load = lambda n: Image.open(f"{d}/{n}.png").convert("RGB")
full, bg, sky, front = load("full"), load("bg"), load("sky-green"), load("front-green")


def key(im):
    """alpha from a pure-green screen, with the green spill taken out of the edges"""
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = g - np.maximum(r, b)
    alpha = np.clip(1 - (green - 40) / 90, 0, 1)
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)  # despill
    return Image.fromarray(a.astype(np.uint8)), Image.fromarray((alpha * 255).astype(np.uint8))


# far: the whole garden without people (the sky and distant trees show from it; it also fills every gap)
bg.save(f"{d}/far.webp", quality=88)

# mid: the same garden below the far tree line (where the sky edit is green), soft-edged
_, sky_alpha = key(sky)
mid_alpha = Image.eval(sky_alpha, lambda v: 255 - v).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(18))
Image.merge("RGBA", (*bg.split(), mid_alpha)).save(f"{d}/mid.webp", quality=88)

# couple: what differs between the full photo and the same garden without people (catches the veil and the train,
# which a person-cutout model drops), minus the foreground flowers, keeping the biggest blob
import cv2

fa_front = np.asarray(key(front)[1]).astype(float) / 255
diff = np.abs(np.asarray(full).astype(float) - np.asarray(bg).astype(float)).max(axis=2)
diff = cv2.GaussianBlur(diff, (0, 0), 2)
m = ((diff > 28) & (fa_front < 0.2)).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
m = (lab == big).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
# fill holes inside the couple
h, w = m.shape
flood = m.copy()
cv2.floodFill(flood, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 1)
m = m | (1 - flood)
alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
Image.merge("RGBA", (*full.split(), alpha)).save(f"{d}/couple.webp", quality=90)

# front: the out-of-focus flowers in the bottom corners
rgb, fa = key(front)
Image.merge("RGBA", (*rgb.split(), fa.filter(ImageFilter.GaussianBlur(0.8)))).save(f"{d}/front.webp", quality=88)
print("ok")
