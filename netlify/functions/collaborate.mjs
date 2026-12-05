import { getStore } from "@netlify/blobs";

const STORE_NAME = "battamizdill-proposals-v1";
const PROPOSALS_KEY = "all-proposals-list";
const MAX_BODY_BYTES = 16 * 1024;
const ALLOWED_TYPES = new Set(["suggestion", "job", "work", "portfolio", "contact", "general"]);

const ALLOWED_ORIGINS = new Set([
  "https://battamizdill.com",
  "https://www.battamizdill.com",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function resolveCorsOrigin(request) {
  const origin = request.headers.get("origin") || "";
  if (!origin) return "https://battamizdill.com";
  if (
    ALLOWED_ORIGINS.has(origin) ||
    /^https:\/\/[a-z0-9-]+\.(netlify\.app|pages\.dev)$/i.test(origin)
  ) {
    return origin;
  }
  return "https://battamizdill.com";
}

function cleanStr(val, maxLen = 500) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "‹" : "›"))
    .trim()
    .slice(0, maxLen);
}

const json = (body, status = 200, request = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "pragma": "no-cache",
      "expires": "0",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      ...(request ? { "access-control-allow-origin": resolveCorsOrigin(request), vary: "Origin" } : {}),
    },
  });

export default async (request, context) => {
  // CORS Preflight
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": resolveCorsOrigin(request),
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "Content-Type",
        "access-control-max-age": "86400",
        "vary": "Origin",
      },
    });
  }

  // GET: Retrieve ONLY public, PII-scrubbed community ideas (never leak emails/private inquiries!)
  if (request.method === "GET") {
    try {
      let store;
      if (context && context.blobs && typeof context.blobs.getStore === "function") {
        store = context.blobs.getStore(STORE_NAME);
      } else {
        store = getStore(STORE_NAME);
      }

      const entry = await store.getWithMetadata(PROPOSALS_KEY, { type: "json" });
      const proposals = Array.isArray(entry?.data) ? entry.data : [];
      const safePublic = proposals
        .filter((p) => p && p.isPublic === true)
        .slice(0, 20)
        .map((p) => ({
          id: cleanStr(p.id, 64),
          createdAt: p.createdAt,
          type: cleanStr(p.type, 32),
          title: cleanStr(p.title, 180),
          name: cleanStr(p.name || "Community Member", 80),
          summary: cleanStr(p.summary, 400),
          // Explicitly omit `contact`, `details`, IP, and private submissions!
        }));

      return json({ success: true, count: safePublic.length, proposals: safePublic }, 200, request);
    } catch {
      return json({ success: true, count: 0, proposals: [] }, 200, request);
    }
  }

  // POST: Validate, sanitize, and persist proposal
  if (request.method === "POST") {
    try {
      const contentType = (request.headers.get("content-type") || "").toLowerCase();
      if (!contentType.includes("application/json")) {
        return json({ error: "Expected application/json payload" }, 415, request);
      }

      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return json({ error: "Payload too large" }, 413, request);
      }

      const payload = JSON.parse(rawText);
      if (!payload || typeof payload !== "object") {
        return json({ error: "Invalid payload" }, 400, request);
      }

      // Silent honeypot trap
      if (payload._gotcha && String(payload._gotcha).trim().length > 0) {
        return json({ success: true, message: "Proposal received!" }, 200, request);
      }

      const type = cleanStr(payload.type || "general", 32).toLowerCase();
      if (!ALLOWED_TYPES.has(type)) {
        return json({ error: "Unsupported submission type" }, 400, request);
      }

      // Optional server-side Cloudflare Turnstile check if configured
      const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
      if (turnstileSecret) {
        const token = cleanStr(payload.turnstileToken, 2048);
        if (!token) {
          return json({ error: "Security verification required" }, 400, request);
        }
        const formData = new URLSearchParams({
          secret: turnstileSecret,
          response: token,
        });
        const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData.toString(),
        });
        const verifyData = await verifyRes.json();
        if (!verifyData?.success) {
          return json({ error: "Security check failed" }, 403, request);
        }
      }

      const title = cleanStr(payload.title || "New Submission", 180);
      const summary = cleanStr(payload.summary || "", 1200);
      if (!title && !summary) {
        return json({ error: "Missing submission content" }, 400, request);
      }

      const proposalItem = {
        id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        type,
        title,
        name: cleanStr(payload.name || "Anonymous", 100),
        contact: cleanStr(payload.contact || "None provided", 160),
        summary,
        isPublic: Boolean(payload.isPublic) && type === "suggestion",
      };

      try {
        let store;
        if (context && context.blobs && typeof context.blobs.getStore === "function") {
          store = context.blobs.getStore(STORE_NAME);
        } else {
          store = getStore(STORE_NAME);
        }

        const existing = await store.getWithMetadata(PROPOSALS_KEY, { type: "json" });
        const list = Array.isArray(existing?.data) ? existing.data : [];
        list.unshift(proposalItem);
        await store.setJSON(PROPOSALS_KEY, list.slice(0, 100));
      } catch {
        // Non-fatal storage fallback
      }

      return json(
        {
          success: true,
          message: "Proposal successfully received!",
          id: proposalItem.id,
        },
        200,
        request,
      );
    } catch {
      return json({ error: "Invalid JSON payload" }, 400, request);
    }
  }

  return json({ error: "Method not allowed" }, 405, request);
};
