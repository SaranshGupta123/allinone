// Cloudflare Pages Function: /api/visitor-count
// Uses Cloudflare KV (VISITOR_KV) when bound, with automatic CountAPI fallback.

const BASE_OFFSET = 34;
const CLOUD_KEY = "battamizdill_prod_views_2026";
const KV_KEY = "profile_visitor_count";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (request.method !== "GET" && request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  // 1. Primary: Cloudflare Edge KV (fastest, globally replicated)
  if (env?.VISITOR_KV) {
    try {
      const currentRaw = await env.VISITOR_KV.get(KV_KEY);
      let current = Number(currentRaw);
      if (!Number.isFinite(current) || current < BASE_OFFSET + 1) {
        current = BASE_OFFSET + 1;
      }
      if (request.method === "POST") {
        current += 1;
        await env.VISITOR_KV.put(KV_KEY, String(current));
      }
      return jsonResponse({ visitors: current, source: "cloudflare-kv" });
    } catch {
      // Fall through to CountAPI backup
    }
  }

  // 2. Fallback: CountAPI cloud counter
  try {
    const endpoint =
      request.method === "POST"
        ? `https://countapi.mileshilliard.com/api/v1/hit/${CLOUD_KEY}`
        : `https://countapi.mileshilliard.com/api/v1/get/${CLOUD_KEY}`;

    const res = await fetch(endpoint, { headers: { Accept: "application/json" } });
    if (res.ok) {
      const data = await res.json();
      const val = Number(data.value);
      if (Number.isFinite(val)) {
        return jsonResponse({ visitors: BASE_OFFSET + val, source: "cloud-counter" });
      }
    }
  } catch {
    // Graceful baseline fallback
  }

  return jsonResponse({ visitors: BASE_OFFSET + 1, source: "baseline" });
}
