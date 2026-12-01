"""Prepare a photo for the tilt-depth effect (SpatialPhoto's depth mode): a sharper copy and its depth map.
  python depth.py <photo> <out.webp> <out-depth.png> --depth-model depth-anything-v2.onnx [--esr realesrgan-x4.onnx] [--width 1600]
- With --esr the photo is upscaled 4x by Real-ESRGAN (64 px tiles), then brought down to --width: sharper than the source.
- The depth map comes from Depth Anything V2 (onnx-community/depth-anything-v2-base): white is near, black far, smoothed
  a little so the picture bends softly instead of tearing at edges. Saved as an 8-bit grey PNG at half the photo's size.
Run with onnxruntime, numpy, Pillow (and opencv for the smoothing)."""
import argparse

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("photo")
ap.add_argument("out")
ap.add_argument("depth_out")
ap.add_argument("--depth-model", required=True)
ap.add_argument("--esr")
ap.add_argument("--width", type=int, default=1600)
a = ap.parse_args()

im = Image.open(a.photo).convert("RGB")


def upscale(img, model):
    s = ort.InferenceSession(model)
    name = s.get_inputs()[0].name
    x = np.asarray(img).astype(np.float32) / 255
    h, w, _ = x.shape
    T, P = 64, 8  # tile and overlap padding
    out = np.zeros((h * 4, w * 4, 3), np.float32)
    pad = np.pad(x, ((P, P + T), (P, P + T), (0, 0)), mode="reflect")
    core = T - 2 * P
    for y in range(0, h, core):
        for xx in range(0, w, core):
            tile = pad[y : y + T, xx : xx + T]
            r = s.run(None, {name: tile.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
            hh, ww = min(core, h - y), min(core, w - xx)
            out[y * 4 : (y + hh) * 4, xx * 4 : (xx + ww) * 4] = r[P * 4 : (P + hh) * 4, P * 4 : (P + ww) * 4]
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


sharp = upscale(im, a.esr) if a.esr else im
w = min(a.width, sharp.width)
sharp = sharp.resize((w, round(sharp.height * w / sharp.width)), Image.LANCZOS)
sharp.save(a.out, quality=92, method=6)

# depth at 518 px on the short side (the model's training size), multiple of 14
s = ort.InferenceSession(a.depth_model)
short = 518
scale = short / min(im.size)
dw, dh = (round(im.width * scale / 14) * 14, round(im.height * scale / 14) * 14)
x = np.asarray(im.resize((dw, dh), Image.BICUBIC)).astype(np.float32) / 255
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
d = s.run(None, {"pixel_values": x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
d = (d - np.percentile(d, 1)) / (np.percentile(d, 99) - np.percentile(d, 1))
d = np.clip(d, 0, 1)
hw, hh = sharp.width // 2, sharp.height // 2
d = cv2.resize(d, (hw, hh), interpolation=cv2.INTER_CUBIC)
# edge-aware smoothing: soft inside regions, keeps the couple's outline
guide = np.asarray(sharp.resize((hw, hh))).astype(np.float32) / 255
d = cv2.bilateralFilter(d.astype(np.float32), 9, 0.08, 6)
d = cv2.GaussianBlur(d, (0, 0), 2.2)
Image.fromarray((np.clip(d, 0, 1) * 255).astype(np.uint8)).save(a.depth_out, optimize=True)
print(a.out, sharp.size, a.depth_out, (hw, hh))
