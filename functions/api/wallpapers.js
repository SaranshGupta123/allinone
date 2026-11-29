// Shared server/edge handler logic for /api/wallpapers
// Aggregates 3 reliable 200-OK SFW image CDNs: Wallhaven (2K/4K), Konachan (safe 2K/4K), Safebooru (anime archive).
// ZERO Danbooru cdn.donmai.us (which returns 403 Forbidden on hotlinks).

const UA = "BattamizDillGallery/2.1 (+https://battamizdill.com)";

function classifyQuality(w, h) {
  const maxDim = Math.max(w || 0, h || 0);
  const minDim = Math.min(w || 0, h || 0);
  if (maxDim >= 3600 || minDim >= 2000) return { label: "4K UHD", is2K: true };
  if (maxDim >= 2000 || minDim >= 1350) return { label: "2K QHD", is2K: true };
  if (maxDim >= 1200) return { label: "Full HD", is2K: false };
  return { label: "HD", is2K: false };
}

function detectCategory(w, h, source, idx) {
  if (w && h && h > w * 1.15) return "Portrait";
  if (source === "Wallhaven") return idx % 2 === 0 ? "Midnight Eclipse" : "2K Wallpaper";
  if (source === "Konachan") return idx % 2 === 0 ? "4K Anime Art" : "Neon & Cyber";
  return idx % 2 === 0 ? "Anime Artwork" : "Classic Art";
}

