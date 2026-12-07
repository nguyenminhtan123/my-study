// Two photos on one lenticular card, like the flip pictures ("thẻ hình nháy") of a childhood: tilt the phone left
// and the first photo shows, right and the second; in between, the second shows through the first in thin ridges,
// sweeping across from the side the card turns to, with a soft sheen running over the plastic.
//
// Input, in order: the phone's tilt (iPhone asks on the "Mở thiệp" tap, see askTilt / useTiltMode in spatial.tsx);
// a finger dragged across the card; and when nothing moves it for a while, the card rocks slowly by itself so the
// guest sees what it does. With "reduce motion" on, the first photo stays still (a finger still turns it).
//
// Speed (it runs on phones): both photos are scaled to the card's size once, into canvases a little wider than it
// (room to slide); each frame only copies pixels, the second photo once through one clip of all its ridges, and
// nothing is drawn while the card is still. The first photo shows as a plain <img> until the card is ready.
// Tests pin the card with window.__lenticularP = 0..1 (frame-by-frame recording).
//
// Design trial: my-wed/design/t34/lenticular.html.

import { CSSProperties, PointerEvent, ReactNode, useEffect, useRef, useState } from "react";

import { useTiltMode } from "@/templates/_kit/spatial";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const RIDGE = 7; // css px
const SLIDE = 10; // css px each photo slides across the turn
const IDLE = 2500; // ms without input before the card rocks by itself

const load = async (src: string) => {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
};

export function LenticularPhoto({
  a,
  b,
  degrees = 12,
  className = "",
  style,
  children,
}: {
  /** shows with the phone tilted left (and first, before any tilt) */
  a: string;
  /** shows with the phone tilted right */
  b: string;
  /** degrees of tilt from one photo to the other */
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
  // shared between the input handlers and the drawing loop
  const st = useRef({ target: 0, lastInput: -1e9, visible: true });

  // the phone's tilt: the way the guest holds it at the first reading is the middle of the turn
  useEffect(() => {
    if (mode !== "tilt") return undefined;
    let rest: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      if (rest == null) rest = e.gamma;
      st.current.target = clamp01((e.gamma - rest) / degrees + 0.5);
      st.current.lastInput = performance.now();
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [mode, degrees]);

  // the drawing loop, once both photos are decoded
  useEffect(() => {
    const canvas = cv.current;
    const host = box.current;
    if (!canvas || !host) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let gone = false;
    let p = 0;
    let drawnP = -1;
    let W = 0;
    let H = 0;
    let ridge = 0;
    let sa: HTMLCanvasElement;
    let sb: HTMLCanvasElement;
    let ridges: CanvasPattern | null = null;
    let pa: HTMLImageElement;
    let pb: HTMLImageElement;

    const prep = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(canvas.clientWidth * dpr);
      H = Math.round(canvas.clientHeight * dpr);
      canvas.width = W;
      canvas.height = H;
      ridge = RIDGE * dpr;
      const scaled = (img: HTMLImageElement) => {
        const c = document.createElement("canvas");
        c.width = W + 2 * SLIDE * dpr;
        c.height = H;
        const s = Math.max(c.width / img.width, H / img.height) * 1.04;
        const w = img.width * s;
        const h = img.height * s;
        c.getContext("2d")!.drawImage(img, (c.width - w) / 2, (H - h) / 2, w, h);
        return c;
      };
      sa = scaled(pa);
      sb = scaled(pb);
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
      // nothing has turned the card for a while: it rocks slowly from one photo to the other
      if (!still && t - s.lastInput > IDLE) s.target = smooth(0.5 + 0.5 * Math.sin(t / 1100));
      p += (s.target - p) * 0.12;
      const pinned = (window as any).__lenticularP;
      if (typeof pinned === "number") p = pinned;
      if (Math.abs(p - drawnP) < 0.0015) return;
      drawnP = p;

      // each photo slides a few px with the turn, as a lens card does
      const m = (sa.width - W) / 2;
      const dx = -m + (0.5 - p) * 2 * m;
      ctx.drawImage(sa, dx, 0);
      // the second photo through its ridges: its share of each rises with p, a little ahead on the side turned to
      ctx.save();
      ctx.beginPath();
      let any = false;
      for (let x = 0; x < W; x += ridge) {
        const f = smooth(clamp01((p - 0.5 + (x / W - 0.5) * 0.35) * 2.6 + 0.5));
        if (f <= 0) continue;
        ctx.rect(x, 0, f >= 1 ? ridge + 1 : ridge * f, H);
        any = true;
      }
      if (any) {
        ctx.clip();
        ctx.drawImage(sb, dx, 0);
      }
      ctx.restore();
      // the plastic ridges catch the light most while the picture is changing, and a sheen runs across
      const mid = 1 - Math.abs(p - 0.5) * 2;
      ctx.save();
      if (ridges) {
        ctx.globalAlpha = 0.1 + 0.22 * mid;
        ctx.fillStyle = ridges;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      const sx = (p * 1.6 - 0.3) * W;
      const sh = ctx.createLinearGradient(sx - W * 0.35, 0, sx + W * 0.35, H * 0.4);
      sh.addColorStop(0, "rgba(255,255,255,0)");
      sh.addColorStop(0.5, `rgba(255,250,240,${(0.1 + 0.16 * mid).toFixed(3)})`);
      sh.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    };

    Promise.all([load(a), load(b)])
      .then(([ia, ib]) => {
        if (gone) return;
        pa = ia;
        pb = ib;
        setReady(true);
        raf = requestAnimationFrame(draw);
      })
      .catch(() => {}); // a photo that will not load: the first one stays as a plain picture

    // draw only while the card is on screen
    const io = new IntersectionObserver(([e]) => {
      st.current.visible = e.isIntersecting;
    });
    io.observe(host);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [a, b]);

  // a finger dragged across the card turns it too
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !e.buttons) return;
    const r = box.current!.getBoundingClientRect();
    st.current.target = clamp01(((e.clientX - r.left) / r.width) * 1.4 - 0.2);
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
      <img src={a} alt="" draggable={false} style={{ ...fill, objectFit: "cover", userSelect: "none", pointerEvents: "none" }} />
      <canvas ref={cv} style={{ ...fill, opacity: ready ? 1 : 0, transition: "opacity .25s" }} />
      {children}
    </div>
  );
}
