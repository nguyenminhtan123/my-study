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

// ---- depth mode: one photo bent by its depth map in WebGL -------------------------------------------------------
// Each pixel slides by how far it is from the focus depth: far things against the tilt, near things with it, the
// couple (at the focus) stays. Depth changes smoothly, so nothing tears like stacked cut-out layers do.
const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision mediump float;
uniform sampler2D img;uniform sampler2D dep;uniform vec2 tilt;uniform vec2 cover;uniform float focus;varying vec2 v;
void main(){
  vec2 uv=(v-.5)*cover+.5;
  vec2 p=uv;
  for(int i=0;i<6;i++){float d=texture2D(dep,p).r;p=uv-tilt*(d-focus);}
  gl_FragColor=texture2D(img,p);
}`;

type DepthGL = { draw: (x: number, y: number) => void; dispose: () => void };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.crossOrigin = "anonymous"; // the media site and Supabase answer with Access-Control-Allow-Origin: *
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });

/** Sets up the canvas; null when WebGL or the pictures are not available (the plain photo stays then). */
async function depthGL(canvas: HTMLCanvasElement, src: string, depth: string, strength: number, focus: number): Promise<DepthGL | null> {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false });
  if (!gl) return null;
  let photo: HTMLImageElement, map: HTMLImageElement;
  try {
    [photo, map] = await Promise.all([loadImage(src), loadImage(depth)]);
  } catch {
    return null;
  }
  const shader = (type: number, code: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const texture = (unit: number, im: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  };
  texture(0, photo);
  texture(1, map);
  gl.uniform1i(gl.getUniformLocation(prog, "img"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "dep"), 1);
  gl.uniform1f(gl.getUniformLocation(prog, "focus"), focus);
  const uTilt = gl.getUniformLocation(prog, "tilt");
  const uCover = gl.getUniformLocation(prog, "cover");
  const draw = (x: number, y: number) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    // object-fit: cover, pulled in a little so the slide never reaches the photo's edge
    const box = w / h;
    const pic = photo.width / photo.height;
    const pull = 1 - strength * 1.3;
    gl.uniform2f(uCover, (box < pic ? box / pic : 1) * pull, (box < pic ? 1 : pic / box) * pull);
    gl.uniform2f(uTilt, x * strength, y * strength * 0.6);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return { draw, dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

/** "tilt" once the phone's tilt can be read (Android at once; iPhone after the "Mở thiệp" tap or the first tap
 *  anywhere), "ask" while an iPhone waits for that tap, "off" where there is no tilt or the guest wants less motion. */
export function useTiltMode(): Mode {
  const [mode, setMode] = useState<Mode>("off");
  useEffect(() => {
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
  return mode;
}

export function SpatialPhoto({
  layers,
  ratio = 3 / 4,
  maxTilt = 15,
  className = "",
  style,
  debug = false,
  depth,
  depthStrength = 0.1,
  depthFocus = 0.4,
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
  /** depth map (white near, black far) of layers[0]: the photo bends by depth in WebGL instead of sliding as flat
   *  layers; without WebGL the plain photo shows. See scripts/design/depth.py */
  depth?: string;
  /** how far the picture bends at full tilt, as a share of its width */
  depthStrength?: number;
  /** the depth that stays still (the couple), 0 far .. 1 near */
  depthFocus?: number;
  /** drawn over the layers; the tilt is on the box as --tilt-x / --tilt-y (-1..1) for things like a moving edge shadow */
  children?: ReactNode;
}) {
  const dbg = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const target = useRef({ x: 0, y: 0 }); // where the layers should be, -1..1
  const canvas = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<DepthGL | null>(null);
  const [glReady, setGlReady] = useState(false);
  const mode = useTiltMode();

  // place every layer for a tilt of (x, y), each grown just enough that its edges never show when it slides
  const place = (x: number, y: number) => {
    box.current?.style.setProperty("--tilt-x", x.toFixed(3));
    box.current?.style.setProperty("--tilt-y", y.toFixed(3));
    if (glRef.current) {
      glRef.current.draw(x, y);
      return;
    }
    const w = box.current?.clientWidth || 300;
    layers.forEach((l, i) => {
      const img = imgs.current[i];
      if (!img) return;
      const scale = 1 + (2 * Math.abs(l.depth)) / w + (l.depth ? 0.01 : 0);
      img.style.transform = `translate3d(${(x * l.depth).toFixed(2)}px, ${(y * l.depth * 0.6).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    });
  };

  useEffect(() => place(0, 0), []);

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

  // depth mode: set the canvas up once the photo and its map have loaded
  useEffect(() => {
    if (!depth || !canvas.current) return undefined;
    let gone = false;
    depthGL(canvas.current, layers[0].src, depth, depthStrength, depthFocus).then((g) => {
      if (gone || !g) return g?.dispose();
      glRef.current = g;
      g.draw(0, 0);
      setGlReady(true);
    });
    return () => {
      gone = true;
      glRef.current?.dispose();
      glRef.current = null;
    };
  }, [depth, layers[0]?.src, depthStrength, depthFocus]);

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
      {(depth ? layers.slice(0, 1) : layers).map((l, i) => (
        <img
          key={l.src}
          ref={(el) => (imgs.current[i] = el)}
          src={l.src}
          alt=""
          draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", willChange: "transform", userSelect: "none", pointerEvents: "none" }}
        />
      ))}
      {/* the bent photo, over the plain one it replaces once ready */}
      {depth && (
        <canvas
          ref={canvas}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: glReady ? 1 : 0, transition: "opacity .3s" }}
        />
      )}
      {children}
    </div>
  );
}
