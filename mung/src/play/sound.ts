// The game's few sounds, made on the spot: nothing to download, nobody's music.
let ctx: AudioContext | null = null;
let quiet = false;

/** browsers allow sound only from a tap: called in the tap that starts the game */
export const wake = () => {
  try {
    ctx ??= new AudioContext();
    ctx.resume();
  } catch {
    ctx = null;
  }
};
export const mute = (on: boolean) => {
  quiet = on;
};
export const sleep = () => {
  ctx?.close().catch(() => undefined);
  ctx = null;
};

const SCALE = [0, 2, 4, 7, 9];
const note = (step: number, at = 0, long = 0.22) => {
  if (!ctx || quiet) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "triangle";
  o.frequency.value = 523.25 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + long + 0.02);
};
/** climbs the scale as the catches add up */
export const pling = (n: number) => note(n % 8);
export const tada = () => [0, 2, 4, 5, 7, 9].forEach((s, i) => note(s, i * 0.09, 0.5));
export const boom = () => {
  if (!ctx || quiet) return;
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const src = ctx.createBufferSource();
  const low = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  low.type = "lowpass";
  low.frequency.value = 900;
  g.gain.value = 0.35;
  src.connect(low).connect(g).connect(ctx.destination);
  src.start();
};
