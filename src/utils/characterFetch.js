// Live Character Details + Paginated 2K/4K Image Fetcher
// Combines AniList GraphQL + Wikipedia REST (character details) with
// Wallhaven (/api/wallpapers) + Danbooru SFW + Wikimedia Commons (paginated images).

const ANILIST_ENDPOINT = "https://graphql.anilist.co";
const DANBOORU_API = "https://danbooru.donmai.us";

// Friendly aliases so short queries like "sakura" or "hinata" resolve to the iconic match first
const SHORT_NAME_ALIASES = {
  hinata: { full: "Hinata Hyuga", danbooru: "hyuuga_hinata", wallhaven: "hinata hyuga" },
  sakura: { full: "Sakura Haruno", danbooru: "haruno_sakura", wallhaven: "sakura haruno" },
  naruto: { full: "Naruto Uzumaki", danbooru: "uzumaki_naruto", wallhaven: "naruto uzumaki" },
  sasuke: { full: "Sasuke Uchiha", danbooru: "uchiha_sasuke", wallhaven: "sasuke uchiha" },
  itachi: { full: "Itachi Uchiha", danbooru: "uchiha_itachi", wallhaven: "itachi uchiha" },
  kakashi: { full: "Kakashi Hatake", danbooru: "hatake_kakashi", wallhaven: "kakashi hatake" },
  tsunade: { full: "Tsunade", danbooru: "tsunade_(naruto)", wallhaven: "tsunade naruto" },
  madara: { full: "Madara Uchiha", danbooru: "uchiha_madara", wallhaven: "madara uchiha" },
  minato: { full: "Minato Namikaze", danbooru: "namikaze_minato", wallhaven: "minato namikaze" },
  obito: { full: "Obito Uchiha", danbooru: "uchiha_obito", wallhaven: "obito uchiha" },
  gojo: { full: "Satoru Gojo", danbooru: "gojou_satoru", wallhaven: "gojo satoru" },
  nezuko: { full: "Nezuko Kamado", danbooru: "kamado_nezuko", wallhaven: "nezuko kamado" },
  tanjiro: { full: "Tanjiro Kamado", danbooru: "kamado_tanjirou", wallhaven: "tanjiro kamado" },
  mikasa: { full: "Mikasa Ackerman", danbooru: "mikasa_ackerman", wallhaven: "mikasa ackerman" },
  levi: { full: "Levi Ackerman", danbooru: "levi_(shingeki_no_kyojin)", wallhaven: "levi ackerman" },
  "zero two": { full: "Zero Two", danbooru: "zero_two_(darling_in_the_franxx)", wallhaven: "zero two" },
  goku: { full: "Son Goku", danbooru: "son_goku", wallhaven: "son goku" },
  luffy: { full: "Monkey D. Luffy", danbooru: "monkey_d._luffy", wallhaven: "monkey d luffy" },
  zoro: { full: "Roronoa Zoro", danbooru: "roronoa_zoro", wallhaven: "roronoa zoro" },
  makima: { full: "Makima", danbooru: "makima_(chainsaw_man)", wallhaven: "makima chainsaw man" },
  yor: { full: "Yor Forger", danbooru: "yor_forger", wallhaven: "yor forger" },
  rem: { full: "Rem", danbooru: "rem_(re:zero)", wallhaven: "rem re zero" },
  asuna: { full: "Asuna Yuuki", danbooru: "asuna_(sao)", wallhaven: "asuna sao" },
  saber: { full: "Artoria Pendragon", danbooru: "artoria_pendragon_(fate)", wallhaven: "saber fate" },
};

export const QUICK_CHARACTERS = [
  "Hinata",
  "Sakura",
  "Naruto",
  "Itachi",
  "Sasuke",
  "Gojo",
  "Nezuko",
  "Zero Two",
  "Mikasa",
  "Luffy",
];

export const DEFAULT_HINATA_PROFILE = {
  query: "Hinata Hyuga",
  name: "Hinata Hyuga",
  nativeName: "日向ヒナタ",
  aliases: ["Byakugan Princess", "Hinata Uzumaki", "Heiress of the Hyuga Clan"],
  portrait: "/hinata-logo.png",
  gender: "Female",
  age: "12–17 (Shippuden) / 32 (Boruto)",
  birthday: "December 27",
  bloodType: "A",
  favorites: 14800,
  source: "AniList · Naruto Archive",
  sourceUrl: "https://anilist.co/character/1555/Hinata-Hyuuga",
  series: ["Naruto", "Naruto: Shippuden", "The Last: Naruto the Movie", "Boruto: Naruto Next Generations"],
  highlights: [
    { label: "Clan", value: "Hyuga Clan" },
    { label: "Kekkei Genkai", value: "Byakugan" },
    { label: "Village", value: "Konohagakure" },
    { label: "Signature Jutsu", value: "Gentle Step Twin Lion Fists" },
  ],
  bio: "Hinata Hyuga is a kunoichi of Konohagakure and the former heiress of the prestigious Hyuga clan. Known for her gentle spirit, unwavering devotion, and mastery of the Gentle Fist and Byakugan, she grows from a shy shinobi into a fearless protector admired across the Hidden Leaf Village.",
  danbooruTag: "hyuuga_hinata",
  wallhavenQuery: "hinata hyuga",
  isDefaultHinata: true,
};

