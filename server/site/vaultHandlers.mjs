// ============================================================================
// OWNER-ONLY WATCH VAULT MODULE (Links, Media Metadata, Categories & Folders)
// ============================================================================

import crypto from "crypto";
import dns from "dns/promises";
import net from "net";
import { cleanStr, jsonRes } from "./cryptoSession.mjs";

export const DEFAULT_VAULT_CATEGORIES = [
  "Anime",
  "Movies & Shows",
  "Music",
  "Gaming",
  "Documentary",
  "Tech & AI",
  "Clips",
];

export const DEFAULT_VAULT_FOLDERS = [
  { id: "fld_manga", name: "Manga Type", kind: "Manga", createdAt: "2026-12-13T00:00:00.000Z" },
  { id: "fld_video", name: "Video Type", kind: "Video", createdAt: "2026-12-13T00:01:00.000Z" },
];

export const RESERVED_VAULT_FILTERS = new Set(["all", "playable videos", "favorites"]);

export const DEFAULT_VAULT_LINKS = [
  {
    id: "vl_anilist",
    title: "AniList — Anime & Character Watchlist",
    url: "https://anilist.co/home",
    category: "Anime",
    description: "Track seasonal anime releases, explore trailers, character art, and top-rated series.",
    image: "https://anilist.co/img/icons/android-chrome-512x512.png",
    favorite: true,
    createdAt: "2026-12-13T00:00:00.000Z",
  },
  {
    id: "vl_crunchyroll",
    title: "Crunchyroll — Simulcast Anime Streaming",
    url: "https://www.crunchyroll.com/",
    category: "Anime",
    description: "Stream Naruto Shippuden, Jujutsu Kaisen, Demon Slayer, and thousands of episodes in HD.",
    image: "https://www.crunchyroll.com/build/assets/img/favicons/apple-touch-icon-180x180.png",
    favorite: true,
    createdAt: "2026-12-13T00:01:00.000Z",
  },
  {
    id: "vl_lofi_girl",
    title: "Lofi Girl — 24/7 Chill Beats & Live Stream",
    url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
    category: "Music",
    description: "Continuous 24/7 study, coding, and midnight chill hip-hop radio stream.",
    image: "https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg",
    videoUrl: "",
    embedUrl: "https://www.youtube-nocookie.com/embed/jfKfPfyJRdk?autoplay=1&rel=0",
    favorite: true,
    createdAt: "2026-12-13T00:02:00.000Z",
  },
  {
    id: "vl_twitch",
    title: "Twitch — Live Esports & Gaming Streams",
    url: "https://www.twitch.tv/",
    category: "Gaming",
    description: "Watch live Valorant tournaments, Genshin streams, Minecraft realms, and creator broadcasts.",
    image: "https://static.twitchcdn.net/assets/favicon-32-e29e246c157142c94346.png",
    favorite: false,
    createdAt: "2026-12-13T00:03:00.000Z",
  },
  {
    id: "vl_vimeo",
    title: "Vimeo Staff Picks — Curated Short Films",
    url: "https://vimeo.com/channels/staffpicks",
    category: "Movies & Shows",
    description: "High-bitrate cinema, animation, and award-winning independent visual storytelling.",
    image: "https://i.vimeocdn.com/channel/16593_980x551.jpg",
    favorite: false,
    createdAt: "2026-12-13T00:04:00.000Z",
  },
  {
    id: "vl_nasa",
    title: "NASA+ — Live Space & Documentary Streams",
    url: "https://plus.nasa.gov/",
    category: "Documentary",
    description: "Live ISS Earth views, rocket launches, and deep-space 4K science documentaries.",
    image: "https://plus.nasa.gov/wp-content/uploads/2023/08/NASA-Plus-Logo-Dark.png",
    favorite: false,
    createdAt: "2026-12-13T00:05:00.000Z",
  },
];

function isPrivateIp(ip) {
  if (!ip) return true;
  const clean = ip.replace(/^::ffff:/, "");
  if (clean === "::1" || clean === "0:0:0:0:0:0:0:1" || clean === "127.0.0.1") return true;
  if (net.isIPv4(clean)) {
    const [a, b] = clean.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  if (net.isIPv6(clean)) {
    const low = clean.toLowerCase();
    if (low.startsWith("fc") || low.startsWith("fd") || low.startsWith("fe80")) return true;
  }
  return false;
}

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function extractMetaTag(html, keys) {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i");
    const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i");
    const m = html.match(r1) || html.match(r2);
    if (m?.[1]) return decodeHtmlEntities(m[1]);
  }
  return "";
}

