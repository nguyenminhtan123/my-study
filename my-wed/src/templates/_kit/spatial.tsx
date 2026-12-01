// A wedding photo with depth, in the spirit of iOS "Spatial Scenes": the photo is split into 2-3 stacked layers
// (background, the couple, optionally a foreground), and tilting the phone slides each layer by its own amount,
// so the couple stays put while the background drifts behind them.
//
// Tilt comes from `deviceorientation` (gamma = left/right, beta = forward/back). iOS needs
// DeviceOrientationEvent.requestPermission() from a tap, so until the guest taps, and on phones that never send the
// event or when permission is refused, the photo falls back to dragging with a finger plus a slow idle sway.
//
//   <SpatialPhoto layers={[
//     { src: bg, depth: 14 },     // background: moves with the tilt
//     { src: couple, depth: 0 },  // the couple, cut out: stays still
//     { src: front, depth: -8 },  // flowers in front: moves the other way
//   ]} />

import { CSSProperties, useEffect, useRef, useState } from "react";

export type SpatialLayer = {
  src: string;
  /** px the layer travels at full tilt: positive follows the tilt, negative goes against it, 0 stays still */
  depth: number;
};

type Mode = "off" | "ask" | "tilt" | "drag";

type DOEStatic = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function SpatialPhoto({
  layers,
  ratio = 3 / 4,
  maxTilt = 15,
  className = "",
  style,
  debug = false,
}: {
  layers: SpatialLayer[];
  /** width / height of the photo */
  ratio?: number;
  /** degrees of tilt that give full travel */
  maxTilt?: number;
  className?: string;
  style?: CSSProperties;
  /** show the mode and the raw tilt in a corner, for testing on a real phone */
  debug?: boolean;
}) {
  const dbg = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const target = useRef({ x: 0, y: 0 }); // where the layers want to be, -1..1
  const touched = useRef(0); // last time a finger or the phone moved, for the idle sway
  const [mode, setMode] = useState<Mode>("off");

  // ---- pick a mode -------------------------------------------------------------------------------------
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setMode("off");
    const DOE = (window as any).DeviceOrientationEvent as DOEStatic | undefined;
    if (!DOE) return setMode("drag");
    if (typeof DOE.requestPermission === "function") return setMode("ask"); // iOS: wait for a tap
    setMode("tilt"); // Android: the event just comes, or not (checked below)
  }, []);

  // iOS: ask on the guest's first tap anywhere on the photo (must run inside the tap)
  const askPermission = async () => {
    const DOE = (window as any).DeviceOrientationEvent as DOEStatic;
    try {
      setMode((await DOE.requestPermission!()) === "granted" ? "tilt" : "drag");
    } catch {
      setMode("drag"); // not called from a tap, or the host app (Zalo) does not allow it
    }
  };

  // ---- tilt ----------------------------------------------------------------------------------------------
  useEffect(() => {
    if (mode !== "tilt") return;
    let base: { b: number; g: number } | null = null;
    let heard = false;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (dbg.current) dbg.current.textContent = `tilt  γ ${e.gamma?.toFixed(1)}  β ${e.beta?.toFixed(1)}`;
      if (e.beta == null || e.gamma == null) return;
      heard = true;
      // the way the guest holds the phone at the first reading is "level". It does not drift after that: a level
      // that follows the hand makes the picture lag and swing back the wrong way when the tilt reverses
      if (!base) base = { b: e.beta, g: e.gamma };
      target.current = { x: clamp((e.gamma - base.g) / maxTilt), y: clamp((e.beta - base.b) / maxTilt) };
      touched.current = performance.now();
    };
    window.addEventListener("deviceorientation", onTilt);
    // some phones (desktop, some webviews) have the API but never send a reading: fall back to dragging
    const t = window.setTimeout(() => !heard && setMode("drag"), 1500);
    return () => {
      window.removeEventListener("deviceorientation", onTilt);
      window.clearTimeout(t);
    };
  }, [mode, maxTilt]);

  // ---- drag fallback ---------------------------------------------------------------------------------------
  useEffect(() => {
    const el = box.current;
    if (!el || (mode !== "drag" && mode !== "ask")) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      start = { x: e.clientX, y: e.clientY };
      touched.current = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (!start) return;
      const r = el.getBoundingClientRect();
      target.current = { x: clamp(((e.clientX - start.x) / r.width) * 2), y: clamp(((e.clientY - start.y) / r.height) * 2) };
      touched.current = performance.now();
    };
    const up = () => {
      start = null;
      target.current = { x: 0, y: 0 }; // spring back
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [mode]);

  // ---- move the layers (no React renders per frame) -------------------------------------------------------
  useEffect(() => {
    if (mode === "off") return;
    let raf = 0;
    const cur = { x: 0, y: 0 };
    const t0 = performance.now();
    const frame = (now: number) => {
      let { x, y } = target.current;
      // nobody is touching or tilting: a slow sway so the depth still shows
      if (mode !== "tilt" && now - touched.current > 2500) {
        const s = (now - t0) / 1000;
        x = Math.sin(s * 0.9) * 0.6;
        y = Math.sin(s * 0.6) * 0.25;
      }
      // tilt follows almost at once (just enough smoothing to hide sensor jitter); dragging and the sway glide
      const k = mode === "tilt" ? 0.5 : 0.18;
      cur.x += (x - cur.x) * k;
      cur.y += (y - cur.y) * k;
      const w = box.current?.clientWidth || 300;
      layers.forEach((l, i) => {
        const img = imgs.current[i];
        if (!img) return;
        // grow the layer just enough that its edges never show when it slides
        const scale = 1 + (2 * Math.abs(l.depth)) / w + (l.depth ? 0.01 : 0);
        img.style.transform = `translate3d(${(cur.x * l.depth).toFixed(2)}px, ${(cur.y * l.depth * 0.6).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [mode, layers]);

  return (
    <div
      ref={box}
      className={`k-spatial ${className}`}
      onClick={mode === "ask" ? askPermission : undefined}
      style={{ position: "relative", overflow: "hidden", aspectRatio: String(ratio), touchAction: mode === "drag" ? "pan-y" : undefined, ...style }}
    >
      {debug && (
        <span
          ref={dbg}
          style={{ position: "absolute", left: 6, top: 6, zIndex: 9, padding: "2px 6px", borderRadius: 6, font: "11px/1.4 monospace", color: "#fff", background: "rgba(0,0,0,.55)" }}
        >
          {mode}
        </span>
      )}
      {layers.map((l, i) => (
        <img
          key={l.src}
          ref={(el) => (imgs.current[i] = el)}
          src={l.src}
          alt=""
          draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", willChange: "transform", userSelect: "none", pointerEvents: "none" }}
        />
      ))}
    </div>
  );
}
