// Record a template frame by frame for TikTok, smooth whatever the machine's speed: the page runs on a virtual
// clock (timers, requestAnimationFrame, performance.now, Date and every CSS animation and transition follow it),
// and each video frame advances that clock by exactly 1/30 s, sets the scroll, then takes a screenshot. The real-time
// screencast of tiktok.mjs drops frames while scrolling; this cannot.
// Needs the dev server (zmp start -P 3100).
// Run: node scripts/design/tiktok-frames.mjs <tNN> <out.mp4> <plan.json>
// plan: { "intro": ms on the opening before scrolling, "sections": ".tNN-sec, .tNN-thanks", "glide": ms, "hold": ms,
//         "holds": { "<selector>": ms, ... } (a longer stop on the sections that match), "end": ms held on the last }
// Env: TIKTOK_VIEW=WxH, TIKTOK_DPR (default 405x720 @3), TIKTOK_CSS (extra CSS, e.g. to hide the gift box).
// Writes <out>.json: { "intro": s } (the second the scrolling starts).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { APP, HIDE_CHROME, SCROLLER, ffmpeg, launch, openIntro, serveIconFont } from "./browser.mjs";

const [id, out, planFile] = process.argv.slice(2);
if (!id || !out || !planFile) {
  console.error("usage: node scripts/design/tiktok-frames.mjs <tNN> <out.mp4> <plan.json>");
  process.exit(1);
}
const plan = { intro: 7000, glide: 1100, hold: 1000, holds: {}, end: 1500, ...JSON.parse(readFileSync(planFile, "utf8")) };
const FPS = 30;
const DT = 1000 / FPS;
const [VW, VH] = (process.env.TIKTOK_VIEW || "405x720").split("x").map(Number);
const DPR = Number(process.env.TIKTOK_DPR || 3);

// the virtual clock, installed before any page script runs
const CLOCK = () => {
  let vt = 0;
  const RealDate = Date;
  const base = RealDate.now();
  performance.now = () => vt;
  class VDate extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(base + vt);
    }
    static now() {
      return base + vt;
    }
  }
  window.Date = VDate;
  let timers = [];
  let next = 1;
  window.setTimeout = (fn, ms = 0, ...args) => {
    timers.push({ id: next, at: vt + Math.max(0, Number(ms) || 0), fn, args });
    return next++;
  };
  window.setInterval = (fn, ms = 0, ...args) => {
    const every = Math.max(1, Number(ms) || 0);
    timers.push({ id: next, at: vt + every, every, fn, args });
    return next++;
  };
  window.clearTimeout = window.clearInterval = (i) => {
    timers = timers.filter((t) => t.id !== i);
  };
  let rafs = [];
  window.requestAnimationFrame = (fn) => {
    rafs.push({ id: next, fn });
    return next++;
  };
  window.cancelAnimationFrame = (i) => {
    rafs = rafs.filter((r) => r.id !== i);
  };
  const started = new WeakMap();
  const over = new WeakSet();
  window.__tick = (dt) => {
    const end = vt + dt;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0];
      if (!t || t.at > end) break;
      vt = t.at;
      if (t.every) t.at += t.every;
      else timers.shift();
      try {
        if (typeof t.fn === "function") t.fn(...t.args);
      } catch (e) {
        console.error(e);
      }
    }
    vt = end;
    const due = rafs;
    rafs = [];
    due.forEach((r) => {
      try {
        r.fn(vt);
      } catch (e) {
        console.error(e);
      }
    });
    // CSS animations and transitions, and element.animate(): each runs from the virtual moment it first appeared.
    // One that reaches its end is finished for real, so its "finish"/"animationend" fires (Mẫu 3 removes its burst
    // petals there; held paused past the end they would freeze on the screen)
    document.getAnimations().forEach((a) => {
      if (over.has(a)) return;
      let s = started.get(a);
      if (s === undefined) {
        s = vt - (a.currentTime || 0);
        started.set(a, s);
        a.pause();
      }
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      if (Number.isFinite(end) && vt - s >= end) {
        over.add(a);
        a.finish();
      } else a.currentTime = vt - s;
    });
  };
};

const dir = mkdtempSync(join(tmpdir(), `frames-${id}-`));
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await ctx.addInitScript(CLOCK);
const page = await ctx.newPage();
await serveIconFont(page);
await page.goto(`${APP}/template/${id}`);
await page.addStyleTag({ content: HIDE_CHROME });
if (process.env.TIKTOK_CSS) await page.addStyleTag({ content: process.env.TIKTOK_CSS });

// let the page load and the waiting screen leave, on the virtual clock at about real speed (not recorded)
const tick = (ms) => page.evaluate((ms) => window.__tick(ms), ms);
for (let i = 0; i < 1500; i++) {
  await tick(DT);
  await page.waitForTimeout(DT);
  if (i > 30 && !(await page.evaluate(() => document.body.classList.contains("pl-hold") || !!document.querySelector(".pl-screen")))) break;
}

const setScroll = (y) => page.evaluate(`(${SCROLLER}).scrollTop = ${y}`);
// the scroll at each moment: hold on the opening, then glide from section to section
const moves = []; // { at, from, to, dur }
const sectionStops = async (startAt) => {
  const stops = await page.evaluate(
    `(([sel, holds]) => {
      const el = ${SCROLLER};
      const view = el.clientHeight, max = el.scrollHeight - el.clientHeight;
      let at = el.scrollTop;
      const out = [];
      document.querySelectorAll(sel).forEach((s) => {
        const r = s.getBoundingClientRect();
        const top = el.scrollTop + r.top - view * 0.05;
        const hold = Object.entries(holds).find(([h]) => s.matches(h))?.[1];
        let to = Math.min(max, Math.max(at, top));
        if (to - at > 40) { out.push({ to, hold }); at = to; }
        // a section taller than the screen: page through the rest of it
        while (at + view < top + r.height - 40 && at < max) { at = Math.min(max, at + view * 0.7); out.push({ to: at }); }
      });
      return out;
    })(${JSON.stringify([plan.sections, plan.holds])})`,
  );
  let t = startAt;
  let from = 0;
  for (const s of stops) {
    moves.push({ at: t, from, to: s.to, dur: plan.glide });
    t += plan.glide + (s.hold ?? plan.hold);
    from = s.to;
  }
  return t;
};
const scrollAt = (t) => {
  let y = 0;
  for (const m of moves) {
    if (t < m.at) break;
    const p = Math.min(1, (t - m.at) / m.dur);
    y = m.from + (m.to - m.from) * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  }
  return y;
};

await openIntro(page);
let total = Infinity;
let n = 0;
for (let t = 0; t <= total; t += DT, n++) {
  if (total === Infinity && t >= plan.intro) total = (await sectionStops(t)) + plan.end;
  await setScroll(scrollAt(t));
  await tick(DT);
  await page.screenshot({ path: join(dir, `f${String(n).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 });
}
await browser.close();

execFileSync(ffmpeg, [
  "-v", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "f%05d.jpg"),
  "-vf", `scale=${2 * Math.round((VW * DPR) / 2)}:${2 * Math.round((VH * DPR) / 2)}:flags=lanczos,format=yuv420p`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-movflags", "+faststart", out,
]);
rmSync(dir, { recursive: true, force: true });
writeFileSync(`${out}.json`, JSON.stringify({ intro: plan.intro / 1000 }));
console.log(`${out}: ${n} frames, ${(n / FPS).toFixed(1)} s, scrolling from ${(plan.intro / 1000).toFixed(1)} s`);