function extractYoutubeId(uObj) {
  const host = uObj.hostname.toLowerCase();
  if (host === "youtu.be") return uObj.pathname.slice(1).split("/")[0];
  if (host.includes("youtube.com")) {
    if (uObj.searchParams.get("v")) return uObj.searchParams.get("v");
    const m = uObj.pathname.match(/^\/(?:shorts|live|embed)\/([a-zA-Z0-9_-]{6,})/);
    if (m?.[1]) return m[1];
  }
  return "";
}

function isDirectVideoPath(urlStr = "") {
  return /\.(mp4|webm|mov|m4v|ogv|ogg)(?:[?#].*)?$/i.test(String(urlStr));
}

function detectPlatformVideo(uObj) {
  const host = uObj.hostname.toLowerCase();
  const full = uObj.toString();
  if (isDirectVideoPath(full)) return { videoUrl: full, embedUrl: "" };
  const ytId = extractYoutubeId(uObj);
  if (ytId) return { videoUrl: "", embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0` };
  if (host === "vimeo.com" || host === "www.vimeo.com") {
    const m = uObj.pathname.match(/^\/(\d+)/);
    if (m?.[1]) return { videoUrl: "", embedUrl: `https://player.vimeo.com/video/${m[1]}?autoplay=1` };
  }
  if (host === "streamable.com" || host === "www.streamable.com") {
    const id = uObj.pathname.split("/").filter(Boolean)[0];
    if (id) return { videoUrl: "", embedUrl: `https://streamable.com/e/${id}?autoplay=1` };
  }
  if (host.includes("dailymotion.com")) {
    const m = uObj.pathname.match(/\/video\/([a-zA-Z0-9]+)/);
    if (m?.[1]) return { videoUrl: "", embedUrl: `https://www.dailymotion.com/embed/video/${m[1]}?autoplay=1` };
  }
  return { videoUrl: "", embedUrl: "" };
}

function resolveHttpUrl(raw, base) {
  if (!raw) return "";
  try {
    const r = new URL(raw, base);
    if (r.protocol === "https:" || r.protocol === "http:") return r.toString();
  } catch { }
  return "";
}

export async function fetchSafeLinkMetadata(rawUrl) {
  let u;
  try {
    u = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Enter a valid https:// or http:// URL.");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http:// or https:// URLs are supported.");
  }
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Local/internal hostnames are not allowed.");
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    throw new Error("Private IP addresses are not allowed.");
  }
  try {
    const addrs = await dns.lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
      throw new Error("Target host resolves to a restricted IP address.");
    }
  } catch (err) {
    if (err.message.includes("restricted")) throw err;
    throw new Error("Could not resolve target hostname.");
  }

  const fallbackTitle = host.replace(/^www\./, "");
  const ytId = extractYoutubeId(u);
  const detected = detectPlatformVideo(u);
  let title = "";
  let description = "";
  let image = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : "";
  let videoUrl = detected.videoUrl;
  let embedUrl = detected.embedUrl;

  if (!videoUrl) {
    try {
      const resp = await fetch(u.toString(), {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(6500),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; BattamizPreviewBot/1.0; +https://battamizdill.com)",
          Accept: "text/html,application/xhtml+xml,video/*;q=0.8",
        },
      });
      const ctype = (resp.headers.get("content-type") || "").toLowerCase();
      if (resp.ok && ctype.startsWith("video/")) {
        resp.body?.cancel().catch(() => {});
        videoUrl = u.toString();
      } else if (resp.ok && (ctype.includes("text/html") || ctype.includes("xhtml") || !ctype)) {
        const reader = resp.body?.getReader();
        let html = "";
        if (reader) {
          const dec = new TextDecoder();
          let bytes = 0;
          while (bytes < 480_000) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            html += dec.decode(value, { stream: true });
            if (bytes > 220_000 && (html.includes("</video>") || /og:video/i.test(html))) break;
          }
          reader.cancel().catch(() => {});
        }
        title =
          extractMetaTag(html, ["og:title", "twitter:title"]) ||
          decodeHtmlEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
        description = extractMetaTag(html, ["og:description", "twitter:description", "description"]);
        const fetchedImg = extractMetaTag(html, ["og:image", "og:image:secure_url", "twitter:image", "twitter:image:src"]);
        if (fetchedImg) image = resolveHttpUrl(fetchedImg, u.toString()) || image;

        const ogStream = extractMetaTag(html, ["twitter:player:stream", "og:video:secure_url", "og:video:url", "og:video"]);
        if (ogStream) {
          const resolvedVid = resolveHttpUrl(ogStream, u.toString());
          if (resolvedVid) {
            if (isDirectVideoPath(resolvedVid)) videoUrl = videoUrl || resolvedVid;
            else if (!embedUrl) embedUrl = resolvedVid;
          }
        }
        const playerFrame = extractMetaTag(html, ["twitter:player"]);
        if (playerFrame && !embedUrl) embedUrl = resolveHttpUrl(playerFrame, u.toString());
        if (!videoUrl) {
          const vMatch =
            html.match(/<video[^>]+src=["']([^"']+)["']/i) ||
            html.match(/<source[^>]+src=["']([^"']+\.(?:mp4|webm|mov|m4v|ogv)(?:\?[^"']*)?)["']/i) ||
            html.match(/<video[^>]*>[\s\S]{0,600}?<source[^>]+src=["']([^"']+)["']/i);
          if (vMatch?.[1]) videoUrl = resolveHttpUrl(decodeHtmlEntities(vMatch[1]), u.toString());
        }
        if (!image) {
          const posterMatch = html.match(/<video[^>]+poster=["']([^"']+)["']/i);
          if (posterMatch?.[1]) image = resolveHttpUrl(decodeHtmlEntities(posterMatch[1]), u.toString());
        }
      }
    } catch { }
  }

  return {
    url: u.toString(),
    domain: fallbackTitle,
    title: cleanStr(title || fallbackTitle, 140),
    description: cleanStr(description || `Direct media link from ${fallbackTitle}.`, 340),
    image: cleanStr(image, 500),
    videoUrl: cleanStr(videoUrl, 600),
    embedUrl: cleanStr(embedUrl, 600),
  };
}

