// ============================================================================
// BATTAMIZDILL WEBSITE AUTH, 2-STEP PASSWORD+OTP MFA & RBAC ORCHESTRATOR
// Distributed cleanly across /server/site/{cryptoSession,authRoutes,vaultHandlers}.mjs
// Storage: /var/www/allinone/data/site-auth-db.json
// ============================================================================

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { isSameOriginRequest, jsonRes } from "./site/cryptoSession.mjs";
import {
  OWNER_EMAIL,
  createAuthHelpers,
  handleAuthAndUserRoutes,
  resolveUserRole,
} from "./site/authRoutes.mjs";
import { handleVaultRequest, initVaultDataDefaults } from "./site/vaultHandlers.mjs";
import { createInstaHubHandler } from "./site/instaHub.mjs";
import { handleJobOutreachRequest } from "./site/jobOutreachHandlers.mjs";

export { OWNER_EMAIL };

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

export function createSiteAuthHandler({ rootDir, sendOtpDelivery }) {
  const dataDir = path.join(rootDir, "data");
  const dbFile = path.join(dataDir, "site-auth-db.json");
  const secretFile = path.join(dataDir, ".site_auth_secret");

  fs.mkdirSync(dataDir, { recursive: true });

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
      if (fs.existsSync(dbFile)) parsed = JSON.parse(fs.readFileSync(dbFile, "utf8"));
    } catch {
      parsed = null;
    }
    const store = parsed && typeof parsed === "object" ? parsed : {};
    if (!store.users || typeof store.users !== "object") store.users = {};
    if (!store.otps || typeof store.otps !== "object") store.otps = {};
    store.siteConfig =
      store.siteConfig && typeof store.siteConfig === "object"
        ? { ...DEFAULT_SITE_CONFIG, ...store.siteConfig }
        : { ...DEFAULT_SITE_CONFIG };
    initVaultDataDefaults(store);
    store.ownerEmail = OWNER_EMAIL;
    return store;
  }

  const store = loadStore();

  function persistStore() {
    const now = Date.now();
    for (const [k, rec] of Object.entries(store.otps)) {
      if (!rec || (rec.expiresAt && now > rec.expiresAt)) delete store.otps[k];
    }
    const tmp = `${dbFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, dbFile);
  }
  if (!fs.existsSync(dbFile)) persistStore();

  const rateBuckets = new Map();
  function checkRate(key, max, windowMs) {
    const now = Date.now();
    const cur = rateBuckets.get(key);
    if (!cur || now > cur.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (cur.count >= max) return false;
    cur.count += 1;
    if (rateBuckets.size > 3000) rateBuckets.clear();
    return true;
  }

  const helpers = createAuthHelpers({ store, authSecret, persistStore });
  const handleInstaApi = createInstaHubHandler({
    rootDir,
    getAuthedUser: helpers.getAuthedUser,
    resolveUserRole,
  });

  return async function handleSiteApi(req, res, pathname, bodyBuf, urlObj = null) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": req.headers.origin || "https://battamizdill.com",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Device-Guard",
      });
      return res.end();
    }

    // Cross-site request protection on mutating endpoints
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !isSameOriginRequest(req)) {
      return jsonRes(res, 403, { ok: false, error: "Cross-origin request blocked." });
    }

    let body = {};
    if (bodyBuf?.length) {
      try {
        body = JSON.parse(bodyBuf.toString("utf8"));
      } catch {
        return jsonRes(res, 400, { ok: false, error: "Invalid JSON payload." });
      }
    }

    const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket?.remoteAddress || "local";

    const authHandled = await handleAuthAndUserRoutes({
      req,
      res,
      pathname,
      body,
      clientIp,
      store,
      authSecret,
      persistStore,
      checkRate,
      sendOtpDelivery,
      defaultSiteConfig: DEFAULT_SITE_CONFIG,
      helpers,
    });
    if (authHandled !== null) return authHandled;

    if (pathname.startsWith("/api/site/vault")) {
      return handleVaultRequest({
        req,
        res,
        pathname,
        body,
        store,
        persistStore,
        actor: helpers.getAuthedUser(req),
        resolveUserRole,
      });
    }

    if (pathname.startsWith("/api/site/job-outreach/")) {
      return await handleJobOutreachRequest({
        req,
        res,
        pathname,
        body,
        actor: helpers.getAuthedUser(req),
        resolveUserRole,
      });
    }

    if (pathname.startsWith("/api/insta/")) {
      return await handleInstaApi(req, res, pathname, body, urlObj);
    }

    return jsonRes(res, 404, { ok: false, error: "Site auth endpoint not found." });
  };
}
