// The wedding slideshow, drawn frame by frame on a canvas: an opening card (the names and the date), the couple's
// photos one after another with a slow zoom and pan ("Ken Burns") and soft cross-fades, then a closing card.
// Built in the look of the couple's invitation (themes.ts). The same drawing serves the live preview and the export
// (export.ts), so what is previewed is what is saved.
//
// Layout follows common wedding slideshows: 5 s opening title, 4–6 s per photo, ~1 s dissolves, 5 s ending; in a
// landscape video two upright (or square) photos share a slide side by side instead of leaving the sides empty.

import { Frame, SlideTheme } from "./themes";

export interface SlideText {
  /** small line above the names, e.g. "Lễ thành hôn" */
  opening: string;
  groom: string;
  bride: string;
  /** "26 · 12 · 2026" */
  date: string;
  /** the big word of the last card, e.g. "Cảm ơn" */
  closingWord: string;
  /** the line under it */
  closing: string;
}

export interface SlideOptions {
  width: number;
  height: number;
  /** seconds each photo slide stays (the dissolve included) */
  perPhoto: number;
  /** seconds of the opening and of the closing card */
  card: number;
}

export const FPS = 30;
const FADE = 1.0; // seconds of dissolve between two slides

type Pic = HTMLImageElement;

interface Slide {
  kind: "open" | "photo" | "close";
  pics: Pic[];
  dur: number;
  start: number;
  /** which way the slow zoom and pan go */
  seed: number;
}

export interface Scene {
  theme: SlideTheme;
  text: SlideText;
  opt: SlideOptions;
  slides: Slide[];
  duration: number;
  art: Partial<Record<"paper" | "top" | "divider" | "corner" | "side" | "cardBg" | "pin", Pic>>;
  /** the backgrounds, drawn once at this size */
  bg: HTMLCanvasElement;
  cardBg: HTMLCanvasElement;
  /** blurred copies of the photos, behind the ones that do not fill a "full" frame */
  blurred: Map<Pic, HTMLCanvasElement>;
}

export const loadImage = (src: string) =>
  new Promise<Pic>((ok, fail) => {
    const im = new Image();
    // the photos come from Supabase Storage, which allows any origin; without this the canvas could not be saved
    im.crossOrigin = "anonymous";
    im.onload = () => im.decode().then(() => ok(im), () => ok(im));
    im.onerror = () => fail(new Error(`Không tải được ảnh: ${src}`));
    im.src = src;
  });

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

// upright or square: two of them fit side by side on a landscape slide
const upright = (p: Pic) => p.naturalHeight >= p.naturalWidth * 0.95;

/** the order of slides: open, the photos (upright ones paired in a landscape video), close */
const plan = (photos: Pic[], opt: SlideOptions) => {
  const landscape = opt.width > opt.height;
  const slides: Slide[] = [{ kind: "open", pics: [], dur: opt.card, start: 0, seed: 0 }];
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const q = photos[i + 1];
    if (landscape && q && upright(p) && upright(q)) {
      slides.push({ kind: "photo", pics: [p, q], dur: opt.perPhoto + 1, start: 0, seed: i });
      i++;
    } else slides.push({ kind: "photo", pics: [p], dur: opt.perPhoto, start: 0, seed: i });
  }
  slides.push({ kind: "close", pics: [], dur: opt.card + 1, start: 0, seed: 0 });
  // each slide starts as the one before it begins to fade out
  let t = 0;
  for (const s of slides) {
    s.start = t;
    t += s.dur - FADE;
  }
  return { slides, duration: t + FADE };
};

/** fills (w, h) with the image, cropped to fit, zoomed z times and shifted by (px, py) of the spare room */
const cover = (ctx: CanvasRenderingContext2D, im: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, z = 1, px = 0, py = 0) => {
  const iw = (im as Pic).naturalWidth || im.width;
  const ih = (im as Pic).naturalHeight || im.height;
  const s = Math.max(w / iw, h / ih) * z;
  const dw = iw * s;
  const dh = ih * s;
  ctx.drawImage(im, x + (w - dw) / 2 + px * (dw - w) / 2, y + (h - dh) / 2 + py * (dh - h) / 2, dw, dh);
};

