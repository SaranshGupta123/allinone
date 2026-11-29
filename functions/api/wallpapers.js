// Cloudflare Pages Function: /api/wallpapers
// Clean, SFW-only Wallhaven 2K/4K wallpaper proxy with edge caching and input validation.

export async function onRequestGet(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);
  const rawQuery = (reqUrl.searchParams.get("q") || "hinata hyuga").trim().slice(0, 80);
  const pageNum = Math.min(20, Math.max(1, parseInt(reqUrl.searchParams.get("page") || "1", 10) || 1));
  const category = (reqUrl.searchParams.get("categories") || "110").replace(/[^01]/g, "").slice(0, 3) || "110";

  if (!rawQuery) {
    return new Response(JSON.stringify({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const upstream = new URL("https://wallhaven.cc/api/v1/search");
  upstream.searchParams.set("q", rawQuery);
  upstream.searchParams.set("purity", "100"); // SFW only
  upstream.searchParams.set("categories", category);
  upstream.searchParams.set("sorting", "relevance");
  upstream.searchParams.set("page", String(pageNum));

  try {
    const res = await fetch(upstream.toString(), {
      headers: {
        "User-Agent": "BattamizDillGallery/2.0",
        Accept: "application/json",
      },
      cf: { cacheTtl: 600, cacheEverything: true },
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ data: [], error: `Upstream ${res.status}` }), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=60",
        },
      });
    }

    const body = await res.text();
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ data: [], error: err?.message || "Fetch failed" }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}
