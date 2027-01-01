// Photos on one lenticular card, like the flip pictures ("thẻ hình nháy") of a childhood. The card holds two or more
// photos side by side in "angle": tilting the phone turns it from one to the next; in between, the next shows
// through in thin ridges, sweeping across from the side the card turns to, with a soft sheen over the plastic.
// The way the guest first holds the phone shows `start` (Mẫu 22: three photos, the cover in the middle, one more on
// each side).
//
// Input, in order: the phone's tilt (iPhone asks on the "Mở thiệp" tap, see askTilt / useTiltMode in spatial.tsx);
// a finger dragged across the card; and when nothing moves it for a while, the card rocks slowly through all its
// photos so the guest sees what it does. With "reduce motion" on it stays still (a finger still turns it).
//
// Speed (it runs on phones): the photos are scaled to the card's size once, into canvases a little wider than it
// (room to slide); each frame only copies pixels, the next photo once through one clip of all its ridges, and
// nothing is drawn while the card is still. The start photo shows as a plain <img> until the card is ready.
// Tests pin the card with window.__lenticularP = 0 .. photos-1 (frame-by-frame recording); the card tells how far it
// is turned in window.__lenticularTurn (-1..1, null off screen), which the TikTok video uses to tilt the phone.
//
// Design trial: my-wed/design/t34/lenticular.html.

import { CSSProperties, PointerEvent, ReactNode, useEffect, useRef, useState } from "react";

import { useTiltMode } from "@/templates/_kit/spatial";

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const RIDGE = 7; // css px
const SLIDE = 10; // css px each photo slides across the whole turn
const IDLE = 2500; // ms without input before the card rocks by itself

const load = async (src: string) => {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
};