/** the card's paper (or plain colour), and its corner art, at the video's size */
const paint = (theme: SlideTheme, w: number, h: number, art: Scene["art"], card: boolean) => {
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  const u = Math.min(w, h) / 1080;
  if (card && art.cardBg) {
    cover(ctx, art.cardBg, 0, 0, w, h);
    // dim it a little so the text reads
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.fillRect(0, 0, w, h);
    return c;
  }
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);
  if (art.paper) {
    const tile = 900 * u;
    const k = tile / art.paper.naturalWidth;
    const pat = ctx.createPattern(art.paper, "repeat")!;
    pat.setTransform(new DOMMatrix().scale(k));
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  if (theme.frame !== "full") {
    // a soft light in the middle, the edges warmer, as paper under a lamp (brown shade there turned white paper grey)
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, "rgba(255,250,235,.35)");
    g.addColorStop(1, "rgba(246,164,96,.30)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (art.corner) {
    const cw = 330 * u;
    const ch = (cw * art.corner.naturalHeight) / art.corner.naturalWidth;
    ctx.drawImage(art.corner, w - cw, 0, cw, ch);
    ctx.save();
    ctx.translate(cw, h);
    ctx.rotate(Math.PI);
    ctx.drawImage(art.corner, 0, 0, cw, ch);
    ctx.restore();
  }
  return c;
};

const blur = (im: Pic, w: number, h: number) => {
  // draw small and stretch back up: a cheap, even blur that works in every browser
  const small = canvas(Math.max(8, Math.round(w / 24)), Math.max(8, Math.round(h / 24)));
  cover(small.getContext("2d")!, im, 0, 0, small.width, small.height, 1.1);
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, w, h);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.fillRect(0, 0, w, h);
  return c;
};

export const buildScene = async (theme: SlideTheme, text: SlideText, photoUrls: string[], opt: SlideOptions): Promise<Scene> => {
  const keys = ["paper", "top", "divider", "corner", "side", "cardBg", "pin"] as const;
  const art: Scene["art"] = {};
  await Promise.all(
    keys.map(async (k) => {
      const src = theme[k];
      if (src) art[k] = await loadImage(src).catch(() => undefined);
    }),
  );
  const photos = await Promise.all(photoUrls.map(loadImage));
  const { slides, duration } = plan(photos, opt);
  const blurred = new Map<Pic, HTMLCanvasElement>();
  if (theme.frame === "full") for (const p of photos) blurred.set(p, blur(p, opt.width, opt.height));
  return {
    theme,
    text,
    opt,
    slides,
    duration,
    art,
    bg: paint(theme, opt.width, opt.height, art, false),
    cardBg: paint(theme, opt.width, opt.height, art, true),
    blurred,
  };
};

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

// ---------- text ----------