export function initVaultDataDefaults(store) {
  if (!Array.isArray(store.vaultLinks)) {
    store.vaultLinks = DEFAULT_VAULT_LINKS.map((x) => ({ ...x }));
  }
  const catSeed = Array.isArray(store.vaultCategories) ? store.vaultCategories : DEFAULT_VAULT_CATEGORIES;
  const catMap = new Map();
  for (const c of [...catSeed, ...store.vaultLinks.map((l) => l?.category)]) {
    const cleaned = cleanStr(c || "", 40);
    if (!cleaned || RESERVED_VAULT_FILTERS.has(cleaned.toLowerCase())) continue;
    if (!catMap.has(cleaned.toLowerCase())) catMap.set(cleaned.toLowerCase(), cleaned);
  }
  store.vaultCategories = Array.from(catMap.values());
  if (!Array.isArray(store.vaultFolders)) {
    store.vaultFolders = DEFAULT_VAULT_FOLDERS.map((x) => ({ ...x }));
  }
}

export async function handleVaultRequest({ req, res, pathname, body, store, persistStore, actor, resolveUserRole }) {
  if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in as Owner first." });
  if (resolveUserRole(actor) !== "owner") {
    return jsonRes(res, 403, { ok: false, error: "Owner-only access required." });
  }

  function ensureCategory(rawName) {
    const cleaned = cleanStr(rawName || "", 40);
    if (!cleaned || RESERVED_VAULT_FILTERS.has(cleaned.toLowerCase())) return null;
    const existing = store.vaultCategories.find((c) => c.toLowerCase() === cleaned.toLowerCase());
    if (existing) return existing;
    if (store.vaultCategories.length >= 60) return null;
    store.vaultCategories.push(cleaned);
    return cleaned;
  }

  function ensureFolder(rawName, rawKind = "Mixed") {
    const name = cleanStr(rawName || "", 50);
    if (!name) return "";
    const existing = store.vaultFolders.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing.name;
    if (store.vaultFolders.length >= 60) return name;
    const folderObj = {
      id: `fld_${Date.now().toString(36)}_${crypto.randomBytes(2).toString("hex")}`,
      name,
      kind: cleanStr(rawKind || "Mixed", 32) || "Mixed",
      createdAt: new Date().toISOString(),
    };
    store.vaultFolders.push(folderObj);
    return folderObj.name;
  }

  if (pathname === "/api/site/vault" && req.method === "GET") {
    return jsonRes(res, 200, {
      ok: true,
      links: store.vaultLinks,
      categories: store.vaultCategories,
      folders: store.vaultFolders,
    });
  }

  if (pathname === "/api/site/vault/folders" && req.method === "POST") {
    const name = cleanStr(body.name || "", 50);
    const kind = cleanStr(body.kind || "Mixed", 32) || "Mixed";
    if (!name) return jsonRes(res, 400, { ok: false, error: "Enter a folder name (e.g. Manga Type, Video Type)." });
    const existing = store.vaultFolders.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (existing) return jsonRes(res, 200, { ok: true, folder: existing, folders: store.vaultFolders, alreadyExists: true });
    if (store.vaultFolders.length >= 60) return jsonRes(res, 400, { ok: false, error: "Folder limit reached (60 max)." });
    const folderObj = {
      id: `fld_${Date.now().toString(36)}_${crypto.randomBytes(2).toString("hex")}`,
      name,
      kind,
      createdAt: new Date().toISOString(),
    };
    store.vaultFolders.push(folderObj);
    persistStore();
    return jsonRes(res, 201, { ok: true, folder: folderObj, folders: store.vaultFolders });
  }

  if (pathname === "/api/site/vault/folders" && req.method === "PATCH") {
    const id = cleanStr(body.id || "", 60);
    const folderObj = store.vaultFolders.find((f) => f.id === id);
    if (!folderObj) return jsonRes(res, 404, { ok: false, error: "Folder not found." });
    const prevName = folderObj.name;
    const nextName = cleanStr(body.name || "", 50);
    if (nextName && nextName.toLowerCase() !== prevName.toLowerCase()) {
      if (store.vaultFolders.some((f) => f.id !== id && f.name.toLowerCase() === nextName.toLowerCase())) {
        return jsonRes(res, 400, { ok: false, error: "Another folder already has that name." });
      }
      folderObj.name = nextName;
      for (const item of store.vaultLinks) {
        if (String(item.folder || "").toLowerCase() === prevName.toLowerCase()) item.folder = nextName;
      }
    }
    if (body.kind !== undefined) folderObj.kind = cleanStr(body.kind, 32) || folderObj.kind;
    persistStore();
    return jsonRes(res, 200, { ok: true, folder: folderObj, folders: store.vaultFolders, links: store.vaultLinks });
  }

  if (pathname === "/api/site/vault/folders" && req.method === "DELETE") {
    const id = cleanStr(body.id || "", 60);
    const folderObj = store.vaultFolders.find((f) => f.id === id || f.name.toLowerCase() === id.toLowerCase());
    if (!folderObj) return jsonRes(res, 404, { ok: false, error: "Folder not found." });
    store.vaultFolders = store.vaultFolders.filter((f) => f.id !== folderObj.id);
    for (const item of store.vaultLinks) {
      if (String(item.folder || "").toLowerCase() === folderObj.name.toLowerCase()) item.folder = "";
    }
    persistStore();
    return jsonRes(res, 200, { ok: true, folders: store.vaultFolders, links: store.vaultLinks });
  }

  if (pathname === "/api/site/vault/assign-folder" && req.method === "POST") {
    const rawFolder = cleanStr(body.folder || "", 50);
    const folderName = rawFolder ? ensureFolder(rawFolder, body.kind || "Mixed") : "";
    const linkIds = Array.isArray(body.linkIds) ? body.linkIds.map((x) => String(x)) : [];
    if (!linkIds.length) return jsonRes(res, 400, { ok: false, error: "Select at least 1 link to put into the folder." });
    const idSet = new Set(linkIds);
    let moved = 0;
    for (const item of store.vaultLinks) {
      if (idSet.has(item.id)) {
        item.folder = folderName;
        moved++;
      }
    }
    persistStore();
    return jsonRes(res, 200, { ok: true, moved, folder: folderName, folders: store.vaultFolders, links: store.vaultLinks });
  }

  if (pathname === "/api/site/vault/categories" && req.method === "POST") {
    const name = cleanStr(body.name || "", 40);
    if (!name) return jsonRes(res, 400, { ok: false, error: "Enter a category name (up to 40 characters)." });
    if (RESERVED_VAULT_FILTERS.has(name.toLowerCase())) {
      return jsonRes(res, 400, { ok: false, error: `"${name}" is a built-in filter tab name.` });
    }
    const already = store.vaultCategories.find((c) => c.toLowerCase() === name.toLowerCase());
    if (already) return jsonRes(res, 200, { ok: true, category: already, categories: store.vaultCategories, alreadyExists: true });
    const addedCat = ensureCategory(name);
    if (!addedCat) return jsonRes(res, 400, { ok: false, error: "Category limit reached (60 max)." });
    persistStore();
    return jsonRes(res, 201, { ok: true, category: addedCat, categories: store.vaultCategories });
  }

  if (pathname === "/api/site/vault/categories" && req.method === "DELETE") {
    const name = cleanStr(body.name || "", 40);
    if (!name) return jsonRes(res, 400, { ok: false, error: "Category name is required." });
    const before = store.vaultCategories.length;
    store.vaultCategories = store.vaultCategories.filter((c) => c.toLowerCase() !== name.toLowerCase());
    if (store.vaultCategories.length === before) return jsonRes(res, 404, { ok: false, error: "Category not found." });
    const fallback = cleanStr(body.reassignTo || "", 40);
    if (fallback) {
      ensureCategory(fallback);
      for (const item of store.vaultLinks) {
        if (String(item.category || "").toLowerCase() === name.toLowerCase()) item.category = fallback;
      }
    }
    persistStore();
    return jsonRes(res, 200, { ok: true, categories: store.vaultCategories, links: store.vaultLinks });
  }

  if (pathname === "/api/site/vault/fetch-meta" && req.method === "POST") {
    try {
      const meta = await fetchSafeLinkMetadata(body.url);
      return jsonRes(res, 200, { ok: true, meta });
    } catch (err) {
      return jsonRes(res, 400, { ok: false, error: err.message || "Could not fetch preview." });
    }
  }

  if (pathname === "/api/site/vault" && req.method === "POST") {
    let meta;
    try {
      meta = await fetchSafeLinkMetadata(body.url);
    } catch (err) {
      return jsonRes(res, 400, { ok: false, error: err.message });
    }
    const safeImg = cleanStr(body.image || meta.image, 500);
    if (safeImg && !/^https?:\/\//i.test(safeImg)) {
      return jsonRes(res, 400, { ok: false, error: "Preview image URL must start with http:// or https://." });
    }
    const safeVideo = cleanStr(body.videoUrl || meta.videoUrl, 600);
    if (safeVideo && !/^https?:\/\//i.test(safeVideo)) {
      return jsonRes(res, 400, { ok: false, error: "Video URL must start with http:// or https://." });
    }
    const catName = ensureCategory(body.category || "Videos") || "Videos";
    const folderName = body.folder ? ensureFolder(body.folder) : "";
    const item = {
      id: `vl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
      name: cleanStr(body.name || "", 80),
      title: cleanStr(body.title || meta.title, 140) || meta.domain,
      url: meta.url,
      category: catName,
      folder: folderName,
      description: cleanStr(body.description || meta.description, 340),
      image: safeImg,
      videoUrl: safeVideo,
      embedUrl: cleanStr(meta.embedUrl || "", 600),
      favorite: Boolean(body.favorite),
      createdAt: new Date().toISOString(),
    };
    store.vaultLinks.unshift(item);
    persistStore();
    return jsonRes(res, 201, {
      ok: true,
      link: item,
      links: store.vaultLinks,
      categories: store.vaultCategories,
      folders: store.vaultFolders,
    });
  }

  if (pathname === "/api/site/vault/bulk" && req.method === "POST") {
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    if (!rawItems.length) return jsonRes(res, 400, { ok: false, error: "Provide at least 1 link item to add." });

    const added = [];
    const errors = [];
    for (let i = 0; i < rawItems.length; i += 4) {
      const slice = rawItems.slice(i, i + 4);
      const results = await Promise.all(
        slice.map(async (entry, offset) => {
          const rowNum = i + offset + 1;
          try {
            const rawUrl = cleanStr(entry?.url || "", 500);
            if (!rawUrl) throw new Error("Missing URL");
            const hasCustomMeta = Boolean(entry?.title && entry?.image && entry?.description);
            let meta;
            if (hasCustomMeta) {
              const u = new URL(rawUrl);
              if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Invalid URL protocol");
              if (net.isIP(u.hostname) && isPrivateIp(u.hostname)) throw new Error("Restricted IP");
              const det = detectPlatformVideo(u);
              meta = {
                url: u.toString(),
                domain: u.hostname.replace(/^www\./, ""),
                title: "",
                description: "",
                image: "",
                videoUrl: det.videoUrl,
                embedUrl: det.embedUrl,
              };
            } else {
              meta = await fetchSafeLinkMetadata(rawUrl);
            }
            const safeImg = cleanStr(entry.image || meta.image, 500);
            if (safeImg && !/^https?:\/\//i.test(safeImg)) throw new Error("Invalid preview image URL");
            const safeVid = cleanStr(entry.videoUrl || meta.videoUrl, 600);
            if (safeVid && !/^https?:\/\//i.test(safeVid)) throw new Error("Invalid video URL");
            return {
              ok: true,
              item: {
                id: `vl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
                name: cleanStr(entry.name || "", 80),
                title: cleanStr(entry.title || meta.title, 140) || meta.domain,
                url: meta.url,
                category: cleanStr(entry.category || "Videos", 40) || "Videos",
                folder: cleanStr(entry.folder || "", 50),
                description: cleanStr(entry.description || meta.description, 340),
                image: safeImg,
                videoUrl: safeVid,
                embedUrl: cleanStr(meta.embedUrl || "", 600),
                favorite: Boolean(entry.favorite),
                createdAt: new Date(Date.now() + offset).toISOString(),
              },
            };
          } catch (err) {
            return { ok: false, error: `Row #${rowNum}: ${err.message || "Invalid link"}` };
          }
        }),
      );
      for (const r of results) {
        if (r.ok) added.push(r.item);
        else errors.push(r.error);
      }
    }

    if (!added.length) return jsonRes(res, 400, { ok: false, error: errors[0] || "Could not add links." });
    for (let i = added.length - 1; i >= 0; i--) {
      ensureCategory(added[i].category);
      if (added[i].folder) ensureFolder(added[i].folder);
      store.vaultLinks.unshift(added[i]);
    }
    persistStore();
    return jsonRes(res, 201, {
      ok: true,
      addedCount: added.length,
      errors,
      links: store.vaultLinks,
      categories: store.vaultCategories,
      folders: store.vaultFolders,
    });
  }

  const vMatch = pathname.match(/^\/api\/site\/vault\/([a-zA-Z0-9_-]+)$/);
  if (vMatch && req.method === "PATCH") {
    const item = store.vaultLinks.find((x) => x.id === vMatch[1]);
    if (!item) return jsonRes(res, 404, { ok: false, error: "Link not found." });
    if (body.name !== undefined) item.name = cleanStr(body.name, 80);
    if (body.title !== undefined) item.title = cleanStr(body.title, 140) || item.title;
    if (body.category !== undefined) {
      item.category = ensureCategory(body.category) || cleanStr(body.category, 40) || item.category;
    }
    if (body.folder !== undefined) item.folder = body.folder ? ensureFolder(body.folder) : "";
    if (body.description !== undefined) item.description = cleanStr(body.description, 340);
    if (body.image !== undefined) {
      const imgVal = cleanStr(body.image, 500);
      if (imgVal && !/^https?:\/\//i.test(imgVal)) return jsonRes(res, 400, { ok: false, error: "Invalid image URL." });
      item.image = imgVal;
    }
    if (body.videoUrl !== undefined) {
      const vidVal = cleanStr(body.videoUrl, 600);
      if (vidVal && !/^https?:\/\//i.test(vidVal)) return jsonRes(res, 400, { ok: false, error: "Invalid video URL." });
      item.videoUrl = vidVal;
    }
    if (body.url !== undefined) {
      try {
        const parsed = new URL(cleanStr(body.url, 500));
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad");
        item.url = parsed.toString();
      } catch {
        return jsonRes(res, 400, { ok: false, error: "Invalid link URL." });
      }
    }
    if (body.favorite !== undefined) item.favorite = Boolean(body.favorite);
    persistStore();
    return jsonRes(res, 200, { ok: true, link: item, categories: store.vaultCategories, folders: store.vaultFolders });
  }

  if (vMatch && req.method === "DELETE") {
    const before = store.vaultLinks.length;
    store.vaultLinks = store.vaultLinks.filter((x) => x.id !== vMatch[1]);
    if (store.vaultLinks.length === before) return jsonRes(res, 404, { ok: false, error: "Link not found." });
    persistStore();
    return jsonRes(res, 200, { ok: true, deletedId: vMatch[1] });
  }

  return jsonRes(res, 404, { ok: false, error: "Vault endpoint not found." });
}
