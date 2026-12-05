/**
 * OAuth & Real Authentication Utilities
 * Handles Google Identity Services (GIS) and Platform OAuth 2.0 flows
 * with strict origin allowlisting and JWT payload validation.
 */

const ALLOWED_OAUTH_HOSTS = new Set([
  "accounts.google.com",
  "discord.com",
  "api.instagram.com",
  "www.facebook.com",
]);

// Decode and sanity-check JWT payload from Google Identity Services
export function decodeGoogleJwt(token) {
  try {
    if (typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload || typeof payload !== "object") return null;

    // Reject expired tokens immediately
    if (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// OAuth Configuration with environment overrides
export const OAUTH_CONFIG = {
  google: {
    clientId:
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      "1029384756-testclientid.apps.googleusercontent.com",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    scope: "email profile openid",
  },
  youtube: {
    clientId:
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      "1029384756-testclientid.apps.googleusercontent.com",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    scope: "https://www.googleapis.com/auth/youtube.readonly email profile",
  },
  discord: {
    clientId:
      import.meta.env.VITE_DISCORD_CLIENT_ID ||
      "861115606253043712",
    authUrl: "https://discord.com/api/oauth2/authorize",
    scope: "identify guilds",
  },
  instagram: {
    clientId:
      import.meta.env.VITE_INSTAGRAM_CLIENT_ID ||
      "123456789012345",
    authUrl: "https://api.instagram.com/oauth/authorize",
    scope: "user_profile,user_media",
  },
  facebook: {
    clientId:
      import.meta.env.VITE_FACEBOOK_CLIENT_ID ||
      "123456789012345",
    authUrl: "https://www.facebook.com/v19.0/dialog/oauth",
    scope: "public_profile,email",
  },
};

export function isTrustedOAuthUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && ALLOWED_OAUTH_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Open a vetted popup window for OAuth 2.0 authentication (blocks arbitrary open-redirects).
 */
export function openOAuthPopup(url, title = "OAuth Login", width = 550, height = 650) {
  if (!isTrustedOAuthUrl(url)) {
    throw new Error("Blocked untrusted OAuth destination URL");
  }
  const left = window.screenX + (window.outerWidth - width) / 2;
  const top = window.screenY + (window.outerHeight - height) / 2;
  return window.open(
    url,
    title,
    `width=${width},height=${height},left=${left},top=${top},status=no,toolbar=no,menubar=no,location=yes,resizable=yes,noopener`,
  );
}
