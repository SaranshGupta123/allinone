// Live Character Details + Paginated 2K/4K Image Fetcher
// Character Details: AniList GraphQL + Wikipedia REST fallback (CORS-enabled)
// Images: Unified /api/wallpapers (Wallhaven + Konachan + Safebooru — 100% 200 OK) + Wikimedia Commons fallback

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

const SHORT_NAME_ALIASES = {
  hinata: { full: "Hinata Hyuga", booruTag: "hyuuga_hinata", wallhaven: "hinata hyuga" },
  sakura: { full: "Sakura Haruno", booruTag: "haruno_sakura", wallhaven: "sakura haruno" },
  naruto: { full: "Naruto Uzumaki", booruTag: "uzumaki_naruto", wallhaven: "naruto uzumaki" },
  sasuke: { full: "Sasuke Uchiha", booruTag: "uchiha_sasuke", wallhaven: "sasuke uchiha" },
  itachi: { full: "Itachi Uchiha", booruTag: "uchiha_itachi", wallhaven: "itachi uchiha" },
  kakashi: { full: "Kakashi Hatake", booruTag: "hatake_kakashi", wallhaven: "kakashi hatake" },
  tsunade: { full: "Tsunade", booruTag: "tsunade_(naruto)", wallhaven: "tsunade naruto" },
  madara: { full: "Madara Uchiha", booruTag: "uchiha_madara", wallhaven: "madara uchiha" },
  minato: { full: "Minato Namikaze", booruTag: "namikaze_minato", wallhaven: "minato namikaze" },
  obito: { full: "Obito Uchiha", booruTag: "uchiha_obito", wallhaven: "obito uchiha" },
  gojo: { full: "Satoru Gojo", booruTag: "gojou_satoru", wallhaven: "gojo satoru" },
  nezuko: { full: "Nezuko Kamado", booruTag: "kamado_nezuko", wallhaven: "nezuko kamado" },
  tanjiro: { full: "Tanjiro Kamado", booruTag: "kamado_tanjirou", wallhaven: "tanjiro kamado" },
  mikasa: { full: "Mikasa Ackerman", booruTag: "mikasa_ackerman", wallhaven: "mikasa ackerman" },
  levi: { full: "Levi Ackerman", booruTag: "levi_(shingeki_no_kyojin)", wallhaven: "levi ackerman" },
  "zero two": { full: "Zero Two", booruTag: "zero_two_(darling_in_the_franxx)", wallhaven: "zero two" },
  goku: { full: "Son Goku", booruTag: "son_goku", wallhaven: "son goku" },
  luffy: { full: "Monkey D. Luffy", booruTag: "monkey_d._luffy", wallhaven: "monkey d luffy" },
  zoro: { full: "Roronoa Zoro", booruTag: "roronoa_zoro", wallhaven: "roronoa zoro" },
  makima: { full: "Makima", booruTag: "makima_(chainsaw_man)", wallhaven: "makima chainsaw man" },
  yor: { full: "Yor Forger", booruTag: "yor_forger", wallhaven: "yor forger" },
  rem: { full: "Rem", booruTag: "rem_(re:zero)", wallhaven: "rem re zero" },
  asuna: { full: "Asuna Yuuki", booruTag: "asuna_(sao)", wallhaven: "asuna sao" },
  saber: { full: "Artoria Pendragon", booruTag: "artoria_pendragon_(fate)", wallhaven: "saber fate" },
  eren: { full: "Eren Yeager", booruTag: "eren_yeager", wallhaven: "eren yeager" },
  sukuna: { full: "Ryomen Sukuna", booruTag: "ryoumen_sukuna", wallhaven: "sukuna jujutsu kaisen" },
  shinobu: { full: "Shinobu Kocho", booruTag: "kochou_shinobu", wallhaven: "shinobu kocho" },
  mitsuri: { full: "Mitsuri Kanroji", booruTag: "kanroji_mitsuri", wallhaven: "mitsuri kanroji" },
  nami: { full: "Nami", booruTag: "nami_(one_piece)", wallhaven: "nami one piece" },
  robin: { full: "Nico Robin", booruTag: "nico_robin", wallhaven: "nico robin" },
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
  portrait: "https://s4.anilist.co/file/anilistcdn/character/large/b1555-Q41GLTV3FvYF.png",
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
  booruTag: "hyuuga_hinata",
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
  const text = raw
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

  return {
    bio: paragraphs.join(" ").replace(/\s+/g, " ").trim().slice(0, 760),
    highlights,
  };
}

export function isHinataQuery(q) {
  const norm = (q || "").trim().toLowerCase();
  return (
    !norm ||
    norm === "hinata" ||
    norm === "hinata hyuga" ||
    norm === "hinata hyuuga" ||
    norm === "hyuga hinata"
  );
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
        : "";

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
      birthday: dob,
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

export async function fetchCharacterDetails(rawQuery) {
  const trimmed = (rawQuery || "").trim();
  if (isHinataQuery(trimmed)) {
    return { ...DEFAULT_HINATA_PROFILE };
  }

  const lower = trimmed.toLowerCase();
  const alias = SHORT_NAME_ALIASES[lower];
  const lookupName = alias ? alias.full : trimmed;

  let profile = await fetchAniListProfile(lookupName);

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

  return {
    ...profile,
    booruTag: alias?.booruTag || "",
    wallhavenQuery: alias?.wallhaven || profile.name || trimmed,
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
  const title = `${charName} · ${vibes[idx % vibes.length]}`;
  const artistPart = artist ? ` Illustrated by ${artist.replace(/_/g, " ")}.` : "";
  const seriesPart = seriesName ? ` Featured from ${seriesName}.` : "";
  const description = `High-definition ${charName} visual (${resolution}) fetched live from ${source}.${seriesPart}${artistPart}`;
  return { title, description };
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
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info?.url || !/^image\/(jpeg|png|webp)$/i.test(info.mime || "")) return null;
        const width = info.width || 1280;
        const height = info.height || 720;
        if (width < 450 && height < 450) return null;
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
  let rawItems = [];
  let hasMore = false;
  let resolvedTag = profile.booruTag || "";

  // Primary: unified /api/wallpapers aggregator (Wallhaven + Konachan + Safebooru — all 200 OK!)
  try {
    const params = new URLSearchParams({
      q: profile.wallhavenQuery || profile.name || profile.query || "hinata hyuga",
      page: String(page),
    });
    if (profile.booruTag) params.set("tag", profile.booruTag);

    const res = await fetch(`/api/wallpapers?${params.toString()}`);
    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (Array.isArray(data?.items)) {
          rawItems = data.items;
          hasMore = Boolean(data.hasMore);
          if (data.resolvedTag) resolvedTag = data.resolvedTag;
        }
      }
    }
  } catch {
    // Fallback below
  }

  // Fallback for non-anime or offline-proxy queries: Wikimedia Commons (direct CORS)
  if (rawItems.length === 0) {
    const wm = await fetchWikimediaFallback(profile.name || profile.query, page);
    rawItems = wm.items;
    hasMore = wm.hasMore;
  }

  // Deduplicate against already loaded URLs
  const fresh = [];
  const seenLocal = new Set();
  for (const item of rawItems) {
    const key = (item.fullUrl || item.thumb || "").split("?")[0];
    if (!key || existingUrls.has(key) || seenLocal.has(key)) continue;
    seenLocal.add(key);
    fresh.push(item);
  }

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

  return { items: formatted, hasMore, resolvedTag };
}
