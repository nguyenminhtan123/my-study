// The games. Each is a function of the stage: what it needs is fetched at once, then it draws itself in every phase.
import { Play, Stage, clamp, pick, springy } from "./stage";

type Make = (s: Stage) => Play;
const TAU = Math.PI * 2;

/** someone with a basket, and things falling into it: 15 seconds */
export const hung =
  (o: {
    hero: string;
    /** in the hero's picture, as parts of it: the middle of the basket, its rim from the top, half its width */
    at: [number, number, number];
    /** drawn from the side: turns the way it runs */
    side?: boolean;
    items: string[];
    gold: string;
    words: string[];
    goldWord: string;
  }): Make =>
  (s) => {
    const TIME = 15;
    const hero = s.pic(o.hero);
    const gold = s.pic(o.gold);
    const items = o.items.map(s.pic);
    type Thing = { img: HTMLImageElement; x: number; y: number; v: number; turn: number; spin: number; size: number; worth: number };
    let things: Thing[] = [];
    let left = TIME;
    let next = 0;
    let x = s.w / 2;
    let aim = x;
    let face = 1;
    let bump = 0;
    let keys = 0;
    return {
      start() {
        left = TIME;
        next = 0.2;
        things = [];
      },
      down: (px) => void (aim = px),
      move(px) {
        aim = px;
        s.touched = true;
      },
      key: (way) => void (keys = way),
      draw(dt, phase) {
        if (phase === "party") return;
        const { g, w, h } = s;
        const playing = phase === "play" && !s.ended;
        if (playing) {
          if (keys) aim = clamp(aim + keys * w * 1.1 * dt, 0, w);
          if ((left -= dt) <= 0) s.finish(0.1);
        } else if (phase === "idle") aim = w * (o.side ? 0.42 : 0.5) + Math.sin(s.clock * 0.8) * w * 0.2;

        // the basket, not the middle of the hero, follows the finger
        const before = x;
        x += (aim - x) * Math.min(1, dt * 14);
        const speed = (x - before) / Math.max(dt, 0.001);
        const way = Math.abs(speed) > 25 ? Math.sign(speed) : Math.sign(face) || 1;
        face += (way - face) * Math.min(1, dt * 12);
        bump = Math.max(0, bump - dt * 5);

        const tall = o.side ? Math.min(w * 0.42, h * 0.24, 210) : Math.min(w * 0.6, h * 0.31, 270);
        const wide = (tall * hero.naturalWidth) / (hero.naturalHeight || 1);
        const ground = h - tall * (o.side ? 0.3 : 0.12);
        const rim = ground - tall * (1 - o.at[1]);

        next -= dt;
        if (next <= 0 && !s.ended) {
          const hurry = 1 - left / TIME;
          next = playing ? 0.5 - hurry * 0.24 : 0.9;
          const best = playing && Math.random() < 0.1;
          things.push({
            img: best ? gold : pick(items),
            x: w * (0.1 + Math.random() * 0.8),
            y: -40,
            v: (h / (playing ? 2.3 - hurry * 0.7 : 4)) * (best ? 1.25 : 1),
            turn: Math.random() * 6,
            spin: (Math.random() - 0.5) * 3,
            size: best ? 66 : 54,
            worth: best ? 5 : 1,
          });
        }
        // drawn before the hero, gone once inside the basket
        things = things.filter((t) => {
          const was = t.y;
          t.y += t.v * dt;
          t.turn += t.spin * dt;
          if (playing && was < rim && t.y >= rim && Math.abs(t.x - x) < wide * o.at[2] + t.size * 0.3) {
            bump = 1;
            s.say(t.worth > 1 ? o.goldWord : `+${pick(o.words)}`, t.x, rim - 30, t.worth > 1 ? 32 : 23);
            s.burst(t.x, rim, t.worth > 1 ? 22 : 8, 130);
            s.score(t.worth);
            return false;
          }
          if (t.y > h + 40) return false;
          s.sprite(t.img, t.x, t.y, t.size, Math.sin(t.turn) * 0.5);
          return true;
        });

        const beat = Math.sin(s.clock * 9);
        const hop = Math.abs(beat) * Math.min(1, 0.25 + Math.abs(speed) / 250) * tall * 0.07;
        g.save();
        g.translate(x, ground - hop);
        g.scale(o.side ? (Math.abs(face) < 0.15 ? 0.15 * (Math.sign(face) || 1) : face) : 1 + bump * 0.05, 1 - bump * 0.08);
        g.rotate(beat * 0.03 + (o.side ? 0 : clamp(speed / 5000, -0.12, 0.12)));
        if (hero.naturalWidth) g.drawImage(hero, -wide * o.at[0], -tall, wide, tall);
        g.restore();
        if (playing) s.bar(left / TIME);
      },
    };
  };