export function LenticularPhoto({
  photos,
  start = 0,
  degrees = 8,
  className = "",
  style,
  children,
}: {
  /** left to right: tilting the phone right turns the card towards the last one */
  photos: string[];
  /** the photo shown first and while the phone is held as at the start */
  start?: number;
  /** degrees of tilt from one photo to the next */
  degrees?: number;
  className?: string;
  style?: CSSProperties;
  /** drawn over the card */
  children?: ReactNode;
}) {
  const mode = useTiltMode();
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const last = photos.length - 1;
  // shared between the input handlers and the drawing loop
  const st = useRef({ target: start, lastInput: -1e9, visible: true });
  const key = photos.join("|");

  // the phone's tilt: the way the guest holds it at the first reading shows the start photo
  useEffect(() => {
    if (mode !== "tilt") return undefined;
    let rest: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      if (rest == null) rest = e.gamma;
      st.current.target = clamp(start + (e.gamma - rest) / degrees, 0, last);
      st.current.lastInput = performance.now();
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [mode, degrees, start, last]);

  // the drawing loop, once every photo is decoded
  useEffect(() => {
    const canvas = cv.current;
    const host = box.current;
    if (!canvas || !host || last < 1) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let gone = false;
    let p = start;
    let drawnP = -1;
    let W = 0;
    let H = 0;
    let ridge = 0;
    let pics: HTMLImageElement[] = [];
    let scaled: HTMLCanvasElement[] = [];
    let ridges: CanvasPattern | null = null;

    const prep = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(canvas.clientWidth * dpr);
      H = Math.round(canvas.clientHeight * dpr);
      canvas.width = W;
      canvas.height = H;
      ridge = RIDGE * dpr;
      scaled = pics.map((img) => {
        const c = document.createElement("canvas");
        c.width = W + 2 * SLIDE * dpr;
        c.height = H;
        const s = Math.max(c.width / img.width, H / img.height) * 1.04;
        const w = img.width * s;
        const h = img.height * s;
        c.getContext("2d")!.drawImage(img, (c.width - w) / 2, (H - h) / 2, w, h);
        return c;
      });
      const rc = document.createElement("canvas");
      rc.width = Math.ceil(ridge);
      rc.height = 2;
      const rg = rc.getContext("2d")!;
      const g = rg.createLinearGradient(0, 0, ridge, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.15, "rgba(255,255,255,1)");
      g.addColorStop(0.3, "rgba(255,255,255,0)");
      g.addColorStop(0.85, "rgba(40,25,15,.45)");
      g.addColorStop(1, "rgba(40,25,15,0)");
      rg.fillStyle = g;
      rg.fillRect(0, 0, ridge, 2);
      ridges = ctx.createPattern(rc, "repeat");
      drawnP = -1;
    };

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (!st.current.visible || !canvas.clientWidth) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!W || Math.round(canvas.clientWidth * dpr) !== W) prep();
      const s = st.current;
      // nothing has turned the card for a while: it rocks slowly through all its photos (p eases there, no jump)
      if (!still && t - s.lastInput > IDLE) s.target = last / 2 + (last / 2) * Math.sin(t / 1300);
      p += (s.target - p) * 0.12;
      const pinned = (window as any).__lenticularP;
      if (typeof pinned === "number") p = clamp(pinned, 0, last);
      // how far the card is turned, -1 (left) .. 1 (right): the TikTok recorder tilts the drawn phone to match
      (window as any).__lenticularTurn = (2 * p) / last - 1;
      if (Math.abs(p - drawnP) < 0.0015) return;
      drawnP = p;

      // between photo k and the next one, q of the way
      const k = Math.min(Math.floor(p), last - 1);
      const q = p - k;
      // the photos slide a few px with the turn, as a lens card does
      const m = (scaled[0].width - W) / 2;
      const dx = -m + (1 - (2 * p) / last) * m;
      ctx.drawImage(scaled[k], dx, 0);
      // the next photo through its ridges: its share of each rises with q, a little ahead on the side turned to
      ctx.save();
      ctx.beginPath();
      let any = false;
      for (let x = 0; x < W; x += ridge) {
        const f = smooth(clamp((q - 0.5 + (x / W - 0.5) * 0.35) * 2.6 + 0.5, 0, 1));
        if (f <= 0) continue;
        ctx.rect(x, 0, f >= 1 ? ridge + 1 : ridge * f, H);
        any = true;
      }
      if (any) {
        ctx.clip();
        ctx.drawImage(scaled[k + 1], dx, 0);
      }
      ctx.restore();
      // the plastic ridges catch the light most while the picture is changing, and a sheen runs across
      const mid = 1 - Math.abs(q - 0.5) * 2;
      ctx.save();
      if (ridges) {
        ctx.globalAlpha = 0.1 + 0.22 * mid;
        ctx.fillStyle = ridges;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      const sx = ((p / last) * 1.6 - 0.3) * W;
      const sh = ctx.createLinearGradient(sx - W * 0.35, 0, sx + W * 0.35, H * 0.4);
      sh.addColorStop(0, "rgba(255,255,255,0)");
      sh.addColorStop(0.5, `rgba(255,250,240,${(0.1 + 0.16 * mid).toFixed(3)})`);
      sh.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    };

    Promise.all(photos.map(load))
      .then((ims) => {
        if (gone) return;
        pics = ims;
        setReady(true);
        raf = requestAnimationFrame(draw);
      })
      .catch(() => {}); // a photo that will not load: the start one stays as a plain picture

    // draw only while the card is on screen
    const io = new IntersectionObserver(([e]) => {
      st.current.visible = e.isIntersecting;
      if (!e.isIntersecting) (window as any).__lenticularTurn = null;
    });
    io.observe(host);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [key, start, last]);

  // a finger dragged across the card turns it too
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !e.buttons) return;
    const r = box.current!.getBoundingClientRect();
    st.current.target = clamp((((e.clientX - r.left) / r.width) * 1.4 - 0.2) * last, 0, last);
    st.current.lastInput = performance.now();
  };

  const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };
  return (
    // k-spatial: the waiting screen's "Mở thiệp" tap asks iPhone for the tilt when the page holds one
    <div
      ref={box}
      className={`k-spatial k-lenticular ${className}`}
      style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", ...style }}
      onPointerMove={onMove}
      onPointerDown={onMove}
    >
      <img src={photos[start]} alt="" draggable={false} style={{ ...fill, objectFit: "cover", userSelect: "none", pointerEvents: "none" }} />
      <canvas ref={cv} style={{ ...fill, opacity: ready ? 1 : 0, transition: "opacity .25s" }} />
      {children}
    </div>
  );
}
