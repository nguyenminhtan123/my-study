// What moves in the game, on one canvas: the goat and what falls, then the fireworks. React only hears of the results.
import chung from "./chung.webp";
import dua from "./dua.webp";
import goat from "./goat.webp";
import lixi from "./lixi.webp";
import mai from "./mai.webp";
import vang from "./vang.webp";
import xu from "./xu.webp";

/** idle: the goat trots by itself under a light rain of luck · play · party: fireworks */
export type Mode = "idle" | "play" | "party";

const GAME = 15; // seconds
const WORDS = ["Phúc", "Lộc", "Thọ", "Tài", "An", "Khang", "Vui", "Khỏe"];
const SPARKS = ["#ffe08a", "#fff6df", "#ffb3c1", "#ffc247", "#ff8f6b"];

type Falling = { img: HTMLImageElement; x: number; y: number; v: number; turn: number; spin: number; size: number; worth: number };
type Pop = { text: string; x: number; y: number; age: number; big: boolean };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string };
type Rocket = { x: number; y: number; to: number };

const picture = (src: string) => Object.assign(new Image(), { src });

export class Scene {
  mode: Mode = "idle";
  private g: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private frame = 0;
  private last = 0;
  private clock = 0;
  private left = GAME;
  private next = 0;
  private caught = 0;
  private x = 0;
  private aim = 0;
  /** -1…1: which way the goat looks; passes through 0 as it turns */
  private face = 1;
  private bump = 0;
  private keys = 0;
  private touched = false;
  private things: Falling[] = [];
  private pops: Pop[] = [];
  private sparks: Spark[] = [];
  private rockets: Rocket[] = [];
  private goat = picture(goat);
  private gold = picture(vang);
  private small = [lixi, lixi, xu, mai, chung, dua].map(picture);

  constructor(
    private canvas: HTMLCanvasElement,
    private on: { caught: (n: number) => void; over: (n: number) => void; burst: () => void },
  ) {
    this.g = canvas.getContext("2d")!;
    this.fit();
    this.x = this.aim = this.w / 2;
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
    this.aim = Math.min(this.aim, this.w);
  };
  stop() {
    cancelAnimationFrame(this.frame);
  }

  play() {
    this.mode = "play";
    this.left = GAME;
    this.caught = 0;
    this.next = 0.2;
    this.touched = false;
    this.things = [];
    this.pops = [];
    this.sparks = [];
    this.rockets = [];
    this.on.caught(0);
  }
  party() {
    this.mode = "party";
    this.things = [];
    this.next = 0;
  }
  /** a finger on the screen: leads the goat, or sends up a firework */
  point(x: number, y: number, down: boolean) {
    if (this.mode === "play") {
      this.aim = x;
      this.touched = true;
    } else if (this.mode === "party" && down) this.rockets.push({ x, y: this.h, to: Math.max(40, y) });
  }
  key(way: number) {
    this.keys = way;
    if (way) this.touched = true;
  }

  private get size() {
    return Math.min(this.w * 0.42, this.h * 0.24, 210);
  }

  private step = (now: number) => {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.clock += dt;
    this.g.clearRect(0, 0, this.w, this.h);
    if (this.mode !== "party") this.run(dt);
    else this.fireworks(dt);
    this.drawPops(dt);
    this.frame = requestAnimationFrame(this.step);
  };

