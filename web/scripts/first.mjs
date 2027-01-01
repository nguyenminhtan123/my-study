// Writes src/first.json: the pictures and lettering the first screen of each template needs, so the page can ask for
// them at once (prerender.mjs). Run after a template is added or its first screen changes, on a finished build:
//   npm run build && node scripts/first.mjs        (needs playwright)
import { createReadStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const from = JSON.parse(readFileSync("dist-ssr/sources.json", "utf8"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer((req, res) => {
  const file = `dist${new URL(req.url, "http://x").pathname}`;
  if (!existsSync(file) || file.endsWith("/")) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
  return createReadStream(file).pipe(res);
}).listen(0);
const site = `http://127.0.0.1:${server.address().port}`;

const ids = JSON.parse(readFileSync("dist-ssr/thumbs.json", "utf8"));
const browser = await chromium.launch({ args: ["--no-proxy-server"] });
const context = await browser.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await context.addInitScript(() => {
  addEventListener("message", (e) => {
    if (e.data?.type !== "card-shown" || window.__first) return;
const near = performance.getEntriesByName("near")[0];
    const fonts = performance.getEntriesByType("resource").filter((r) => /woff2$/.test(r.name) && r.responseEnd && r.responseEnd < e.timeStamp);
    window.__first = [...near.detail, ...fonts.map((r) => r.name)].map((u) => u.split("/").pop());
  });
});
const first = {};
const one = async (id) => {
  const page = await context.newPage();
  await page.goto(`${site}/card.html?xem=${id}&live=1&nhanh=1&all=1`);
  await page.waitForFunction(() => window.__first, null, { timeout: 20000 });
  first[id] = [...new Set((await page.evaluate(() => window.__first)).filter((f) => from[f]).map((f) => from[f]))].sort();
  await page.close();
};
const queue = [...ids];
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await one(queue.shift()); }));
await browser.close();
server.close();
writeFileSync("src/first.json", `${JSON.stringify(Object.fromEntries(ids.map((id) => [id, first[id]])), null, 1)}\n`);
console.log(ids.map((id) => `${id} ${first[id].length}`).join(", "));
