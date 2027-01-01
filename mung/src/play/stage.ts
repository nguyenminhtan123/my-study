// What every game stands on: one canvas, its clock, sparks, fireworks and the words that float up. React only hears of results.
const SPARKS = ["#ffe08a", "#fff6df", "#ffb3c1", "#ffc247", "#ff8f6b"];

/** idle: behind the first words · play · party: behind the letter */
export type Phase = "idle" | "play" | "party";
export type Play = {
  draw: (dt: number, phase: Phase) => void;
  start?: () => void;
  down?: (x: number, y: number) => void;
  move?: (x: number, y: number) => void;
  up?: (x: number, y: number) => void;
  key?: (way: number) => void;
  /** how far down the hint stands, as a part of the height */
  hint?: number;
};
/** what comes down (or goes up) once the letter is out */
export type Fall = "rocket" | "petal" | "heart" | "snow";
export type Ears = { score: (n: number) => void; note: (n: number) => void; over: (n: number) => void; burst: () => void };

const files = import.meta.glob<string>("./art/*.webp", { eager: true, query: "?url", import: "default" });
export const artUrl = (name: string) => files[`./art/${name}.webp`];

type Pop = { text: string; x: number; y: number; age: number; size: number; life: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string };
type Piece = { x: number; y: number; v: number; size: number; turn: number; spin: number; colour: string };

export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
/** 0…1, a little past 1 and back: how things pop up */
export const springy = (t: number) => (t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);

export class Stage {
  g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  clock = 0;
  phase: Phase = "idle";
  count = 0;
  /** the hint is there until the first touch */
  touched = false;
  private play: Play;
  private frame = 0;
  private last = 0;
  private ending = 0;
  private next = 0;
  private pops: Pop[] = [];
  private sparks: Spark[] = [];
  private rockets: { x: number; y: number; to: number }[] = [];
  private pieces: Piece[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    make: (s: Stage) => Play,
    private look: { deep: string; fall: Fall; hint: string },
    private on: Ears,
  ) {
    this.g = canvas.getContext("2d")!;
    this.fit();
    this.play = make(this);
    this.frame = requestAnimationFrame(this.step);
  }

