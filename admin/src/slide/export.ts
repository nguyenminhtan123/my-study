// Saving the slideshow as an MP4 file in the browser: every frame is drawn (render.ts), encoded to H.264 with
// WebCodecs and packed with mp4-muxer, much faster than playing it in real time. The songs, if any, follow one
// another for the video's length (from the first again if short, faded in and out) and encoded to AAC, or Opus where the browser has no
// AAC encoder. Needs a browser with WebCodecs: Chrome or Edge on a computer (Safari 17+ also works).
import { ArrayBufferTarget, Muxer } from "mp4-muxer";

import { FPS, Scene, drawFrame, want } from "./render";

export const canExport = () => typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";

const RATE = 48000;

const videoConfig = async (w: number, h: number, seconds: number) => {
  // the file is put together in memory: a long show, which moves slowly anyway, stays under about 350 MB
  const bitrate = Math.round(Math.min(10_000_000, 2_800_000_000 / seconds));
  // High, Main, then Baseline profile, all at a level that allows 1920x1080 at 30 fps
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.42001f"]) {
    const cfg: VideoEncoderConfig = { codec, width: w, height: h, bitrate, framerate: FPS, avc: { format: "avc" } };
    const ok = await VideoEncoder.isConfigSupported(cfg).catch(() => null);
    if (ok?.supported) return cfg;
  }
  throw new Error("Trình duyệt này không mã hoá được video H.264. Hãy dùng Chrome hoặc Edge bản mới trên máy tính.");
};

const audioConfig = async () => {
  for (const [codec, kind] of [["mp4a.40.2", "aac"], ["opus", "opus"]] as const) {
    const cfg: AudioEncoderConfig = { codec, sampleRate: RATE, numberOfChannels: 2, bitrate: 192_000 };
    const ok = typeof AudioEncoder !== "undefined" && (await AudioEncoder.isConfigSupported(cfg).catch(() => null));
    if (ok && ok.supported) return { cfg, kind };
  }
  return null;
};

/** reads a song when its turn comes; null if it cannot be had */
export type SongFile = () => Promise<ArrayBuffer | null>;

/** The songs one after another as `seconds` of stereo sound, from the first again if short, faded in and out. */
const fitSongs = async (songs: SongFile[], seconds: number) => {
  const off = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const parts: AudioBuffer[] = [];
  let have = 0;
  for (const song of songs) {
    if (have >= seconds) break;
    const part = await song().then((data) => data && off.decodeAudioData(data)).catch(() => null);
    if (!part?.length) continue; // a file that cannot be read is passed over
    parts.push(part);
    have += part.duration;
  }
  if (!parts.length) return null;
  const gain = off.createGain();
  gain.gain.setValueAtTime(0, 0);
  gain.gain.linearRampToValueAtTime(1, Math.min(1.5, seconds / 4));
  gain.gain.setValueAtTime(1, Math.max(0, seconds - 3));
  gain.gain.linearRampToValueAtTime(0, seconds);
  gain.connect(off.destination);
  for (let at = 0, i = 0; at < seconds; at += parts[i++ % parts.length].duration) {
    const src = off.createBufferSource();
    src.buffer = parts[i % parts.length];
    src.connect(gain);
    src.start(at);
  }
  return off.startRendering();
};

export interface ExportResult {
  blob: Blob;
  /** "aac", "opus" or "" (no sound) */
  audio: string;
}

/** Draws and encodes the whole slideshow; onProgress gets 0..1. Stops early when `signal` is aborted. */
export const exportMp4 = async (sc: Scene, songs: SongFile[], onProgress: (k: number) => void, signal?: AbortSignal): Promise<ExportResult> => {
  const { width: W, height: H } = sc.opt;
  const vcfg = await videoConfig(W, H, sc.duration);
  const able = songs.length ? await audioConfig() : null;
  const sound = able && (await fitSongs(songs, sc.duration));
  const acfg = sound && able;
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: "avc", width: W, height: H, frameRate: FPS },
    ...(acfg ? { audio: { codec: acfg.kind, numberOfChannels: 2, sampleRate: RATE } } : {}),
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
  });

  let failed: Error | null = null;
  const venc = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => (failed = e as Error),
  });
  venc.configure(vcfg);

  // the sound first: it is quick, and its length is known
  if (acfg && sound) {
    const aenc = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => (failed = e as Error),
    });
    aenc.configure(acfg.cfg);
    const left = sound.getChannelData(0);
    const right = sound.getChannelData(1);
    const block = 1024;
    for (let i = 0; i < sound.length; i += block) {
      const n = Math.min(block, sound.length - i);
      const data = new Float32Array(n * 2);
      data.set(left.subarray(i, i + n), 0);
      data.set(right.subarray(i, i + n), n);
      const ad = new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / RATE) * 1e6), data });
      aenc.encode(ad);
      ad.close();
    }
    await aenc.flush();
    aenc.close();
  }

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d", { alpha: false })!;
  const frames = Math.ceil(sc.duration * FPS);
  for (let f = 0; f < frames; f++) {
    if (signal?.aborted) throw new DOMException("Đã huỷ", "AbortError");
    if (failed) throw failed;
    for (let w = want(sc, f / FPS); w; w = want(sc, f / FPS)) await w;
    drawFrame(ctx, sc, f / FPS);
    const frame = new VideoFrame(cv, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    venc.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
    frame.close();
    // let the encoder keep up, and the page breathe
    while (venc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4));
    if (f % 10 === 0) {
      onProgress(f / frames);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  await venc.flush();
  venc.close();
  if (failed) throw failed;
  muxer.finalize();
  onProgress(1);
  return { blob: new Blob([target.buffer], { type: "video/mp4" }), audio: acfg?.kind ?? "" };
};