  private run(dt: number) {
    const { g, w, h, size } = this;
    const playing = this.mode === "play";
    if (playing) {
      if (this.keys) this.aim = Math.max(0, Math.min(w, this.aim + this.keys * w * 1.1 * dt));
      if ((this.left -= dt) <= 0) {
        this.on.over(this.caught);
        return;
      }
    } else this.aim = w * 0.42 + Math.sin(this.clock * 0.8) * w * 0.2;

    // the basket, not the middle of the goat, follows the finger
    const before = this.x;
    this.x += (this.aim - this.x) * Math.min(1, dt * 14);
    const speed = (this.x - before) / Math.max(dt, 0.001);
    const way = Math.abs(speed) > 25 ? Math.sign(speed) : Math.sign(this.face) || 1;
    this.face += (way - this.face) * Math.min(1, dt * 12);
    this.bump = Math.max(0, this.bump - dt * 5);

    const ground = h - size * 0.3;
    const rim = ground - size * 0.64;
    const wide = size * 0.3;

    this.next -= dt;
    if (this.next <= 0) {
      const hurry = 1 - this.left / GAME;
      this.next = playing ? 0.5 - hurry * 0.24 : 0.9;
      const gold = playing && Math.random() < 0.1;
      this.things.push({
        img: gold ? this.gold : this.small[Math.floor(Math.random() * this.small.length)],
        x: w * (0.1 + Math.random() * 0.8),
        y: -40,
        v: (h / (playing ? 2.3 - hurry * 0.7 : 4)) * (gold ? 1.25 : 1),
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 3,
        size: gold ? 66 : 54,
        worth: gold ? 5 : 1,
      });
    }

    const hop = Math.abs(Math.sin(this.clock * 9)) * Math.min(1, 0.25 + Math.abs(speed) / 250) * size * 0.07;
    // luck falls behind the goat's rim but in front of its back: drawn first, gone once inside
    this.things = this.things.filter((t) => {
      const was = t.y;
      t.y += t.v * dt;
      t.turn += t.spin * dt;
      if (playing && was < rim && t.y >= rim && Math.abs(t.x - this.x) < wide + t.size * 0.3) {
        this.caught += t.worth;
        this.bump = 1;
        const word = t.worth > 1 ? "Đại lộc +5" : `+${WORDS[Math.floor(Math.random() * WORDS.length)]}`;
        this.pops.push({ text: word, x: Math.max(60, Math.min(w - 60, t.x)), y: rim - 30, age: 0, big: t.worth > 1 });
        this.burst(t.x, rim, t.worth > 1 ? 22 : 8, 130);
        this.on.caught(this.caught);
        return false;
      }
      if (t.y > h + 40) return false;
      g.save();
      g.translate(t.x, t.y);
      g.rotate(Math.sin(t.turn) * 0.5);
      const tall = t.size * (t.img.naturalHeight / (t.img.naturalWidth || 1) || 1);
      if (t.img.complete) g.drawImage(t.img, -t.size / 2, -tall / 2, t.size, tall);
      g.restore();
      return true;
    });

    g.save();
    g.translate(this.x, ground - hop);
    g.scale(Math.abs(this.face) < 0.15 ? 0.15 * (Math.sign(this.face) || 1) : this.face, 1 - this.bump * 0.08);
    g.rotate(Math.sin(this.clock * 9) * 0.03);
    // in the picture the basket's middle is 31% from the left, its rim 36% from the top
    if (this.goat.complete) g.drawImage(this.goat, -size * 0.31, -size, size, size);
    g.restore();
    this.drawSparks(dt);

    if (playing) {
      g.fillStyle = "rgba(90, 5, 10, 0.45)";
      g.fillRect(0, 0, w, 6);
      g.fillStyle = "#ffe08a";
      g.fillRect(0, 0, (w * this.left) / GAME, 6);
      if (!this.touched && this.left < GAME - 0.6) this.words("Kéo dê qua lại để hứng lộc", w / 2, h * 0.5, 20, 1);
    }
  }

  private fireworks(dt: number) {
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 1.1 + Math.random() * 1.4;
      this.rockets.push({ x: this.w * (0.12 + Math.random() * 0.76), y: this.h, to: this.h * (0.08 + Math.random() * 0.26) });
    }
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
    this.drawSparks(dt);
  }

  private burst(x: number, y: number, n: number, power: number) {
    // old phones: never more than this at once
    if (this.sparks.length > 240) return;
    const colour = SPARKS[Math.floor(Math.random() * SPARKS.length)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const v = power * (i % 2 ? 1 : 0.6) * (0.85 + Math.random() * 0.3);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.6 + Math.random() * 0.7, colour: i % 3 ? colour : "#fff6df" });
    }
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

  private drawPops(dt: number) {
    this.pops = this.pops.filter((p) => {
      if ((p.age += dt) > 0.9) return false;
      this.words(p.text, p.x, p.y - p.age * 70, p.big ? 32 : 23, 1 - (p.age / 0.9) ** 2);
      return true;
    });
  }
  private words(text: string, x: number, y: number, size: number, alpha: number) {
    const { g } = this;
    g.globalAlpha = alpha;
    g.font = `600 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#8f0f16";
    g.strokeText(text, x, y);
    g.fillStyle = "#fff3cf";
    g.fillText(text, x, y);
    g.globalAlpha = 1;
  }
}
