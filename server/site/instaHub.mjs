// ============================================================================
// INSTAGRAM HUB BACKEND (Official Instagram Graph API + Business Discovery +
// Pinned Official Embeds + Safe CDN Media Proxy)
// Storage: /var/www/allinone/data/insta-hub.json (mode 0o600, server-side only)
// ============================================================================

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { cleanStr, jsonRes } from "./cryptoSession.mjs";

const ALLOWED_MEDIA_HOST_RE = /(?:^|\.)(cdninstagram\.com|fbcdn\.net|instagram\.com)$/i;

function isAllowedInstagramCdn(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ""));
    if (u.protocol !== "https:") return false;
    return ALLOWED_MEDIA_HOST_RE.test(u.hostname);
  } catch {
    return false;
  }
}

export function parseInstagramEmbedUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (!/(?:^|\.)instagram\.com$/i.test(u.hostname)) return null;
    const m = u.pathname.match(/^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,32})/);
    if (!m) return null;
    const kind = m[1] === "p" ? "post" : "reel";
    const code = m[2];
    return {
      code,
      kind,
      permalink: `https://www.instagram.com/${kind === "reel" ? "reel" : "p"}/${code}/`,
      embedUrl: `https://www.instagram.com/${kind === "reel" ? "reel" : "p"}/${code}/embed/captioned/`,
    };
  } catch {
    return null;
  }
}

