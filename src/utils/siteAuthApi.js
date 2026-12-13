export const SITE_TOKEN_KEY = "battamiz_site_auth_token_v1";

export function getSavedSiteToken() {
  try {
    return localStorage.getItem(SITE_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function saveSiteToken(token) {
  try {
    if (token) localStorage.setItem(SITE_TOKEN_KEY, token);
    else localStorage.removeItem(SITE_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function siteApi(endpoint, opts = {}) {
  const token = getSavedSiteToken();
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`/api/site/${endpoint}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
