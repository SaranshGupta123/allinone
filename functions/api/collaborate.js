// Cloudflare Pages Function: /api/collaborate
// Validates payloads, checks honeypot & optional Cloudflare Turnstile token,
// and logs/stores sanitized submissions securely on Cloudflare Edge.

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function cleanStr(val, maxLen = 500) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();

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

    const record = {
      id: `sub_${Date.now()}`,
      type: cleanStr(body.type || "general", 40),
      title: cleanStr(body.title, 180),
      name: cleanStr(body.name || "Visitor", 100),
      contact: cleanStr(body.contact, 160),
      summary: cleanStr(body.summary, 1200),
      isPublic: Boolean(body.isPublic),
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