/** things float up, a tap pops them: 18 seconds */
export const cham =
  (o: { items: string[]; size: number; words: string[] }): Make =>
  (s) => {
    const TIME = 18;
    const pics = o.items.map(s.pic);
    type Thing = { img: HTMLImageElement; x: number; y: number; v: number; sway: number; size: number };
    let things: Thing[] = [];
    let left = TIME;
    let next = 0;
    return {
      start() {
        left = TIME;
        next = 0;
      },
      down(px, py) {
        // the last drawn is on top
        for (let i = things.length - 1; i >= 0; i--) {
          const t = things[i];
          if (Math.hypot(t.x - px, t.y - py) < t.size * 0.68) {
            things.splice(i, 1);
            s.burst(t.x, t.y, 18, 220);
            s.say(`+${pick(o.words)}`, t.x, t.y);
            s.score();
            return;
          }
        }
      },
      draw(dt, phase) {
        const playing = phase === "play" && !s.ended;
        if (playing && (left -= dt) <= 0) s.finish(0.1);
        next -= dt;
        if (next <= 0 && phase !== "party") {
          const hurry = 1 - left / TIME;
          next = playing ? 0.52 - hurry * 0.22 : 1.1;
          things.push({
            img: pick(pics),
            x: s.w * (0.12 + Math.random() * 0.76),
            y: s.h + 70,
            v: s.h / (playing ? 4 - hurry * 1.2 : 7),
            sway: Math.random() * 6,
            size: o.size * (0.9 + Math.random() * 0.3),
          });
        }
        things = things.filter((t) => {
          t.y -= t.v * dt;
          t.sway += dt * 2;
          s.sprite(t.img, t.x + Math.sin(t.sway) * 8, t.y, t.size, Math.sin(t.sway) * 0.08);
          return t.y > -90;
        });
        if (playing) s.bar(left / TIME);
      },
    };
  };

/** five candles on a cake: a wish, then a touch blows each one out */
export const nen =
  (end: string): Make =>
  (s) => {
    const cake = s.pic("cake");
    // the candles' tips in the picture
    const TIPS = [[0.312, 0.061], [0.398, 0.064], [0.503, 0.002], [0.642, 0.064], [0.719, 0.064]];
    let lit = TIPS.map(() => true);
    let smoke: { x: number; y: number; age: number }[] = [];
    let box = { x: 0, y: 0, w: 1, h: 1 };
    const tip = (i: number) => [box.x + TIPS[i][0] * box.w, box.y + TIPS[i][1] * box.h];
    const blow = (px: number, py: number, reach: number) => {
      const near = TIPS.map((_, i) => i)
        .filter((i) => lit[i])
        .map((i) => ({ i, far: Math.hypot(tip(i)[0] - px, tip(i)[1] - 14 - py) }))
        .sort((a, b) => a.far - b.far)[0];
      if (!near || near.far > reach) return;
      lit[near.i] = false;
      s.touched = true;
      const [x, y] = tip(near.i);
      for (let k = 0; k < 6; k++) smoke.push({ x: x + (Math.random() - 0.5) * 8, y: y - 8, age: -k * 0.09 });
      s.score();
      if (lit.every((l) => !l)) {
        for (let k = 0; k < 4; k++) s.burst(s.w * (0.2 + k * 0.2), s.h * 0.3, 34, 300);
        s.finish(2, end);
      }
    };
    return {
      start() {
        lit = TIPS.map(() => true);
        smoke = [];
      },
      down: (x, y) => blow(x, y, s.w),
      move: (x, y) => blow(x, y, 20),
      draw(dt, phase) {
        const { g, w, h } = s;
        const cw = Math.min(w * 0.82, h * 0.44);
        const ch = s.tall(cake, cw);
        box = { x: (w - cw) / 2, y: h * 0.93 - ch, w: cw, h: ch };
        s.sprite(cake, w / 2, box.y + ch / 2, cw);
        TIPS.forEach((_, i) => {
          if (!lit[i] || phase === "party") return;
          const [x, y] = tip(i);
          const f = 1 + Math.sin(s.clock * 11 + i * 2) * 0.1;
          const glow = g.createRadialGradient(x, y - 12, 2, x, y - 12, 46);
          glow.addColorStop(0, "rgba(255, 236, 150, 0.75)");
          glow.addColorStop(1, "rgba(255, 220, 120, 0)");
          g.fillStyle = glow;
          g.fillRect(x - 46, y - 58, 92, 92);
          for (const [size, colour] of [[1, "#ff9a2e"], [0.58, "#fff3b0"]] as const) {
            g.fillStyle = colour;
            g.beginPath();
            g.moveTo(x + Math.sin(s.clock * 7 + i) * 2, y - 31 * f * size);
            g.bezierCurveTo(x + 12 * size, y - 12 * size, x + 8 * size, y + 2, x, y + 2);
            g.bezierCurveTo(x - 8 * size, y + 2, x - 12 * size, y - 12 * size, x + Math.sin(s.clock * 7 + i) * 2, y - 31 * f * size);
            g.fill();
          }
        });
        smoke = smoke.filter((p) => {
          if ((p.age += dt) > 1.3) return false;
          if (p.age < 0) return true;
          g.fillStyle = `rgba(255, 246, 232, ${0.55 * (1 - p.age / 1.3)})`;
          g.beginPath();
          g.arc(p.x + Math.sin(p.age * 5) * 7, p.y - p.age * 60, 4 + p.age * 9, 0, TAU);
          g.fill();
          return true;
        });
      },
    };
  };

