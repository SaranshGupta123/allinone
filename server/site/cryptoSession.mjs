// ============================================================================
// CRYPTO, HTTPONLY COOKIE & DEVICE-BOUND SESSION UTILITIES
// Prevents token theft via DevTools Inspect / localStorage / URL / other systems
// ============================================================================

import crypto from "crypto";

export const SESSION_COOKIE_NAME = "bd_site_session";
export const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
export const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes
export const LOGIN_CHALLENGE_TTL_MS = 1000 * 60 * 5; // 5 minutes
export const VERIFY_TOKEN_TTL_MS = 1000 * 60 * 15; // 15 minutes

export function cleanStr(val, max = 300) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const actual = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function signToken(payloadObj, secret) {
  const body = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload?.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Computes a stable device/browser fingerprint hash from request headers so
 * stolen cookies cannot be replayed from a different OS, browser, or system.
 */
export function computeDeviceHash(req) {
  const ua = String(req.headers?.["user-agent"] || "unknown").trim().slice(0, 220);
  const lang = String(req.headers?.["accept-language"] || "").split(",")[0].trim().slice(0, 24);
  const clientGuard = String(req.headers?.["x-device-guard"] || "").trim().slice(0, 64);
  return crypto.createHash("sha256").update(`${ua}|${lang}|${clientGuard}`).digest("hex").slice(0, 24);
}

export function parseCookies(req) {
  const raw = String(req.headers?.cookie || "");
  const out = {};
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function isHttpsRequest(req) {
  const xfProto = String(req.headers?.["x-forwarded-proto"] || "").toLowerCase();
  const origin = String(req.headers?.origin || "").toLowerCase();
  return xfProto === "https" || origin.startsWith("https://") || Boolean(req.socket?.encrypted);
}

export function buildSessionCookie(req, token, maxAgeSec = Math.floor(TOKEN_TTL_MS / 1000)) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsRequest(req)) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookie(req) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
  ];
  if (isHttpsRequest(req)) parts.push("Secure");
  return parts.join("; ");
}

export function isSameOriginRequest(req) {
  const origin = String(req.headers?.origin || "").trim();
  const host = String(req.headers?.host || "").trim().toLowerCase();
  if (!origin || !host) return true;
  try {
    const u = new URL(origin);
    return u.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

export function jsonRes(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    Pragma: "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}