  fit = () => {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = box.width;
    this.h = box.height;
    this.canvas.width = Math.round(box.width * dpr);
    this.canvas.height = Math.round(box.height * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  stop() {
    cancelAnimationFrame(this.frame);
  }
  start() {
    this.phase = "play";
    this.count = 0;
    this.ending = 0;
    this.touched = false;
    this.pops = [];
    this.sparks = [];
    this.rockets = [];
    this.pieces = [];
    this.on.score(0);
    this.play.start?.();
  }
  party() {
    this.phase = "party";
    this.ending = 0;
    this.next = 0;
  }

  /** the game is won: a moment to enjoy it, then the letter */
  finish(after: number, text?: string) {
    if (this.ending || this.phase !== "play") return;
    this.ending = after;
    if (text) this.pops.push({ text, x: this.w / 2, y: this.h * 0.3, age: 0, size: 27, life: after + 0.3 });
  }
  get ended() {
    return this.ending > 0;
  }
  score(n = 1) {
    this.count += n;
    this.on.score(this.count);
    this.on.note(this.count);
  }

  down(x: number, y: number) {
    if (this.phase === "party") {
      if (this.look.fall === "rocket") this.launch(x, y);
      else for (let i = 0; i < 9; i++) this.piece(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 50);
    } else if (this.phase === "play" && !this.ending) {
      this.touched = true;
      this.play.down?.(x, y);
    }
  }
  move(x: number, y: number) {
    if (this.phase === "play" && !this.ending) this.play.move?.(x, y);
  }
  up(x: number, y: number) {
    if (this.phase === "play") this.play.up?.(x, y);
  }
  key(way: number) {
    if (way) this.touched = true;
    this.play.key?.(way);
  }

  private step = (now: number) => {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.clock += dt;
    this.g.clearRect(0, 0, this.w, this.h);
    this.play.draw(dt, this.phase);
    if (this.phase === "party") this.fall(dt);
    this.drawRockets(dt);
    this.drawSparks(dt);
    this.drawPops(dt);
    if (this.phase === "play" && !this.touched) this.words(this.look.hint, this.w / 2, this.h * (this.play.hint ?? 0.3), 20);
    if (this.ending && (this.ending -= dt) <= 0) {
      this.ending = 0;
      this.on.over(this.count);
    }
    this.frame = requestAnimationFrame(this.step);
  };

  // ---- drawing

  pic = (name: string) => Object.assign(new Image(), { src: artUrl(name) });
  /** centred on x, y and `w` wide */
  sprite(img: HTMLImageElement, x: number, y: number, w: number, turn = 0, sx = 1, sy = sx) {
    if (!img.naturalWidth) return;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    const { g } = this;
    g.save();
    g.translate(x, y);
    if (turn) g.rotate(turn);
    g.scale(sx, sy);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
  }
  tall = (img: HTMLImageElement, w: number) => (w * img.naturalHeight) / (img.naturalWidth || 1);

  /** the time left, along the top */
  bar(part: number) {
    this.g.fillStyle = "rgba(90, 5, 10, 0.45)";
    this.g.fillRect(0, 0, this.w, 6);
    this.g.fillStyle = "#ffe08a";
    this.g.fillRect(0, 0, this.w * Math.max(0, part), 6);
  }

  say(text: string, x: number, y: number, size = 23) {
    const edge = Math.min(this.w / 2, 30 + text.length * size * 0.27);
    this.pops.push({ text, x: clamp(x, edge, this.w - edge), y: Math.max(90, y), age: 0, size, life: 0.9 });
  }
  burst(x: number, y: number, n: number, power: number) {
    // old phones: never more than this at once
    if (this.sparks.length > 240) return;
    const colour = pick(SPARKS);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const v = power * (i % 2 ? 1 : 0.6) * (0.85 + Math.random() * 0.3);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.6 + Math.random() * 0.7, colour: i % 3 ? colour : "#fff6df" });
    }
  }
  launch(x: number, y: number) {
    this.rockets.push({ x, y: this.h, to: Math.max(40, y) });
  }

  private drawRockets(dt: number) {
    this.rockets = this.rockets.filter((r) => {
      r.y -= this.h * 1.5 * dt;
      if (r.y <= r.to) {
        this.burst(r.x, r.to, 54, 400);
        this.on.burst();
        return false;
      }
      this.g.fillStyle = "#ffe9b0";
      this.g.fillRect(r.x - 1.5, r.y, 3, 22);
      return true;
    });
  }
  private drawSparks(dt: number) {
    const { g } = this;
    g.lineWidth = 3;
    g.lineCap = "round";
    this.sparks = this.sparks.filter((s) => {
      if ((s.age += dt) > s.life) return false;
      s.vx *= 1 - 1.8 * dt;
      s.vy = s.vy * (1 - 1.8 * dt) + 150 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      g.globalAlpha = 1 - s.age / s.life;
      g.strokeStyle = s.colour;
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06);
      g.stroke();
      return true;
    });
    g.globalAlpha = 1;
  }

  private piece(x: number, y: number) {
    if (this.pieces.length > 90) return;
    const colours = { petal: ["#ff9fae", "#ffd0c4", "#f4586a"], heart: ["#f0323f", "#ff8f9c", "#ffe0dc"], snow: ["#fffaf0"], rocket: ["#ffe08a"] };
    this.pieces.push({ x, y, v: 40 + Math.random() * 60, size: 7 + Math.random() * 8, turn: Math.random() * 6, spin: 1 + Math.random() * 2, colour: pick(colours[this.look.fall]) });
  }
  private fall(dt: number) {
    const { g, w, h } = this;
    this.next -= dt;
    if (this.look.fall === "rocket") {
      if (this.next <= 0) {
        this.next = 1.1 + Math.random() * 1.4;
        this.launch(w * (0.12 + Math.random() * 0.76), h * (0.08 + Math.random() * 0.26));
      }
      return;
    }
    if (this.next <= 0) {
      this.next = 0.22;
      this.piece(Math.random() * w, -12);
    }
    this.pieces = this.pieces.filter((p) => {
      p.turn += p.spin * dt;
      p.y += p.v * dt;
      if (p.y > h + 20) return false;
      const s = p.size;
      g.save();
      g.translate(p.x + Math.sin(p.turn) * 14, p.y);
      g.fillStyle = p.colour;
      g.beginPath();
      if (this.look.fall === "snow") g.arc(0, 0, s * 0.4, 0, 7);
      else if (this.look.fall === "petal") {
        g.rotate(p.turn);
        g.ellipse(0, 0, s, s * 0.55, 0, 0, 7);
      } else {
        g.rotate(Math.sin(p.turn) * 0.4);
        g.moveTo(0, s);
        g.bezierCurveTo(-s * 1.7, -s * 0.1, -s * 0.8, -s * 1.2, 0, -s * 0.4);
        g.bezierCurveTo(s * 0.8, -s * 1.2, s * 1.7, -s * 0.1, 0, s);
      }
      g.fill();
      g.restore();
      return true;
    });
  }

  private drawPops(dt: number) {
    this.pops = this.pops.filter((p) => {
      if ((p.age += dt) > p.life) return false;
      this.words(p.text, p.x, p.y - Math.min(0.9, p.age) * 60, p.size, 1 - (p.age / p.life) ** 4);
      return true;
    });
  }
  /** cream letters with a dark edge: they read on any picture. Too long for the screen: on two lines */
  words(text: string, x: number, y: number, size: number, alpha = 1) {
    const { g } = this;
    g.globalAlpha = alpha;
    g.font = `600 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = Math.max(5, size * 0.2);
    g.strokeStyle = this.look.deep;
    g.fillStyle = "#fff3cf";
    let lines = [text];
    if (g.measureText(text).width > this.w - 32) {
      const parts = text.split(" ");
      const half = Math.ceil(parts.length / 2);
      lines = [parts.slice(0, half).join(" "), parts.slice(half).join(" ")];
    }
    lines.forEach((line, i) => {
      g.strokeText(line, x, y + i * size * 1.35);
      g.fillText(line, x, y + i * size * 1.35);
    });
    g.globalAlpha = 1;
  }
}
