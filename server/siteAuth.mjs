// ============================================================================
// BATTAMIZDILL SINGLE-FILE WEBSITE AUTH, 2-STEP OTP SIGNUP & 3-TIER RBAC
// Storage: /var/www/allinone/data/site-auth-db.json (single unified JSON file)
// Roles:
//   1) owner   -> Locked strictly to saranshgupta14.sg@gmail.com (edits site & manages all users)
//   2) manager -> Assigned ONLY by Owner; receives granular website access permissions
//   3) visitor -> Default role for all OTP-verified signups; normal site browsing
// ============================================================================

import fs from "fs";
import path from "path";
import crypto from "crypto";
import dns from "dns/promises";
import net from "net";

export const OWNER_EMAIL = "saranshgupta14.sg@gmail.com";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes
const VERIFY_TOKEN_TTL_MS = 1000 * 60 * 15; // 15 minutes

export const DEFAULT_SITE_CONFIG = {
  brandTag: "Midnight × Ino × Hinata × Elsa · Fast · Secure · Interactive",
  heroEyebrow: "Midnight × Ino × Hinata × Elsa · Fast · Secure · Interactive",
  heroName: "Saransh Gupta",
  heroHeadline: "Midnight Blue, Frost Ice, Royal Purple & Crimson Craft.",
  heroBio:
    "4+ years engineering production React/Next.js applications, enterprise AI & LLM compliance pipelines, Prompt Engineering & Agentic workflows, 3D Three.js RBAC interfaces, multi-WAN network software, and hardened 24/7 Discord automation suites across 80+ repositories.",
  showcaseTitle: "Unified Web, Pulse Chat & Discord Ecosystem",
  showcaseDesc:
    "Built for speed, clarity, and security — featuring TLS 1.3 edge protection, OTP-verified identity auth, live character theme switching, and Ctrl+K instant navigation.",
  noticeEnabled: false,
  noticeText: "",
  defaultRealm: "all",
  featuredGalleryTitle: "Midnight × Ino × Hinata × Elsa Gallery",
  updatedAt: null,
  updatedBy: null,
};

