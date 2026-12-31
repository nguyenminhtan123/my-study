// Counts a visit: which kind of page, from which country, on what device. No cookies, no address, no name, no card
// code: src/track.ts sends only the kind of page, and only daily totals are kept (free_hit in free.sql).
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|zalo\w*(share|crawler)/i;

const first = (s, list, other) => list.find(([, re]) => re.test(s))?.[0] ?? other;
const OS = [["iOS", /iPhone|iPad|iPod/], ["Android", /Android/], ["Windows", /Windows/], ["macOS", /Mac OS X/], ["Linux", /Linux|CrOS/]];
const BROWSER = [
  ["Zalo", /Zalo/i], ["TikTok", /musical_ly|TikTok|BytedanceWebview/i], ["Facebook", /FBAN|FBAV|FB_IAB|Messenger/], ["Instagram", /Instagram/],
  ["Cốc Cốc", /coc_coc/i], ["Samsung", /SamsungBrowser/], ["Edge", /Edg/], ["Opera", /OPR/], ["Firefox", /Firefox|FxiOS/],
  ["Chrome", /Chrome|CriOS/], ["Safari", /Safari/],
];

export const hit = async (request, env) => {
  const ua = request.headers.get("user-agent") ?? "";
  const b = await request.json().catch(() => null);
  if (!b || typeof b.page !== "string" || ROBOT.test(ua)) return new Response(null, { status: 204 });
  const os = first(ua, OS, "Khác");
  // iPads say they are Macs; the page tells whether the screen is touched
  const pad = /iPad/.test(ua) || (os === "macOS" && b.touch === true);
  const country = request.cf?.country ?? request.headers.get("x-vercel-ip-country") ?? "";
  await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/free_hit`, {
    method: "POST",
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      p_page: b.page,
      p_country: /^[A-Z]{2}$/.test(country) ? country : "??",
      p_device: pad || (os === "Android" && !/Mobile/.test(ua)) ? "Máy tính bảng" : /iOS|Android/.test(os) ? "Điện thoại" : "Máy tính",
      p_os: pad ? "iOS" : os,
      p_browser: first(ua, BROWSER, "Khác"),
      p_source: typeof b.from === "string" ? b.from : "",
      p_new: b.first === true,
      p_fresh: b.first === true && b.fresh === true,
    }),
    signal: AbortSignal.timeout(5000),
  }).then((r) => r.ok || console.error("hit", r.status), (e) => console.error("hit", e.message));
  return new Response(null, { status: 204 });
};

export const POST = (request) => hit(request, process.env);
