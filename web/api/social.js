// Logging in with Google or Zalo, without their scripts on our pages. The person goes to them and comes back here with a
// word that only this server can turn into who it is; the database keeps a hash of that (free_social in free.sql).
//   POST /api/vao {by, code?, key?}   where to go; with a card, that card is put in the account
//   GET  /api/vao/google, /zalo       coming back
//   POST /api/vao/giu {code, key}     puts a new card in the account this browser is logged in to
//   POST /api/vao/ra                  logs out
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

// Logged in: who it is, signed so that nobody can write one, and never shown to the page. "da-vao" only tells the page
// that there is one.
const DAYS = 400 * 86400; // the most browsers allow
const signKey = (env) => crypto.subtle.importKey("raw", new TextEncoder().encode(`phien:${env.SOCIAL_KEY}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const session = (value, age) => [
  `phien=${value}; Path=/api/vao; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`,
  `da-vao=${value.split(":")[0]}; Path=/; Max-Age=${age}; Secure; SameSite=Lax`,
];
const enter = async (env, who) => {
  const said = `${who}:${Date.now()}`;
  return session(`${said}:${url64(new Uint8Array(await crypto.subtle.sign("HMAC", await signKey(env), new TextEncoder().encode(said))))}`, DAYS);
};
const whoIs = async (request, env) => {
  const m = /(?:^|;\s*)phien=((google|zalo):[\w-]{4,64}):(\d+):([\w-]{43})(?:;|$)/.exec(request.headers.get("cookie") ?? "");
  if (!m || !env.SOCIAL_KEY || Date.now() - Number(m[3]) > DAYS * 1000) return null;
  const sign = Uint8Array.from(atob(m[4].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  return (await crypto.subtle.verify("HMAC", await signKey(env), sign, new TextEncoder().encode(`${m[1]}:${m[3]}`))) ? m[1] : null;
};
const isCard = (code, key) => /^[a-z0-9-]{8,64}$/.test(code) && /^[a-z0-9]{32,64}$/.test(key);

/** free_social: with a card puts it in the account, without gives the cards of the account. */
const ask = async (env, who, card) => {
  const KEY = env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/free_social`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: env.SOCIAL_KEY, p_who: who, p_code: card?.code ?? null, p_key: card?.key ?? null }),
    signal: AbortSignal.timeout(8000),
  });
  const cards = await res.json();
  if (!res.ok) throw new Error(`free_social ${res.status} ${cards?.message}`);
  return cards;
};

const cookie = (value, age) => `vao=${value}; Path=/api/vao; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

export const start = async (request, env) => {
  const { origin } = new URL(request.url);
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });
  const { by, code, key } = (await request.json().catch(() => null)) ?? {};
  const way = Object.hasOwn(BY, by) && BY[by];
  const card = isCard(code, key) ? { code, key } : null;
  if (!way || !way.ready(env) || (code && !card)) return new Response(null, { status: 400 });
  const [state, verifier] = [random(), random()];
  const challenge = url64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  return Response.json(
    { to: way.go(env, `${origin}/api/vao/${by}`, state, challenge) },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": cookie(btoa(JSON.stringify({ by, state, verifier, card })), 600) } },
  );
};

/** /api/vao/giu, /api/vao/ra */
export const stay = async (request, env) => {
  const { origin, pathname } = new URL(request.url);
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });
  const headers = new Headers({ "Cache-Control": "no-store" });
  const out = (status) => {
    session("", 0).forEach((c) => headers.append("Set-Cookie", c));
    return new Response(null, { status, headers });
  };
  if (pathname === "/api/vao/ra") return out(204);
  if (pathname !== "/api/vao/giu") return new Response(null, { status: 404 });
  const { code, key } = (await request.json().catch(() => null)) ?? {};
  if (!isCard(code, key)) return new Response(null, { status: 400 });
  const who = await whoIs(request, env);
  if (!who) return out(401);
  try {
    await ask(env, who, { code, key });
    return new Response(null, { status: 204, headers });
  } catch (e) {
    console.error("giu", e.message);
    return new Response(null, { status: 502, headers });
  }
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
  const to = (said, cards, signed = []) => {
    const headers = new Headers({
      "Cache-Control": "no-store",
      Location: card ? `/manage/${card.code}?account=${said}#${card.key}` : `/login?account=${said}${cards ? `#${encodeURIComponent(JSON.stringify(cards))}` : ""}`,
    });
    [cookie("", 0), ...signed].forEach((c) => headers.append("Set-Cookie", c));
    return new Response(null, { status: 302, headers });
  };
  const code = url.searchParams.get("code");
  if (!Object.hasOwn(BY, by) || was?.by !== by || was.state !== url.searchParams.get("state")) return to("failed");
  // they changed their mind
  if (!code) return to("cancelled");
  try {
    const who = `${by}:${await BY[by].who(env, `${url.origin}/api/vao/${by}`, code, was.verifier)}`;
    const cards = await ask(env, who, card);
    const signed = await enter(env, who);
    return card ? to("ok", null, signed) : to("ok", cards, signed);
  } catch (e) {
    console.error("vao", by, e.message);
    return to("failed");
  }
};
