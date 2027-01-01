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

// The pieces of the page are told to the browser at once, instead of each being found out from the one before.
/** a source file's built script and everything it imports, styles included */
const files = (src, found = new Set()) => {
  const m = manifest[src];
  if (!m || found.has(m.file)) return found;
  found.add(m.file);
  for (const f of m.css ?? []) found.add(f);
  for (const i of m.imports ?? []) files(i, found);
  return found;
};
const base = files("index.html");
const parts = (...srcs) => [...new Set(srcs.flatMap((s) => [...files(s)]))].filter((f) => !base.has(f)).map((f) => f.replace("assets/", ""));
// src/card/main.tsx, which the manifest lists under a made-up name because the templates share code with it
const others = ["src/slide/main.tsx", "src/card/desk.tsx", "src/site/main.tsx"];
const main = parts(...manifest["index.html"].dynamicImports.filter((k) => !others.includes(k)));
const own = Object.fromEntries(
  thumbs.map((id) => [id, parts(...["index.tsx", "demo-data.ts"].map((f) => `../my-wed/src/templates/${id}/${f}`)).filter((f) => !main.includes(f))]),
);
if (!others.every((k) => manifest[k]) || !main.length || Object.values(own).some((l) => !l.length)) throw new Error("the names in the manifest have changed");
// The pictures and lettering of each template's first screen (src/first.json, see scripts/first.mjs), which the browser
// would otherwise find out about only once the scripts have run. Names that are gone are left out.
const short = (src) => src.replace(/^.*\/(static|files|site)\//, "");
const built = Object.fromEntries(Object.entries(manifest).filter(([, m]) => /\.(webp|jpe?g|png|svg|woff2)$/.test(m.file)).map(([src, m]) => [short(src), m.file.replace("assets/", "")]));
writeFileSync("dist-ssr/sources.json", JSON.stringify(Object.fromEntries(Object.entries(built).map(([src, f]) => [f, src]))));
writeFileSync("dist-ssr/thumbs.json", JSON.stringify(thumbs));
const sources = JSON.parse(readFileSync("src/first.json", "utf8"));
const first = Object.fromEntries(thumbs.map((id) => [id, (sources[id] ?? []).map((src) => built[src]).filter(Boolean)]));
// a couple's card has photos of its own instead of the sample's
const art = Object.fromEntries(thumbs.map((id) => [id, (sources[id] ?? []).filter((src) => /^t\d+\/(?!demo\/)|woff2$/.test(src)).map((src) => built[src]).filter(Boolean)]));
writeFileSync("dist/first.json", JSON.stringify(Object.fromEntries(thumbs.map((id) => [id, [...own[id], ...first[id]]]))));
const gone = thumbs.filter((id) => !first[id].length);
if (gone.length) console.warn(`chưa có ảnh màn đầu cho ${gone.join(", ")}: chạy node scripts/first.mjs`);
// the waiting screen of components/preloader before any script is in, so the page is never blank
const heart = `<style>
      .pl-screen { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: #fbf7f2; }
      .pl-heart { width: 34px; fill: #d0708c; animation: pl-first 1.2s ease-in-out infinite; }
      @keyframes pl-first { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
    </style>
    <div class="pl-screen"><svg class="pl-heart" viewBox="0 0 32 29" aria-hidden="true"><path d="M16 28C-6 14 2-2 16 6.5 30-2 38 14 16 28Z" /></svg></div>`;
const early = `<script>(function (P, q) {
  var slide = location.pathname.indexOf("/slide/") === 0 || q.has("slide");
  var id = window.__card ? window.__card.row.template_id : q.get("xem");
  var list = slide ? P.slide : innerWidth > 640 && window.top === window ? P.desk : P.main.concat(P.own[id] || [], (q.has("xem") ? P.first : P.art)[id] || []);
  list.forEach(function (f) {
    var l = document.createElement("link"), as = /css$/.test(f) ? "style" : /woff2$/.test(f) ? "font" : /js$/.test(f) ? "" : "image";
    l.rel = as ? "preload" : "modulepreload";
    if (as) l.as = as;
    if (as === "image") l.fetchPriority = "high";
    if (as !== "image") l.crossOrigin = "";
    l.href = "/assets/" + f;
    document.head.appendChild(l);
  });
})(${JSON.stringify({ main, desk: parts("src/card/desk.tsx"), slide: parts("src/slide/main.tsx"), own, first, art })}, new URLSearchParams(location.search));</script>`;

writeFileSync("dist/card.html", shell.replace("<!--/head-->", '<meta name="robots" content="noindex, nofollow" />\n    <!--/head-->').replace("</head>", () => `  ${early}\n  </head>`).replace('<div id="app"></div>', () => `<div id="app">${heart}</div>`));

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
    ${css}
    ${parts("src/site/main.tsx").filter((f) => f.endsWith(".js")).map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}" />`).join("\n    ")}`;
  // "/?thiep=", "/?thu=", "/?mau=", "/?sua=" are served this same file: drop the gallery before it is painted.
  // A card ("/?thiep=", "/?xem=") must not wear the site's styles either: they would recolour its names.
  const clear =
    p.path === "/"
      ? `<script>(function (q) {
  if (/[?&](thiep|xem|thu|mau|sua|vao)=/.test(q)) document.getElementById("app").textContent = "";
  if (/[?&](thiep|xem)=/.test(q)) document.querySelectorAll("link[rel=stylesheet]").forEach(function (l) { l.remove(); });
})(location.search);</script>`
      : "";
  const dressed = shell.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => head);
  // Cloudflare: "/try/", "/create/", "/manage/", "/login" (functions/) without the gallery
  if (p.path === "/") writeFileSync("dist/app.html", dressed);
  const html = dressed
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
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /try/\nDisallow: /create/\nDisallow: /manage/\nDisallow: /login\nDisallow: /my-cards\nDisallow: /*?thu=\nDisallow: /*?mau=\nDisallow: /*?sua=\nDisallow: /*?vao=\n\nSitemap: ${SITE}/sitemap.xml\n`);
rmSync("dist/.vite", { recursive: true });
console.log(`${pages.length} trang tĩnh, ${SITE}`);
