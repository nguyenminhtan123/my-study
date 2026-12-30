// Logging in with Google or Zalo, without their scripts on our pages. The person goes to them and comes back here with a
// word that only this server can turn into who it is; the database keeps a hash of that (free_social in free.sql).
//   POST /api/vao {by, code?, key?}   where to go; with a card, that card is put in the account
//   GET  /api/vao/google, /zalo       coming back
// Settings (Cloudflare → Pages → Variables): GOOGLE_ID, GOOGLE_SECRET, ZALO_ID, ZALO_SECRET, SOCIAL_KEY.
const url64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = () => url64(crypto.getRandomValues(new Uint8Array(32)));
const form = (o) => ({ method: "POST", body: new URLSearchParams(o), signal: AbortSignal.timeout(8000) });
const json = async (res) => {
  const body = await res.json();
  if (!res.ok || body.error) throw new Error(`${res.status} ${JSON.stringify(body.error_name ?? body.error)}`);
  return body;
};

const BY = {
  google: {
    ready: (env) => env.GOOGLE_ID && env.GOOGLE_SECRET,
    go: (env, back, state, challenge) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
        client_id: env.GOOGLE_ID, redirect_uri: back, response_type: "code", scope: "openid", prompt: "select_account",
        state, code_challenge: challenge, code_challenge_method: "S256",
      })}`,
    who: async (env, back, code, verifier) => {
      const t = await json(await fetch("https://oauth2.googleapis.com/token", form({
        client_id: env.GOOGLE_ID, client_secret: env.GOOGLE_SECRET, redirect_uri: back, grant_type: "authorization_code", code, code_verifier: verifier,
      })));
      // straight from Google over https, so its signature needs no checking
      const id = JSON.parse(atob(t.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (id.aud !== env.GOOGLE_ID) throw new Error("aud");
      return id.sub;
    },
  },
  zalo: {
    ready: (env) => env.ZALO_ID && env.ZALO_SECRET,
    go: (env, back, state, challenge) =>
      `https://oauth.zaloapp.com/v4/permission?${new URLSearchParams({ app_id: env.ZALO_ID, redirect_uri: back, state, code_challenge: challenge })}`,
    who: async (env, back, code, verifier) => {
      const ask = form({ app_id: env.ZALO_ID, grant_type: "authorization_code", code, code_verifier: verifier });
      const t = await json(await fetch("https://oauth.zaloapp.com/v4/access_token", { ...ask, headers: { secret_key: env.ZALO_SECRET } }));
      const me = await json(await fetch("https://graph.zalo.me/v2.0/me?fields=id", { headers: { access_token: t.access_token }, signal: AbortSignal.timeout(8000) }));
      return me.id;
    },
  },
};

const cookie = (value, age) => `vao=${value}; Path=/api/vao; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

export const start = async (request, env) => {
  const { origin } = new URL(request.url);
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });
  const { by, code, key } = (await request.json().catch(() => null)) ?? {};
  const way = Object.hasOwn(BY, by) && BY[by];
  const card = /^[a-z0-9-]{8,64}$/.test(code) && /^[a-z0-9]{32,64}$/.test(key) ? { code, key } : null;
  if (!way || !way.ready(env) || (code && !card)) return new Response(null, { status: 400 });
  const [state, verifier] = [random(), random()];
  const challenge = url64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  return Response.json(
    { to: way.go(env, `${origin}/api/vao/${by}`, state, challenge) },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": cookie(btoa(JSON.stringify({ by, state, verifier, card })), 600) } },
  );
};

export const back = async (request, env) => {
  const url = new URL(request.url);
  const by = url.pathname.split("/")[3];
  let was = null;
  try {
    was = JSON.parse(atob(/(?:^|;\s*)vao=([^;]+)/.exec(request.headers.get("cookie") ?? "")?.[1]));
  } catch {
    // no cookie: not started here, or too long ago
  }
  const card = was?.card;
  // what comes after # stays in the browser
  const to = (said, cards) =>
    new Response(null, {
      status: 302,
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": cookie("", 0),
        Location: card ? `/?sua=${card.code}&tra=${said}#${card.key}` : `/?vao=${said}${cards ? `#${encodeURIComponent(JSON.stringify(cards))}` : ""}`,
      },
    });
  const code = url.searchParams.get("code");
  if (!Object.hasOwn(BY, by) || was?.by !== by || was.state !== url.searchParams.get("state")) return to("loi");
  // they changed their mind
  if (!code) return to("1");
  try {
    const who = await BY[by].who(env, `${url.origin}/api/vao/${by}`, code, was.verifier);
    const KEY = env.VITE_SUPABASE_ANON_KEY;
    const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/free_social`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_secret: env.SOCIAL_KEY, p_who: `${by}:${who}`, p_code: card?.code ?? null, p_key: card?.key ?? null }),
      signal: AbortSignal.timeout(8000),
    });
    const cards = await res.json();
    if (!res.ok) throw new Error(`free_social ${res.status} ${cards?.message}`);
    return card ? to("qr") : cards.length ? to("xong", cards) : to("trong");
  } catch (e) {
    console.error("vao", by, e.message);
    return to("loi");
  }
};