const MONTHS = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function cleanAniListBio(raw = "") {
  if (!raw) return { bio: "", highlights: [] };

  // Remove AniList spoiler wrappers but keep readable content or hide spoilers cleanly
  let text = raw
    .replace(/~!([\s\S]*?)!~/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\r/g, "");

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const highlights = [];
  const paragraphs = [];

  for (const line of lines) {
    const cleanLine = line.replace(/^[*_]+|[*_]+$/g, "").replace(/\*\*/g, "").replace(/__/g, "").trim();
    const kv = cleanLine.match(/^([A-Za-z][A-Za-z\s/-]{1,22}):\s*(.{1,65})$/);
    if (kv && highlights.length < 6) {
      const label = kv[1].trim();
      const val = kv[2].trim();
      if (!["age", "gender", "birthday", "blood type"].includes(label.toLowerCase())) {
        highlights.push({ label, value: val });
      }
      continue;
    }
    if (cleanLine.length > 18) {
      paragraphs.push(cleanLine);
    }
  }

  const bio = paragraphs.join(" ").replace(/\s+/g, " ").trim().slice(0, 720);
  return { bio, highlights };
}

export function isHinataQuery(q) {
  const norm = (q || "").trim().toLowerCase();
  return !norm || norm === "hinata" || norm === "hinata hyuga" || norm === "hinata hyuuga" || norm === "hyuga hinata";
}