async function fetchJsonSafe(url, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveBooruTag(rawTag, rawQuery) {
  const cleanTag = (rawTag || "").trim().toLowerCase().replace(/[^a-z0-9_():.-]/g, "");
  if (cleanTag) return cleanTag;

  const words = (rawQuery || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";

  const candidates = [];
  if (words.length >= 2) {
    candidates.push(`${words[words.length - 1]}_${words[0]}`);
    candidates.push(words.join("_"));
  }
  candidates.push(words[0]);

  for (const cand of candidates) {
    const ac = await fetchJsonSafe(
      `https://safebooru.org/autocomplete.php?q=${encodeURIComponent(cand)}`,
      4000,
    );
    if (Array.isArray(ac) && ac.length > 0) {
      // Prefer exact or character-like multi-word tag
      const exact = ac.find((x) => x.value === cand);
      if (exact) return exact.value;
      const first = ac.find((x) => x.value && !x.value.includes("cosplay") && !x.value.includes("hair"));
      if (first) return first.value;
    }
  }
  return words.length >= 2 ? `${words[words.length - 1]}_${words[0]}` : words[0];
}

async function queryWallhaven(q, page) {
  const qs = new URLSearchParams({
    q,
    purity: "100",
    categories: "110",
    sorting: "relevance",
    page: String(page),
  });
  const json = await fetchJsonSafe(`https://wallhaven.cc/api/v1/search?${qs.toString()}`);
  const list = Array.isArray(json?.data) ? json.data : [];
  const lastPage = json?.meta?.last_page || page;

  const items = list
    .filter((w) => w.path && w.thumbs?.large)
    .map((w, idx) => {
      const width = Number(w.dimension_x) || 1920;
      const height = Number(w.dimension_y) || 1080;
      const qual = classifyQuality(width, height);
      return {
        id: `wh-${w.id}`,
        source: "Wallhaven",
        thumb: w.thumbs.large,
        fullUrl: w.path,
        width,
        height,
        resolution: w.resolution || `${width} × ${height}`,
        quality: qual.label,
        is2K: qual.is2K,
        orientation: height > width * 1.05 ? "portrait" : "landscape",
        category: detectCategory(width, height, "Wallhaven", idx),
        artist: "",
      };
    });

  return { items, hasMore: page < lastPage && list.length > 0 };
}

async function queryKonachan(tag, page) {
  if (!tag) return { items: [], hasMore: false };
  const qs = new URLSearchParams({
    tags: `${tag} rating:safe`,
    limit: "16",
    page: String(page),
  });
  const posts = await fetchJsonSafe(`https://konachan.net/post.json?${qs.toString()}`);
  if (!Array.isArray(posts)) return { items: [], hasMore: false };

  const items = posts
    .filter((p) => p.id && p.sample_url && p.file_url && /\.(jpg|jpeg|png|webp)$/i.test(p.file_url))
    .map((p, idx) => {
      const width = Number(p.width) || 1920;
      const height = Number(p.height) || 1080;
      const qual = classifyQuality(width, height);
      return {
        id: `kn-${p.id}`,
        source: "Konachan",
        thumb: p.sample_url,
        fullUrl: p.file_url,
        width,
        height,
        resolution: `${width} × ${height}`,
        quality: qual.label,
        is2K: qual.is2K,
        orientation: height > width * 1.05 ? "portrait" : "landscape",
        category: detectCategory(width, height, "Konachan", idx),
        artist: p.author || "",
      };
    });

  return { items, hasMore: posts.length >= 10 };
}

async function querySafebooru(tag, page) {
  if (!tag) return { items: [], hasMore: false };
  const pid = Math.max(0, page - 1);
  const qs = new URLSearchParams({
    page: "dapi",
    s: "post",
    q: "index",
    json: "1",
    limit: "18",
    pid: String(pid),
    tags: `${tag} -animated -video -webm -mp4`,
  });
  const posts = await fetchJsonSafe(`https://safebooru.org/index.php?${qs.toString()}`);
  if (!Array.isArray(posts)) return { items: [], hasMore: false };

  const items = posts
    .filter((p) => p.id && (p.sample_url || p.file_url) && /\.(jpg|jpeg|png|webp)$/i.test(p.file_url || p.sample_url))
    .map((p, idx) => {
      const width = Number(p.width) || 1280;
      const height = Number(p.height) || 1280;
      const qual = classifyQuality(width, height);
      const fullUrl = p.file_url || p.sample_url;
      const thumb = p.sample_url || p.preview_url || fullUrl;
      return {
        id: `sb-${p.id}`,
        source: "Safebooru",
        thumb,
        fullUrl,
        width,
        height,
        resolution: `${width} × ${height}`,
        quality: qual.label,
        is2K: qual.is2K,
        orientation: height > width * 1.05 ? "portrait" : "landscape",
        category: detectCategory(width, height, "Safebooru", idx),
        artist: "",
      };
    });

  return { items, hasMore: posts.length >= 12 };
}

export async function handleWallpapersSearch(rawQuery, rawTag, rawPage) {
  const q = (rawQuery || "hinata hyuga").trim().slice(0, 80);
  const page = Math.min(25, Math.max(1, parseInt(rawPage || "1", 10) || 1));

  if (!q) {
    return { items: [], hasMore: false, resolvedTag: "", page };
  }

  const resolvedTag = await resolveBooruTag(rawTag, q);

  const [wh, kn, sb] = await Promise.all([
    queryWallhaven(q, page),
    queryKonachan(resolvedTag, page),
    querySafebooru(resolvedTag, page),
  ]);

  const seen = new Set();
  const merged = [];
  for (const item of [...wh.items, ...kn.items, ...sb.items]) {
    const key = (item.fullUrl || item.thumb || "").split("?")[0];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  merged.sort((a, b) => Number(b.is2K) - Number(a.is2K) || b.width * b.height - a.width * a.height);

  return {
    items: merged,
    hasMore: wh.hasMore || kn.hasMore || sb.hasMore,
    resolvedTag,
    page,
    sources: {
      wallhaven: wh.items.length,
      konachan: kn.items.length,
      safebooru: sb.items.length,
    },
  };
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const q = reqUrl.searchParams.get("q") || "hinata hyuga";
  const tag = reqUrl.searchParams.get("tag") || "";
  const page = reqUrl.searchParams.get("page") || "1";

  try {
    const payload = await handleWallpapersSearch(q, tag, page);
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ items: [], hasMore: false, error: err?.message || "Fetch failed" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }
}
