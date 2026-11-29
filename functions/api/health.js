// Cloudflare Pages Function: /api/health
// Exposes non-sensitive edge telemetry (Cloudflare datacenter colo & TLS version).

export async function onRequestGet(context) {
  const { request } = context;
  const cf = request.cf || {};

  return new Response(
    JSON.stringify({
      ok: true,
      edge: "cloudflare",
      colo: cf.colo || "EDGE",
      tls: cf.tlsVersion || "TLSv1.3",
      httpProtocol: cf.httpProtocol || "HTTP/3",
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
