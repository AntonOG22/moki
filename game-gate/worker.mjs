// Cloudflare Worker: startet dasselbe Panel wie "node server.js". ADMIN_PASSWORD und DB_SECRET stehen nur bei Cloudflare als Secret.
import { httpServerHandler } from "cloudflare:node";
import "./server.js";
const panel = httpServerHandler({ port: 8080 });
export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    if (req.method === "POST" && (p === "/login" || p === "/redeem") && env.LOGIN_LIMIT) {
      const { success } = await env.LOGIN_LIMIT.limit({ key: p + req.headers.get("cf-connecting-ip") });
      if (!success) return new Response("Zu viele Versuche. Bitte in einer Minute nochmal versuchen.", { status: 429, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return panel.fetch(req, env, ctx);
  },
};
