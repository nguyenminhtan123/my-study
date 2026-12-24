// Last step of the build: card.html (the empty page that opens a card), a ready-made HTML page for the home and
// for each template, sitemap.xml and robots.txt.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { pages, thumbs } from "./dist-ssr/prerender.js";

// on Vercel this is the site's own domain, so buying one needs no change here
const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "thiep-cuoi-mien-phi.vercel.app"}`;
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
  // "/?thiep=", "/?mau=", "/?sua=" are served this same file: drop the gallery before it is painted
  const clear = p.path === "/" ? `<script>if (location.search.length > 1 && /[?&](thiep|xem|mau|sua)=/.test(location.search)) document.getElementById("app").textContent = "";</script>` : "";
  const html = shell
    .replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => head)
    .replace('<div id="app"></div>', () => `<div id="app">${p.html}</div>${clear}`);
  const dir = `dist${p.path === "/" ? "" : p.path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, html);
}

writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
// cards are not blocked here: a crawler has to open one to see its "noindex"
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
rmSync("dist/.vite", { recursive: true });
console.log(`${pages.length} trang tĩnh, ${SITE}`);
