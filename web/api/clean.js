// Runs once a day (on Vercel by vercel.json, "crons"; on Cloudflare see functions/): closes the free cards nobody uses and erases what is left of old ones,
// photos included. The rules are in the database (free_clean in my-wed/supabase/free.sql); calling this more often
// does nothing more.
const call = async (env, method, path, body) => {
  const KEY = env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(env.VITE_SUPABASE_URL + path, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
  return res.json();
};

export const clean = async (env) => {
  try {
    const files = await call(env, "POST", "/rest/v1/rpc/free_clean", {});
    if (files.length) await call(env, "DELETE", "/storage/v1/object/free", { prefixes: files });
    return Response.json({ files: files.length });
  } catch (e) {
    console.error(e.message);
    return Response.json({ error: "clean" }, { status: 500 });
  }
};

export const GET = () => clean(process.env);