const font = (ctx: CanvasRenderingContext2D, weight: number | string, size: number, family: string, spacing = 0) => {
  ctx.font = `${weight} ${size}px "${family}"`;
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`;
};

/** text centred at (x, y), shrunk to fit maxW */
const line = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, size: number, apply: (size: number) => void) => {
  apply(size);
  const w = ctx.measureText(s).width;
  if (w > maxW) apply((size * maxW) / w);
  ctx.fillText(s, x, y);
};

// ---------- cards ----------

/** the opening card (names and date) or the closing one (Cảm ơn); k: 0..1 how far in its entrance is */
const drawCard = (ctx: CanvasRenderingContext2D, sc: Scene, kind: "open" | "close", local: number) => {
  const { theme, art, text, opt } = sc;
  const W = opt.width;
  const H = opt.height;
  const u = Math.min(W, H) / 1080;
  const onPic = !!art.cardBg;
  ctx.drawImage(onPic ? sc.cardBg : sc.bg, 0, 0);
  const ink = onPic ? theme.cardInk ?? theme.ink : theme.ink;
  const accent = onPic ? theme.cardAccent ?? theme.accent : theme.accent;
  const muted = onPic ? ink : theme.muted;
  const landscape = W > H;

  // hanging art at both sides (lanterns)
  if (art.side) {
    const sw = (landscape ? 230 : 190) * u;
    const sh = (sw * art.side.naturalHeight) / art.side.naturalWidth;
    const sway = Math.sin(local * 1.4) * 0.03;
    for (const [x, dir] of [[W * 0.1, 1], [W * 0.9, -1]] as const) {
      ctx.save();
      ctx.translate(x, -20 * u);
      ctx.rotate(sway * dir);
      ctx.drawImage(art.side, -sw / 2, 0, sw, sh);
      ctx.restore();
    }
  }

  // each line rises and fades in, one after another
  const step = (i: number) => {
    const k = ease((local - 0.25 - i * 0.18) / 0.9);
    ctx.globalAlpha = k;
    return (1 - k) * 26 * u;
  };
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const cx = W / 2;
  const maxW = W * 0.86;
  const names = `${text.groom} & ${text.bride}`;

  // vertical layout from the middle: art, small line, names, divider, date
  let titleSize = (landscape ? 150 : 118) * u;
  font(ctx, theme.titleWeight ?? 400, titleSize, theme.title);
  const oneLine = landscape && ctx.measureText(names).width < maxW;
  // on two lines, with art above and below, the full size would push the date off a landscape screen
  if (landscape && !oneLine) titleSize *= 0.78;
  const topH = art.top ? (landscape ? 190 : 230) * u : 0;
  const nameBlock = kind === "open" ? (oneLine ? titleSize * 1.2 : titleSize * 3.1) : 190 * u;
  const block = topH + 70 * u + nameBlock + 150 * u;
  let y = H / 2 - block / 2;

  ctx.save();
  if (art.top) {
    const dy = step(0);
    const th = topH;
    const tw = Math.min((th * art.top.naturalWidth) / art.top.naturalHeight, W * 0.7);
    const thh = (tw * art.top.naturalHeight) / art.top.naturalWidth;
    ctx.drawImage(art.top, cx - tw / 2, y + (th - thh) + dy, tw, thh);
    y += th + 30 * u;
  }

  ctx.fillStyle = muted;
  let dy = step(1);
  y += 40 * u;
  line(ctx, (kind === "open" ? text.opening : text.groom + "  ·  " + text.bride).toUpperCase(), cx, y + dy, maxW, (landscape ? 36 : 30) * u, (s) =>
    font(ctx, 500, s, theme.body, 10 * u),
  );
  y += 40 * u;

  if (kind === "open") {
    dy = step(2);
    ctx.fillStyle = ink;
    const setT = (s: number) => font(ctx, theme.titleWeight ?? 400, s, theme.title);
    if (oneLine) {
      y += titleSize;
      line(ctx, names, cx, y + dy, maxW, titleSize, setT);
      y += titleSize * 0.2;
    } else {
      y += titleSize;
      line(ctx, text.groom, cx, y + dy, maxW, titleSize, setT);
      ctx.fillStyle = accent;
      line(ctx, "&", cx, y + titleSize * 0.95 + dy, maxW, titleSize * 0.8, (s) => font(ctx, 400, s, theme.script));
      ctx.fillStyle = ink;
      y += titleSize * 1.95;
      line(ctx, text.bride, cx, y + dy, maxW, titleSize, setT);
      y += titleSize * 0.15;
    }
  } else {
    dy = step(2);
    ctx.fillStyle = accent;
    y += 170 * u;
    line(ctx, text.closingWord, cx, y + dy, maxW, 190 * u, (s) => font(ctx, 400, s, theme.script));
    y += 20 * u;
  }

  // divider: the card's own art, else a thin line in the accent colour
  dy = step(3);
  y += 50 * u;
  if (art.divider) {
    // a thin line of art stays thin; a taller piece (lotus leaves) is kept to a modest height
    let dw = Math.min(520 * u, W * 0.6);
    let dh = (dw * art.divider.naturalHeight) / art.divider.naturalWidth;
    if (dh > 110 * u) {
      dh = 110 * u;
      dw = (dh * art.divider.naturalWidth) / art.divider.naturalHeight;
    }
    ctx.drawImage(art.divider, cx - dw / 2, y - Math.min(dh, 30 * u) / 2 + dy, dw, dh);
    y += Math.max(0, dh - 30 * u);
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 60 * u, y + dy, 120 * u, Math.max(1, 2 * u));
  }
  y += 70 * u;
  dy = step(4);
  ctx.fillStyle = kind === "open" ? ink : muted;
  if (kind === "open") line(ctx, text.date, cx, y + dy, maxW, (landscape ? 46 : 40) * u, (s) => font(ctx, 400, s, theme.body, 12 * u));
  else line(ctx, text.closing, cx, y + dy, maxW, (landscape ? 40 : 36) * u, (s) => font(ctx, 400, s, theme.body, 2 * u));
  ctx.restore();
  ctx.globalAlpha = 1;
};

// ---------- photos ----------

const archPath = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
};

const roundPath = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** one photo in its frame inside the box (x, y, w, h); t: 0..1 through the slide, for the slow zoom and pan */
const drawFramed = (ctx: CanvasRenderingContext2D, sc: Scene, p: Pic, box: [number, number, number, number], t: number, seed: number, tilt = 0) => {
  const { theme, art } = sc;
  const u = Math.min(sc.opt.width, sc.opt.height) / 1080;
  const [bx, by, bw, bh] = box;
  // the photo keeps its own shape inside the box
  const ar = p.naturalWidth / p.naturalHeight;
  const frame: Frame = theme.frame;
  let fw = bw;
  let fh = bw / ar;
  if (frame === "arch") {
    // arches are upright whatever the photo
    fh = bh;
    fw = Math.min(bw, fh * 0.74);
  } else if (fh > bh) {
    fh = bh;
    fw = bh * ar;
  }
  const fx = bx + (bw - fw) / 2;
  const fy = by + (bh - fh) / 2;
  // slow zoom in or out, a little pan, alternating from photo to photo
  const zin = seed % 2 === 0;
  const z = zin ? 1 + 0.08 * t : 1.08 - 0.08 * t;
  const px = (seed % 3 === 0 ? -1 : 1) * (t - 0.5) * 0.6;

  ctx.save();
  if (frame === "print") {
    const pad = Math.max(10 * u, fw * 0.045);
    const foot = pad * 3.2;
    const cx = fx + fw / 2;
    const cy = fy + fh / 2;
    const iw = fw - pad * 2;
    const ih = fh - pad - foot;
    ctx.translate(cx, cy);
    ctx.rotate(((tilt || (seed % 2 ? 2.5 : -2.5)) * Math.PI) / 180);
    ctx.shadowColor = "rgba(60,40,25,.28)";
    ctx.shadowBlur = 30 * u;
    ctx.shadowOffsetY = 14 * u;
    ctx.fillStyle = "#fdfbf6";
    ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    ctx.shadowColor = "transparent";
    ctx.save();
    ctx.beginPath();
    ctx.rect(-fw / 2 + pad, -fh / 2 + pad, iw, ih);
    ctx.clip();
    cover(ctx, p, -fw / 2 + pad, -fh / 2 + pad, iw, ih, z, px, 0);
    ctx.restore();
    if (art.pin) {
      const pw = Math.min(110 * u, fw * 0.26);
      const ph = (pw * art.pin.naturalHeight) / art.pin.naturalWidth;
      ctx.drawImage(art.pin, fw / 2 - pw * 0.7, -fh / 2 - ph * 0.35, pw, ph);
    }
    ctx.restore();
    return;
  }

  if (frame === "arch") archPath(ctx, fx, fy, fw, fh);
  else roundPath(ctx, fx, fy, fw, fh, 26 * u);
  // a soft shadow round the frame, as a photo set into the paper
  ctx.shadowColor = "rgba(60,40,25,.22)";
  ctx.shadowBlur = 36 * u;
  ctx.shadowOffsetY = 12 * u;
  ctx.fillStyle = theme.bg;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  cover(ctx, p, fx, fy, fw, fh, z, px, 0);
  if (frame === "arch") {
    // the cut's edge: a shadow just inside the arch
    const g = ctx.createLinearGradient(0, fy, 0, fy + 40 * u);
    g.addColorStop(0, "rgba(40,24,14,.28)");
    g.addColorStop(1, "rgba(40,24,14,0)");
    ctx.fillStyle = g;
    ctx.fillRect(fx, fy, fw, 40 * u);
  } else {
    // a thin line in the accent colour just inside the edge
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1, 2 * u);
    roundPath(ctx, fx + 14 * u, fy + 14 * u, fw - 28 * u, fh - 28 * u, 16 * u);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (frame === "arch" && art.pin && seed % 3 === 0) {
    const pw = 90 * u;
    const ph = (pw * art.pin.naturalHeight) / art.pin.naturalWidth;
    ctx.drawImage(art.pin, fx + fw - pw * 0.55, fy + fh * 0.12, pw, ph);
  }
};

const drawPhotoSlide = (ctx: CanvasRenderingContext2D, sc: Scene, s: Slide, t: number) => {
  const { opt, theme } = sc;
  const W = opt.width;
  const H = opt.height;
  if (theme.frame === "full") {
    const [p] = s.pics;
    const fits = Math.abs(p.naturalWidth / p.naturalHeight - W / H) < 0.25;
    const z = s.seed % 2 === 0 ? 1 + 0.08 * t : 1.08 - 0.08 * t;
    const px = (s.seed % 3 === 0 ? -1 : 1) * (t - 0.5) * 0.6;
    if (fits || s.pics.length > 1) {
      if (s.pics.length > 1) {
        // two upright photos side by side, edge to edge
        cover(ctx, s.pics[0], 0, 0, W / 2, H, z, px, 0);
        cover(ctx, s.pics[1], W / 2, 0, W / 2, H, 2.08 - z, -px, 0);
      } else cover(ctx, p, 0, 0, W, H, z, px, 0);
    } else {
      ctx.drawImage(sc.blurred.get(p)!, 0, 0);
      const ar = p.naturalWidth / p.naturalHeight;
      let w = W;
      let h = W / ar;
      if (h > H) {
        h = H;
        w = H * ar;
      }
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.45)";
      ctx.shadowBlur = 40;
      ctx.fillRect((W - w) / 2, (H - h) / 2, w, h);
      ctx.restore();
      cover(ctx, p, (W - w) / 2, (H - h) / 2, w, h, z, px, 0);
    }
    // a gentle vignette
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.35)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  ctx.drawImage(sc.bg, 0, 0);
  const m = Math.min(W, H) * 0.07;
  if (s.pics.length === 2) {
    const gap = m * 0.6;
    const bw = (W - 2 * m - gap) / 2;
    drawFramed(ctx, sc, s.pics[0], [m, m, bw, H - 2 * m], t, s.seed, -3);
    drawFramed(ctx, sc, s.pics[1], [m + bw + gap, m, bw, H - 2 * m], t, s.seed + 1, 2.5);
  } else {
    const vm = theme.frame === "print" ? m * 1.4 : m;
    drawFramed(ctx, sc, s.pics[0], [m, vm, W - 2 * m, H - 2 * vm], t, s.seed);
  }
};

const drawSlide = (ctx: CanvasRenderingContext2D, sc: Scene, s: Slide, time: number) => {
  const local = time - s.start;
  if (s.kind === "photo") drawPhotoSlide(ctx, sc, s, Math.max(0, Math.min(1, local / s.dur)));
  else drawCard(ctx, sc, s.kind, local);
};

/** draws the frame at `time` seconds */
export const drawFrame = (ctx: CanvasRenderingContext2D, sc: Scene, time: number) => {
  const { slides } = sc;
  let i = slides.length - 1;
  while (i > 0 && time < slides[i].start) i--;
  const cur = slides[i];
  const next = slides[i + 1];
  ctx.globalAlpha = 1;
  drawSlide(ctx, sc, cur, time);
  if (next && time > next.start) {
    // the next slide dissolves in over this one
    ctx.save();
    const k = ease((time - next.start) / FADE);
    const layer = scratch(sc);
    const lctx = layer.getContext("2d")!;
    lctx.clearRect(0, 0, layer.width, layer.height);
    drawSlide(lctx, sc, next, time);
    ctx.globalAlpha = k;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
  // the very start comes up from the card's colour, the very end goes down to it
  const edge = Math.min(time / 0.6, (sc.duration - time) / 1.2);
  if (edge < 1) {
    ctx.globalAlpha = 1 - Math.max(0, edge);
    ctx.fillStyle = sc.theme.frame === "full" ? "#000" : sc.theme.bg;
    ctx.fillRect(0, 0, sc.opt.width, sc.opt.height);
    ctx.globalAlpha = 1;
  }
};

const scratches = new WeakMap<Scene, HTMLCanvasElement>();
const scratch = (sc: Scene) => {
  let c = scratches.get(sc);
  if (!c) {
    c = canvas(sc.opt.width, sc.opt.height);
    scratches.set(sc, c);
  }
  return c;
};
