"""Mẫu 22 light box from the master picture itself, so that seen straight on it IS the master (its glow, the lit
edges of every sheet, its colours), and tilting separates the sheets without gaps.
- where each sheet shows in the master: the master's own pixels. Which sheet a pixel belongs to comes from the owner's
  first Gemini layer set (made by editing the master, so its outlines follow the master's);
- where a sheet is hidden behind the ones in front: filled from the colours of its own visible part (inpainting);
- beyond that, out to the box's walls under the sheets in front: the full sheets from build.py (the owner's second
  set), only where the sheets in front hide them, so the straight-on view stays the master.
python -I build_master.py <first set dir: master.png, 1-frame.png … 6-hills.png> <build.py outputs> <out dir>"""
import sys

import cv2
import numpy as np
from PIL import Image

first, base_dir, out = sys.argv[1:4]
W, H = 768, 1376
BOX = (24, 120, 747, 1240)


def sparkle_out(a):
    m = np.zeros(a.shape[:2], np.uint8)
    cv2.circle(m, (round(W * 0.844), round(H * 0.912)), 31, 255, -1)
    return cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)


M = sparkle_out(np.asarray(Image.open(f"{first}/master.png").convert("RGB")).copy())


def mask(name, solid=False):
    a = sparkle_out(np.asarray(Image.open(f"{first}/{name}.png").convert("RGB")).copy()).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = np.clip(1 - ((g - np.maximum(r, b)) - 40) / 90, 0, 1)
    if solid:  # the couple and the tower came out dark green: they are paper, not screen
        al = np.clip((al - 0.15) / 0.5, 0, 1)
    else:  # nothing greenish is paper in the other sheets
        al *= np.clip(1 - ((g - np.maximum(r, b)) / (g + 40) - 0.08) / 0.06, 0, 1)
    return al


def base(name):
    """a build.py sheet back in the master's coordinates (it was cut to the box)"""
    im = np.asarray(Image.open(f"{base_dir}/{name}.webp").convert("RGBA")).astype(float)
    full = np.zeros((H, W, 4))
    full[BOX[1] : BOX[3], BOX[0] : BOX[2]] = im[: BOX[3] - BOX[1], : BOX[2] - BOX[0]]
    # the box's margins: carried on from its edge (they are never seen, only keep the cut clean)
    full[: BOX[1]] = full[BOX[1]]
    full[BOX[3] :] = full[BOX[3] - 1]
    full[:, : BOX[0]] = full[:, BOX[0] : BOX[0] + 1]
    full[:, BOX[2] :] = full[:, BOX[2] - 1 : BOX[2]]
    return full


# the outlines, front to back (from the first set); the ring of leaves split in two sheets by tone
m_frame = mask("1-frame")
m_rings = mask("2-rings")
m_couple = mask("3-couple", solid=True)
m_city = mask("5-city")
m_tower = mask("4-eiffel", solid=True)
m_hills = mask("6-hills")
ring_vis = (m_rings > 0.5) & (m_frame < 0.5)
L = M.astype(float).mean(axis=2)
cut = np.median(L[ring_vis])
m_ring_a = (ring_vis & (L < cut)).astype(float)  # the darker, outer band in front
m_ring_a = cv2.morphologyEx(m_ring_a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
m_ring_b = np.maximum(m_rings, m_ring_a)

ORDER = [  # name, outline, the full sheet from build.py used behind the ones in front
    ("1-frame", m_frame, "1-frame"),
    ("2-ring-a", m_ring_a, "2-ring-a"),
    ("3-ring-b", m_ring_b, "3-ring-b"),
    ("4-couple", m_couple, "4-couple"),
    ("5-city", m_city, "5-city"),
    ("6-eiffel", m_tower, None),
    ("7-hills", m_hills, "7-hills"),
    ("8-sky", np.ones((H, W)), None),
]

cover = np.zeros((H, W))  # what the sheets in front hide
for name, m, bname in ORDER:
    # a pixel counts as this sheet's own only well clear of the sheets in front (the first set's outlines run a
    # little inside the master's shapes, so their rims would otherwise stick to the sheet behind)
    near_front = cv2.dilate((cover > 0.3).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    vis = m * (1 - cover)
    seen = (vis > 0.5) & ~near_front
    if name in ("7-hills", "8-sky"):  # leaves the first set missed are darker than the sky round them: not sky
        Lm = M.astype(float).mean(axis=2)
        smooth = cv2.GaussianBlur(cv2.medianBlur(M, 31).astype(float).mean(axis=2), (0, 0), 6)
        seen &= (Lm >= smooth - 14) & (Lm > 100)  # and dark paper between the trunks is not sky either
    if name == "8-sky":  # the sky is only what the opening shows
        yy, xx = np.mgrid[:H, :W]
        seen &= ((xx - W * 0.5) / (W * 0.33)) ** 2 + ((yy - H * 0.42) / (H * 0.3)) ** 2 < 1
    alpha = m.copy()
    if bname:
        b = base(bname)[..., 3] / 255
        if name == "4-couple":  # only the ground strip of that sheet (its couple is in another pose)
            b[: 1032 - 0] = 0
        alpha = np.maximum(alpha, b * cover)  # only where the sheets in front hide it
    if name == "8-sky":
        alpha = np.ones((H, W))
    # colours: the master where this sheet shows; elsewhere carried on from what shows (a quarter-size inpaint for
    # the wide hidden parts, so it stays smooth and quick)
    rgb = M.astype(float).copy()
    hole = ((alpha > 0.02) & ~seen).astype(np.uint8)
    if hole.any():
        q = 4
        small = cv2.resize(M, (W // q, H // q), interpolation=cv2.INTER_AREA)
        shole = cv2.resize(((~seen) | (alpha < 0.02)).astype(np.uint8) * 255, (W // q, H // q), interpolation=cv2.INTER_NEAREST)
        shole = cv2.dilate(shole, np.ones((3, 3), np.uint8))  # keep the front sheets' edges and shadows out
        filled = cv2.resize(cv2.inpaint(small, shole, 5, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC)
        rgb[hole > 0] = filled[hole > 0]
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
    im = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)[BOX[1] : BOX[3], BOX[0] : BOX[2]]
    if name == "8-sky":  # the sky reaches 15% past the box on every side
        ph, pw = round(im.shape[0] * 0.15), round(im.shape[1] * 0.15)
        im = cv2.copyMakeBorder(im, ph, ph, pw, pw, cv2.BORDER_REPLICATE)
    Image.fromarray(im, "RGBA").save(f"{out}/{name}.webp", quality=90, method=6)
    cover = 1 - (1 - cover) * (1 - m)
    print(name, int(seen.sum()))
Image.fromarray(M).save(f"{out}/master.webp", quality=88, method=6)
