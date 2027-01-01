// Last step of the build: a ready-made HTML page for the home and each occasion, 404.html, sitemap.xml, robots.txt.
import { readFileSync, writeFileSync } from "node:fs";

import { pages } from "./dist-ssr/prerender.js";

// a new domain: change it here and in web/src/site (ui.tsx, Home.tsx)
const SITE = "https://thiepmungnhatee.pages.dev";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const shell = readFileSync("dist/index.html", "utf8");

const write = (file, head, body) =>
  writeFileSync(`dist/${file}`, shell.replace("<!--head-->", () => head).replace('<div id="app"></div>', () => body));

for (const p of pages) {
  const url = SITE + p.path;
  const share = p.share ?? p;
  write(
    p.path === "/" ? "index.html" : `${p.path.slice(1)}.html`,
    `<title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.about)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Thiệp Mừng Nhà Tee" />
    <meta property="og:locale" content="vi_VN" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(share.title)}" />
    <meta property="og:description" content="${esc(share.about)}" />
    <meta property="og:image" content="${SITE}${p.image}" />`,
    // a card being read must not show the form first
    `<div id="app">${p.html}</div>${p.share ? '<script>if (location.hash.length > 1) document.getElementById("app").textContent = "";</script>' : ""}`,
  );
}
writeFileSync(
  "dist/404.html",
  shell
    .replace("<!--head-->", '<title>Không tìm thấy trang · Thiệp Mừng Nhà Tee</title>\n    <meta name="robots" content="noindex" />')
    .replace(/<script type="module"[^>]*><\/script>/, "")
    .replace(
      '<div id="app"></div>',
      '<main class="manage"><h1>Không tìm thấy trang</h1><p class="lead">Đường link không đúng.</p><p style="margin-top: 20px"><a class="btn main" href="/">Chọn thiệp mừng</a></p></main>',
    ),
);
writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join("\n")}\n</urlset>\n`,
);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${pages.length} trang tĩnh, ${SITE}`);
