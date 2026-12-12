// Record a template frame by frame for TikTok, smooth whatever the machine's speed: the page runs on a virtual
// clock (timers, requestAnimationFrame, performance.now, Date and every CSS animation and transition follow it),
// and each video frame advances that clock by exactly 1/30 s, sets the scroll, then takes a screenshot. The real-time
// screencast of tiktok.mjs drops frames while scrolling; this cannot.
// Needs the dev server (zmp start -P 3100).
// Run: node scripts/design/tiktok-frames.mjs <tNN> <out.mp4> <plan.json>
// plan: { "intro": ms on the opening before scrolling, "sections": ".tNN-sec, .tNN-thanks", "glide": ms, "hold": ms,
//         "holds": { "<selector>": ms, ... } (a longer stop on the sections that match), "end": ms held on the last }
// Env: TIKTOK_VIEW=WxH, TIKTOK_DPR (default 405x720 @3), TIKTOK_CSS (extra CSS, e.g. to hide the gift box),
// TIKTOK_HIDE_ADDRESS=1 (hide street addresses), TIKTOK_NOW (an ISO date the page believes it is, so a demo card's countdown is not all zeros once its date has passed).
// A one-screen template turned page by page ([data-pager-next], t36) is not scrolled: its button is tapped once a page.
// Writes <out>.json: { "intro": s } (the second the scrolling starts).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { APP, HIDE_CHROME, SCROLLER, ffmpeg, launch, openIntro, serveIconFont } from "./browser.mjs";
import { CLOCK } from "./vclock.mjs";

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


const dir = mkdtempSync(join(tmpdir(), `frames-${id}-`));
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
if (process.env.TIKTOK_NOW) await ctx.addInitScript(`window.__VCLOCK_BASE = ${Date.parse(process.env.TIKTOK_NOW)}`);
await ctx.addInitScript(CLOCK);
const page = await ctx.newPage();
await serveIconFont(page);
// TIKTOK_QUERY="?khach=..." opens the card for one named guest (the "Kính gửi …" line shows their name)
await page.goto(`${APP}/template/${id}${process.env.TIKTOK_QUERY || ""}`);
await page.addStyleTag({ content: HIDE_CHROME });
if (process.env.TIKTOK_CSS) await page.addStyleTag({ content: process.env.TIKTOK_CSS });
// TIKTOK_HIDE_ADDRESS=1: hide every line that reads like a street address (TikTok removes videos showing one), whatever
// class the template gives it: the innermost element with a number and a word such as Đường, Phường, Quận, a city's
// name, or that starts with "Số 1"
if (process.env.TIKTOK_HIDE_ADDRESS)
  await page.evaluate(() => {
    const addr = (el) => {
      const t = el.textContent || "";
      return t.length < 160 && /\d/.test(t) && /(Đường|Phường|Quận|Huyện|Phố|Xã|Ấp|Thôn|P\.\s?\d|Q\.\s?\d|^\s*Số\s*\d|Hà Nội|Hồ Chí Minh|TP\.|Thành phố|Tỉnh|Đà Nẵng|Đà Lạt|Huế|Cần Thơ|Hải Phòng|Nha Trang|Vũng Tàu|Lâm Đồng)/.test(t);
    };
    // the innermost element holding the address, not the card around it
    const hide = () =>
      document.querySelectorAll("p, span, div, address, small, li").forEach((el) => {
        if (addr(el) && ![...el.children].some(addr)) el.style.setProperty("visibility", "hidden", "important");
      });
    hide();
    new MutationObserver(hide).observe(document.body, { childList: true, subtree: true });
  });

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

// a one-screen template turned page by page (t36): no intro to open; after `intro` ms on the cover, its next button is
// tapped once per page, `glide + hold` ms apart (the turn plays during the glide)
const pages = await page.evaluate(() => Number(document.querySelector("[data-pages]")?.getAttribute("data-pages") || 0));
const pager = pages > 1 && !!(await page.$("[data-pager-next]"));
if (!pager) await openIntro(page);
const turnAt = (k) => plan.intro + k * (plan.glide + plan.hold);
let turned = 0;
let total = pager ? turnAt(pages - 1) + plan.end : Infinity;
let n = 0;
// a lenticular card on the page reports how far it is turned; the phone in the video tilts with it (phone.py --turn)
const turns = [];
for (let t = 0; t <= total; t += DT, n++) {
  if (pager) {
    if (turned < pages - 1 && t >= turnAt(turned)) {
      await page.evaluate(() => document.querySelector("[data-pager-next]").click());
      turned++;
    }
  } else {
    if (total === Infinity && t >= plan.intro) total = (await sectionStops(t)) + plan.end;
    await setScroll(scrollAt(t));
  }
  await tick(DT);
  await page.screenshot({ path: join(dir, `f${String(n).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 });
  turns.push(await page.evaluate(() => window.__lenticularTurn ?? null));
}
await browser.close();

execFileSync(ffmpeg, [
  "-v", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "f%05d.jpg"),
  "-vf", `scale=${2 * Math.round((VW * DPR) / 2)}:${2 * Math.round((VH * DPR) / 2)}:flags=lanczos,format=yuv420p`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-movflags", "+faststart", out,
]);
rmSync(dir, { recursive: true, force: true });
writeFileSync(`${out}.json`, JSON.stringify({ intro: plan.intro / 1000 }));
if (turns.some((v) => v != null)) writeFileSync(`${out}.turn.json`, JSON.stringify(turns));
console.log(`${out}: ${n} frames, ${(n / FPS).toFixed(1)} s, scrolling from ${(plan.intro / 1000).toFixed(1)} s`);
