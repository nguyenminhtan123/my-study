// Runs once a day (vercel.json, "crons"): closes the free cards nobody uses and erases what is left of old ones,
// photos included. The rules are in the database (free_clean in my-wed/supabase/free.sql); calling this more often
// does nothing more.
const SUPABASE = process.env.VITE_SUPABASE_URL;
const KEY = process.env.VITE_SUPABASE_ANON_KEY;

const call = async (method, path, body) => {
  const res = await fetch(SUPABASE + path, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
  return res.json();
};

export async function GET() {
  try {
    const files = await call("POST", "/rest/v1/rpc/free_clean", {});
    if (files.length) await call("DELETE", "/storage/v1/object/free", { prefixes: files });
    return Response.json({ files: files.length });
  } catch (e) {
    console.error(e.message);
    return Response.json({ error: "clean" }, { status: 500 });
  }
}
