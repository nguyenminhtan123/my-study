// Screenshot each template's opened cover at an iPhone's full screen size (393x852 @2x), for photo posts and mockups.
// Needs the dev server (zmp start -P 3100). Run: node scripts/design/covers.mjs <outDir> <tNN> [tNN...] [--wait ms]
import { mkdirSync } from "node:fs";

import { APP, HIDE_CHROME, launch, openIntro, serveIconFont } from "./browser.mjs";

const args = process.argv.slice(2);
const wi = args.indexOf("--wait");
const wait = wi >= 0 ? Number(args.splice(wi, 2)[1]) : 7500;
const [out, ...ids] = args;
mkdirSync(out, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const id of ids) {
  const page = await ctx.newPage();
  await serveIconFont(page);
  await page.goto(`${APP}/template/${id}`);
  await page.addStyleTag({ content: HIDE_CHROME });
  await page.waitForTimeout(800);
  await openIntro(page);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${id}.png` });
  console.log(id);
  await page.close();
}
await browser.close();
