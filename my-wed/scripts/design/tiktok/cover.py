"""TikTok cover (1080x1920) for a phone video made by phone.py: the phone, big and centred, on the blurred background.
Everything sits inside the middle 3:4 (y 240-1680), the part TikTok shows on the profile grid. No text.
python cover.py <phone video.mp4> <second> <background image|video> <out.jpg> [--dy 28]
<second> is a moment when the phone is fully in (after phone.py's --intro and --rise)."""
import argparse
import subprocess

from PIL import Image, ImageDraw, ImageFilter

FF = "node_modules/ffmpeg-static/ffmpeg"
W, H = 1080, 1920

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("at", type=float)
ap.add_argument("bg")
ap.add_argument("out")
ap.add_argument("--dy", type=int, default=28, help="the same --dy the video was made with")
ap.add_argument("--ph", type=int, default=1330, help="the phone's height on the cover; 1440 fills the grid's 3:4 (y 240-1680), so a pale card outweighs the background in the colour check")
a = ap.parse_args()

# the phone's place in the video, worked out exactly as phone.py does
BZ = 20
FULL = round(780 * 852 / 393) + 2 * BZ
BOTTOM = (H - FULL) // 2 + FULL
SW = round((FULL - a.dy - 2 * BZ) * 393 / 852)
PW, PH = SW + 2 * BZ, round(SW * 852 / 393) + 2 * BZ
PX, PY = (W - PW) // 2, BOTTOM - PH


def grab(path, t):
    # no -ss for a still picture (ffmpeg outputs nothing when it seeks in a jpg)
    seek = ["-ss", str(t)] if t else []
    raw = subprocess.run([FF, "-v", "error", *seek, "-i", path, "-frames:v", "1", "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return Image.frombytes("RGB", (W, H), raw[: W * H * 3])


frame = grab(a.video, a.at)
bg = grab(a.bg, 0).filter(ImageFilter.GaussianBlur(6))
light = bg.convert("L").resize((1, 1), Image.BOX).getpixel((0, 0)) > 150
bg = Image.blend(bg, Image.new("RGB", (W, H), (246, 226, 206) if light else (8, 12, 8)), 0.25 if light else 0.35).convert("RGBA")

ph = frame.crop((PX - 30, PY - 10, PX + PW + 30, PY + PH + 10))
s = a.ph / PH
ph = ph.resize((round(ph.width * s), round(ph.height * s)), Image.LANCZOS)
mask = Image.new("L", ph.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((round(30 * s), round(10 * s), round((30 + PW) * s), round((10 + PH) * s)), round(118 * s), fill=255)
x0, y0 = (W - ph.width) // 2, 960 - ph.height // 2
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle((x0 + 30, y0 + 40, x0 + ph.width - 30, y0 + ph.height + 20), 100,
                                         fill=(60, 40, 30, 120) if light else (0, 0, 0, 150))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(36)))
bg.paste(ph, (x0, y0), mask)
bg.convert("RGB").save(a.out, quality=93)
print(a.out)