async function fetchAniListProfile(searchName) {
  const query = `
    query ($search: String) {
      Character(search: $search) {
        id
        name {
          full
          native
          alternative
        }
        image {
          large
        }
        description(asHtml: false)
        gender
        age
        bloodType
        dateOfBirth {
          month
          day
        }
        favourites
        siteUrl
        media(perPage: 5, sort: POPULARITY_DESC) {
          nodes {
            title {
              english
              romaji
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { search: searchName } }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const ch = json?.data?.Character;
    if (!ch || !ch.name?.full) return null;

    const { bio, highlights } = cleanAniListBio(ch.description || "");
    const dob =
      ch.dateOfBirth?.month && ch.dateOfBirth?.day
        ? `${MONTHS[ch.dateOfBirth.month]} ${ch.dateOfBirth.day}`
        : null;

    const series = (ch.media?.nodes || [])
      .map((m) => m.title?.english || m.title?.romaji)
      .filter(Boolean)
      .slice(0, 5);

    return {
      query: searchName,
      name: ch.name.full,
      nativeName: ch.name.native || "",
      aliases: (ch.name.alternative || []).filter(Boolean).slice(0, 4),
      portrait: ch.image?.large || "",
      gender: ch.gender || "",
      age: ch.age || "",
      birthday: dob || "",
      bloodType: ch.bloodType || "",
      favorites: ch.favourites || 0,
      source: "AniList Live",
      sourceUrl: ch.siteUrl || "",
      series,
      highlights,
      bio:
        bio ||
        `${ch.name.full} is a featured character${series[0] ? ` from ${series[0]}` : ""}. Browse curated high-resolution 2K/4K artworks and wallpapers below.`,
    };
  } catch {
    return null;
  }
}

async function fetchWikipediaProfile(searchName) {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      searchName,
    )}&limit=1&namespace=0&format=json&origin=*`;
    const sRes = await fetch(searchUrl);
    if (!sRes.ok) return null;
    const sData = await sRes.json();
    const bestTitle = sData?.[1]?.[0];
    if (!bestTitle) return null;

    const sumRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestTitle)}`,
    );
    if (!sumRes.ok) return null;
    const sum = await sumRes.json();
    if (!sum?.title) return null;

    return {
      query: searchName,
      name: sum.title,
      nativeName: sum.description || "",
      aliases: [],
      portrait: sum.thumbnail?.source || sum.originalimage?.source || "",
      gender: "",
      age: "",
      birthday: "",
      bloodType: "",
      favorites: 0,
      source: "Wikipedia Live",
      sourceUrl: sum.content_urls?.desktop?.page || "",
      series: sum.description ? [sum.description] : [],
      highlights: [],
      bio: sum.extract || `Live visual archive and details for ${sum.title}.`,
    };
  } catch {
    return null;
  }
}

async function resolveDanbooruTag(fullName, rawQuery, presetTag) {
  if (presetTag) return presetTag;
  const candidates = [];
  const words = fullName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    // Japanese surname-first order (e.g., Sakura Haruno -> haruno_sakura)
    candidates.push(`${words[words.length - 1]}_${words[0]}`);
    candidates.push(words.join("_"));
  }
  const rawSlug = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  if (rawSlug && !candidates.includes(rawSlug)) candidates.push(rawSlug);

  // First try exact character tag lookup
  for (const cand of candidates) {
    try {
      const r = await fetch(
        `${DANBOORU_API}/tags.json?search[name_matches]=*${encodeURIComponent(
          cand,
        )}*&search[category]=4&search[order]=count&limit=5`,
      );
      if (!r.ok) continue;
      const tags = await r.json();
      if (Array.isArray(tags) && tags.length > 0 && tags[0].post_count > 10) {
        return tags[0].name;
      }
    } catch {
      // ignore
    }
  }

  // Fallback: match primary word
  if (words.length > 0) {
    try {
      const r = await fetch(
        `${DANBOORU_API}/tags.json?search[name_matches]=*${encodeURIComponent(
          words[0],
        )}*&search[category]=4&search[order]=count&limit=5`,
      );
      if (r.ok) {
        const tags = await r.json();
        if (Array.isArray(tags) && tags.length > 0 && tags[0].post_count > 10) {
          return tags[0].name;
        }
      }
    } catch {
      // ignore
    }
  }
  return "";
}

export async function fetchCharacterDetails(rawQuery) {
  const trimmed = (rawQuery || "").trim();
  if (isHinataQuery(trimmed)) {
    return { ...DEFAULT_HINATA_PROFILE };
  }

  const lower = trimmed.toLowerCase();
  const alias = SHORT_NAME_ALIASES[lower];
  const lookupName = alias ? alias.full : trimmed;

  let profile = await fetchAniListProfile(lookupName);

  // Check if AniList returned a completely unrelated match when searching non-anime names
  if (profile) {
    const pLower = profile.name.toLowerCase();
    const firstWord = lower.split(/\s+/)[0];
    if (!alias && firstWord.length >= 3 && !pLower.includes(firstWord)) {
      const wiki = await fetchWikipediaProfile(trimmed);
      if (wiki) profile = wiki;
    }
  } else {
    profile = await fetchWikipediaProfile(lookupName);
  }

  if (!profile) {
    const niceName = trimmed.replace(/\b\w/g, (c) => c.toUpperCase());
    profile = {
      query: trimmed,
      name: niceName,
      nativeName: "",
      aliases: [],
      portrait: "",
      gender: "",
      age: "",
      birthday: "",
      bloodType: "",
      favorites: 0,
      source: "Live Search",
      sourceUrl: "",
      series: [],
      highlights: [],
      bio: `Exploring high-resolution artworks and 2K/4K wallpapers for ${niceName}. Click "Fetch More Images" below to load additional pages.`,
    };
  }

  const danbooruTag = await resolveDanbooruTag(profile.name, trimmed, alias?.danbooru);
  const wallhavenQuery = alias?.wallhaven || profile.name || trimmed;

  return {
    ...profile,
    danbooruTag,
    wallhavenQuery,
    isDefaultHinata: false,
  };
}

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
  return idx % 2 === 0 ? "Anime Artwork" : "Byakugan Glow";
}

function buildDynamicCardMeta(charName, seriesName, artist, resolution, source, idx) {
  const vibes = [
    "Midnight Edition",
    "High-Resolution Showcase",
    "Neon Shadow Frame",
    "Atmospheric Portrait",
    "Cinematic Art",
    "Ultra Sharp Visual",
    "Collector's Cut",
    "Studio Wallpaper",
  ];
  const vibe = vibes[idx % vibes.length];
  const title = `${charName} · ${vibe}`;
  const artistPart = artist ? ` Illustrated by ${artist.replace(/_/g, " ")}.` : "";
  const seriesPart = seriesName ? ` Featured from ${seriesName}.` : "";
  const description = `High-definition ${charName} visual (${resolution}) curated live from ${source}.${seriesPart}${artistPart}`;
  return { title, description };
}

async function fetchWallhavenPage(query, page) {
  try {
    const res = await fetch(
      `/api/wallpapers?q=${encodeURIComponent(query)}&page=${page}&categories=110`,
    );
    if (!res.ok) return { items: [], hasMore: false };
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    const lastPage = json?.meta?.last_page || page;

    const items = list
      .filter((w) => w.path && w.thumbs?.large)
      .map((w, idx) => {
        const width = w.dimension_x || 1920;
        const height = w.dimension_y || 1080;
        const q = classifyQuality(width, height);
        return {
          id: `wh-${w.id}`,
          source: "Wallhaven",
          thumb: w.thumbs.large,
          fullUrl: w.path,
          width,
          height,
          resolution: w.resolution || `${width} × ${height}`,
          quality: q.label,
          is2K: q.is2K,
          orientation: height > width * 1.05 ? "portrait" : "landscape",
          category: detectCategory(width, height, "Wallhaven", idx),
          artist: "",
        };
      });

    return { items, hasMore: page < lastPage && list.length > 0 };
  } catch {
    return { items: [], hasMore: false };
  }
}

async function fetchDanbooruPage(tag, page) {
  if (!tag) return { items: [], hasMore: false };
  try {
    const url = `${DANBOORU_API}/posts.json?tags=${encodeURIComponent(
      `${tag} rating:general`,
    )}&limit=20&page=${page}`;
    const res = await fetch(url);
    if (!res.ok) return { items: [], hasMore: false };
    const posts = await res.json();
    if (!Array.isArray(posts)) return { items: [], hasMore: false };

    const items = posts
      .filter(
        (p) =>
          p.id &&
          (p.large_file_url || p.file_url) &&
          /\.(jpg|jpeg|png|webp)$/i.test(p.large_file_url || p.file_url),
      )
      .map((p, idx) => {
        const width = p.image_width || 1280;
        const height = p.image_height || 1280;
        const q = classifyQuality(width, height);
        const fullUrl = p.file_url || p.large_file_url;
        const thumb = p.large_file_url || p.preview_file_url || fullUrl;
        const artist = (p.tag_string_artist || "").split(" ")[0] || "";
        return {
          id: `db-${p.id}`,
          source: "Danbooru SFW",
          thumb,
          fullUrl,
          width,
          height,
          resolution: `${width} × ${height}`,
          quality: q.label,
          is2K: q.is2K,
          orientation: height > width * 1.05 ? "portrait" : "landscape",
          category: detectCategory(width, height, "Danbooru", idx),
          artist,
        };
      });

    return { items, hasMore: posts.length >= 10 };
  } catch {
    return { items: [], hasMore: false };
  }
}

async function fetchWikimediaFallback(query, page) {
  try {
    const offset = (page - 1) * 16;
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      `${query} filetype:bitmap`,
    )}&gsrnamespace=6&gsrlimit=16&gsroffset=${offset}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=900&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return { items: [], hasMore: false };
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});

    const items = pages
      .map((p, idx) => {
        const info = p.imageinfo?.[0];
        if (!info?.url || !/^image\/(jpeg|png|webp)$/i.test(info.mime || "")) return null;
        const width = info.width || 1280;
        const height = info.height || 720;
        if (width < 500 && height < 500) return null;
        const q = classifyQuality(width, height);
        return {
          id: `wm-${p.pageid}`,
          source: "Wikimedia Commons",
          thumb: info.thumburl || info.url,
          fullUrl: info.url,
          width,
          height,
          resolution: `${width} × ${height}`,
          quality: q.label,
          is2K: q.is2K,
          orientation: height > width * 1.05 ? "portrait" : "landscape",
          category: height > width ? "Portrait" : "2K Wallpaper",
          artist: "",
        };
      })
      .filter(Boolean);

    return { items, hasMore: Boolean(data?.continue) };
  } catch {
    return { items: [], hasMore: false };
  }
}

export async function fetchCharacterImagesPage(profile, page = 1, existingUrls = new Set(), startIndex = 1) {
  const [whRes, dbRes] = await Promise.all([
    fetchWallhavenPage(profile.wallhavenQuery || profile.name, page),
    fetchDanbooruPage(profile.danbooruTag, page),
  ]);

  let combined = [...whRes.items, ...dbRes.items];
  let hasMore = whRes.hasMore || dbRes.hasMore;

  if (combined.length === 0) {
    const wmRes = await fetchWikimediaFallback(profile.name || profile.query, page);
    combined = wmRes.items;
    hasMore = wmRes.hasMore;
  }

  // Deduplicate against already loaded URLs and prioritize 2K/4K
  const fresh = [];
  const seenLocal = new Set();
  for (const item of combined) {
    const key = (item.fullUrl || item.thumb || "").split("?")[0];
    if (!key || existingUrls.has(key) || seenLocal.has(key)) continue;
    seenLocal.add(key);
    fresh.push(item);
  }

  fresh.sort((a, b) => Number(b.is2K) - Number(a.is2K) || b.width * b.height - a.width * a.height);

  const primarySeries = profile.series?.[0] || "";
  const formatted = fresh.map((item, idx) => {
    const index = startIndex + idx;
    const meta = buildDynamicCardMeta(
      profile.name,
      primarySeries,
      item.artist,
      item.resolution,
      item.source,
      index - 1,
    );
    return {
      ...item,
      index,
      title: meta.title,
      description: meta.description,
    };
  });

  return { items: formatted, hasMore };
}
