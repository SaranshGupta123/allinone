// Frontend security utilities: OAuth CSRF state nonces, input sanitization,
// safe URL validation, and polite form submission cooldown.

const OAUTH_STATE_KEY = "battamiz_oauth_state_v1";
const RATE_LIMIT_PREFIX = "battamiz_rl_";

export function createOAuthState() {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const state = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    sessionStorage.setItem(OAUTH_STATE_KEY, state);
  } catch {
    // Ignore storage restrictions
  }
  return state;
}

export function verifyOAuthState(returnedState) {
  try {
    const expected = sessionStorage.getItem(OAUTH_STATE_KEY);
    if (!expected) return true; // No pending state stored (e.g. external direct redirect)
    sessionStorage.removeItem(OAUTH_STATE_KEY);
    return Boolean(returnedState && returnedState === expected);
  } catch {
    return true;
  }
}

export function sanitizeInput(value, maxLen = 2000) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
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
