"""Put a template recording inside an iPhone on a moving background, TikTok size (1080x1920).
python phone.py <recording.mp4> <start s> <background.mp4|.jpg> <title> <out.mp4> [--blur 4] [--dim 0.25] [--intro 2 --rise 0.9 --enter fade|slide]

By default the page fills the whole screen as in Zalo: white status bar text and the Zalo "••• ✕" capsule float over it.
Record at the full screen size:  TIKTOK_VIEW=393x852 TIKTOK_DPR=2 node scripts/design/tiktok.mjs t33 rec.mp4 stops.json
With --header a white title bar (with <title>) sits above the page instead; record at 393x761 then. The background loops for as long as the recording runs."""
import argparse
import json
import subprocess

import cv2
import numpy as np

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FF = "node_modules/ffmpeg-static/ffmpeg"
W, H, FPS = 1080, 1920, 30
BOLD = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
SEMI = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"

ap = argparse.ArgumentParser()
ap.add_argument("rec")
ap.add_argument("start", type=float)
ap.add_argument("bg")
ap.add_argument("title")
ap.add_argument("out")
ap.add_argument("--blur", type=float, default=4)
ap.add_argument("--dim", type=float, default=None, help="how far the background is blended toward --tint (default 0.25 dark, 0.22 light)")
ap.add_argument("--tint", default="auto", help="r,g,b the background is blended toward; auto: dark green for a dark picture, warm cream for a light one")
ap.add_argument("--intro", type=float, default=0, help="seconds of the background alone, sharp, before the phone rises in")
ap.add_argument("--rise", type=float, default=0.9, help="seconds the phone takes to come in while the background blurs")
ap.add_argument("--dy", type=int, default=28, help="lower the phone's top by this many pixels and shrink it to keep its bottom (TikTok's search bar covers the very top)")
ap.add_argument("--header", action="store_true", help="white title bar above the page instead of the full-screen Zalo look")
ap.add_argument("--pill-from", type=float, default=0, help="seconds into the recording before the Zalo capsule is drawn (a real Zalo recording before then has its own)")
ap.add_argument("--enter", choices=["fade", "slide"], default="fade", help="the phone fades in, or slides up from below")
ap.add_argument("--turn", default=None, help="json from tiktok-frames.mjs: how far a lenticular card is turned in each recorded frame (-1..1); the phone tilts to match, as if held and turned")
a = ap.parse_args()

# phone geometry: an iPhone screen is 393x852 points
# a 780 px wide screen fills the height with a small margin; --dy takes that much off the top and shrinks the phone
# so its bottom stays put
BZ = 20  # bezel
FULL = round(780 * 852 / 393) + 2 * BZ
BOTTOM = (H - FULL) // 2 + FULL
SW = round((FULL - a.dy - 2 * BZ) * 393 / 852)
SH = round(SW * 852 / 393)
PW, PH = SW + 2 * BZ, SH + 2 * BZ
PX, PY = (W - PW) // 2, BOTTOM - PH
SX, SY = PX + BZ, PY + BZ
k = SW / 393
STATUS, HEADER = (round(47 * k), round(44 * k)) if a.header else (0, 0)
CW, CH = SW, SH - STATUS - HEADER


def probe(path):
    out = subprocess.run([FF, "-i", path], capture_output=True, text=True).stderr
    for tok in out.split():
        if "x" in tok and tok.rstrip(",").replace("x", "").isdigit():
            w, h = tok.rstrip(",").split("x")
            if int(w) > 50:
                return int(w), int(h)
    raise SystemExit(f"no size in {path}")


