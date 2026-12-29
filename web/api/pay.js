// Called by SePay each time money reaches the shop's bank account (my.sepay.vn → Webhooks: this address, "API Key").
// The database checks the key and opens the card the transfer names (free_paid in my-wed/supabase/free.sql);
// transfers about anything else are not kept. SePay sends again whatever is not answered {"success": true}.
const say = (status, body) => Response.json(body, { status });

export const pay = async (request, env) => {
  const KEY = env.VITE_SUPABASE_ANON_KEY;
  const secret = /^Apikey\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!secret) return say(401, { success: false });
  const t = await request.json().catch(() => null);
  if (!t || t.id === undefined) return say(400, { success: false });
  if (t.transferType !== "in") return say(200, { success: true });
  try {
    const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/free_paid`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_secret: secret,
        p_id: String(t.id),
        p_amount: Math.round(Number(t.transferAmount)) || 0,
        p_text: `${t.content ?? ""} ${t.description ?? ""}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const said = await res.json();
    if (res.ok) {
      console.log("pay", t.id, said);
      return say(200, { success: true });
    }
    console.error("pay", t.id, res.status, said?.message);
    return say(said?.message === "not_found" ? 401 : 500, { success: false });
  } catch (e) {
    console.error("pay", t.id, e.message);
    return say(500, { success: false });
  }
};

export const POST = (request) => pay(request, process.env);
