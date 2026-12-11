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

async function queryWallhaven(q, page, categories = "010") {
  const qs = new URLSearchParams({
    q,
    purity: "100",
    categories,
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
      const orientation =
        Math.abs(width - height) <= Math.min(width, height) * 0.12
          ? "square"
          : height > width
            ? "portrait"
            : "landscape";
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
        orientation,
        category: detectCategory(width, height, "Wallhaven", idx),
        artist: "",
      };
    });

  return { items, hasMore: page < lastPage && list.length > 0 };
}

async function queryJikanCharacterPictures(q) {
  const search = await fetchJsonSafe(
    `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(q)}&limit=1`,
    4500,
  );
  const charId = search?.data?.[0]?.mal_id;
  if (!charId) return [];
  const pics = await fetchJsonSafe(
    `https://api.jikan.moe/v4/characters/${charId}/pictures`,
    4500,
  );
  const list = Array.isArray(pics?.data) ? pics.data : [];
  return list
    .map((p, idx) => {
      const url = p?.jpg?.image_url || p?.webp?.image_url;
      if (!url) return null;
      return {
        id: `mal-${charId}-${idx}`,
        source: "MyAnimeList",
        thumb: url,
        fullUrl: url,
        width: 900,
        height: 1200,
        resolution: "Official Portrait",
        quality: "HD",
        is2K: false,
        orientation: "portrait",
        category: "Official Portrait",
        artist: "",
        exactMatch: true,
      };
    })
    .filter(Boolean);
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
        orientation:
          Math.abs(width - height) <= Math.min(width, height) * 0.12
            ? "square"
            : height > width
              ? "portrait"
              : "landscape",
        category: detectCategory(width, height, "Konachan", idx),
        artist: p.author || "",
        exactMatch: true,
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
        orientation:
          Math.abs(width - height) <= Math.min(width, height) * 0.12
            ? "square"
            : height > width
              ? "portrait"
              : "landscape",
        category: detectCategory(width, height, "Safebooru", idx),
        artist: "",
        exactMatch: true,
      };
    });

  return { items, hasMore: posts.length >= 12 };
}

export async function handleWallpapersSearch(rawQuery, rawTag, rawPage, rawMode = "character") {
  const q = (rawQuery || "hinata hyuga").trim().slice(0, 80);
  const page = Math.min(25, Math.max(1, parseInt(rawPage || "1", 10) || 1));
  const mode = ["character", "anime", "things", "all"].includes(String(rawMode || "").toLowerCase())
    ? String(rawMode).toLowerCase()
    : "character";

  if (!q) {
    return { items: [], hasMore: false, resolvedTag: "", page, mode };
  }

  // "things" mode: general wallpapers, cars, nature, gaming, objects (skip anime character booru tags)
  if (mode === "things") {
    const wh = await queryWallhaven(q, page, "110");
    const items = [...wh.items].sort(
      (a, b) => Number(b.is2K) - Number(a.is2K) || b.width * b.height - a.width * a.height,
    );
    return {
      items,
      hasMore: wh.hasMore,
      resolvedTag: "",
      page,
      mode,
      sources: { wallhaven: wh.items.length, konachan: 0, safebooru: 0, mal: 0 },
    };
  }

  const resolvedTag = await resolveBooruTag(rawTag, q);
  const whCategories = mode === "all" ? "110" : "010"; // Anime-ONLY for Character & Anime modes!
  // For multi-word character names on Wallhaven, quote the exact phrase to prevent matching random places (e.g. Lake Yamanaka)
  const whQuery = mode === "character" && q.includes(" ") ? `"${q}"` : q;

  const [wh, kn, sb, malPics] = await Promise.all([
    queryWallhaven(whQuery, page, whCategories),
    queryKonachan(resolvedTag, page),
    querySafebooru(resolvedTag, page),
    mode === "character" && page === 1 ? queryJikanCharacterPictures(q) : Promise.resolve([]),
  ]);

  // In character mode, prioritize exact character-tag sources (Konachan + Safebooru + Wallhaven Anime + Official MAL)
  const ordered =
    mode === "character"
      ? [...kn.items, ...sb.items, ...wh.items, ...malPics]
      : [...wh.items, ...kn.items, ...sb.items];

  const seen = new Set();
  const merged = [];
  for (const item of ordered) {
    const key = (item.fullUrl || item.thumb || "").split("?")[0];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  if (mode === "character") {
    // Keep exact character-tag matches (Konachan/Safebooru) ahead of loose keyword matches, then sort by quality/res
    merged.sort(
      (a, b) =>
        Number(Boolean(b.exactMatch && b.source !== "MyAnimeList")) -
          Number(Boolean(a.exactMatch && a.source !== "MyAnimeList")) ||
        Number(b.is2K) - Number(a.is2K) ||
        b.width * b.height - a.width * a.height,
    );
  } else {
    merged.sort((a, b) => Number(b.is2K) - Number(a.is2K) || b.width * b.height - a.width * a.height);
  }

  return {
    items: merged,
    hasMore: wh.hasMore || kn.hasMore || sb.hasMore,
    resolvedTag,
    page,
    mode,
    sources: {
      wallhaven: wh.items.length,
      konachan: kn.items.length,
      safebooru: sb.items.length,
      mal: malPics.length,
    },
  };
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const q = reqUrl.searchParams.get("q") || "hinata hyuga";
  const tag = reqUrl.searchParams.get("tag") || "";
  const page = reqUrl.searchParams.get("page") || "1";
  const mode = reqUrl.searchParams.get("mode") || "character";

  try {
    const payload = await handleWallpapersSearch(q, tag, page, mode);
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