def frames(path, w, h, start=0.0, size=None):
    vf = f"fps={FPS}" + (f",scale={size[0]}:{size[1]}:flags=lanczos" if size else "")
    p = subprocess.Popen([FF, "-v", "error", "-ss", str(start), "-i", path, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         stdout=subprocess.PIPE)
    fw, fh = size or (w, h)
    while True:
        buf = p.stdout.read(fw * fh * 3)
        if len(buf) < fw * fh * 3:
            break
        yield Image.frombytes("RGB", (fw, fh), buf)


def cover(im):
    r = W / H
    iw, ih = im.size
    if iw / ih > r:
        nw = int(ih * r)
        im = im.crop(((iw - nw) // 2, 0, (iw - nw) // 2 + nw, ih))
    else:
        nh = int(iw / r)
        im = im.crop((0, (ih - nh) // 2, iw, (ih - nh) // 2 + nh))
    return im.resize((W, H), Image.LANCZOS)


def backdrop(im):
    """(sharp, blurred and dimmed) versions of one background frame"""
    im = cover(im)
    light = im.convert("L").resize((1, 1), Image.BOX).getpixel((0, 0)) > 150
    tint = ((246, 226, 206) if light else (8, 12, 8)) if a.tint == "auto" else tuple(int(v) for v in a.tint.split(","))
    dim = a.dim if a.dim is not None else (0.22 if light else 0.25)
    soft = Image.blend(im.filter(ImageFilter.GaussianBlur(a.blur)), Image.new("RGB", (W, H), tint), dim)
    return im, soft


# background: a still image or a looping video
if a.bg.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
    bgs = [backdrop(Image.open(a.bg).convert("RGB"))]
else:
    bw, bh = probe(a.bg)
    bgs = [backdrop(f) for f in frames(a.bg, bw, bh)]

# shadow under the phone
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle((PX + 10, PY + 30, PX + PW - 10, PY + PH + 30), 120, fill=(0, 0, 0, 150))
shadow = shadow.filter(ImageFilter.GaussianBlur(40))

# the phone body: black outline with the screen cut out, side buttons, dynamic island
body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(body)
for x0, y0, x1, y1 in [(PX - 6, PY + 300, PX + 2, PY + 380), (PX - 6, PY + 420, PX + 2, PY + 560), (PX - 6, PY + 590, PX + 2, PY + 730),
                       (PX + PW - 2, PY + 470, PX + PW + 6, PY + 690)]:
    d.rounded_rectangle((x0, y0, x1, y1), 4, fill=(40, 40, 44, 255))
d.rounded_rectangle((PX, PY, PX + PW, PY + PH), 118, fill=(18, 18, 20, 255))
d.rounded_rectangle((PX + 3, PY + 3, PX + PW - 3, PY + PH - 3), 115, outline=(70, 70, 76, 255), width=3)
hole = Image.new("L", (W, H), 0)
ImageDraw.Draw(hole).rounded_rectangle((SX, SY, SX + SW, SY + SH), 98, fill=255)
body.putalpha(Image.eval(Image.composite(Image.new("L", (W, H), 0), body.getchannel("A"), hole), lambda v: v))
d = ImageDraw.Draw(body)
iw, ih = round(124 * k), round(36 * k)
d.rounded_rectangle((SX + (SW - iw) // 2, SY + round(11 * k), SX + (SW + iw) // 2, SY + round(11 * k) + ih), ih // 2, fill=(0, 0, 0, 255))

def status(d, col):
    """clock, signal bars, 5G and battery across the top of the screen"""
    ft = ImageFont.truetype(SEMI, round(16 * k))
    d.text((round(42 * k), round(17 * k)), "11:13", font=ft, fill=col)
    bx = SW - round(36 * k)
    d.rounded_rectangle((bx - round(25 * k), round(19 * k), bx, round(31 * k)), round(3.5 * k), outline=col, width=2)
    d.rounded_rectangle((bx - round(23 * k), round(21 * k), bx - round(5 * k), round(29 * k)), round(2 * k), fill=col)
    d.rectangle((bx + 2, round(23 * k), bx + round(2.5 * k), round(27 * k)), fill=col)
    fs = ImageFont.truetype(SEMI, round(13 * k))
    d.text((bx - round(49 * k), round(18.5 * k)), "5G", font=fs, fill=col)
    for i in range(4):
        x = bx - round((72 - i * 5) * k)
        d.rounded_rectangle((x, round((28 - 2.6 * i) * k), x + round(3 * k), round(31 * k)), 1, fill=col)


screen_mask = hole.crop((SX, SY, SX + SW, SY + SH))
if a.header:
    # status bar and the Zalo mini app header (white, title centred, back arrow, the capsule on the right)
    top = Image.new("RGB", (SW, STATUS + HEADER), (255, 255, 255))
    d = ImageDraw.Draw(top)
    status(d, (0, 0, 0))
    hy = STATUS + HEADER // 2
    d.line([(round(22 * k), hy - round(8 * k)), (round(14 * k), hy), (round(22 * k), hy + round(8 * k))], fill=(30, 30, 30), width=round(2.2 * k))
    fh = ImageFont.truetype(BOLD, round(16 * k))
    tw = d.textlength(a.title, font=fh)
    d.text(((SW - tw) / 2, hy - round(10 * k)), a.title, font=fh, fill=(20, 20, 20))
    cx0, cx1 = SW - round(96 * k), SW - round(12 * k)
    d.rounded_rectangle((cx0, hy - round(15 * k), cx1, hy + round(15 * k)), round(15 * k), outline=(220, 222, 226), width=2, fill=(255, 255, 255))
    mid = (cx0 + cx1) // 2
    d.line([(mid, hy - round(9 * k)), (mid, hy + round(9 * k))], fill=(220, 222, 226), width=2)
    for j in (-1, 0, 1):
        x = (cx0 + mid) // 2 + j * round(6 * k)
        d.ellipse((x - 3, hy - 3, x + 3, hy + 3), fill=(40, 40, 40))
    x = (mid + cx1) // 2
    r = round(6 * k)
    d.line([(x - r, hy - r), (x + r, hy + r)], fill=(40, 40, 40), width=round(1.8 * k))
    d.line([(x - r, hy + r), (x + r, hy - r)], fill=(40, 40, 40), width=round(1.8 * k))
    d.line([(0, STATUS + HEADER - 1), (SW, STATUS + HEADER - 1)], fill=(232, 234, 237), width=1)
    overlay = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    overlay.paste(top, (0, 0))
else:
    # full-screen page as Zalo shows it: status text and the translucent capsule float over the page; like iOS they
    # turn dark over a light page (two overlays, picked per frame from the brightness behind them)
    def zalo(fg, glass, edge, capsule=True):
        ov = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        status(ImageDraw.Draw(ov), fg)
        if not capsule:
            return ov
        pill = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        d = ImageDraw.Draw(pill)
        hy = round(76 * k)
        cx0, cx1 = SW - round(95 * k), SW - round(9 * k)
        d.rounded_rectangle((cx0, hy - round(16 * k), cx1, hy + round(16 * k)), round(16 * k), fill=glass, outline=edge, width=2)
        mid = (cx0 + cx1) // 2
        d.line([(mid, hy - round(10 * k)), (mid, hy + round(10 * k))], fill=edge, width=2)
        for j in (-1, 0, 1):
            x = (cx0 + mid) // 2 + j * round(7 * k)
            d.ellipse((x - 4, hy - 4, x + 4, hy + 4), fill=fg)
        x = (mid + cx1) // 2
        r = round(6.5 * k)
        d.line([(x - r, hy - r), (x + r, hy + r)], fill=fg, width=round(2 * k))
        d.line([(x - r, hy + r), (x + r, hy - r)], fill=fg, width=round(2 * k))
        ov.alpha_composite(pill)
        return ov

    over_dark = zalo((255, 255, 255, 255), (30, 30, 30, 70), (255, 255, 255, 110))
    over_light = zalo((17, 17, 17, 255), (255, 255, 255, 150), (0, 0, 0, 40))
    bare_dark = zalo((255, 255, 255, 255), None, None, False)
    bare_light = zalo((17, 17, 17, 255), None, None, False)
    overlay = None
screen = Image.new("RGBA", (SW, SH), (255, 255, 255, 255))

rw, rh = probe(a.rec)
enc = subprocess.Popen([FF, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "12", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out],
                       stdin=subprocess.PIPE)


def phone(f, t=1e9):
    """the whole phone (shadow, screen showing page frame f, body) on a transparent layer"""
    layer = shadow.copy()
    shot = screen.copy()
    shot.paste(f, (0, STATUS + HEADER))
    if overlay is not None:
        shot.alpha_composite(overlay)
    else:
        band = f.crop((0, 0, CW, round(100 * k))).convert("L").resize((1, 1), Image.BOX).getpixel((0, 0))
        pill = t >= a.pill_from
        shot.alpha_composite((over_light if pill else bare_light) if band > 150 else (over_dark if pill else bare_dark))
    layer.paste(shot, (SX, SY), screen_mask)
    layer.alpha_composite(body)
    return layer


def emit(n, layer, rise):
    """rise: 0 = background alone and sharp, 1 = phone in place over the soft background"""
    sharp, soft = bgs[n % len(bgs)]
    canvas = (soft if rise >= 1 else Image.blend(sharp, soft, rise)).convert("RGBA")
    if rise > 0:
        e = 1 - (1 - rise) ** 3  # ease out
        if a.enter == "fade":
            if e < 1:
                layer = layer.copy()
                layer.putalpha(layer.getchannel("A").point(lambda v: round(v * e)))
            canvas.alpha_composite(layer)
        else:
            dy = round((1 - e) * (H - PY + 40))
            if dy < H:
                canvas.alpha_composite(layer.crop((0, 0, W, H - dy)), (0, dy))
    enc.stdin.write(canvas.convert("RGB").tobytes())


# the phone turned about its upright axis by deg, in perspective (as a hand turns it to flip the card)
TURN_DEG, FOCAL = 13, 2600
turns = json.load(open(a.turn)) if a.turn else []


def turned(layer, deg):
    if abs(deg) < 0.05:
        return layer
    t = np.radians(deg)
    cx, cy = PX + PW / 2, PY + PH / 2
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    dst = []
    for x, y in src:
        x0, y0 = x - cx, y - cy
        z = x0 * np.sin(t)
        s = FOCAL / (FOCAL + z)
        dst.append([cx + x0 * np.cos(t) * s, cy + y0 * s])
    m = cv2.getPerspectiveTransform(src, np.float32(dst))
    arr = cv2.warpPerspective(np.asarray(layer), m, (W, H), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    return Image.fromarray(arr, "RGBA")


n = 0
rec = frames(a.rec, rw, rh, a.start, (CW, CH))
first = phone(next(rec), 0)
lead_in, rise_n = round(a.intro * FPS), round(a.rise * FPS) if a.intro else 0
for i in range(lead_in):
    emit(n, first, 0)
    n += 1
for i in range(rise_n):
    emit(n, first, (i + 1) / rise_n)
    n += 1
emit(n, first, 1)
n += 1
skip = round(a.start * FPS)
deg = 0.0
for j, f in enumerate(rec, 1):
    layer = phone(f, j / FPS)
    if turns:
        v = turns[min(len(turns) - 1, skip + j)]
        deg += ((v or 0) * TURN_DEG - deg) * 0.25  # eases back to straight once the card scrolls away
        layer = turned(layer, deg)
    emit(n, layer, 1)
    n += 1
enc.stdin.close()
enc.wait()
print(a.out, n, "frames", round(n / FPS, 1), "s")
