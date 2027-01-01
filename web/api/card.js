// "/t/<code>[?guest=<name>]": the card page, with the couple's names, date and photo in its <head>, so a link
// sent in Zalo, Messenger or Facebook shows a proper preview. Those apps do not run the page's scripts.
// "/slide/<code>" (&slide=1 here, see vercel.json) is the couple's slideshow; "/slide/t33" a template's sample.
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const rpc = async (env, fn, code) => {
  const KEY = env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return res.json();
};

const dayOf = (iso) => {
  const d = new Date(iso ?? "");
  if (Number.isNaN(d.getTime())) return "";
  const s = d.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return s[0].toUpperCase() + s.slice(1);
};

const photoOf = (data) => {
  const p = data.photos ?? {};
  return [p.cover, p.couple, p.destiny, ...(data.album ?? []), ...Object.values(p)]
    .map((x) => x?.src)
    .find((src) => typeof src === "string" && src.startsWith("https://"));
};

/** `env`: the settings of the host, and on Cloudflare (functions/) its files too (ASSETS). */
export const card = async (request, env) => {
  const url = new URL(request.url);
  const code = (url.searchParams.get("code") ?? url.pathname.split("/").pop() ?? "").trim().toLowerCase();
  const slide = url.searchParams.has("slide") || url.pathname.startsWith("/slide/");
  const guest = (url.searchParams.get("guest") ?? url.searchParams.get("khach") ?? "").trim().slice(0, 60);

  // undefined: could not ask, the page itself will try again; null: no such card
  let row;
  let shop = false;
  const [shell] = await Promise.all([
    (env.ASSETS ? env.ASSETS.fetch(new URL("/card", url.origin)) : fetch(new URL("/card.html", url.origin))).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
    (async () => {
      if (slide && /^t\d\d$/.test(code)) return; // the sample: nothing to look up
      if (!/^[a-z0-9-]{6,64}$/.test(code)) row = null;
      else {
        row = await rpc(env, "free_get", code);
        if (!row) {
          row = await rpc(env, "get_invitation", code);
          shop = !!row;
        }
      }
    })().catch((e) => console.error(e.message)),
  ]);
  if (!shell) {
    const plain = new URL("/", url.origin);
    plain.searchParams.set("thiep", code);
    if (guest) plain.searchParams.set("guest", guest);
    return Response.redirect(plain, 302);
  }

  let head = "";
  const locked = !!row?.locked; // its free days are over: the page says so
  if (locked) head = `<title>Thiệp mời cưới</title>`;
  else if (row) {
    const { data } = row;
    const day = dayOf(data.weddingISO);
    const title = `${slide ? "Slide" : "Thiệp"} cưới ${data.groom} & ${data.bride}`;
    const text = slide ? `Slide ảnh cưới của ${data.groom} & ${data.bride}${day && `. ${day}`}.` : [day && `${day}.`, guest ? `Kính mời ${guest} đến chung vui.` : "Trân trọng kính mời bạn đến chung vui."]
      .filter(Boolean)
      .join(" ");
    const image = photoOf(data) ?? `${url.origin}/thumbs/${row.template_id}.jpg`;
    head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(text)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(text)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta name="twitter:card" content="summary_large_image" />`;
  }
  // The page gets the card along with it, instead of asking the database again (src/card/row.ts). Not on Vercel: the
  // page is kept there for a minute, and the couple must see their changes at once.
  if (row && env.ASSETS) head += `\n    <script>window.__card=${JSON.stringify({ code, row, shop }).replace(/</g, "\\u003c")}</script>`;
  const html = head ? shell.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => head) : shell;
  return new Response(html, {
    status: row === null ? 404 : 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // short: a card that is edited or deleted must not linger
      "Cache-Control": row && !locked ? "public, max-age=0, s-maxage=60" : "no-store",
      "X-Robots-Tag": "noindex, nofollow, noimageindex",
    },
  });
};

export const GET = (request) => card(request, process.env);
