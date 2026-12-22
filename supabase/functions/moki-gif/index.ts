// Moki GIFs (nur Premium): gibt den Giphy-Schluessel an Premium-Konten heraus (Giphy verlangt, dass der Browser selbst sucht)
// und prueft vor dem Senden jedes GIF einmal bei Giphy: nur Altersstufe "g" darf in den Chat. Gespeichert wird nur der Link.
const URL0 = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const KEYS = ["GIPHY_KEY", "GIPHY_KEY2"].map((k) => (Deno.env.get(k) || "").trim()).filter(Boolean);   // der zweite springt ein, wenn der erste nicht geht
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
async function rpc(fn: string, a: unknown) {
  const r = await fetch(`${URL0}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" }, body: JSON.stringify(a), signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(fn + " " + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return out({ err: "method" });
  try {
    const raw = await req.text(); if (raw.length > 2000) return out({ err: "size" });
    const b = JSON.parse(raw), id = String(b.id || ""), chk = b.act === "check"; if (chk && !/^[A-Za-z0-9]{4,40}$/.test(id)) return out({ err: "gif" });
    const w = await rpc("moki_gif_who", { p_token: String(b.token || ""), p_id: chk ? id : "" }); if (!w.ok) return out(w);
    if (!KEYS.length) return out({ err: "off" });
    if (!chk) return out({ ok: true, key: KEYS[0], keys: KEYS });
    if (w.known === true) return out({ ok: true }); if (w.known === false) return out({ err: "gif" });
    let r!: Response;
    for (const k of KEYS) { r = await fetch(`https://api.giphy.com/v1/gifs/${id}?api_key=${encodeURIComponent(k)}&rating=g`, { signal: AbortSignal.timeout(8000) }); if (![401, 403, 429].includes(r.status)) break; }
    if (r.status === 404 || r.status === 400) { await rpc("moki_gif_put", { p_id: id, p_ok: false, p_url: null, p_w: null, p_h: null }); return out({ err: "gif" }); }
    if (!r.ok) { console.error("giphy", r.status); return out({ err: "off" }); }
    const d = (await r.json()).data || {}, f = (d.images || {}).fixed_width || {}, u = String(f.webp || f.url || ""), good = d.id === id && d.rating === "g" && /^https:\/\/media[0-9]*\.giphy\.com\//.test(u);
    await rpc("moki_gif_put", { p_id: id, p_ok: good, p_url: good ? u : null, p_w: Number(f.width) || 200, p_h: Number(f.height) || 200 });
    return out(good ? { ok: true } : { err: "gif" });
  } catch (e) { console.error(String(e).slice(0, 160).replace(/api_key=[^&]*/g, "")); return out({ err: "off" }); }
});
