// Draws the first page of the slideshow from its design in covers.ts: backdrop, the photo in the card's own frame, the
// card's art around it, and the names in the card's lettering. (Uses render.ts, which calls it: only while drawing.)
import type { Cover, Piece } from "./covers";
import { Box, Ctx, Page, Photo, Slide, Words, canvas, clamp, fit, loadImage, nameWords, photo, say, settle, small } from "./render";

export type CoverArt = Map<string, HTMLImageElement>;

/** the pictures the design needs; one that fails to load is left out */
export const loadCover = async (c: Cover): Promise<CoverArt> => {
  const all = [c.back, c.photo.art, c.falling?.src, ...(c.art ?? []).map((a) => a.src)].filter((s): s is string => !!s);
  const map: CoverArt = new Map();
  await Promise.all([...new Set(all)].map(async (s) => void (await loadImage(s).then((im) => map.set(s, im), () => undefined))));
  return map;
};

const GOLD = ["#fff0bf", "#dcae55", "#f6dd9c", "#c08f3c"];
const gold = (ctx: Ctx, [x, y, w, h]: Box) => {
  const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  GOLD.forEach((c, i) => g.addColorStop(i / (GOLD.length - 1), c));
  return g;
};
const ink = (ctx: Ctx, colour: string, box: Box) => (colour === "gold" ? gold(ctx, box) : colour);

// ---------- the page ----------

/** The picture behind, at the size of the page; for a `block` of colour, washed alike from side to side. */
export const backdrop = (c: Cover, art: CoverArt, w: number, h: number, u: number, block: boolean) => {
  const out = canvas(w, h);
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = c.colour ?? "#f7efe2";
  ctx.fillRect(0, 0, w, h);
  const im = c.back && art.get(c.back);
  if (im && c.tile) {
    const pat = ctx.createPattern(im, "repeat")!;
    pat.setTransform(new DOMMatrix().scale((820 * u) / im.naturalWidth));
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  } else if (im) {
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
  }
  if (block && c.blocks) {
    ctx.fillStyle = c.blocks;
    ctx.fillRect(0, 0, w, h);
  } else if (c.veil) {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    c.veil.forEach((v, i) => g.addColorStop(i / 2, v));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  return out;
};

// ---------- the photo ----------

const round = (x: number, y: number, w: number, h: number, r: number) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
/** the outline of a frame of w by h round the middle, made larger by `by` */
const outline = (shape: string, w: number, h: number, u: number, by = 0) => {
  const [W, H] = [w + 2 * by, h + 2 * by];
  const [x, y] = [-W / 2, -H / 2];
  const p = new Path2D();
  if (shape === "circle") p.arc(0, 0, W / 2, 0, 7);
  else if (shape === "glass") p.roundRect(x, y, W, H, 46 * u + by);
  else if (shape === "heart") {
    const s = W / 2;
    p.moveTo(0, s * 0.86);
    p.bezierCurveTo(-s * 0.62, s * 0.42, -s * 1.12, s * 0.02, -s * 0.98, -s * 0.44);
    p.bezierCurveTo(-s * 0.84, -s * 0.9, -s * 0.2, -s * 0.9, 0, -s * 0.42);
    p.bezierCurveTo(s * 0.2, -s * 0.9, s * 0.84, -s * 0.9, s * 0.98, -s * 0.44);
    p.bezierCurveTo(s * 1.12, s * 0.02, s * 0.62, s * 0.42, 0, s * 0.86);
  } else if (shape === "arch" || shape === "scallop" || shape === "doors") {
    const r = W / 2;
    p.moveTo(-r, H / 2);
    p.lineTo(-r, y + r);
    p.arc(0, y + r, r, Math.PI, 0);
    p.lineTo(r, H / 2);
    if (shape === "scallop") {
      const n = 8;
      const d = W / n;
      for (let i = 0; i < n; i++) p.arc(r - d * (i + 0.5), H / 2, d / 2, 0, Math.PI);
    }
  } else if (shape === "notch") {
    // corners cut inwards, as on old wooden panels
    const r = 64 * u;
    p.arc(x, y, r, Math.PI / 2, 0, true);
    p.arc(-x, y, r, Math.PI, Math.PI / 2, true);
    p.arc(-x, -y, r, -Math.PI / 2, Math.PI, true);
    p.arc(x, -y, r, 0, -Math.PI / 2, true);
  } else p.rect(x, y, W, H);
  p.closePath();
  return p;
};
/** a postage stamp: small bites all round */
const stamp = (w: number, h: number, u: number) => {
  const p = new Path2D();
  const nx = Math.round(w / (34 * u));
  const ny = Math.round(h / (34 * u));
  const [dx, dy] = [w / nx, h / ny];
  const r = 9 * u;
  p.moveTo(-w / 2, -h / 2);
  for (let i = 0; i < nx; i++) p.arc(-w / 2 + dx * (i + 0.5), -h / 2, r, Math.PI, 0, true);
  p.lineTo(w / 2, -h / 2);
  for (let i = 0; i < ny; i++) p.arc(w / 2, -h / 2 + dy * (i + 0.5), r, -Math.PI / 2, Math.PI / 2, true);
  p.lineTo(w / 2, h / 2);
  for (let i = 0; i < nx; i++) p.arc(w / 2 - dx * (i + 0.5), h / 2, r, 0, Math.PI, true);
  p.lineTo(-w / 2, h / 2);
  for (let i = 0; i < ny; i++) p.arc(-w / 2, h / 2 - dy * (i + 0.5), r, Math.PI / 2, -Math.PI / 2, true);
  p.closePath();
  return p;
};

let spare: HTMLCanvasElement | undefined;
/** the photo cut out softly: `mask` paints what stays, in a box from 0,0 to w,h */
const masked = (pg: Page, p: Photo, x: number, y: number, w: number, h: number, mask: (c: Ctx) => void) => {
  const [cw, ch] = [Math.ceil(w), Math.ceil(h)];
  if (!spare || spare.width !== cw || spare.height !== ch) spare = canvas(cw, ch);
  const c = spare.getContext("2d")!;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, cw, ch);
  photo({ ...pg, ctx: c, t: pg.t + 9 }, p, [0, 0, w, h], "right", 0, 1);
  c.globalCompositeOperation = "destination-in";
  mask(c);
  // it lies in the page without a frame, so it takes on a little of the page's warmth
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = "rgba(255,150,80,.13)";
  c.fillRect(0, 0, cw, ch);
  pg.ctx.drawImage(spare, x, y);
};

