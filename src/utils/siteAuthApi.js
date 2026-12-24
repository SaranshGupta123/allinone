// Clean HttpOnly-cookie API client + cross-tab session sync.
// Never stores raw session tokens in localStorage, sessionStorage, or URLs.

const LEGACY_TOKEN_KEY = "battamiz_site_auth_token_v1";
const AUTH_SYNC_CHANNEL = "bd_site_auth_sync_v1";

// Purge any legacy localStorage token so DevTools Inspect cannot leak session tokens
try {
  localStorage.removeItem(LEGACY_TOKEN_KEY);
} catch {
  // ignore
}

function getDeviceGuardHeader() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const plat = navigator.platform || "";
    const scr = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
    return `${plat}|${tz}|${scr}`.slice(0, 64);
  } catch {
    return "web";
  }
}

export function broadcastAuthSync(type) {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      bc.postMessage({ type, ts: Date.now() });
      bc.close();
    }
  } catch {
    // ignore
  }
}

export function subscribeAuthSync(onEvent) {
  try {
    if (typeof BroadcastChannel === "undefined") return () => {};
    const bc = new BroadcastChannel(AUTH_SYNC_CHANNEL);
    bc.onmessage = (ev) => {
      if (ev?.data?.type) onEvent(ev.data.type);
    };
    return () => bc.close();
  } catch {
    return () => {};
  }
}

export async function siteApi(endpoint, opts = {}) {
  const headers = {
    "X-Device-Guard": getDeviceGuardHeader(),
    ...(opts.headers || {}),
  };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`/api/site/${endpoint}`, {
    method: opts.method || "GET",
    credentials: "include",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