export function createInstaHubHandler({ rootDir, getAuthedUser, resolveUserRole }) {
  const dataDir = path.join(rootDir, "data");
  const cfgFile = path.join(dataDir, "insta-hub.json");
  fs.mkdirSync(dataDir, { recursive: true });

  function loadCfg() {
    try {
      if (fs.existsSync(cfgFile)) {
        const parsed = JSON.parse(fs.readFileSync(cfgFile, "utf8"));
        if (parsed && typeof parsed === "object") {
          return {
            accessToken: String(parsed.accessToken || ""),
            igBusinessId: String(parsed.igBusinessId || ""),
            mode: String(parsed.mode || "instagram"), // "instagram" | "facebook_graph"
            profileCache: parsed.profileCache || null,
            pinnedEmbeds: Array.isArray(parsed.pinnedEmbeds) ? parsed.pinnedEmbeds : [],
            updatedAt: parsed.updatedAt || null,
          };
        }
      }
    } catch { }
    return {
      accessToken: "",
      igBusinessId: "",
      mode: "instagram",
      profileCache: null,
      pinnedEmbeds: [],
      updatedAt: null,
    };
  }

  let cfg = loadCfg();

  function saveCfg() {
    const tmp = `${cfgFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, cfgFile);
  }

  function proxyMediaUrl(rawUrl) {
    if (!rawUrl) return "";
    if (!isAllowedInstagramCdn(rawUrl)) return rawUrl;
    return `/api/insta/media-proxy?url=${encodeURIComponent(rawUrl)}`;
  }

  function mapMediaList(rawList = []) {
    return rawList.map((m) => {
      const type = String(m.media_type || "IMAGE").toUpperCase();
      const isVideo = type === "VIDEO" || type === "REELS" || Boolean(m.media_product_type === "REELS");
      const thumb = m.thumbnail_url || (!isVideo ? m.media_url : "");
      return {
        id: m.id,
        type: isVideo ? "REEL" : type === "CAROUSEL_ALBUM" ? "CAROUSEL" : "PHOTO",
        rawType: type,
        caption: String(m.caption || ""),
        mediaUrl: proxyMediaUrl(m.media_url || ""),
        thumbnailUrl: proxyMediaUrl(thumb || m.media_url || ""),
        permalink: m.permalink || "",
        timestamp: m.timestamp || "",
        likes: typeof m.like_count === "number" ? m.like_count : null,
        comments: typeof m.comments_count === "number" ? m.comments_count : null,
      };
    });
  }

  async function fetchOwnInstagramGraph(token, igBusinessId = "", mode = "instagram") {
    const profileFields =
      "id,username,name,account_type,profile_picture_url,biography,followers_count,follows_count,media_count";
    const mediaFields =
      "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count";

    if (mode === "facebook_graph" && igBusinessId) {
      const url =
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igBusinessId)}` +
        `?fields=id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url,` +
        `media.limit(24){id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count}` +
        `&access_token=${encodeURIComponent(token)}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || data.error) {
        throw new Error(data?.error?.message || `Instagram Graph API error (${r.status})`);
      }
      return {
        profile: {
          id: data.id,
          username: data.username,
          name: data.name || data.username,
          biography: data.biography || "",
          avatarUrl: proxyMediaUrl(data.profile_picture_url || ""),
          followers: data.followers_count ?? null,
          following: data.follows_count ?? null,
          mediaCount: data.media_count ?? null,
        },
        media: mapMediaList(data.media?.data || []),
      };
    }

    // Official Instagram Login / Basic Graph API (graph.instagram.com)
    const pRes = await fetch(
      `https://graph.instagram.com/me?fields=${encodeURIComponent(profileFields)}&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(10000) },
    );
    const pData = await pRes.json().catch(() => ({}));
    if (!pRes.ok || pData.error) {
      throw new Error(pData?.error?.message || `Instagram API error (${pRes.status})`);
    }

    const mRes = await fetch(
      `https://graph.instagram.com/me/media?fields=${encodeURIComponent(mediaFields)}&limit=24&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(10000) },
    );
    const mData = await mRes.json().catch(() => ({}));
    return {
      profile: {
        id: pData.id,
        username: pData.username,
        name: pData.name || pData.username,
        accountType: pData.account_type || "",
        biography: pData.biography || "",
        avatarUrl: proxyMediaUrl(pData.profile_picture_url || ""),
        followers: pData.followers_count ?? null,
        following: pData.follows_count ?? null,
        mediaCount: pData.media_count ?? null,
      },
      media: mapMediaList(Array.isArray(mData?.data) ? mData.data : []),
    };
  }

  async function fetchBusinessDiscovery(targetUsername) {
    if (!cfg.accessToken || !cfg.igBusinessId) {
      throw new Error(
        "Looking up other public Creator/Business profiles requires connecting a Meta Graph Token + IG Business ID in Owner Settings (Instagram Business Discovery API).",
      );
    }
    const cleanUser = cleanStr(targetUsername, 40).replace(/^@+/, "");
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(cleanUser)) {
      throw new Error("Enter a valid Instagram @username.");
    }
    const fields =
      `business_discovery.username(${cleanUser}){username,name,biography,followers_count,follows_count,media_count,profile_picture_url,` +
      `media.limit(24){id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count}}`;
    const url =
      `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.igBusinessId)}` +
      `?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(cfg.accessToken)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error || !data.business_discovery) {
      throw new Error(
        data?.error?.message ||
          `Could not fetch @${cleanUser}. Note: Meta Business Discovery only returns public Business or Creator accounts (not private/personal accounts).`,
      );
    }
    const bd = data.business_discovery;
    return {
      profile: {
        username: bd.username,
        name: bd.name || bd.username,
        biography: bd.biography || "",
        avatarUrl: proxyMediaUrl(bd.profile_picture_url || ""),
        followers: bd.followers_count ?? null,
        following: bd.follows_count ?? null,
        mediaCount: bd.media_count ?? null,
      },
      media: mapMediaList(bd.media?.data || []),
    };
  }

  return async function handleInstaApi(req, res, pathname, body = {}, urlObj = null) {
    if (!pathname.startsWith("/api/insta/")) return null;

    // 1. Safe CDN Media Proxy (prevents CORP/hotlink blocking on Instagram Photos & Reels)
    if (pathname === "/api/insta/media-proxy" && req.method === "GET") {
      const targetUrl = urlObj?.searchParams?.get("url") || "";
      if (!isAllowedInstagramCdn(targetUrl)) {
        return jsonRes(res, 400, { ok: false, error: "Only official Instagram CDN media URLs are permitted." });
      }
      try {
        const upstreamHeaders = {
          "User-Agent": "Mozilla/5.0 (compatible; BattamizInstaHub/1.0)",
        };
        if (req.headers.range) upstreamHeaders.Range = req.headers.range;
        const upstream = await fetch(targetUrl, {
          headers: upstreamHeaders,
          signal: AbortSignal.timeout(12000),
        });
        const ctype = upstream.headers.get("content-type") || "application/octet-stream";
        const clen = upstream.headers.get("content-length");
        const crange = upstream.headers.get("content-range");
        const hdrs = {
          "Content-Type": ctype,
          "Cache-Control": "public, max-age=1800",
          "X-Content-Type-Options": "nosniff",
          "Accept-Ranges": "bytes",
        };
        if (clen) hdrs["Content-Length"] = clen;
        if (crange) hdrs["Content-Range"] = crange;
        res.writeHead(upstream.status, hdrs);
        const buf = Buffer.from(await upstream.arrayBuffer());
        return res.end(buf);
      } catch {
        return jsonRes(res, 502, { ok: false, error: "Could not load Instagram media." });
      }
    }

    // 2. Public Hub Status
    if (pathname === "/api/insta/status" && req.method === "GET") {
      const oauthConfigured = Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET);
      return jsonRes(res, 200, {
        ok: true,
        connected: Boolean(cfg.accessToken),
        mode: cfg.mode,
        hasBusinessDiscovery: Boolean(cfg.accessToken && cfg.igBusinessId),
        oauthConfigured,
        profilePreview: cfg.profileCache,
        pinnedEmbeds: cfg.pinnedEmbeds,
        updatedAt: cfg.updatedAt,
      });
    }

    // 3. Fetch Profile + Photos & Reels Feed
    if (pathname === "/api/insta/feed" && req.method === "GET") {
      const requestedUser = cleanStr(urlObj?.searchParams?.get("username") || "", 40).replace(/^@+/, "");
      if (!cfg.accessToken) {
        return jsonRes(res, 200, {
          ok: true,
          connected: false,
          profile: null,
          media: [],
          pinnedEmbeds: cfg.pinnedEmbeds,
          notice: "Connect an Instagram Access Token (or use Instagram OAuth) to stream live profile Photos & Reels.",
        });
      }

      try {
        const ownUsername = String(cfg.profileCache?.username || "").toLowerCase();
        const result =
          requestedUser && requestedUser.toLowerCase() !== ownUsername
            ? await fetchBusinessDiscovery(requestedUser)
            : await fetchOwnInstagramGraph(cfg.accessToken, cfg.igBusinessId, cfg.mode);

        if (!requestedUser) {
          cfg.profileCache = result.profile;
          saveCfg();
        }
        return jsonRes(res, 200, {
          ok: true,
          connected: true,
          ...result,
          pinnedEmbeds: cfg.pinnedEmbeds,
        });
      } catch (err) {
        return jsonRes(res, 400, {
          ok: false,
          connected: true,
          error: err.message || "Could not fetch Instagram feed.",
          pinnedEmbeds: cfg.pinnedEmbeds,
        });
      }
    }

    // 4. Official Instagram OAuth URL (when INSTAGRAM_APP_ID & INSTAGRAM_APP_SECRET are configured)
    if (pathname === "/api/insta/oauth/url" && req.method === "GET") {
      const actor = getAuthedUser(req);
      if (!actor || resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner sign-in required to connect Instagram." });
      }
      const appId = process.env.INSTAGRAM_APP_ID || "";
      const redirectUri = process.env.INSTAGRAM_REDIRECT_URI || "https://battamizdill.com/api/insta/oauth/callback";
      if (!appId) {
        return jsonRes(res, 400, {
          ok: false,
          error: "Set INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET in .env to enable 1-click OAuth, or paste an Access Token directly.",
        });
      }
      const url =
        `https://www.instagram.com/oauth/authorize?enable_fb_login=0&force_authentication=1` +
        `&client_id=${encodeURIComponent(appId)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&response_type=code&scope=instagram_business_basic`;
      return jsonRes(res, 200, { ok: true, url });
    }

    // 5. Connect Instagram Access Token / Business ID (Owner-only)
    if (pathname === "/api/insta/connect" && req.method === "POST") {
      const actor = getAuthedUser(req);
      if (!actor || resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner sign-in required to connect Instagram." });
      }
      const accessToken = cleanStr(body.accessToken || "", 500);
      const igBusinessId = cleanStr(body.igBusinessId || "", 60).replace(/\D/g, "");
      const mode = body.mode === "facebook_graph" || igBusinessId ? "facebook_graph" : "instagram";
      if (!accessToken) {
        return jsonRes(res, 400, { ok: false, error: "Paste a valid Instagram / Meta Graph API Access Token." });
      }
      try {
        const live = await fetchOwnInstagramGraph(accessToken, igBusinessId, mode);
        cfg.accessToken = accessToken;
        cfg.igBusinessId = igBusinessId;
        cfg.mode = mode;
        cfg.profileCache = live.profile;
        cfg.updatedAt = new Date().toISOString();
        saveCfg();
        return jsonRes(res, 200, {
          ok: true,
          connected: true,
          mode,
          hasBusinessDiscovery: Boolean(accessToken && igBusinessId),
          profile: live.profile,
          media: live.media,
        });
      } catch (err) {
        return jsonRes(res, 400, { ok: false, error: err.message || "Token validation failed." });
      }
    }

    // 6. Disconnect Instagram (Owner-only)
    if (pathname === "/api/insta/disconnect" && req.method === "POST") {
      const actor = getAuthedUser(req);
      if (!actor || resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner sign-in required." });
      }
      cfg.accessToken = "";
      cfg.igBusinessId = "";
      cfg.profileCache = null;
      cfg.updatedAt = new Date().toISOString();
      saveCfg();
      return jsonRes(res, 200, { ok: true, connected: false });
    }

    // 7. Pin or Remove Public Reel/Post Official Embed (Owner-only)
    if (pathname === "/api/insta/embeds" && req.method === "POST") {
      const actor = getAuthedUser(req);
      if (!actor || resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner sign-in required to pin Reels/Posts." });
      }
      const parsed = parseInstagramEmbedUrl(body.url);
      if (!parsed) {
        return jsonRes(res, 400, { ok: false, error: "Enter a valid Instagram Post or Reel URL (instagram.com/reel/... or /p/...)." });
      }
      const item = {
        id: `ig_${Date.now().toString(36)}_${crypto.randomBytes(2).toString("hex")}`,
        title: cleanStr(body.title || "", 120) || (parsed.kind === "reel" ? "Instagram Reel" : "Instagram Post"),
        author: cleanStr(body.author || "", 50).replace(/^@+/, ""),
        kind: parsed.kind,
        code: parsed.code,
        permalink: parsed.permalink,
        embedUrl: parsed.embedUrl,
        createdAt: new Date().toISOString(),
      };
      cfg.pinnedEmbeds = [item, ...cfg.pinnedEmbeds.filter((x) => x.code !== parsed.code)].slice(0, 40);
      saveCfg();
      return jsonRes(res, 201, { ok: true, embed: item, pinnedEmbeds: cfg.pinnedEmbeds });
    }

    const delMatch = pathname.match(/^\/api\/insta\/embeds\/([a-zA-Z0-9_-]+)$/);
    if (delMatch && req.method === "DELETE") {
      const actor = getAuthedUser(req);
      if (!actor || resolveUserRole(actor) !== "owner") {
        return jsonRes(res, 403, { ok: false, error: "Owner sign-in required." });
      }
      cfg.pinnedEmbeds = cfg.pinnedEmbeds.filter((x) => x.id !== delMatch[1]);
      saveCfg();
      return jsonRes(res, 200, { ok: true, pinnedEmbeds: cfg.pinnedEmbeds });
    }

    return jsonRes(res, 404, { ok: false, error: "Instagram endpoint not found." });
  };
}