const PAPER = "#fffaf1";

const framed = (pg: Page, p: Photo | undefined, c: Cover, art: CoverArt, [cx, cy, w, h]: Box) => {
  if (!p?.img) return;
  const { ctx, u, t, dur, W, H } = pg;
  const { shape, line, turn = 0 } = c.photo;
  const k = settle((t - 0.15) / 1.7);
  if (k <= 0) return;
  const mask = c.photo.art && art.get(c.photo.art);
  const pic = { ...pg, t: Math.max(t, 0.01) + 9 };
  const life = (clamp(t / dur, 0, 1) - 0.5) * 2;
  const shadow = (a: number) => {
    ctx.shadowColor = `rgba(70,22,10,${a})`;
    ctx.shadowBlur = 60 * u;
    ctx.shadowOffsetY = 24 * u;
  };
  const plain = () => (ctx.shadowColor = "transparent");
  ctx.save();
  ctx.globalAlpha = Math.min(1, k * 1.5);

  if (shape === "full") {
    if (W > H && p.ar < 1.2) {
      // an upright portrait on a wide screen: whole, its sides melting into the page
      // the wall behind them, softly, over the whole page
      const wall = canvas(16, 9);
      wall.getContext("2d")!.drawImage(p.img, 0, 0, p.img.width, p.img.height * 0.3, 0, 0, 16, 9);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(wall, 1, 1, 14, 7, 0, 0, W, H);
      ctx.fillStyle = "rgba(255,196,152,.42)";
      ctx.fillRect(0, 0, W, H);
      const pw = H * Math.max(0.86, Math.min(p.ar, 1)) * 1.12;
      masked(pic, p, (W - pw) / 2, 0, pw, H, (m) => {
        const g = m.createLinearGradient(0, 0, pw, 0);
        [[0, 0], [0.1, 0.2], [0.24, 1], [0.76, 1], [0.9, 0.2], [1, 0]].forEach(([q, v]) => g.addColorStop(q, `rgba(0,0,0,${v})`));
        m.fillStyle = g;
        m.fillRect(0, 0, pw, H);
      });
    } else photo(pg, p, [0, 0, W, H], "right", 0, 1);
    const g = ctx.createLinearGradient(0, H * 0.42, 0, H);
    g.addColorStop(0, "rgba(140,66,52,0)");
    g.addColorStop(0.55, "rgba(140,66,52,.62)");
    g.addColorStop(1, "rgba(118,46,36,.86)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  if (shape === "fade") {
    const land = W > H;
    const left = cx < W / 2;
    const box: Box = land ? [left ? 0 : W - w, 0, w, H] : [0, 0, W, H * 0.68];
    masked(pic, p, ...box, (m) => {
      const [, , bw, bh] = box;
      const g = land ? m.createLinearGradient(left ? w : 0, 0, left ? 0 : w, 0) : m.createLinearGradient(0, bh, 0, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      [[0.1, 0.05], [0.2, 0.2], [0.32, 0.5], [0.44, 0.8], [0.58, 1]].forEach(([q, v]) => g.addColorStop(land ? q : q * 0.7, `rgba(0,0,0,${v})`));
      m.fillStyle = g;
      m.fillRect(0, 0, bw, bh);
    });
    ctx.restore();
    return;
  }

  ctx.translate(cx, cy + (1 - k) * 50 * u);
  ctx.rotate(((turn + life * (turn ? 0.4 : 0)) * Math.PI) / 180);
  const into = (path: Path2D, box: Box) => {
    ctx.save();
    ctx.clip(path);
    photo(pic, p, box, "right", 0, 1);
    ctx.restore();
  };
  const box: Box = [-w / 2, -h / 2, w, h];
  const stroke = (by: number, width: number, colour: string) => {
    ctx.lineWidth = width * u;
    ctx.strokeStyle = ink(ctx, colour, box);
    ctx.stroke(outline(shape, w, h, u, by * u));
  };

  if (shape === "wash" && mask) {
    masked(pic, p, -w / 2, -h / 2, w, h, (m) => m.drawImage(mask, 0, 0, w, h));
  } else if (shape === "print") {
    const [e, foot] = [26 * u, 92 * u];
    shadow(0.34);
    ctx.fillStyle = PAPER;
    ctx.fillRect(...box);
    plain();
    into(outline("rect", w, h, u), [-w / 2 + e, -h / 2 + e, w - 2 * e, h - e - foot]);
  } else if (shape === "stamp") {
    shadow(0.34);
    ctx.fillStyle = PAPER;
    ctx.fill(stamp(w, h, u));
    plain();
    const e = 34 * u;
    into(outline("rect", w, h, u), [-w / 2 + e, -h / 2 + e, w - 2 * e, h - 2 * e]);
  } else if (shape === "glass") {
    const edge = 34 * u;
    const pane = outline(shape, w, h, u, edge);
    shadow(0.4);
    ctx.fillStyle = "rgba(255,255,255,.2)";
    ctx.fill(pane);
    plain();
    into(outline(shape, w, h, u), box);
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    ["rgba(255,255,255,.95)", "rgba(255,255,255,.3)", "rgba(255,255,255,.45)", "rgba(255,255,255,.95)"].forEach((v, i) => g.addColorStop(i / 3, v));
    ctx.strokeStyle = g;
    ctx.lineWidth = 3 * u;
    ctx.stroke(pane);
    ctx.lineWidth = 2 * u;
    ctx.stroke(outline(shape, w, h, u, 2 * u));
    // light on the pane
    ctx.save();
    ctx.clip(pane);
    const s = ctx.createLinearGradient(-w / 2, -h / 2, w * 0.1, h * 0.1);
    s.addColorStop(0, "rgba(255,255,255,.34)");
    s.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = s;
    ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.restore();
  } else if (shape === "doors" && mask) {
    // the leaves swing out towards the guests and stay open on both sides
    const turned = settle((t - 0.6) / 2.8) * 2.15;
    into(outline(shape, w, h, u, -w * 0.03), box);
    const wide = Math.cos(turned) * (w / 2);
    const near = 1 + 0.05 * Math.sin(turned);
    const [iw, ih] = [mask.naturalWidth / 2, mask.naturalHeight];
    shadow(0.3 * Math.min(1, turned));
    for (const q of [1, -1]) {
      ctx.save();
      ctx.scale(q, 1);
      ctx.translate(-w / 2, h / 2);
      ctx.scale(wide / iw, (h * near) / ih);
      ctx.drawImage(mask, 0, 0, iw, ih, 0, -ih, iw, ih);
      ctx.restore();
    }
    plain();
    ctx.lineWidth = 12 * u;
    ctx.strokeStyle = "#fffdf8";
    ctx.stroke(outline(shape, w, h, u));
    ctx.lineWidth = 2.5 * u;
    ctx.strokeStyle = gold(ctx, box);
    ctx.stroke(outline(shape, w, h, u, 9 * u));
  } else if (shape === "envelope") {
    envelope(pg, p, c, mask || undefined, w, h);
  } else {
    if (line) {
      shadow(0.36);
      ctx.fillStyle = line === "gold" ? "#a87a2c" : line;
      ctx.fill(outline(shape, w, h, u, (shape === "circle" ? 13 : 5) * u));
      plain();
      if (line === "gold") {
        ctx.fillStyle = gold(ctx, box);
        ctx.fill(outline(shape, w, h, u, (shape === "circle" ? 13 : 5) * u));
        stroke(shape === "circle" ? 30 : 22, 2.5, "gold");
      } else stroke(shape === "arch" ? 22 : 18, 2.5, line);
    } else if (shape !== "heart") {
      shadow(0.26);
      ctx.fillStyle = PAPER;
      ctx.fill(outline(shape, w, h, u));
      plain();
    }
    const foot = shape === "scallop" ? w / 16 : 0;
    into(outline(shape, w, h, u), shape === "heart" ? [-w * 0.42, -h * 0.38, w * 0.84, h * 0.84] : [-w / 2, -h / 2, w, h + foot]);
  }
  ctx.restore();
};

interface Envelope {
  key: string;
  back: HTMLCanvasElement;
  pocket: HTMLCanvasElement;
}
const envelopes = new WeakMap<Page["sc"], Envelope>();

/** An open envelope with the photo coming out of it, closed by a wax seal. */
const envelope = (pg: Page, p: Photo, c: Cover, grain: HTMLImageElement | undefined, w: number, h: number) => {
  const { ctx, u, t, sc } = pg;
  const { paper = "#eee" } = c.photo;
  const up = settle((t - 0.5) / 2.2);
  const eh = h * 0.72; // the envelope itself, at the foot of the box
  const top = h / 2 - eh + h * 0.2;
  const bottom = top + eh;
  const [l, r] = [-w / 2, w / 2];
  // its paper and the seal stay as they are, so they are drawn once
  const room = 90 * u;
  const [ox, oy] = [w / 2 + room, h / 2 + eh * 0.5 + room];
  const make = (draw: (q: Ctx) => void) => {
    const out = canvas(Math.ceil(w + 2 * room), Math.ceil(oy + bottom + room));
    const q = out.getContext("2d")!;
    q.translate(ox, oy);
    draw(q);
    return out;
  };
  const shape = (q: Ctx, pts: [number, number][], shade: string, blur: number) => {
    const path = new Path2D();
    pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    q.shadowColor = "rgba(70,20,10,.32)";
    q.shadowBlur = blur * u;
    q.fillStyle = paper;
    if (grain) {
      const pat = q.createPattern(grain, "repeat")!;
      pat.setTransform(new DOMMatrix().scale((500 * u) / grain.naturalWidth));
      q.fillStyle = pat;
    }
    q.fill(path);
    q.shadowColor = "transparent";
    q.fillStyle = shade;
    q.fill(path);
  };
  const seal = (q: Ctx) => {
    const s = 58 * u;
    q.translate(0, top + eh * 0.52);
    q.shadowColor = "rgba(60,10,10,.45)";
    q.shadowBlur = 16 * u;
    q.shadowOffsetY = 6 * u;
    const g = q.createRadialGradient(-s * 0.3, -s * 0.4, s * 0.1, 0, 0, s);
    g.addColorStop(0, "#d2434a");
    g.addColorStop(1, "#981d28");
    q.fillStyle = g;
    q.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const d = s * (1 + 0.045 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 3));
      q.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    q.fill();
    q.shadowColor = "transparent";
    q.strokeStyle = "rgba(255,220,200,.35)";
    q.lineWidth = 2 * u;
    q.beginPath();
    q.arc(0, 0, s * 0.74, 0, 7);
    q.stroke();
    q.fillStyle = "#ffe9da";
    q.textAlign = "center";
    q.font = `400 ${s * 0.54}px "Great Vibes"`;
    q.fillText(`${initial(sc.text.groom)}&${initial(sc.text.bride)}`, 0, s * 0.2);
  };
  const key = `${Math.round(w)} ${Math.round(h)}`;
  let e = envelopes.get(sc);
  if (e?.key !== key) {
    e = {
      key,
      back: make((q) => shape(q, [[l, top], [0, top - eh * 0.5], [r, top], [r, bottom], [l, bottom]], "rgba(60,20,10,.16)", 60)),
      pocket: make((q) => {
        shape(q, [[l, top], [0, top + eh * 0.56], [l, bottom]], "rgba(255,255,255,.05)", 14);
        shape(q, [[r, top], [0, top + eh * 0.56], [r, bottom]], "rgba(60,20,10,.05)", 14);
        shape(q, [[l, bottom], [-w * 0.03, top + eh * 0.5], [w * 0.03, top + eh * 0.5], [r, bottom]], "rgba(255,255,255,.10)", 22);
        seal(q);
      }),
    };
    envelopes.set(sc, e);
  }
  ctx.drawImage(e.back, -ox, -oy);
  // the photo
  const ph = h * 1.02;
  const pw = Math.min(w * 0.8, ph * clamp(p.ar, 0.68, 1.1));
  const y = top + eh * 0.55 - ph * (0.3 + 0.7 * up);
  ctx.save();
  ctx.beginPath();
  ctx.rect(l * 2, -h * 3, w * 2, bottom + h * 3 - 4 * u);
  ctx.clip();
  ctx.rotate((-2.5 * up * Math.PI) / 180);
  ctx.shadowColor = "rgba(70,20,10,.35)";
  ctx.shadowBlur = 34 * u;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-pw / 2, y, pw, ph);
  ctx.shadowColor = "transparent";
  photo({ ...pg, t: t + 9 }, p, [-pw / 2 + 18 * u, y + 18 * u, pw - 36 * u, ph - 36 * u], "right", 0, 1);
  ctx.restore();
  ctx.drawImage(e.pocket, -ox, -oy);
};
/** the first letter of the given name, as Vietnamese monograms go */
const initial = (name: string) => (name.trim().split(/\s+/).pop() ?? "").charAt(0).toUpperCase();

