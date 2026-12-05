// Frontend security utilities: fail-closed OAuth CSRF state nonces with TTL,
// constant-time comparison, strict input/email sanitization, safe URL validation,
// and submission cooldowns.

const OAUTH_STATE_KEY = "battamiz_oauth_state_v1";
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_PREFIX = "battamiz_rl_";

function timingSafeEqualStr(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function createOAuthState() {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    throw new Error("Secure random generator unavailable for OAuth state");
  }
  const state = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    sessionStorage.setItem(
      OAUTH_STATE_KEY,
      JSON.stringify({ state, exp: Date.now() + OAUTH_STATE_TTL_MS }),
    );
  } catch {
    // Ignore storage restrictions
  }
  return state;
}

export function verifyOAuthState(returnedState) {
  if (typeof returnedState !== "string" || returnedState.length < 16) {
    return false;
  }
  try {
    const raw = sessionStorage.getItem(OAUTH_STATE_KEY);
    // Fail-closed: NEVER accept an OAuth callback without a matching pending CSRF state
    if (!raw) return false;
    sessionStorage.removeItem(OAUTH_STATE_KEY);

    let expected = "";
    let exp = 0;
    try {
      const parsed = JSON.parse(raw);
      expected = typeof parsed?.state === "string" ? parsed.state : "";
      exp = Number(parsed?.exp || 0);
    } catch {
      // Legacy plain string format fallback
      expected = raw;
      exp = Date.now() + 1000;
    }

    if (!expected || (exp && Date.now() > exp)) {
      return false;
    }
    return timingSafeEqualStr(returnedState, expected);
  } catch {
    return false;
  }
}

export function sanitizeInput(value, maxLen = 2000) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "‹" : "›"))
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isSafeHttpUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Validates any href used in <a> tags to block javascript:, data:, vbscript: XSS vectors.
 * Allows safe hash routes (#...), relative asset paths (/... or ./...), mailto:, and http(s):.
 */
export function getSafeHref(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("#")) return trimmed;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("./") || trimmed.startsWith("assets/")) return trimmed;
  if (trimmed.startsWith("mailto:")) {
    return /^mailto:[^\s<>"]+$/i.test(trimmed) ? trimmed : null;
  }
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

export function checkSubmissionCooldown(formKey, cooldownMs = 20000) {
  try {
    const key = `${RATE_LIMIT_PREFIX}${formKey}`;
    const last = Number(sessionStorage.getItem(key) || 0);
    const remaining = cooldownMs - (Date.now() - last);
    if (remaining > 0) {
      return { allowed: false, waitSec: Math.ceil(remaining / 1000) };
    }
    return { allowed: true, waitSec: 0 };
  } catch {
    return { allowed: true, waitSec: 0 };
  }
}

export function markSubmissionTimestamp(formKey) {
  try {
    sessionStorage.setItem(`${RATE_LIMIT_PREFIX}${formKey}`, String(Date.now()));
  } catch {
    // Ignore
  }
}
