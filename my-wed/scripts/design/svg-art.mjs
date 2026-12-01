// Render a template's code-drawn art (an HTML page of <svg id="..."> pieces) to transparent WebP files,
// for templates whose medium is line art drawn in code rather than AI paintings.
// Run: node scripts/design/svg-art.mjs design/tNN/art.html design/tNN/art [scale=3]
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

import { ffmpeg, launch } from "./browser.mjs";

const [src, out, scale = "3"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await launch();
const page = await (await browser.newContext({ deviceScaleFactor: Number(scale) })).newPage();
await page.goto(`file://${resolve(src)}`);
for (const el of await page.$$("svg[id]")) {
  const id = await el.getAttribute("id");
  const png = join(out, `${id}.png`);
  await el.screenshot({ path: png, omitBackground: true });
  execFileSync(ffmpeg, ["-v", "error", "-y", "-i", png, "-c:v", "libwebp", "-lossless", "0", "-q:v", "90", join(out, `${id}.webp`)]);
  rmSync(png);
  console.log(join(out, `${id}.webp`));
}
await browser.close();