// ---------- art ----------

const scaled = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();
/** the picture already made as small as it is drawn: scaling it again for every frame is slow */
const sized = (im: HTMLImageElement, w: number) => {
  const to = Math.round(w);
  if (im.naturalWidth <= to) return im;
  const of = scaled.get(im) ?? new Map<number, HTMLCanvasElement>();
  scaled.set(im, of);
  const have = of.get(to);
  if (have) return have;
  const c = canvas(to, Math.round((to * im.naturalHeight) / im.naturalWidth));
  const x = c.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(im, 0, 0, c.width, c.height);
  of.set(to, c);
  return c;
};
const piece = (pg: Page, a: Piece, art: CoverArt, i: number) => {
  const im = art.get(a.src);
  if (!im) return;
  const { ctx, t, u, W, H } = pg;
  const k = settle((t - 0.35 - i * 0.12) / 1.7);
  if (k <= 0) return;
  const w = a.w * u;
  const h = (w * im.naturalHeight) / im.naturalWidth;
  const wave = Math.sin(t * 0.9 + i * 1.7);
  ctx.save();
  ctx.globalAlpha = k * (a.alpha ?? 1);
  // it comes from the side of the page it belongs to
  ctx.translate(a.x * W + (a.x - 0.5) * (1 - k) * 160 * u, a.y * H + (a.y - 0.5) * (1 - k) * 160 * u + (a.drift ?? 0) * u * wave);
  if (a.swing) {
    ctx.translate(0, -h / 2);
    ctx.rotate((a.swing * wave * Math.PI) / 180);
    ctx.translate(0, h / 2);
  }
  ctx.rotate(((a.turn ?? 0) * Math.PI) / 180);
  if (a.flip) ctx.scale(-1, 1);
  ctx.drawImage(sized(im, w), -w / 2, -h / 2, w, h);
  ctx.restore();
};

