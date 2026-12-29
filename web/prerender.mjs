// Last step of the build: card.html (the empty page that opens a card), a ready-made HTML page for the home and
// for each template, sitemap.xml and robots.txt.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { pages, thumbs } from "./dist-ssr/prerender.js";

// the address search engines should list. Cloudflare sets CF_PAGES while it builds
const SITE = process.env.CF_PAGES ? "https://thiepcuoinhatee.pages.dev" : "https://thiepcuoinhatee.vercel.app";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const shell = readFileSync("dist/index.html", "utf8");
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const css = (manifest["src/site/main.tsx"].css ?? []).map((f) => `<link rel="stylesheet" href="/${f}" />`).join("\n    ");

writeFileSync("dist/card.html", shell.replace("<!--/head-->", '<meta name="robots" content="noindex, nofollow" />\n    <!--/head-->'));

mkdirSync("dist/thumbs", { recursive: true });
for (const id of thumbs) copyFileSync(`../my-wed/src/static/thumbs/${id}.jpg`, `dist/thumbs/${id}.jpg`);

for (const p of pages) {
  const url = SITE + p.path;
  const head = `<title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.about)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Thiệp Cưới Nhà Tee" />
    <meta property="og:locale" content="vi_VN" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(p.title)}" />
    <meta property="og:description" content="${esc(p.about)}" />
    <meta property="og:image" content="${SITE}${p.image}" />
    ${css}`;
  // "/?thiep=", "/?thu=", "/?mau=", "/?sua=" are served this same file: drop the gallery before it is painted.
  // A card ("/?thiep=", "/?xem=") must not wear the site's styles either: they would recolour its names.
  const clear =
    p.path === "/"
      ? `<script>(function (q) {
  if (/[?&](thiep|xem|thu|mau|sua)=/.test(q)) document.getElementById("app").textContent = "";
  if (/[?&](thiep|xem)=/.test(q)) document.querySelectorAll("link[rel=stylesheet]").forEach(function (l) { l.remove(); });
})(location.search);</script>`
      : "";
  const html = shell
    .replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => head)
    .replace('<div id="app"></div>', () => `<div id="app">${p.html}</div>${clear}`);
  const dir = `dist${p.path === "/" ? "" : p.path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, html);
  // Cloudflare answers "/mau/x" with this one; with the folder alone it would send people on to "/mau/x/"
  if (p.path !== "/") writeFileSync(`${dir}.html`, html);
}

// Cloudflare shows it for an address that does not exist (without it, the home page)
writeFileSync(
  "dist/404.html",
  `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Không tìm thấy trang · Thiệp Cưới Nhà Tee</title>
    ${css}
  </head>
  <body>
    <main class="manage">
      <h1>Không tìm thấy trang</h1>
      <p class="lead">Đường link không đúng hoặc trang đã được gỡ.</p>
      <p style="margin-top: 20px"><a class="btn main" href="/">Về trang chủ</a></p>
    </main>
  </body>
</html>
`,
);

writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
// cards are not blocked here: a crawler has to open one to see its "noindex". The pages
// that make cards are for people
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /*?thu=\nDisallow: /*?mau=\nDisallow: /*?sua=\n\nSitemap: ${SITE}/sitemap.xml\n`);
rmSync("dist/.vite", { recursive: true });
console.log(`${pages.length} trang tĩnh, ${SITE}`);