const DEFAULT_VAULT_LINKS = [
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
  if (isDirectVideoPath(full)) {
    return { videoUrl: full, embedUrl: "" };
  }
  const ytId = extractYoutubeId(uObj);
  if (ytId) {
    return {
      videoUrl: "",
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`,
    };
  }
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

async function fetchSafeLinkMetadata(rawUrl) {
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

        // Extract og:video / twitter:player:stream / inline <video> or <source>
        const ogStream = extractMetaTag(html, ["twitter:player:stream", "og:video:secure_url", "og:video:url", "og:video"]);
        if (ogStream) {
          const resolvedVid = resolveHttpUrl(ogStream, u.toString());
          if (resolvedVid) {
            if (isDirectVideoPath(resolvedVid)) videoUrl = videoUrl || resolvedVid;
            else if (!embedUrl) embedUrl = resolvedVid;
          }
        }
        const playerFrame = extractMetaTag(html, ["twitter:player"]);
        if (playerFrame && !embedUrl) {
          embedUrl = resolveHttpUrl(playerFrame, u.toString());
        }
        if (!videoUrl) {
          const vMatch =
            html.match(/<video[^>]+src=["']([^"']+)["']/i) ||
            html.match(/<source[^>]+src=["']([^"']+\.(?:mp4|webm|mov|m4v|ogv)(?:\?[^"']*)?)["']/i) ||
            html.match(/<video[^>]*>[\s\S]{0,600}?<source[^>]+src=["']([^"']+)["']/i);
          if (vMatch?.[1]) {
            videoUrl = resolveHttpUrl(decodeHtmlEntities(vMatch[1]), u.toString());
          }
        }
        if (!image) {
          const posterMatch = html.match(/<video[^>]+poster=["']([^"']+)["']/i);
          if (posterMatch?.[1]) image = resolveHttpUrl(decodeHtmlEntities(posterMatch[1]), u.toString());
        }
      }
    } catch {
      // Gracefully fall back to domain/platform defaults
    }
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

const MANAGER_PERMISSION_KEYS = ["editHero", "editBanner", "viewUsers", "manageGallery"];

function defaultPermissionsForRole(role) {
  if (role === "owner") {
    return { editHero: true, editBanner: true, viewUsers: true, manageGallery: true };
  }
  if (role === "manager") {
    return { editHero: false, editBanner: true, viewUsers: true, manageGallery: true };
  }
  return { editHero: false, editBanner: false, viewUsers: false, manageGallery: false };
}

function cleanStr(val, maxLen = 200) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function sanitizePermissions(raw = {}, role = "visitor") {
  if (role === "owner") return defaultPermissionsForRole("owner");
  if (role !== "manager") return defaultPermissionsForRole("visitor");
  const out = {};
  for (const k of MANAGER_PERMISSION_KEYS) {
    out[k] = Boolean(raw?.[k]);
  }
  return out;
}

function resolveUserRole(user) {
  if (!user) return "visitor";
  if (String(user.email || "").toLowerCase() === OWNER_EMAIL) return "owner";
  return user.role === "manager" ? "manager" : "visitor";
}

function jsonRes(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(body));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function sha256Hex(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function generateSecureOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function parseContactTarget(raw) {
  const trimmed = cleanStr(raw, 120);
  const lower = trimmed.toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower)) {
    return { ok: true, channel: "email", target: lower };
  }
  const cleanedPhone = trimmed.replace(/[\s()-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(cleanedPhone)) {
    return { ok: true, channel: "sms", target: cleanedPhone };
  }
  return {
    ok: false,
    error: "Enter a valid email address or mobile number with country code (e.g. +919876543210).",
  };
}

export function createSiteAuthHandler({ rootDir, sendOtpDelivery }) {
  const dataDir = path.join(rootDir, "data");
  const dbFile = path.join(dataDir, "site-auth-db.json");
  const secretFile = path.join(dataDir, ".site_auth_secret");

  fs.mkdirSync(dataDir, { recursive: true });

  // Persistent random signing secret so logins survive PM2 restarts
  let authSecret = process.env.SITE_AUTH_SECRET || "";
  if (!authSecret) {
    if (fs.existsSync(secretFile)) {
      authSecret = fs.readFileSync(secretFile, "utf8").trim();
    } else {
      authSecret = crypto.randomBytes(48).toString("hex");
      fs.writeFileSync(secretFile, authSecret, { mode: 0o600 });
    }
  }

  function loadStore() {
    let parsed = null;
    try {
      if (fs.existsSync(dbFile)) {
        parsed = JSON.parse(fs.readFileSync(dbFile, "utf8"));
      }
    } catch {
      parsed = null;
    }
    const store = parsed && typeof parsed === "object" ? parsed : {};
    if (!store.users || typeof store.users !== "object") store.users = {};
    if (!store.otps || typeof store.otps !== "object") store.otps = {};
    if (!store.siteConfig || typeof store.siteConfig !== "object") {
      store.siteConfig = { ...DEFAULT_SITE_CONFIG };
    } else {
      store.siteConfig = { ...DEFAULT_SITE_CONFIG, ...store.siteConfig };
    }
    if (!Array.isArray(store.vaultLinks)) {
      store.vaultLinks = DEFAULT_VAULT_LINKS.map((x) => ({ ...x }));
    }
    store.ownerEmail = OWNER_EMAIL;
    return store;
  }

  let store = loadStore();

  // Save initial single-file DB immediately on first boot
  function persistStore() {
    const now = Date.now();
    for (const [k, rec] of Object.entries(store.otps)) {
      if (!rec || (rec.expiresAt && now > rec.expiresAt)) {
        delete store.otps[k];
      }
    }
    const tmp = `${dbFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, dbFile);
  }
  if (!fs.existsSync(dbFile)) persistStore();

  function signToken(payloadObj) {
    const body = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
    const sig = crypto.createHmac("sha256", authSecret).update(body).digest("base64url");
    return `${body}.${sig}`;
  }

  function verifyToken(token) {
    if (!token || !token.includes(".")) return null;
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = crypto.createHmac("sha256", authSecret).update(body).digest("base64url");
    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
      if (!payload?.uid || (payload.exp && Date.now() > payload.exp)) return null;
      return payload;
    } catch {
      return null;
    }
  }

  function sanitizeUser(u) {
    if (!u) return null;
    const role = resolveUserRole(u);
    return {
      id: u.id,
      username: u.username,
      displayName: u.displayName || u.username,
      email: u.email || "",
      phone: u.phone || "",
      role,
      verified: Boolean(u.verified),
      verifiedVia: u.verifiedVia || (u.email ? "email" : "sms"),
      suspended: Boolean(u.suspended),
      permissions: sanitizePermissions(u.permissions, role),
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt || u.createdAt,
    };
  }

  function findUserByIdentifier(rawId) {
    const idClean = cleanStr(rawId, 120);
    const lower = idClean.toLowerCase();
    const cleanedPhone = idClean.replace(/[\s()-]/g, "");
    for (const u of Object.values(store.users)) {
      if (
        (u.username && u.username.toLowerCase() === lower) ||
        (u.email && u.email.toLowerCase() === lower) ||
        (u.phone && u.phone === cleanedPhone)
      ) {
        return u;
      }
    }
    return null;
  }

  function getAuthedUser(req) {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    const decoded = verifyToken(token);
    if (!decoded?.uid) return null;
    const user = store.users[decoded.uid];
    if (!user || user.suspended) return null;
    // Always re-enforce owner role if email matches OWNER_EMAIL
    const effectiveRole = resolveUserRole(user);
    if (user.role !== effectiveRole) {
      user.role = effectiveRole;
      user.permissions = sanitizePermissions(user.permissions, effectiveRole);
      persistStore();
    }
    return user;
  }

  // Simple per-IP rate limiting for auth endpoints
  const rateBuckets = new Map();
  function checkRate(key, limit, windowMs) {
    const now = Date.now();
    const arr = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= limit) return false;
    arr.push(now);
    rateBuckets.set(key, arr);
    if (rateBuckets.size > 3000) rateBuckets.clear();
    return true;
  }

  return async function handleSiteApi(req, res, pathname, bodyBuf) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      });
      return res.end();
    }

    let body = {};
    if (bodyBuf?.length) {
      try {
        body = JSON.parse(bodyBuf.toString("utf8"));
      } catch {
        return jsonRes(res, 400, { ok: false, error: "Invalid JSON payload." });
      }
    }

    const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "local";

    // 1. PUBLIC WEBSITE CONFIG (Live edits applied for all visitors)
    if (pathname === "/api/site/config" && req.method === "GET") {
      return jsonRes(res, 200, { ok: true, config: store.siteConfig });
    }

    // 2. GET CURRENT LOGGED-IN USER + SITE CONFIG
    if (pathname === "/api/site/me" && req.method === "GET") {
      const user = getAuthedUser(req);
      if (!user) return jsonRes(res, 401, { ok: false, error: "Not signed in." });
      return jsonRes(res, 200, {
        ok: true,
        user: sanitizeUser(user),
        config: store.siteConfig,
      });
    }

    // 3. REQUEST 6-DIGIT OTP FOR SIGNUP (EMAIL/PHONE) OR RESET (EMAIL-ONLY)
    if (pathname === "/api/site/otp" && req.method === "POST") {
      if (!checkRate(`otp:${clientIp}`, 10, 15 * 60 * 1000)) {
        return jsonRes(res, 429, { ok: false, error: "Too many OTP requests. Please wait a few minutes." });
      }
      const purpose = cleanStr(body.purpose || "signup", 20).toLowerCase();
      const rawTarget = cleanStr(body.target || body.email || body.phone || "", 120);
      if (!rawTarget) return jsonRes(res, 400, { ok: false, error: "Enter your email address or mobile number first." });

      let channel = "email";
      let deliveryTo = rawTarget.toLowerCase();
      let otpKey = "";

      if (purpose === "reset") {
        const user = findUserByIdentifier(rawTarget);
        if (!user || !user.email) {
          return jsonRes(res, 200, {
            ok: true,
            purpose: "reset",
            message: "If an account exists with a registered email, a 6-digit reset code has been sent.",
          });
        }
        channel = "email";
        deliveryTo = user.email.toLowerCase();
        otpKey = `reset:${deliveryTo}`;
      } else {
        const parsed = parseContactTarget(rawTarget);
        if (!parsed.ok) return jsonRes(res, 400, { ok: false, error: parsed.error });
        channel = parsed.channel;
        deliveryTo = parsed.target;

        // Ensure not already registered before sending signup OTP
        const exists = Object.values(store.users).some((u) =>
          channel === "sms"
            ? u.phone && u.phone === deliveryTo
            : u.email && u.email.toLowerCase() === deliveryTo,
        );
        if (exists) {
          return jsonRes(res, 409, {
            ok: false,
            error: "That email or mobile number is already registered. Please sign in instead.",
          });
        }
        otpKey = `signup:${channel}:${deliveryTo}`;
      }

      const prev = store.otps[otpKey];
      if (prev?.sentAt && Date.now() - prev.sentAt < 45 * 1000) {
        return jsonRes(res, 429, { ok: false, error: "Please wait 45 seconds before requesting another OTP." });
      }

      const code = generateSecureOtp();
      const salt = crypto.randomBytes(8).toString("hex");
      const codeHash = sha256Hex(`${salt}:${code}`);
      const now = Date.now();

      const delivered = await sendOtpDelivery({ channel, to: deliveryTo, code, purpose });
      if (!delivered?.ok) {
        return jsonRes(res, delivered?.configured === false ? 503 : 502, {
          ok: false,
          error: delivered?.error || "Could not send OTP right now.",
        });
      }

      store.otps[otpKey] = {
        salt,
        codeHash,
        attempts: 0,
        sentAt: now,
        expiresAt: now + OTP_TTL_MS,
      };
      persistStore();

      return jsonRes(res, 200, {
        ok: true,
        purpose,
        channel,
        message:
          purpose === "reset"
            ? "If an account exists, a 6-digit reset code has been sent to its registered email."
            : channel === "sms"
              ? "6-digit verification OTP sent to your mobile number via SMS."
              : "6-digit verification OTP sent to your email inbox.",
      });
    }

    // 4. VERIFY SIGNUP OTP FIRST -> ISSUES SINGLE-USE 15-MIN VERIFICATION TOKEN
    if (pathname === "/api/site/verify-otp" && req.method === "POST") {
      if (!checkRate(`votp:${clientIp}`, 20, 15 * 60 * 1000)) {
        return jsonRes(res, 429, { ok: false, error: "Too many verification attempts. Wait a few minutes." });
      }
      const parsed = parseContactTarget(body.target || body.email || body.phone || "");
      if (!parsed.ok) return jsonRes(res, 400, { ok: false, error: parsed.error });
      const otpCode = cleanStr(body.otpCode || body.otp || "", 10);
      if (!/^\d{6}$/.test(otpCode)) {
        return jsonRes(res, 400, { ok: false, error: "Enter the 6-digit OTP sent to your email or phone." });
      }

      const otpKey = `signup:${parsed.channel}:${parsed.target}`;
      const rec = store.otps[otpKey];
      if (!rec) return jsonRes(res, 400, { ok: false, error: "No active OTP found. Click 'Send OTP' first." });
      if (Date.now() > rec.expiresAt) {
        delete store.otps[otpKey];
        persistStore();
        return jsonRes(res, 400, { ok: false, error: "OTP expired. Please request a new code." });
      }
      if ((rec.attempts || 0) >= 5) {
        delete store.otps[otpKey];
        persistStore();
        return jsonRes(res, 429, { ok: false, error: "Too many wrong OTP attempts. Request a new code." });
      }

      if (sha256Hex(`${rec.salt}:${otpCode}`) !== rec.codeHash) {
        rec.attempts = (rec.attempts || 0) + 1;
        persistStore();
        return jsonRes(res, 400, { ok: false, error: "Invalid 6-digit OTP code. Please check your inbox and try again." });
      }

      // Consume OTP & issue single-use 15-min verifyToken
      delete store.otps[otpKey];
      const verifyToken = `sv_${crypto.randomBytes(20).toString("hex")}`;
      store.otps[`verified:${verifyToken}`] = {
        channel: parsed.channel,
        target: parsed.target,
        verifiedAt: Date.now(),
        expiresAt: Date.now() + VERIFY_TOKEN_TTL_MS,
      };
      persistStore();

      return jsonRes(res, 200, {
        ok: true,
        verifyToken,
        channel: parsed.channel,
        target: parsed.target,
        message: `${parsed.channel === "sms" ? "Mobile number" : "Email"} verified! Now set your username and password to finish.`,
      });
    }

    // 5. REGISTER NEW ACCOUNT (REQUIRES OTP-VERIFIED EMAIL OR PHONE FIRST!)
    if (pathname === "/api/site/register" && req.method === "POST") {
      if (!checkRate(`reg:${clientIp}`, 12, 15 * 60 * 1000)) {
        return jsonRes(res, 429, { ok: false, error: "Too many signup attempts. Try again shortly." });
      }
      const verifyToken = cleanStr(body.verifyToken || "", 120);
      if (!verifyToken) {
        return jsonRes(res, 403, {
          ok: false,
          error: "Verify your email address or mobile number via OTP first before creating an account.",
        });
      }

      const vKey = `verified:${verifyToken}`;
      const vRec = store.otps[vKey];
      if (!vRec || Date.now() > vRec.expiresAt) {
        if (vRec) {
          delete store.otps[vKey];
          persistStore();
        }
        return jsonRes(res, 403, {
          ok: false,
          error: "Verification expired or invalid. Please verify your email or phone with a fresh OTP.",
        });
      }

      const username = cleanStr(body.username || "", 24)
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, "");
      const displayName = cleanStr(body.displayName || body.name || username, 40);
      const password = String(body.password || "");

      if (username.length < 3) {
        return jsonRes(res, 400, { ok: false, error: "Username must be 3–24 characters (letters, numbers, _ . -)." });
      }
      if (password.length < 6 || password.length > 100) {
        return jsonRes(res, 400, { ok: false, error: "Password must be 6–100 characters." });
      }

      const email = vRec.channel === "email" ? vRec.target.toLowerCase() : "";
      const phone = vRec.channel === "sms" ? vRec.target : "";

      const dup = Object.values(store.users).some(
        (u) =>
          (u.username && u.username.toLowerCase() === username) ||
          (email && u.email && u.email.toLowerCase() === email) ||
          (phone && u.phone && u.phone === phone),
      );
      if (dup) {
        return jsonRes(res, 409, { ok: false, error: "That username, email, or mobile number is already registered." });
      }

      // Consume single-use verification token
      delete store.otps[vKey];

      // Automatically assign OWNER role ONLY to saranshgupta14.sg@gmail.com; everyone else is Visitor
      const assignedRole = email === OWNER_EMAIL ? "owner" : "visitor";
      const uid = `usr_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
      const nowIso = new Date().toISOString();

      const newUser = {
        id: uid,
        username,
        displayName: displayName || username,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: assignedRole,
        verified: true,
        verifiedVia: vRec.channel,
        suspended: false,
        permissions: defaultPermissionsForRole(assignedRole),
        createdAt: nowIso,
        lastLoginAt: nowIso,
      };

      store.users[uid] = newUser;
      persistStore();

      const token = signToken({ uid, role: assignedRole, exp: Date.now() + TOKEN_TTL_MS });
      return jsonRes(res, 201, {
        ok: true,
        token,
        user: sanitizeUser(newUser),
        config: store.siteConfig,
      });
    }

    // 6. LOGIN
    if (pathname === "/api/site/login" && req.method === "POST") {
      if (!checkRate(`login:${clientIp}`, 25, 10 * 60 * 1000)) {
        return jsonRes(res, 429, { ok: false, error: "Too many login attempts. Please wait a few minutes." });
      }
      const identifier = cleanStr(body.identifier || body.username || body.email || "", 120);
      const password = String(body.password || "");
      if (!identifier || !password) {
        return jsonRes(res, 400, { ok: false, error: "Enter your email/username and password." });
      }

      const user = findUserByIdentifier(identifier);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return jsonRes(res, 401, { ok: false, error: "Invalid email/username or password." });
      }
      if (user.suspended) {
        return jsonRes(res, 403, { ok: false, error: "This account has been disabled by the website Owner." });
      }

      user.role = resolveUserRole(user);
      user.permissions = sanitizePermissions(user.permissions, user.role);
      user.lastLoginAt = new Date().toISOString();
      persistStore();

      const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + TOKEN_TTL_MS });
      return jsonRes(res, 200, {
        ok: true,
        token,
        user: sanitizeUser(user),
        config: store.siteConfig,
      });
    }

    // 7. RESET PASSWORD (EMAIL OTP ONLY)
    if (pathname === "/api/site/reset-password" && req.method === "POST") {
      const identifier = cleanStr(body.identifier || body.email || "", 120);
      const otpCode = cleanStr(body.otpCode || body.otp || "", 10);
      const newPassword = String(body.newPassword || "");

      if (newPassword.length < 6 || newPassword.length > 100) {
        return jsonRes(res, 400, { ok: false, error: "New password must be 6–100 characters." });
      }

      const user = findUserByIdentifier(identifier);
      if (!user?.email) {
        return jsonRes(res, 400, { ok: false, error: "Invalid or expired 6-digit email reset code." });
      }

      const otpKey = `reset:${user.email.toLowerCase()}`;
      const rec = store.otps[otpKey];
      if (!rec) return jsonRes(res, 400, { ok: false, error: "Request an email reset code first." });
      if (Date.now() > rec.expiresAt) {
        delete store.otps[otpKey];
        persistStore();
        return jsonRes(res, 400, { ok: false, error: "Reset OTP expired. Request a new code." });
      }
      if ((rec.attempts || 0) >= 5) {
        delete store.otps[otpKey];
        persistStore();
        return jsonRes(res, 429, { ok: false, error: "Too many wrong attempts. Request a new code." });
      }
      if (sha256Hex(`${rec.salt}:${otpCode}`) !== rec.codeHash) {
        rec.attempts = (rec.attempts || 0) + 1;
        persistStore();
        return jsonRes(res, 400, { ok: false, error: "Invalid 6-digit reset OTP." });
      }

      delete store.otps[otpKey];
      user.passwordHash = hashPassword(newPassword);
      persistStore();

      return jsonRes(res, 200, { ok: true, message: "Password updated securely! Sign in with your new password." });
    }

    // 8. UPDATE WEBSITE CONFIG (Owner OR Manager with editHero / editBanner / manageGallery)
    if (pathname === "/api/site/config" && req.method === "PUT") {
      const actor = getAuthedUser(req);
      if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in first." });

      const role = resolveUserRole(actor);
      const perms = sanitizePermissions(actor.permissions, role);
      const canEditAny =
        role === "owner" ||
        (role === "manager" && (perms.editHero || perms.editBanner || perms.manageGallery));

      if (!canEditAny) {
        return jsonRes(res, 403, {
          ok: false,
          error: "Only the Website Owner or an authorized Manager can edit the website.",
        });
      }

      const next = { ...store.siteConfig };

      if (role === "owner" || perms.editHero) {
        if (body.brandTag !== undefined) next.brandTag = cleanStr(body.brandTag, 90);
        if (body.heroEyebrow !== undefined) next.heroEyebrow = cleanStr(body.heroEyebrow, 90);
        if (body.heroName !== undefined) next.heroName = cleanStr(body.heroName, 60) || DEFAULT_SITE_CONFIG.heroName;
        if (body.heroHeadline !== undefined) next.heroHeadline = cleanStr(body.heroHeadline, 140) || DEFAULT_SITE_CONFIG.heroHeadline;
        if (body.heroBio !== undefined) next.heroBio = cleanStr(body.heroBio, 480) || DEFAULT_SITE_CONFIG.heroBio;
      }

      if (role === "owner" || perms.editBanner) {
        if (body.showcaseTitle !== undefined) next.showcaseTitle = cleanStr(body.showcaseTitle, 110);
        if (body.showcaseDesc !== undefined) next.showcaseDesc = cleanStr(body.showcaseDesc, 360);
        if (body.noticeEnabled !== undefined) next.noticeEnabled = Boolean(body.noticeEnabled);
        if (body.noticeText !== undefined) next.noticeText = cleanStr(body.noticeText, 180);
        if (["all", "elsa", "hinata", "ino"].includes(body.defaultRealm)) {
          next.defaultRealm = body.defaultRealm;
        }
      }

      if (role === "owner" || perms.manageGallery) {
        if (body.featuredGalleryTitle !== undefined) {
          next.featuredGalleryTitle = cleanStr(body.featuredGalleryTitle, 100);
        }
      }

      if (body.resetDefaults === true && role === "owner") {
        Object.assign(next, DEFAULT_SITE_CONFIG);
      }

      next.updatedAt = new Date().toISOString();
      next.updatedBy = actor.email || actor.username;
      store.siteConfig = next;
      persistStore();

      return jsonRes(res, 200, { ok: true, config: store.siteConfig });
    }

    // 9. LIST REGISTERED USERS (Owner + Managers with viewUsers permission)
    if (pathname === "/api/site/users" && req.method === "GET") {
      const actor = getAuthedUser(req);
      if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });

      const role = resolveUserRole(actor);
      const perms = sanitizePermissions(actor.permissions, role);
      if (role !== "owner" && !(role === "manager" && perms.viewUsers)) {
        return jsonRes(res, 403, { ok: false, error: "Only the Owner or authorized Managers can view registered users." });
      }

      const list = Object.values(store.users)
        .map(sanitizeUser)
        .sort((a, b) => {
          const rank = { owner: 0, manager: 1, visitor: 2 };
          if (rank[a.role] !== rank[b.role]) return rank[a.role] - rank[b.role];
          return String(b.createdAt).localeCompare(String(a.createdAt));
        });

      return jsonRes(res, 200, {
        ok: true,
        users: list,
      });
    }

    // 10. UPDATE USER ROLE / ACCESS PERMISSIONS / SUSPEND (OWNER ONLY!)
    const userMatch = pathname.match(/^\/api\/site\/users\/([a-zA-Z0-9_-]+)$/);
    if (userMatch && req.method === "PATCH") {
      const actor = getAuthedUser(req);
      if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });
      if (resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, {
          ok: false,
          error: "Only the Website Owner can manage user roles and access.",
        });
      }

      const targetId = userMatch[1];
      const target = store.users[targetId];
      if (!target) return jsonRes(res, 404, { ok: false, error: "User not found." });

      if (String(target.email || "").toLowerCase() === OWNER_EMAIL) {
        return jsonRes(res, 400, { ok: false, error: "Owner account permissions cannot be restricted or demoted." });
      }

      if (body.role !== undefined) {
        if (body.role === "owner") {
          return jsonRes(res, 400, { ok: false, error: "Owner role cannot be assigned." });
        }
        const nextRole = body.role === "manager" ? "manager" : "visitor";
        const prevRole = target.role;
        target.role = nextRole;
        if (nextRole === "manager" && prevRole !== "manager" && !body.permissions) {
          target.permissions = defaultPermissionsForRole("manager");
        } else if (nextRole === "visitor") {
          target.permissions = defaultPermissionsForRole("visitor");
        }
      }

      if (body.permissions && typeof body.permissions === "object") {
        if (target.role !== "manager") target.role = "manager";
        target.permissions = sanitizePermissions(
          { ...(target.permissions || {}), ...body.permissions },
          "manager",
        );
      }

      if (body.suspended !== undefined) {
        target.suspended = Boolean(body.suspended);
      }

      persistStore();
      return jsonRes(res, 200, { ok: true, user: sanitizeUser(target) });
    }

    // 11. DELETE A USER (OWNER ONLY!)
    if (userMatch && req.method === "DELETE") {
      const actor = getAuthedUser(req);
      if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });
      if (resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, {
          ok: false,
          error: "Only the Website Owner can remove accounts.",
        });
      }

      const targetId = userMatch[1];
      const target = store.users[targetId];
      if (!target) return jsonRes(res, 404, { ok: false, error: "User not found." });
      if (String(target.email || "").toLowerCase() === OWNER_EMAIL) {
        return jsonRes(res, 400, { ok: false, error: "Cannot delete the Owner account." });
      }

      delete store.users[targetId];
      persistStore();
      return jsonRes(res, 200, { ok: true, deletedId: targetId });
    }

    // =========================================================================
    // OWNER-ONLY PRIVATE WATCH VAULT (/api/site/vault*)
    // Strictly restricted to Website Owner (saranshgupta14.sg@gmail.com)
    // =========================================================================
    if (pathname.startsWith("/api/site/vault")) {
      const actor = getAuthedUser(req);
      if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in as Owner first." });
      if (resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner-only access required." });
      }

      // List all vault links
      if (pathname === "/api/site/vault" && req.method === "GET") {
        return jsonRes(res, 200, { ok: true, links: store.vaultLinks });
      }

      // Fetch preview image, title & description for any URL (SSRF-protected)
      if (pathname === "/api/site/vault/fetch-meta" && req.method === "POST") {
        try {
          const meta = await fetchSafeLinkMetadata(body.url);
          return jsonRes(res, 200, { ok: true, meta });
        } catch (err) {
          return jsonRes(res, 400, { ok: false, error: err.message || "Could not fetch preview." });
        }
      }

      // Add a single new link dynamically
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

        const item = {
          id: `vl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
          name: cleanStr(body.name || "", 80),
          title: cleanStr(body.title || meta.title, 140) || meta.domain,
          url: meta.url,
          category: cleanStr(body.category || "Videos", 40) || "Videos",
          description: cleanStr(body.description || meta.description, 340),
          image: safeImg,
          videoUrl: safeVideo,
          embedUrl: cleanStr(meta.embedUrl || "", 600),
          favorite: Boolean(body.favorite),
          createdAt: new Date().toISOString(),
        };
        store.vaultLinks.unshift(item);
        persistStore();
        return jsonRes(res, 201, { ok: true, link: item, links: store.vaultLinks });
      }

      // Add MULTIPLE links at once (up to 50 items per batch; auto-fetches missing previews)
      if (pathname === "/api/site/vault/bulk" && req.method === "POST") {
        const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
        if (!rawItems.length) {
          return jsonRes(res, 400, { ok: false, error: "Provide at least 1 link item to add." });
        }

        const added = [];
        const errors = [];

        // Validate + fetch missing metadata in small batches of 4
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
                if (safeImg && !/^https?:\/\//i.test(safeImg)) {
                  throw new Error("Invalid preview image URL");
                }
                const safeVid = cleanStr(entry.videoUrl || meta.videoUrl, 600);
                if (safeVid && !/^https?:\/\//i.test(safeVid)) {
                  throw new Error("Invalid video URL");
                }
                return {
                  ok: true,
                  item: {
                    id: `vl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
                    name: cleanStr(entry.name || "", 80),
                    title: cleanStr(entry.title || meta.title, 140) || meta.domain,
                    url: meta.url,
                    category: cleanStr(entry.category || "Videos", 40) || "Videos",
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

        if (!added.length) {
          return jsonRes(res, 400, { ok: false, error: errors[0] || "Could not add links." });
        }

        for (let i = added.length - 1; i >= 0; i--) {
          store.vaultLinks.unshift(added[i]);
        }
        persistStore();
        return jsonRes(res, 201, {
          ok: true,
          addedCount: added.length,
          errors,
          links: store.vaultLinks,
        });
      }

      // Update or Delete an existing link
      const vMatch = pathname.match(/^\/api\/site\/vault\/([a-zA-Z0-9_-]+)$/);
      if (vMatch && req.method === "PATCH") {
        const item = store.vaultLinks.find((x) => x.id === vMatch[1]);
        if (!item) return jsonRes(res, 404, { ok: false, error: "Link not found." });
        if (body.name !== undefined) item.name = cleanStr(body.name, 80);
        if (body.title !== undefined) item.title = cleanStr(body.title, 140) || item.title;
        if (body.category !== undefined) item.category = cleanStr(body.category, 40) || item.category;
        if (body.description !== undefined) item.description = cleanStr(body.description, 340);
        if (body.image !== undefined) {
          const imgVal = cleanStr(body.image, 500);
          if (imgVal && !/^https?:\/\//i.test(imgVal)) {
            return jsonRes(res, 400, { ok: false, error: "Invalid image URL." });
          }
          item.image = imgVal;
        }
        if (body.videoUrl !== undefined) {
          const vidVal = cleanStr(body.videoUrl, 600);
          if (vidVal && !/^https?:\/\//i.test(vidVal)) {
            return jsonRes(res, 400, { ok: false, error: "Invalid video URL." });
          }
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
        return jsonRes(res, 200, { ok: true, link: item });
      }

      if (vMatch && req.method === "DELETE") {
        const before = store.vaultLinks.length;
        store.vaultLinks = store.vaultLinks.filter((x) => x.id !== vMatch[1]);
        if (store.vaultLinks.length === before) {
          return jsonRes(res, 404, { ok: false, error: "Link not found." });
        }
        persistStore();
        return jsonRes(res, 200, { ok: true, deletedId: vMatch[1] });
      }

      return jsonRes(res, 404, { ok: false, error: "Vault endpoint not found." });
    }

    return jsonRes(res, 404, { ok: false, error: "Site auth endpoint not found." });
  };
}