const falling = (pg: Page, f: NonNullable<Cover["falling"]>, art: CoverArt) => {
  const { ctx, t, u, W, H } = pg;
  const im = f.src ? art.get(f.src) : undefined;
  const rnd = (i: number, n: number) => {
    const x = Math.sin(i * 91.7 + n * 37.3) * 4371.3;
    return x - Math.floor(x);
  };
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const s = (f.kind === "spark" ? 5 + 9 * rnd(i, 1) : 15 + 17 * rnd(i, 1)) * u;
    if (f.kind === "spark") {
      ctx.globalAlpha = 0.85 * Math.max(0, Math.sin(t * (0.8 + rnd(i, 2)) + i * 2.4)) * settle(t / 2);
      ctx.fillStyle = f.colour!;
      const [x, y] = [rnd(i, 3) * W, rnd(i, 4) * H - t * 5 * u];
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const q = j % 2 ? s * 0.28 : s * 1.7;
        ctx.lineTo(x + Math.cos((j * Math.PI) / 4) * q, y + Math.sin((j * Math.PI) / 4) * q);
      }
      ctx.fill();
      continue;
    }
    const y = ((rnd(i, 4) + t * (0.035 + 0.03 * rnd(i, 5))) % 1.15) * H * 1.05 - H * 0.08;
    const x = rnd(i, 3) * W + Math.sin(t * 0.7 + i) * 40 * u;
    ctx.save();
    ctx.globalAlpha = 0.8 * settle(t / 2);
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.8 + i * 3) * 1.2 + i);
    ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(t * 0.9 + i)));
    if (im) ctx.drawImage(im, -s, -s, s * 2, s * 2);
    else {
      ctx.fillStyle = f.colour!;
      if (f.kind === "heart") ctx.fill(outline("heart", s * 1.5, s * 1.5, u));
      else {
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(-s * 0.2, -s * 0.9, s, -s * 0.1);
        ctx.quadraticCurveTo(s * 0.1, s * 0.8, -s, 0);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();
};

const border = (pg: Page, colour: string) => {
  const { ctx, W, H, u, t } = pg;
  ctx.save();
  ctx.globalAlpha = settle((t - 0.2) / 2);
  ctx.strokeStyle = ink(ctx, colour, [0, 0, W, H]);
  for (const [by, width] of [[30, 3.5], [44, 1.5]]) {
    ctx.lineWidth = width * u;
    ctx.strokeRect(by * u, by * u, W - 2 * by * u, H - 2 * by * u);
  }
  ctx.restore();
};

// ---------- words ----------

/** the double happiness, cut as on the red card (t26), in a box of 100 */
const HY = (() => {
  const p = new Path2D();
  const ring = (x: number, y: number, w: number, h: number, t: number) => {
    p.rect(x, y, w, h);
    p.moveTo(x + t, y + t);
    p.lineTo(x + t, y + h - t);
    p.lineTo(x + w - t, y + h - t);
    p.lineTo(x + w - t, y + t);
    p.closePath();
  };
  const slant = (pts: number[][]) => {
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
  };
  for (const x of [0, 50]) {
    p.rect(x + 8, 3, 34, 6);
    p.rect(x + 21.5, 9, 7, 6);
    ring(x + 10, 25, 30, 18, 6);
    slant([[x + 12, 46], [x + 18.5, 46], [x + 21.5, 53], [x + 15, 53]]);
    slant([[x + 31.5, 46], [x + 38, 46], [x + 35, 53], [x + 28.5, 53]]);
    ring(x + 8, 65, 34, 32, 6);
    p.rect(x + 20, 77, 10, 8);
  }
  p.rect(3, 15, 94, 6);
  p.rect(1, 56, 98, 6);
  return p;
})();

const DAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

interface Place {
  x: number;
  y: number;
  /** as a part of the page */
  w: number;
  align: "left" | "center";
  /** as much height as there is */
  room: number;
}
const halves = (name: string) => {
  const w = name.trim().split(/\s+/);
  const n = Math.floor(w.length / 2);
  return n ? [w.slice(0, n).join(" "), w.slice(n).join(" ")] : [name];
};
const words = (pg: Page, c: Cover, at: Place, k: number): void => {
  const { ctx, sc, u, W, t } = pg;
  const { theme, text } = sc;
  const o = c.words;
  const { set = "three", date = "dots" } = o;
  const max = at.w * W;
  const size = (o.size ?? 150) * u * k;
  const n = nameWords(theme, size, { colour: o.ink, max, align: at.align, gold: o.gold });
  n.weight ??= 500;
  const line = `& ${text.bride}`;
  // full names of four words go on two lines, not in small letters
  const long = set === "three" && Math.min(fit(ctx, text.groom, n), fit(ctx, text.bride, n)) < n.size * 0.66;
  const [groom, bride] = [text.groom, text.bride].map((name) => (long && fit(ctx, name, n) < n.size * 0.8 ? halves(name) : [name]));
  const more = (groom.length + bride.length - 2) * 1.02;
  const s = Math.min(...[...groom, ...(set === "three" ? bride : [line])].map((q) => fit(ctx, q, n)), set === "step" ? fit(ctx, line, { ...n, max: max * 0.86 }) : 1e9);
  n.spacing = ((n.spacing ?? 0) * s) / n.size;
  n.size = s;
  // printed capitals fill their line; handwriting needs room for its loops
  const step = s * (set === "three" ? 0.92 : 1.14);
  const amp = s * (set === "three" ? (theme.titleCaps ? 1 : 0.78) : 0);
  const sign = o.sign === "hy" ? 150 * u * k : o.sign === "monogram" ? 190 * u * k : 0;
  const head = 86 * u * k;
  const foot = (date === "columns" ? 190 : date === "ribbon" || date === "pill" ? 130 : date === "big" ? 0 : 100) * u * k;
  const total = (sign ? sign + 34 * u * k : 0) + head + s * 0.75 + step + amp + more * s + foot;
  if (total > at.room * 1.01 && k > 0.5) return words(pg, c, at, k * Math.max(0.5, at.room / total));
  let y = at.y - total / 2;
  const x = at.x;
  const label: Words = { ...small(pg, 32 * k, o.small, max), align: at.align };

  if (sign) {
    const a = settle((t - 0.3) / 1.6);
    const cx = at.align === "center" ? x : x + sign / 2;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(cx, y + sign / 2);
    ctx.scale(0.86 + 0.14 * a, 0.86 + 0.14 * a);
    if (o.sign === "hy") {
      ctx.scale(sign / 100, sign / 100);
      ctx.translate(-50, -50);
      ctx.fillStyle = gold(ctx, [0, 0, 100, 100]);
      ctx.fill(HY, "evenodd");
    } else {
      ctx.strokeStyle = o.small;
      ctx.lineWidth = 2.5 * u;
      for (const r of [0.5, 0.44]) {
        ctx.beginPath();
        ctx.arc(0, 0, sign * r, 0, 7);
        ctx.stroke();
      }
      ctx.fillStyle = o.ink;
      ctx.textAlign = "center";
      ctx.font = `400 ${sign * 0.36}px "${theme.title}"`;
      ctx.fillText(initial(text.groom) + initial(text.bride), 0, sign * 0.13);
    }
    ctx.restore();
    y += sign + 34 * u * k;
  }
  say(pg, text.opening.toUpperCase(), x, y + 34 * u * k, 0.5, label);
  y += head + s * 0.75;
  const shift = set === "step" ? max * 0.07 : 0;
  groom.forEach((q, i) => say(pg, q, x - shift, (y += i && s * 1.02), 0.65 + i * 0.08, n));
  if (set === "three") {
    say(pg, "&", x, y + s * (theme.titleCaps ? 0.88 : 0.8), 0.8, { size: s * 0.66, font: theme.script, colour: o.amp, align: at.align });
    y += step + amp;
    bride.forEach((q, i) => say(pg, q, x, (y += i && s * 1.02), 0.95 + i * 0.08, n));
  } else {
    y += step;
    say(pg, line, x + shift, y, 0.95, n);
  }
  if (!text.date) return;
  const [d, m, yr] = text.date.split(" · ");
  const wait = 1.35;
  const a = settle((t - wait) / 1.3);
  const mid = at.align === "center" ? x : x + max / 2;
  if (date === "big") return;
  if (date === "columns") {
    const cy = y + 150 * u * k;
    const day = DAYS[new Date(+yr, +m - 1, +d).getDay()];
    say(pg, d, mid, cy + 34 * u * k, wait, { size: 128 * u * k, font: "Playfair Display", colour: o.amp, align: "center" });
    ctx.globalAlpha = a;
    ctx.fillStyle = o.small;
    for (const q of [-1, 1]) ctx.fillRect(mid + q * 104 * u * k, cy - 60 * u * k, 2 * u, 110 * u * k * a);
    ctx.globalAlpha = 1;
    say(pg, day.toUpperCase(), mid - 130 * u * k, cy + 6 * u * k, wait + 0.15, { ...label, max: 230 * u * k, align: "right" });
    say(pg, `THÁNG ${+m}`, mid + 130 * u * k, cy - 16 * u * k, wait + 0.15, { ...label, max: 230 * u * k, align: "left" });
    say(pg, yr, mid + 130 * u * k, cy + 36 * u * k, wait + 0.25, { ...label, align: "left" });
    return;
  }
  const row: Words = { ...small(pg, 40 * k, o.small, max), align: at.align };
  if (date === "ribbon" || date === "pill") {
    setSize(ctx, row);
    const w = ctx.measureText(text.date).width + 130 * u * k;
    const h = 76 * u * k;
    const cy = y + 104 * u * k;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(mid, cy);
    ctx.scale(0.4 + 0.6 * a, 1);
    ctx.fillStyle = o.dateFill!;
    if (date === "pill") ctx.fill(round(-w / 2, -h / 2, w, h, h / 2));
    else {
      ctx.beginPath();
      [[-w / 2 - 34 * u, -h / 2], [w / 2 + 34 * u, -h / 2], [w / 2, 0], [w / 2 + 34 * u, h / 2], [-w / 2 - 34 * u, h / 2], [-w / 2, 0]].forEach(([p, q]) => ctx.lineTo(p, q));
      ctx.fill();
    }
    ctx.restore();
    say(pg, text.date, mid, cy + 14 * u * k, wait + 0.2, { ...row, colour: date === "pill" ? o.ink : "#fffaf1", align: "center" });
    return;
  }
  const by = y + 116 * u * k;
  say(pg, text.date, x, by, wait, row);
  if (date === "lines") {
    setSize(ctx, row);
    const half = ctx.measureText(text.date).width / 2 + 34 * u;
    ctx.save();
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = o.small;
    const len = 96 * u * k * a;
    ctx.fillRect(mid - half - len, by - 15 * u * k, len, 2 * u);
    ctx.fillRect(mid + half, by - 15 * u * k, len, 2 * u);
    ctx.restore();
  }
};

/** "Cảm ơn" large in the card's handwriting, the line of thanks and the names */
const thanks = (pg: Page, c: Cover, at: Place, k: number) => {
  const { sc, u, W } = pg;
  const { theme, text } = sc;
  const o = c.words;
  const max = at.w * W;
  const word: Words = { size: 250 * u * k, font: theme.script, colour: o.ink, gold: o.gold, align: "center", max };
  word.size = Math.min(fit(pg.ctx, text.closingWord, word), at.room * 0.62);
  const names = nameWords(theme, 66 * u * k, { colour: o.amp, gold: o.gold, align: "center", max });
  // the letters and the two lines under them, together in the middle
  const y = at.y + word.size * 0.21 - 76 * u * k;
  say(pg, text.closingWord, at.x, y, 0.5, word);
  say(pg, text.closing, at.x, y + word.size * 0.3 + 40 * u * k, 0.85, { ...small(pg, 34 * k, o.small, max), spacing: 0, align: "center" });
  say(pg, `${text.groom} & ${text.bride}`, at.x, y + word.size * 0.3 + 138 * u * k, 1.05, names);
};
const setSize = (ctx: Ctx, o: Words) => {
  fit(ctx, " ", o);
};

/** red doors closed on the page, half of the double happiness on each, that slide apart */
const gate = (pg: Page, back: HTMLCanvasElement) => {
  const { ctx, W, H, u, t } = pg;
  const k = clamp((t - 0.7) / 1.5, 0, 1);
  if (k >= 1) return;
  const go = k * k * (3 - 2 * k) * (W / 2 + 40 * u);
  for (const q of [-1, 1]) {
    const x = q < 0 ? 0 : W / 2;
    ctx.save();
    ctx.translate(q * go, 0);
    ctx.shadowColor = "rgba(50,0,0,.5)";
    ctx.shadowBlur = 40 * u;
    ctx.fillStyle = "#a01721";
    ctx.fillRect(x, 0, W / 2, H);
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.rect(x, 0, W / 2, H);
    ctx.clip();
    ctx.drawImage(back, 0, 0, W, H);
    ctx.strokeStyle = gold(ctx, [x, 0, W / 2, H]);
    for (const [by, width] of [[34, 4], [54, 1.5]]) {
      ctx.lineWidth = width * u;
      ctx.strokeRect(x + by * u, by * u, W / 2 - 2 * by * u, H - 2 * by * u);
    }
    const s = 430 * u;
    ctx.translate(W / 2, H / 2);
    ctx.fillStyle = "#a01721";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.74, 0, 7);
    ctx.fill();
    ctx.lineWidth = 5 * u;
    ctx.stroke();
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.7, 0, 7);
    ctx.stroke();
    ctx.scale(s / 100, s / 100);
    ctx.translate(-50, -50);
    ctx.fillStyle = gold(ctx, [0, 0, 100, 100]);
    ctx.fill(HY, "evenodd");
    ctx.restore();
  }
};

