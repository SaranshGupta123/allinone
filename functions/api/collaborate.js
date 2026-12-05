// Cloudflare Pages Function: /api/collaborate
// Hardened with strict Content-Type, body size limit, origin validation,
// honeypot check, input sanitization, and optional Cloudflare Turnstile verification.

const MAX_BODY_BYTES = 16 * 1024;
const ALLOWED_TYPES = new Set(["suggestion", "job", "work", "portfolio", "contact", "general"]);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}

function cleanStr(val, maxLen = 500) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "‹" : "›"))
    .trim()
    .slice(0, maxLen);
}

function isAllowedOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // Same-origin or server-side fetch
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    if (originUrl.host === reqUrl.host) return true;
    return (
      originUrl.hostname === "battamizdill.com" ||
      originUrl.hostname === "www.battamizdill.com" ||
      originUrl.hostname.endsWith(".pages.dev") ||
      originUrl.hostname === "localhost" ||
      originUrl.hostname === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: "Forbidden origin." }, 403);
  }

  const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return jsonResponse({ ok: false, error: "Expected application/json." }, 415);
  }

  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Payload too large." }, 413);
    }

    const body = JSON.parse(rawText);
    if (!body || typeof body !== "object") {
      return jsonResponse({ ok: false, error: "Invalid payload." }, 400);
    }

    // 1. Silent honeypot check against automated spam bots
    if (body._gotcha && String(body._gotcha).trim().length > 0) {
      return jsonResponse({ ok: true, accepted: true });
    }

    // 2. Optional Cloudflare Turnstile server-side verification
    if (env?.TURNSTILE_SECRET_KEY) {
      const token = cleanStr(body.turnstileToken, 2048);
      if (!token) {
        return jsonResponse(
          { ok: false, error: "Security verification required. Please complete Turnstile." },
          400,
        );
      }

      const ip = request.headers.get("CF-Connecting-IP") || "";
      const formData = new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      });

      const verifyRes = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData.toString(),
        },
      );
      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        return jsonResponse(
          { ok: false, error: "Turnstile security check failed. Please retry." },
          403,
        );
      }
    }

    const type = cleanStr(body.type || "general", 40).toLowerCase();
    if (!ALLOWED_TYPES.has(type)) {
      return jsonResponse({ ok: false, error: "Invalid submission type." }, 400);
    }

    const record = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      title: cleanStr(body.title, 180),
      name: cleanStr(body.name || "Visitor", 100),
      contact: cleanStr(body.contact, 160),
      summary: cleanStr(body.summary, 1200),
      isPublic: Boolean(body.isPublic) && type === "suggestion",
      country: request.cf?.country || "unknown",
      createdAt: new Date().toISOString(),
    };

    if (!record.title && !record.summary) {
      return jsonResponse({ ok: false, error: "Empty submission." }, 400);
    }

    // Optional Cloudflare KV persistence
    if (env?.VISITOR_KV) {
      try {
        const raw = await env.VISITOR_KV.get("collab_submissions");
        const list = raw ? JSON.parse(raw) : [];
        list.unshift(record);
        await env.VISITOR_KV.put("collab_submissions", JSON.stringify(list.slice(0, 100)));
      } catch {
        // Non-fatal
      }
    }

    return jsonResponse({ ok: true, id: record.id });
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400);
  }
}
