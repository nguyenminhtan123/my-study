// Cloudflare Pages: what Vercel does with vercel.json and api/. Runs only for the addresses in public/_routes.json,
// everything else is served as a plain file.
import { card } from "../api/card.js";
import { clean } from "../api/clean.js";
import { hit } from "../api/hit.js";
import { mine } from "../api/mine.js";
import { pay } from "../api/pay.js";
import { back, start, stay } from "../api/social.js";

// programs that name themselves are kept off the pages that make cards (the same list as in vercel.json)
const ROBOT =
  /GPTBot|ChatGPT|OAI-SearchBot|OpenAI|ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|anthropic|Perplexity|Bytespider|CCBot|Amazonbot|meta-external|Applebot-Extended|cohere|Mistral|Manus|HeadlessChrome|PhantomJS|python|Python|Scrapy|curl|Wget|axios|node-fetch|Go-http/;

// Pages has no timetable of its own: the daily cleaning goes along with the first visit of the day. Each machine of
// Cloudflare keeps its own note of the day, so it may run a few times; it only ever does what is due.
let cleaned = "";

/** iPhones play a song only from a server that hands it out in pieces, which plain files on Pages do not promise. */
const song = async (request, whole) => {
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const headers = new Headers(whole.headers);
  headers.set("Accept-Ranges", "bytes");
  // while a new version is spreading a file can be missing for a moment: that must not be remembered
  headers.set("Cache-Control", whole.ok ? "public, max-age=31536000, immutable" : "no-store");
  if (whole.status !== 200 || !m || (!m[1] && !m[2])) return new Response(whole.body, { status: whole.status, headers });
  const all = await whole.arrayBuffer();
  const size = all.byteLength;
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  headers.set("Content-Range", `bytes ${from}-${to}/${size}`);
  headers.set("Content-Length", String(to - from + 1));
  return new Response(new Uint8Array(all, from, to - from + 1), { status: 206, headers });
};

const answer = async ({ request, env }) => {
  const url = new URL(request.url);
  const path = url.pathname;
  const is = (method) => request.method === method || (method === "GET" && request.method === "HEAD");
  const no = () => new Response("Method Not Allowed", { status: 405 });
  /** a file of the build under its own name: Pages itself would send ".html" addresses elsewhere */
  const file = (name) => env.ASSETS.fetch(new Request(new URL(name, url), { headers: request.headers }));

  if (path === "/api/pay") return request.method === "POST" ? pay(request, env) : no();
  if (path === "/api/hit") return request.method === "POST" ? hit(request, env) : no();
  if (path === "/api/vao") return request.method === "POST" ? start(request, env) : no();
  if (path.startsWith("/api/vao/") && request.method === "POST") return stay(request, env);
  if (path.startsWith("/api/vao/")) return request.method === "GET" ? back(request, env) : no();
  if (path === "/api/mine") return request.method === "POST" || is("GET") ? mine(request) : no();
  if (path === "/api/clean") return is("GET") ? clean(env) : no();
  if (!is("GET")) return no();
  if (/^\/(t|slide)\/[^/]+$/.test(path)) return card(request, env);
  if (path.startsWith("/nhac/")) return song(request, await env.ASSETS.fetch(new URL(path, url)));
  if (path === "/card.html" || /^\/google\w+\.html$/.test(path)) return file(path.replace(/\.html$/, "") + url.search);
  // the site's own pages, drawn in the browser (src/site/main.tsx)
  if (/^\/(login|my-cards|(try|create|manage)\/[^/]+)\/?$/.test(path)) {
    if (/^\/(try|create)\//.test(path) && ROBOT.test(request.headers.get("user-agent") ?? "")) return Response.redirect(new URL("/robots.txt", url), 307);
    return file("/app" + url.search);
  }
  // "?thu=", "?mau=", "?sua=", "?vao=" are the older addresses of the same pages
  if (path === "/") {
    const q = url.searchParams;
    if ((q.has("thu") || q.has("mau")) && ROBOT.test(request.headers.get("user-agent") ?? ""))
      return Response.redirect(new URL("/robots.txt", url), 307);
    // without the gallery, whose pictures would be fetched ahead of the card (prerender.mjs)
    return file((q.has("thiep") || q.has("xem") ? "/card" : q.has("thu") || q.has("mau") || q.has("sua") || q.has("vao") ? "/app" : "/") + url.search);
  }
  return file("/404");
};

export const onRequest = async (context) => {
  const { request, env } = context;
  const today = new Date().toISOString().slice(0, 10);
  if (cleaned !== today) {
    cleaned = today;
    context.waitUntil(clean(env));
  }
  const res = await answer(context);
  const { pathname, searchParams: q } = new URL(request.url);
  if (!/^\/(t|slide|api|manage)\/|^\/card\.html$/.test(pathname) && !q.has("thiep") && !q.has("sua")) return res;
  const own = new Response(res.body, res);
  own.headers.set("X-Robots-Tag", "noindex, nofollow, noimageindex");
  return own;
};
