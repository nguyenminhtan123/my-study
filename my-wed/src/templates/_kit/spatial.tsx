// A wedding photo with depth, in the spirit of iOS "Spatial Scenes": the photo is split into stacked layers
// (background, the couple, optionally a foreground). Tilting the phone slides each layer by its own amount, so the
// couple stays put while the background moves behind them. Nothing moves unless the phone is tilted: no idle
// animation, no dragging.
//
// Tilt comes from `deviceorientation` (gamma = left/right, beta = forward/back). iOS only sends it after
// DeviceOrientationEvent.requestPermission(), which must run inside a tap: the waiting screen's "Mở thiệp" button asks
// (see askTilt), or else the first tap anywhere on the page.
// Where tilt is refused or never arrives, the photo simply stays still.
//
//   <SpatialPhoto layers={[
//     { src: bg, depth: 26 },     // background: moves with the tilt
//     { src: couple, depth: -5 }, // the couple, cut out: barely moves, the other way
//   ]} />
// A photo seen through a window should move AGAINST the tilt (negative depth), like the view through a real window
// or the iPhone wallpaper: tilt right and more of the scene's left side comes into view.

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";

export type SpatialLayer = {
  src: string;
  /** px the layer travels at full tilt: positive follows the tilt, negative goes against it, 0 stays still */
  depth: number;
};

type Mode = "off" | "ask" | "tilt";

type DOEStatic = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

// iOS tilt permission, shared by every SpatialPhoto on the page: "ask" until a tap asks, then "tilt" or "off"
let tiltState: Mode = "off";
const tiltListeners = new Set<(m: Mode) => void>();
const setTilt = (m: Mode) => {
  tiltState = m;
  tiltListeners.forEach((f) => f(m));
};

/** Ask iOS for the phone's tilt. Call it inside a tap: the waiting screen's "Mở thiệp" button does, when the card
 *  holds a SpatialPhoto. Elsewhere (Android, desktop) there is nothing to ask. */
export const askTilt = () => {
  const DOE = (window as any).DeviceOrientationEvent as DOEStatic | undefined;
  if (typeof DOE?.requestPermission !== "function" || tiltState === "tilt") return;
  DOE.requestPermission()
    .then((r) => setTilt(r === "granted" ? "tilt" : "off"))
    .catch(() => setTilt("off")); // the host app (Zalo) does not allow it
};

export function SpatialPhoto({
  layers,
  ratio = 3 / 4,
  maxTilt = 15,
  className = "",
  style,
  debug = false,
  children,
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
  /** drawn over the layers; the tilt is on the box as --tilt-x / --tilt-y (-1..1) for things like a moving edge shadow */
  children?: ReactNode;
}) {
  const dbg = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const target = useRef({ x: 0, y: 0 }); // where the layers should be, -1..1
  const [mode, setMode] = useState<Mode>("off");

  // place every layer for a tilt of (x, y), each grown just enough that its edges never show when it slides
  const place = (x: number, y: number) => {
    box.current?.style.setProperty("--tilt-x", x.toFixed(3));
    box.current?.style.setProperty("--tilt-y", y.toFixed(3));
    const w = box.current?.clientWidth || 300;
    layers.forEach((l, i) => {
      const img = imgs.current[i];
      if (!img) return;
      const scale = 1 + (2 * Math.abs(l.depth)) / w + (l.depth ? 0.01 : 0);
      img.style.transform = `translate3d(${(x * l.depth).toFixed(2)}px, ${(y * l.depth * 0.6).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    });
  };

  // ---- does this phone give tilt, and does it need asking? ------------------------------------------------
  useEffect(() => {
    place(0, 0);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const DOE = (window as any).DeviceOrientationEvent as DOEStatic | undefined;
    if (!DOE) return undefined;
    if (typeof DOE.requestPermission !== "function") {
      setMode("tilt"); // Android: no asking
      return undefined;
    }
    // iOS: wait for the "Mở thiệp" tap (askTilt), or, if the card was opened without it, the first tap anywhere
    if (tiltState === "off") tiltState = "ask";
    setMode(tiltState);
    tiltListeners.add(setMode);
    const tap = () => tiltState === "ask" && askTilt();
    window.addEventListener("touchend", tap);
    window.addEventListener("click", tap);
    return () => {
      tiltListeners.delete(setMode);
      window.removeEventListener("touchend", tap);
      window.removeEventListener("click", tap);
    };
  }, []);

  // ---- tilt: follow the phone at once --------------------------------------------------------------------
  useEffect(() => {
    if (mode !== "tilt") return;
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (dbg.current) dbg.current.textContent = `tilt  γ ${e.gamma?.toFixed(1)}  β ${e.beta?.toFixed(1)}`;
      if (e.beta == null || e.gamma == null) return;
      // the way the guest holds the phone at the first reading is "level"; it stays fixed after that
      if (!base) base = { b: e.beta, g: e.gamma };
      target.current = { x: clamp((e.gamma - base.g) / maxTilt), y: clamp((e.beta - base.b) / maxTilt) };
    };
    window.addEventListener("deviceorientation", onTilt);
    let raf = 0;
    const cur = { x: 0, y: 0 };
    const frame = () => {
      // just enough smoothing to hide sensor jitter
      cur.x += (target.current.x - cur.x) * 0.5;
      cur.y += (target.current.y - cur.y) * 0.5;
      place(cur.x, cur.y);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener("deviceorientation", onTilt);
      cancelAnimationFrame(raf);
    };
  }, [mode, maxTilt, layers]);

  return (
    <div ref={box} className={`k-spatial ${className}`} style={{ position: "relative", overflow: "hidden", aspectRatio: String(ratio), ...style }}>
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
      {children}
    </div>
  );
}
