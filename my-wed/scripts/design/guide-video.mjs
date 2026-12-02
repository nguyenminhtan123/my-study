// Record the "how to use the mini app" walkthrough frame by frame (virtual clock, smooth): the gallery, scrolling it,
// tapping "Xem thử" on a template, the card opening and scrolling, then back to the gallery. A soft circle shows each
// tap. Needs the dev server (zmp start -P 3100).
// Run: node scripts/design/guide-video.mjs <tNN to open> <out.mp4>
// Writes <out>.json: [{ at, step }] the second each step's caption starts.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { APP, SCROLLER, ffmpeg, launch, serveIconFont } from "./browser.mjs";
import { CLOCK } from "./vclock.mjs";

const [id = "t33", out] = process.argv.slice(2);
if (!out) {
  console.error("usage: node scripts/design/guide-video.mjs <tNN> <out.mp4>");
  process.exit(1);
}
const FPS = 30;
const DT = 1000 / FPS;
const VW = 393;
const VH = 852;

const dir = mkdtempSync(join(tmpdir(), "guide-"));
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(CLOCK);
const page = await ctx.newPage();
await serveIconFont(page);
await page.goto(`${APP}/`);
await page.addStyleTag({
  content: `.gl-music{display:none!important}
  .gd-tap{position:fixed;z-index:99999;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;pointer-events:none;
    background:rgba(255,255,255,.35);border:5px solid #fff;box-shadow:0 0 0 9px rgba(214,70,120,.75),0 0 0 22px rgba(214,70,120,.25),0 6px 18px rgba(0,0,0,.3);
    animation:gd-tap 1.4s ease-out both}
  @keyframes gd-tap{0%{transform:scale(.4);opacity:0}15%{transform:scale(1);opacity:1}45%{transform:scale(1.1)}60%{transform:scale(.8);opacity:1}100%{transform:scale(1.2);opacity:0}}`,
});
const tick = (ms) => page.evaluate((ms) => window.__tick(ms), ms);
// let the gallery load, about real speed, not recorded
for (let i = 0; i < 90; i++) {
  await tick(DT);
  await page.waitForTimeout(DT);
}

let n = 0;
let t = 0;
const steps = [];
const frame = async () => {
  await tick(DT);
  await page.screenshot({ path: join(dir, `f${String(n++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 });
  t += DT;
};
const hold = async (ms) => {
  for (let e = 0; e < ms; e += DT) await frame();
};
const step = (s) => steps.push({ at: +(t / 1000).toFixed(2), step: s });
const scrollTop = () => page.evaluate(`(${SCROLLER}).scrollTop`);
const glide = async (to, ms) => {
  const from = await scrollTop();
  for (let e = 0; e <= ms; e += DT) {
    const p = Math.min(1, e / ms);
    const y = from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    await page.evaluate(`(${SCROLLER}).scrollTop = ${y}`);
    await frame();
  }
};
// a tap: the circle shows, then the real click lands under it
const tap = async (sel) => {
  const box = await (await page.$(sel)).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(([x, y]) => {
    const c = document.createElement("i");
    c.className = "gd-tap";
    c.style.left = `${x}px`;
    c.style.top = `${y}px`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1400);
  }, [x, y]);
  await hold(800);
  await page.mouse.click(x, y);
  await hold(600);
};

const card = `.gl-card:nth-child(${(await page.evaluate((id) => [...document.querySelectorAll(".gl-card img")].findIndex((im) => im.src.includes(`/${id}`)), id)) + 1 || 2})`;

step(1); // open the mini app: the gallery
await hold(2200);
step(2); // scroll through the templates
await glide(1100, 2200);
await hold(500);
await glide(0, 1400);
await hold(300);
step(3); // tap "Xem thử"
await tap(card);
step(4); // the card opens; scroll it like a guest
await hold(7500);
const view = await page.evaluate(`(${SCROLLER}).clientHeight`);
for (let i = 1; i <= 4; i++) {
  await glide((await scrollTop()) + view * 0.75, 900);
  await hold(800);
}
step(5); // back to the list for another template
await tap(".gl-bar-back");
await hold(1500);
step(6); // end: message the shop
await hold(2600);
await browser.close();

execFileSync(ffmpeg, ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "f%05d.jpg"),
  "-vf", "scale=786:1704:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-movflags", "+faststart", out]);
rmSync(dir, { recursive: true, force: true });
writeFileSync(`${out}.json`, JSON.stringify(steps));
console.log(`${out}: ${n} frames, ${(n / FPS).toFixed(1)} s`, JSON.stringify(steps));
