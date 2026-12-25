// Dateien eines Spiels aus einem privaten GitHub-Repo: der Server holt sie, der Key verlaesst ihn nie. Wer darf, entscheidet moki_spiel_quelle.
const URL0 = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-moki-token", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Max-Age": "86400" };
const err = (status: number, e: string) => new Response(JSON.stringify({ err: e }), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "GET") return err(405, "method");
  try {
    const u = new URL(req.url), id = u.searchParams.get("id") || "", f = u.searchParams.get("f") || "", token = req.headers.get("x-moki-token") || "";
    if (!/^[a-z0-9-]{1,60}$/.test(id) || !/^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/.test(f) || f.length > 200) return err(400, "datei");
    const r = await fetch(`${URL0}/rest/v1/rpc/moki_spiel_quelle`, { method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: token, p_id: id }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error("quelle " + r.status);
    const q = await r.json(); if (!q.ok) return err(403, q.err); if (!q.key) return err(424, "key");
    const g = await fetch(`https://api.github.com/repos/${q.repo}/contents/${f}?ref=${encodeURIComponent(q.zweig)}`, { headers: { Accept: "application/vnd.github.raw+json", Authorization: "Bearer " + q.key, "User-Agent": "spiel-datei" }, signal: AbortSignal.timeout(60000) });
    if (!g.ok) { await g.body?.cancel(); return err(g.status === 401 ? 424 : g.status === 404 || g.status === 403 ? 404 : 502, g.status === 401 ? "key" : "github " + g.status); }
    const h: Record<string, string> = { ...CORS, "Content-Type": "application/octet-stream", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600", Vary: "x-moki-token" }; const n = g.headers.get("content-length"); if (n && !g.headers.get("content-encoding")) h["Content-Length"] = n;
    return new Response(g.body, { headers: h });
  } catch (e) { console.error(String(e)); return err(502, "server"); }
});