// ---------- all together ----------

export const coverPage = (pg: Page, s: Slide, c: Cover, art: CoverArt, back: HTMLCanvasElement, end = false) => {
  const { ctx, W, H, u, t, dur, sc } = pg;
  const land = W > H;
  const has = !!s.pics[0]?.img && s.pics[0].img.width > 1;
  // a picture behind comes slowly nearer
  const z = c.back && !c.tile ? 1 + 0.05 * clamp(t / dur, 0, 1) : 1;
  ctx.drawImage(back, (-W * (z - 1)) / 2, (-H * (z - 1)) / 2, W * z, H * z);
  if (c.side && land) {
    ctx.fillStyle = c.side.colour;
    const x = W * c.side.from;
    ctx.fillRect(x, 0, (W - x) * settle((t + 0.4) / 1.4), H);
  } else if (c.side) {
    ctx.fillStyle = c.side.colour;
    ctx.fillRect(0, H * 0.62, W, H);
  }
  if (c.border) border(pg, c.border);

  // upright: the photo above, the words below, both in the middle
  const { shape, h, ar } = c.photo;
  const own = ar ?? (shape === "circle" || shape === "heart" ? 1 : clamp(s.pics[0]?.ar ?? 0.8, 0.62, 0.92));
  const across = shape === "arch" ? Math.min(own, 0.7) : own;
  const k = land ? 1 : Math.min(1.5, (W * 0.82) / (h * across * u), (H * 0.52) / (h * u));
  const ph = h * u * k;
  const [px, py] = land ? [c.photo.x * W, c.photo.y * H] : [W / 2, H * 0.34];
  // on an upright screen, art beside the photo goes with it; the rest keeps its distance from the edges of the page
  const edge = (v: number, long: number, side: number) => (v < 0.5 ? (v * long * 0.7 * u) / side : 1 - ((1 - v) * long * 0.7 * u) / side);
  // without a photo, neither what stands around it
  const all = (c.art ?? []).filter((a) => has || Math.abs(a.x - c.photo.x) * 1920 > (h * across) / 2);
  const pieces = land
    ? all
    : all.filter((a) => !a.wide).map((a) => {
        const near = shape !== "fade" && Math.abs(a.x - c.photo.x) * 1920 < (h * across) / 2 + a.w * 0.4;
        return near
          ? { ...a, w: a.w * k, x: (px + (a.x - c.photo.x) * 1920 * u * k) / W, y: (py + (a.y - c.photo.y) * 1080 * u * k) / H }
          : { ...a, w: a.w * 0.7, x: edge(a.x, 1920, W), y: edge(a.y, 1080, H) };
      });
  pieces.forEach((a, i) => !a.over && piece(pg, a, art, i));
  if (has) framed(pg, s.pics[0], c, art, [px, py, ph * across, ph]);
  if (c.card) {
    const a = settle((t - 0.4) / 1.5);
    const b = c.card;
    const [w, hh] = [land ? b.w * u : W * 0.88, b.h * u];
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(land ? b.x * W : W / 2, (land ? b.y : 0.79) * H + (1 - a) * 60 * u);
    ctx.shadowColor = "rgba(90,40,20,.3)";
    ctx.shadowBlur = 60 * u;
    ctx.shadowOffsetY = 20 * u;
    ctx.fillStyle = b.fill;
    ctx.fill(round(-w / 2, -hh / 2, w, hh, 30 * u));
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = b.line;
    ctx.lineWidth = 4 * u;
    ctx.stroke(round(-w / 2 + 16 * u, -hh / 2 + 16 * u, w - 32 * u, hh - 32 * u, 20 * u));
    ctx.restore();
  }
  if (c.falling) falling(pg, c.falling, art);
  pieces.forEach((a, i) => a.over && piece(pg, a, art, i));
  const o = c.words;
  if (c.halo) {
    const [x, y] = land ? [(has ? o.x : 0.5) * W, o.y * H] : [W / 2, H * 0.79];
    const r = (land ? 640 : 560) * u;
    ctx.save();
    ctx.globalAlpha = settle((t - 0.2) / 1.6);
    ctx.translate(x, y);
    ctx.scale(1, 0.72);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, c.halo);
    g.addColorStop(0.45, c.halo);
    g.addColorStop(1, c.halo.replace(/[\d.]+\)$/, "0)"));
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
  const at: Place = land
    ? { x: (has ? o.x : 0.5) * W, y: o.y * H, w: has ? o.w : 0.7, align: o.align ?? "center", room: Math.min(o.y, 1 - o.y) * 2 * H - (c.border ? 190 : 110) * u }
    : { x: W / 2, y: H * 0.79, w: 0.8, align: "center", room: H * 0.33 };
  if (c.card) at.room = Math.min(at.room, c.card.h * u - 90 * u);
  (end ? thanks : words)(pg, c, at, land ? 1 : 0.92);
  // the date set large across the foot of the photo
  if (o.date === "big" && sc.text.date && !end) {
    const [d, m] = sc.text.date.split(" · ");
    say(pg, `${d}.${m}`, has ? px : (W * o.x), py + ph * 0.47, 1, { size: 250 * u * k, font: "Be Vietnam Pro", weight: 700, colour: o.dateFill!, align: "center", spacing: -8 * u * k });
  }
  if (c.gate && !end) gate(pg, back);
};