type Flower = { img: HTMLImageElement; x: number; y: number; lean: number; long: number; size: number; age: number };
const flower = (s: Stage, f: Flower, dt: number, leaves: boolean) => {
  f.age += dt;
  const { g } = s;
  const grown = Math.min(1, f.age / 0.5);
  const long = f.long * (1 - (1 - grown) ** 3);
  const lean = f.lean + Math.sin(s.clock * 1.6 + f.x) * 0.03;
  const x = f.x + Math.sin(lean) * long;
  const y = f.y - Math.cos(lean) * long;
  g.strokeStyle = "#4f9a3a";
  g.lineWidth = Math.max(4, f.size * 0.08);
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(f.x, f.y);
  g.quadraticCurveTo(f.x, f.y - long * 0.5, x, y);
  g.stroke();
  if (leaves) {
    g.fillStyle = "#68b04a";
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(f.x + side * f.size * 0.26 * grown, f.y - long * 0.34, f.size * 0.28 * grown, f.size * 0.1 * grown, side * -0.6, 0, TAU);
      g.fill();
    }
  }
  s.sprite(f.img, x, y, f.size * springy(clamp((f.age - 0.3) / 0.45, 0, 1)), lean * 0.6);
};

/** a bed of earth: a flower comes up wherever it is touched */
export const trong =
  (o: { items: string[]; soil: number; words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 12;
    const pics = o.items.map(s.pic);
    let bed: Flower[] = [];
    const plant = (px: number, py: number) => {
      const y = clamp(py, s.h * o.soil, s.h * 0.95);
      // nearer is larger
      const near = (y / s.h - o.soil) / (0.95 - o.soil);
      const size = Math.min(s.w, 480) * (0.17 + near * 0.08);
      bed.push({ img: pics[bed.length % pics.length], x: clamp(px, 26, s.w - 26), y, lean: (Math.random() - 0.5) * 0.14, long: size * (1.15 + Math.random() * 0.5), size, age: 0 });
      bed.sort((a, b) => a.y - b.y);
    };
    return {
      start: () => void (bed = []),
      down(x, y) {
        plant(x, y);
        const at = clamp(y, s.h * o.soil, s.h * 0.95);
        s.burst(x, at, 8, 110);
        s.say(`+${pick(o.words)}`, x, at - 120);
        s.score();
        if (s.count >= GOAL) s.finish(2, o.end);
      },
      draw(dt, phase) {
        // a few to begin with, so that the first screen shows what the earth is for
        if (phase === "idle" && !bed.length) [[0.2, 0.8], [0.8, 0.84], [0.5, 0.92]].forEach(([x, y]) => plant(s.w * x, s.h * y));
        bed.forEach((f) => flower(s, f, dt, true));
      },
    };
  };

/** an empty vase: every touch puts a flower in */
export const cam =
  (o: { items: string[]; words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 9;
    const vase = s.pic("vase");
    const pics = o.items.map(s.pic);
    // from the middle outwards: how far each leans, how long it is
    const PLACES = [[0, 1], [-0.34, 0.92], [0.34, 0.92], [-0.68, 0.74], [0.68, 0.74], [-0.17, 0.62], [0.19, 0.6], [-0.5, 0.45], [0.52, 0.45]];
    let held = 0;
    let bunch: Flower[] = [];
    let shake = 0;
    const put = () => {
      const [lean, long] = PLACES[held];
      const size = Math.min(s.w * 0.235, s.h * 0.13);
      bunch.push({ img: pics[held % pics.length], x: 0, y: 0, lean, long: long * Math.min(s.w * 0.52, s.h * 0.27), size, age: 0 });
      held++;
    };
    return {
      start() {
        bunch = [];
        held = 0;
      },
      down() {
        if (held >= GOAL) return;
        put();
        shake = 1;
        s.say(`+${pick(o.words)}`, s.w * (0.25 + Math.random() * 0.5), s.h * 0.4);
        s.score();
        if (held >= GOAL) s.finish(2, o.end);
      },
      draw(dt, phase) {
        if (phase === "idle" && !held) put();
        shake = Math.max(0, shake - dt * 4);
        const vw = Math.min(s.w * 0.42, s.h * 0.23);
        const vh = s.tall(vase, vw);
        const top = s.h * 0.88 - vh;
        const x = s.w / 2 + Math.sin(shake * 14) * 4 * shake;
        bunch.forEach((f) => {
          f.x = x;
          f.y = top + vh * 0.3;
          flower(s, f, dt, false);
        });
        s.sprite(vase, x, top + vh / 2, vw);
      },
    };
  };

/** a bare tree: what is hung stays where the finger put it */
export const cay =
  (o: { items: string[]; words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 10;
    const tree = s.pic("tree");
    const star = s.pic("sao");
    const pics = o.items.map(s.pic);
    let hung: { img: HTMLImageElement; x: number; y: number; age: number }[] = [];
    let lights = 0;
    const box = () => {
      const h = Math.min(s.h * 0.62, s.w * 1.45);
      const w = (h * tree.naturalWidth) / (tree.naturalHeight || 1);
      return { x: s.w / 2, y: s.h * 0.95 - h, w, h };
    };
    // places as parts of the tree, so that they stay on it when the screen turns
    const hang = (px: number, py: number) => {
      const b = box();
      const y = clamp((py - b.y) / b.h, 0.13, 0.68);
      const half = y * 0.56;
      hung.push({ img: pics[hung.length % pics.length], x: clamp((px - b.x) / b.w, -half, half), y, age: 0 });
      return [b.x + hung[hung.length - 1].x * b.w, b.y + y * b.h];
    };
    return {
      start() {
        hung = [];
        lights = 0;
      },
      down(px, py) {
        const [x, y] = hang(px, py);
        s.burst(x, y, 10, 120);
        s.say(`+${pick(o.words)}`, x, y - 30);
        s.score();
        if (hung.length >= GOAL) {
          lights = 0.01;
          s.finish(2.6, o.end);
        }
      },
      draw(dt, phase) {
        const { g } = s;
        const b = box();
        if (phase === "idle" && !hung.length && tree.naturalWidth) [[-0.1, 0.35], [0.16, 0.52], [-0.22, 0.64]].forEach(([x, y]) => hang(b.x + x * b.w, b.y + y * b.h));
        if (lights) lights = Math.min(1, lights + dt * 1.5);
        s.sprite(tree, b.x, b.y + b.h / 2, b.w);
        for (let i = 0; i < 26; i++) {
          const y = 0.12 + ((i * 0.618) % 1) * 0.55;
          const x = (((i * 0.382) % 1) * 2 - 1) * y * 0.5;
          const on = 0.5 + 0.5 * Math.sin(s.clock * 3 + i * 1.7);
          g.globalAlpha = (lights ? 0.5 + 0.5 * lights : 0.35) * on;
          g.fillStyle = "#fff0a0";
          g.beginPath();
          g.arc(b.x + x * b.w, b.y + y * b.h, lights ? 4 : 2.5, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1;
        const size = b.w * 0.16;
        hung.forEach((d) => {
          d.age += dt;
          s.sprite(d.img, b.x + d.x * b.w, b.y + d.y * b.h + size * 0.3, size, Math.sin(s.clock * 2 + d.x * 9) * 0.08, springy(Math.min(1, d.age / 0.4)));
        });
        if (lights) {
          const glow = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, 110);
          glow.addColorStop(0, `rgba(255, 236, 150, ${0.8 * lights})`);
          glow.addColorStop(1, "rgba(255, 220, 120, 0)");
          g.fillStyle = glow;
          g.fillRect(b.x - 110, b.y - 110, 220, 220);
          s.sprite(star, b.x, b.y + 6, b.w * 0.26 * springy(lights), Math.sin(s.clock * 2) * 0.1);
        }
      },
    };
  };

/** the picture behind, in nine pieces out of place */
export const ghep =
  (o: { url: string; top: number; end: string }): Make =>
  (s) => {
    const picture = Object.assign(new Image(), { src: o.url });
    let order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let held = -1;
    let from = -1;
    let at = [0, 0];
    let done = 0;
    let flash = order.map(() => 0);
    const board = () => {
      const w = Math.min(s.w - 28, (s.h - 190) * 0.75);
      return { w, h: w / 0.75, x: (s.w - w) / 2, y: Math.max(84, (s.h - w / 0.75) / 2) };
    };
    const cell = (px: number, py: number) => {
      const b = board();
      const c = Math.floor(((px - b.x) / b.w) * 3);
      const r = Math.floor(((py - b.y) / b.h) * 3);
      return c < 0 || c > 2 || r < 0 || r > 2 ? -1 : r * 3 + c;
    };
    const swap = (a: number, b: number) => {
      [order[a], order[b]] = [order[b], order[a]];
      const right = [a, b].filter((i) => order[i] === i);
      right.forEach((i) => {
        flash[i] = 1;
        s.score();
      });
      if (order.every((v, i) => v === i)) {
        done = 0.01;
        for (let k = 0; k < 4; k++) s.burst(s.w * (0.2 + k * 0.2), s.h * 0.35, 34, 300);
        s.finish(2.2, o.end);
      }
    };
    return {
      hint: 0.91,
      start() {
        // no piece starts where it belongs
        do order = order.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
        while (order.some((v, i) => v === i));
        held = from = -1;
        done = 0;
        flash = order.map(() => 0);
      },
      down(x, y) {
        const c = cell(x, y);
        at = [x, y];
        if (c < 0 || order[c] === c) return;
        // one tap then another works as well as a drag
        if (from >= 0 && from !== c) {
          swap(from, c);
          from = -1;
        } else {
          from = from === c ? -1 : c;
          held = c;
        }
      },
      move: (x, y) => void (at = [x, y]),
      up(x, y) {
        const c = cell(x, y);
        if (held >= 0 && c !== held) {
          if (c >= 0 && order[c] !== c) swap(held, c);
          // let go somewhere else: it is not picked any more
          from = -1;
        }
        held = -1;
      },
      draw(dt, phase) {
        if (phase !== "play" || !picture.naturalWidth) return;
        const { g } = s;
        const b = board();
        if (done) done = Math.min(1, done + dt * 2);
        g.fillStyle = "rgba(255, 232, 214, 0.93)";
        g.fillRect(0, 0, s.w, s.h);
        const k = picture.naturalWidth / 720;
        const cw = b.w / 3;
        const ch = b.h / 3;
        const gap = 3 * (1 - done);
        const tile = (piece: number, x: number, y: number, grow = 0) =>
          g.drawImage(picture, (piece % 3) * 240 * k, (o.top + Math.floor(piece / 3) * 320) * k, 240 * k, 320 * k, x + gap - grow, y + gap - grow, cw - gap * 2 + grow * 2, ch - gap * 2 + grow * 2);
        const dragged = held >= 0 && Math.hypot(at[0] - (b.x + (held % 3) * cw + cw / 2), at[1] - (b.y + Math.floor(held / 3) * ch + ch / 2)) > cw * 0.55;
        order.forEach((piece, i) => {
          const x = b.x + (i % 3) * cw;
          const y = b.y + Math.floor(i / 3) * ch;
          if (i === held && dragged) return;
          tile(piece, x, y);
          if (i === from) {
            g.strokeStyle = "#e23a3c";
            g.lineWidth = 5;
            g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
          }
          if (flash[i] > 0) {
            flash[i] -= dt * 1.6;
            g.fillStyle = `rgba(255, 244, 200, ${Math.max(0, flash[i]) * 0.8})`;
            g.fillRect(x, y, cw, ch);
          }
        });
        if (held >= 0 && dragged) {
          g.globalAlpha = 0.92;
          tile(order[held], at[0] - cw / 2, at[1] - ch / 2, 4);
          g.globalAlpha = 1;
        }
      },
    };
  };

/** twelve cards, six flowers twice */
export const doi =
  (o: { items: string[]; words: string[]; end: string }): Make =>
  (s) => {
    const pics = o.items.map(s.pic);
    const heart = s.pic("tim3");
    type Face = { what: number; up: boolean; turn: number; found: boolean };
    let cards: Face[] = [];
    let open: number[] = [];
    let wait = 0;
    const deal = () => {
      cards = [...pics, ...pics]
        .map((_, i) => ({ r: Math.random(), what: i % pics.length }))
        .sort((a, b) => a.r - b.r)
        .map(({ what }) => ({ what, up: false, turn: 0, found: false }));
      open = [];
      wait = 0;
    };
    const grid = () => {
      const cw = Math.min((s.w - 36) / 3, (s.h - 200) / 4 / 1.14);
      const ch = cw * 1.14;
      return { cw, ch, x: (s.w - cw * 3) / 2, y: Math.max(84, (s.h - ch * 4) / 2) };
    };
    const hide = () => {
      open.forEach((i) => (cards[i].up = false));
      open = [];
    };
    return {
      hint: 0.91,
      start: deal,
      down(px, py) {
        const b = grid();
        const c = Math.floor((px - b.x) / b.cw);
        const r = Math.floor((py - b.y) / b.ch);
        const i = r * 3 + c;
        if (c < 0 || c > 2 || r < 0 || r > 3) return;
        // a third card: the two wrong ones turn back at once
        if (open.length === 2) hide();
        if (cards[i].up) return;
        cards[i].up = true;
        open.push(i);
        if (open.length < 2) return;
        if (cards[open[0]].what !== cards[open[1]].what) {
          wait = 0.9;
          return;
        }
        open.forEach((n) => {
          cards[n].found = true;
          s.burst(b.x + ((n % 3) + 0.5) * b.cw, b.y + (Math.floor(n / 3) + 0.5) * b.ch, 14, 170);
        });
        open = [];
        s.say(`+${pick(o.words)}`, px, py);
        s.score();
        if (s.count >= pics.length) s.finish(1.9, o.end);
      },
      draw(dt, phase) {
        if (phase !== "play") return;
        const { g } = s;
        if (open.length === 2 && (wait -= dt) <= 0) hide();
        const b = grid();
        cards.forEach((c, i) => {
          c.turn += ((c.up ? 1 : 0) - c.turn) * Math.min(1, dt * 13);
          const shown = c.turn > 0.5;
          const w = b.cw - 12;
          const h = b.ch - 12;
          g.save();
          g.translate(b.x + ((i % 3) + 0.5) * b.cw, b.y + (Math.floor(i / 3) + 0.5) * b.ch);
          g.scale(Math.max(0.03, Math.abs(1 - c.turn * 2)), 1);
          g.fillStyle = "rgba(120, 20, 20, 0.25)";
          g.fillRect(-w / 2 + 3, -h / 2 + 5, w, h);
          g.fillStyle = shown ? "#fff6ec" : "#e23a3c";
          g.fillRect(-w / 2, -h / 2, w, h);
          g.strokeStyle = shown ? "#f6b9a4" : "#ffd682";
          g.lineWidth = 3;
          g.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
          const size = shown ? w * 0.7 : w * 0.42;
          const img = shown ? pics[c.what] : heart;
          // tall pictures must fit as well
          s.sprite(img, 0, 0, Math.min(size, (size * img.naturalWidth) / (img.naturalHeight || 1)));
          g.restore();
        });
      },
    };
  };

/** a cut with the finger, three times, and it falls into halves */
export const cat =
  (o: { whole: string; halves: [string, string]; juice: string; words: string[]; end: string }): Make =>
  (s) => {
    const whole = s.pic(o.whole);
    const halves = o.halves.map(s.pic);
    let cuts: number[][] = [];
    let trail: number[][] = [];
    let drops: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    let apart = 0;
    let jolt = 0;
    let ready = true;
    const middle = () => [s.w / 2, s.h * 0.68];
    const size = () => Math.min(s.w * 0.66, s.h * 0.36);
    const cut = (a: number[], b: number[]) => {
      const [x, y] = middle();
      cuts.push([a[0] - x, a[1] - y, b[0] - x, b[1] - y]);
      jolt = 1;
      ready = false;
      for (let i = 0; i < 16; i++) drops.push({ x, y, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 380, r: 3 + Math.random() * 6 });
      s.say(`${o.words[cuts.length - 1]}!`, x, y - size() * 0.6, 32);
      s.score();
      if (cuts.length >= 3) {
        apart = 0.01;
        s.burst(x, y, 50, 360);
        s.finish(2.4, o.end);
      }
    };
    return {
      start() {
        cuts = [];
        trail = [];
        drops = [];
        apart = 0;
      },
      down(x, y) {
        trail = [[x, y]];
        ready = true;
      },
      move(x, y) {
        if (!trail.length || !ready) return;
        trail.push([x, y]);
        const a = trail[0];
        const [mx, my] = middle();
        const r = size() / 2;
        const long = Math.hypot(x - a[0], y - a[1]);
        // how far the line from the first point to here passes from the middle
        const far = long ? Math.abs((y - a[1]) * mx - (x - a[0]) * my + x * a[1] - y * a[0]) / long : 1e9;
        const passed = (mx - a[0]) * (x - mx) + (my - a[1]) * (y - my) > 0;
        if (long > r * 1.1 && far < r * 0.8 && passed) cut(a, [x, y]);
      },
      up(x, y) {
        // for whom a swipe is hard: a tap on it is a cut too
        const a = trail[0];
        const [mx, my] = middle();
        const r = size() * 0.56;
        if (a && ready && !s.ended && Math.hypot(x - a[0], y - a[1]) < 12 && Math.hypot(x - mx, y - my) < r) cut([x - r * 0.2, my - r], [x + r * 0.2, my + r]);
        trail = [];
      },
      draw(dt, phase) {
        const { g } = s;
        const [x, y] = middle();
        const w = size();
        jolt = Math.max(0, jolt - dt * 4);
        if (phase === "party") return;
        if (!apart) {
          s.sprite(whole, x + Math.sin(jolt * 20) * 6 * jolt, y + Math.sin(s.clock * 2) * 3, w, Math.sin(s.clock * 1.6) * 0.03, 1 + jolt * 0.06);
          g.lineCap = "round";
          cuts.forEach((c) => {
            // the scar stays inside the round of it
            const long = Math.hypot(c[2] - c[0], c[3] - c[1]) || 1;
            const dx = ((c[2] - c[0]) / long) * w * 0.36;
            const dy = ((c[3] - c[1]) / long) * w * 0.36;
            const t = -(c[0] * (c[2] - c[0]) + c[1] * (c[3] - c[1])) / long / long;
            const cx = x + (c[0] + (c[2] - c[0]) * t) * 0.8;
            const cy = y + (c[1] + (c[3] - c[1]) * t) * 0.8;
            for (const [width, colour] of [[9, "#fff6df"], [4, o.juice]] as const) {
              g.lineWidth = width;
              g.strokeStyle = colour;
              g.beginPath();
              g.moveTo(cx - dx, cy - dy);
              g.lineTo(cx + dx, cy + dy);
              g.stroke();
            }
          });
        } else {
          apart = Math.min(1, apart + dt * 2.2);
          const out = springy(apart);
          const hw = Math.min(s.w * 0.46, w * 0.82);
          halves.forEach((img, i) => s.sprite(img, x + (i ? 1 : -1) * hw * 0.5 * (0.6 + 0.42 * out), y, hw, (i ? 1 : -1) * 0.1 * out));
        }
        g.fillStyle = o.juice;
        drops = drops.filter((d) => {
          d.vy += 900 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          g.beginPath();
          g.arc(d.x, d.y, d.r, 0, TAU);
          g.fill();
          return d.y < s.h;
        });
        if (trail.length > 1 && ready) {
          g.lineWidth = 7;
          g.strokeStyle = "rgba(255, 250, 230, 0.9)";
          g.beginPath();
          trail.slice(-9).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.stroke();
        }
        // a line to show how
        if (phase === "play" && !s.touched) {
          const t = (s.clock * 0.8) % 1;
          g.lineWidth = 6;
          g.strokeStyle = `rgba(255, 250, 230, ${1 - t})`;
          g.beginPath();
          g.moveTo(x - w * 0.62, y - w * 0.4);
          g.lineTo(x - w * 0.62 + w * 1.24 * t, y - w * 0.4 + w * 0.8 * t);
          g.stroke();
        }
      },
    };
  };

/** a tied box: it shakes more with every tap, until it opens */
export const qua =
  (o: { items: string[]; words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 7;
    const box = s.pic("box");
    const inside = o.items.map(s.pic);
    let jolt = 0;
    let open = 0;
    let out: { img: HTMLImageElement; x: number; y: number; vx: number; vy: number; turn: number; size: number }[] = [];
    const spot = () => [s.w / 2, s.h * 0.7];
    const throwOut = (n: number, power: number) => {
      const [x, y] = spot();
      for (let i = 0; i < n; i++)
        out.push({ img: inside[i % inside.length], x, y: y - 60, vx: (Math.random() - 0.5) * power, vy: -power * (0.7 + Math.random() * 0.6), turn: Math.random() * 6, size: 44 + Math.random() * 30 });
    };
    return {
      start() {
        open = 0;
        out = [];
      },
      down() {
        const [x, y] = spot();
        jolt = 1;
        s.score();
        s.say(`+${o.words[(s.count - 1) % o.words.length]}`, x + (Math.random() - 0.5) * 120, y - 150);
        throwOut(2, 420);
        if (s.count >= GOAL) {
          open = 0.01;
          throwOut(26, 760);
          s.burst(x, y, 60, 420);
          s.finish(2.1, o.end);
        }
      },
      draw(dt, phase) {
        const [x, y] = spot();
        jolt = Math.max(0, jolt - dt * 3);
        if (open) open = Math.min(1, open + dt * 2.5);
        const w = Math.min(s.w * 0.6, s.h * 0.34);
        out = out.filter((p) => {
          p.vy += 800 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.turn += dt * 3;
          s.sprite(p.img, p.x, p.y, p.size, p.turn);
          return p.y < s.h + 60;
        });
        if (phase === "party" || open >= 1) return;
        const restless = phase === "play" ? 1 : Math.max(0, Math.sin(s.clock * 1.5));
        const turn = Math.sin(s.clock * 26) * 0.07 * jolt + Math.sin(s.clock * 9) * 0.015 * restless;
        s.g.globalAlpha = 1 - open;
        s.sprite(box, x, y, w * (1 + s.count * 0.02 * (phase === "play" ? 1 : 0)), turn, 1 + jolt * 0.08 + open * 0.7, 1 - jolt * 0.06 + open * 0.7);
        s.g.globalAlpha = 1;
      },
    };
  };

/** every touch lets a lantern go up to the moon */
export const den =
  (o: { items: string[]; words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 9;
    const pics = o.items.map(s.pic);
    let up: { img: HTMLImageElement; x: number; y: number; size: number; sway: number }[] = [];
    let next = 0;
    const light = (x: number, y: number) => up.push({ img: pick(pics), x, y, size: Math.min(s.w * 0.2, 92), sway: Math.random() * 6 });
    return {
      start: () => void (up = []),
      down(x, y) {
        light(x, y);
        s.burst(x, y, 8, 110);
        s.say(`+${pick(o.words)}`, x, y - 50);
        s.score();
        if (s.count >= GOAL) s.finish(2.4, o.end);
      },
      draw(dt, phase) {
        const { g } = s;
        next -= dt;
        if (next <= 0 && phase !== "play") {
          next = phase === "idle" ? 1.3 : 2.2;
          light(s.w * (0.15 + Math.random() * 0.7), s.h * 1.05);
        }
        up = up.filter((l) => {
          l.sway += dt;
          l.y -= s.h * 0.1 * dt;
          l.x += Math.sin(l.sway) * 8 * dt;
          // smaller as they get away
          const size = l.size * (0.45 + 0.6 * clamp(l.y / s.h, 0, 1));
          const glow = g.createRadialGradient(l.x, l.y, 2, l.x, l.y, size * 1.1);
          glow.addColorStop(0, "rgba(255, 226, 130, 0.6)");
          glow.addColorStop(1, "rgba(255, 200, 100, 0)");
          g.fillStyle = glow;
          g.fillRect(l.x - size * 1.1, l.y - size * 1.1, size * 2.2, size * 2.2);
          s.sprite(l.img, l.x, l.y, size, Math.sin(l.sway * 1.4) * 0.08);
          return l.y > -60;
        });
      },
    };
  };

/** the last seconds of the year, then the sky is theirs */
export const phao =
  (o: { words: string[]; end: string }): Make =>
  (s) => {
    const GOAL = 14;
    let count = 0;
    let said = 0;
    let held: number[] | null = null;
    let next = 0;
    const shoot = (x: number, y: number) => {
      s.launch(x, Math.min(y, s.h * 0.62));
      s.say(`+${o.words[s.count % o.words.length]}`, x, Math.min(y, s.h * 0.62) - 10);
      s.score();
      if (s.count < GOAL) return;
      held = null;
      for (let i = 0; i < 7; i++) s.launch(s.w * (0.08 + i * 0.14), s.h * (0.1 + (i % 3) * 0.12));
      s.finish(2.4, o.end);
    };
    return {
      start() {
        count = 3.6;
        said = 4;
        held = null;
      },
      down(x, y) {
        if (count > 0) return;
        held = [x, y];
        next = 0.28;
        shoot(x, y);
      },
      move: (x, y) => void (held && (held = [x, y])),
      up: () => void (held = null),
      draw(dt, phase) {
        next -= dt;
        if (phase === "idle") {
          if (next <= 0) {
            next = 1.6;
            s.launch(s.w * (0.15 + Math.random() * 0.7), s.h * (0.08 + Math.random() * 0.4));
          }
          return;
        }
        if (phase !== "play" || s.ended) return;
        if (count > 0) {
          s.touched = true;
          count -= dt;
          const n = Math.ceil(count / 1.2);
          if (n !== said && n > 0) {
            said = n;
            s.burst(s.w / 2, s.h * 0.4, 20, 200);
          }
          if (count <= 0) s.touched = false;
          else s.words(String(n), s.w / 2, s.h * 0.45, 110 + 30 * ((count / 1.2) % 1));
        } else if (held && next <= 0) {
          next = 0.28;
          shoot(held[0] + (Math.random() - 0.5) * 50, held[1] + (Math.random() - 0.5) * 50);
        }
      },
    };
  };
