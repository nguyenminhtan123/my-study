// The cards of this browser ("Thiệp của bạn") kept in a cookie as well. Safari erases what a page stores by itself
// after 7 days without a visit; a cookie set by the server stays. Only this address reads it, no page or script can.
//   POST {cards: [{code, key, names, mark}]}  keeps the list, an empty one forgets it
//   GET                                 gives it back
const DAYS = 400 * 86400; // the most browsers allow
const LIMIT = 3600; // one cookie holds 4096 bytes, its name and settings included

const good = (c) => /^[a-z0-9-]{8,64}$/.test(c?.code) && /^[a-z0-9]{32,64}$/.test(c?.key);
/** "moi": made here, "luu": in an account (src/site/store.ts) */
const marked = (mark) => (mark === "moi" || mark === "luu" ? { mark } : {});
const pack = (cards) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(cards.map((c) => [c.code, c.key, c.names, ...(c.mark ? [c.mark] : [])])))));
const unpack = (s) => {
  try {
    const list = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))));
    return list.map(([code, key, names, mark]) => ({ code, key, names: String(names), ...marked(mark) })).filter(good);
  } catch {
    return [];
  }
};

export const mine = async (request) => {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (request.method !== "POST") {
    const kept = /(?:^|;\s*)thiep=([^;]+)/.exec(request.headers.get("cookie") ?? "")?.[1];
    return Response.json(kept ? unpack(kept) : [], { headers });
  }
  // only our own pages may change it
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.cards)) return new Response(null, { status: 400 });
  const cards = body.cards.slice(0, 20).filter(good).map((c) => ({ code: c.code, key: c.key, names: String(c.names ?? "").slice(0, 60), ...marked(c.mark) }));
  while (cards.length && pack(cards).length > LIMIT) cards.pop();
  const age = cards.length ? DAYS : 0;
  headers.append("Set-Cookie", `thiep=${cards.length ? pack(cards) : ""}; Path=/api/mine; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`);
  // for the page to know there is something to ask for
  headers.append("Set-Cookie", `co-thiep=${cards.length ? 1 : ""}; Path=/; Max-Age=${age}; Secure; SameSite=Lax`);
  return new Response(null, { status: 204, headers });
};
