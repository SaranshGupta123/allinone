// ============================================================================
// BATTAMIZDILL VPS CLOUD GAME BACKEND SERVER (Zero Dependencies, Node 18+)
// Run on Ubuntu VPS (/var/www/allinone):
//   pm2 start server/game-api-server.mjs --name battamiz-game-api
//   pm2 save
// Persists all Cloud Accounts, 6-Digit OTPs, Cross-Game Progression (Level,
// XP, Rank, Battle Pass 1-30, Achievements), All 4 Game Saves & Global
// Leaderboard to /var/www/allinone/data/game-cloud-db.json!
// ============================================================================

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import { onRequest as handleGameApi } from "../functions/api/game/[action].js";
import { handleWallpapersSearch } from "../functions/api/wallpapers.js";
import { createSiteAuthHandler } from "./siteAuth.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

// Load .env cleanly without overwriting existing process.env
function loadEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]] && val) process.env[m[1]] = val;
    }
  } catch { }
}
loadEnvFile(path.join(ROOT_DIR, ".env"));

async function sendOtpDelivery({ channel = "email", to, code, purpose = "signup" }) {
  const isReset = purpose === "reset";
  const subject = isReset
    ? "BattamizDill — Password Reset Code (Valid 10 min)"
    : "BattamizDill — Your 6-Digit Verification Code";
  const textBody = isReset
    ? `Your BattamizDill password reset code is: ${code}\n\nThis code expires in 10 minutes. If you did not request a password reset, ignore this email.`
    : `Your BattamizDill verification OTP is: ${code}\n\nThis code expires in 10 minutes. Never share this code with anyone.`;
  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#080b18;color:#f1f5f9;border-radius:14px;border:1px solid #1e293b;">
      <h2 style="margin:0 0 8px;color:#ff4d8d;">BattamizDill Security</h2>
      <p style="margin:0 0 18px;color:#cbd5e1;">${isReset ? "Use this one-time code to reset your password:" : "Use this one-time code to verify your account:"}</p>
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px;border-radius:10px;background:#111827;color:#ffffff;border:1px solid #dc143c;">${code}</div>
      <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">Expires in 10 minutes · Never share this code with anyone.</p>
    </div>`;

  // Phone SMS via Twilio (signup only — password reset is strictly email-only)
  if (channel === "sms" && !isReset) {
    const sid = process.env.TWILIO_ACCOUNT_SID || "";
    const tok = process.env.TWILIO_AUTH_TOKEN || "";
    const from = process.env.TWILIO_FROM || "";
    if (!sid || !tok || !from) {
      return { ok: false, configured: false, error: "SMS delivery is not configured yet. Please verify with your Email address instead." };
    }
    const auth = Buffer.from(`${sid}:${tok}`).toString("base64");
    const params = new URLSearchParams({ To: to, From: from, Body: textBody });
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return { ok: false, configured: true, error: "Failed to send SMS OTP. Please verify via Email." };
    return { ok: true, via: "sms" };
  }

  // Email via Resend API
  if (process.env.RESEND_API_KEY) {
    const from = process.env.MAIL_FROM || "BattamizDill <onboarding@resend.dev>";
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text: textBody, html: htmlBody }),
      signal: AbortSignal.timeout(10000),
    });
    if (r.ok) return { ok: true, via: "resend" };
  }

  // Email via SMTP (Gmail App Password or custom SMTP)
  const smtpUser = process.env.SMTP_USER || "";
  const smtpPass = process.env.SMTP_PASS || "";
  const smtpHost = process.env.SMTP_HOST || (smtpUser.endsWith("@gmail.com") ? "smtp.gmail.com" : "");
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from: process.env.MAIL_FROM || `"BattamizDill" <${smtpUser}>`,
      to,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return { ok: true, via: "smtp" };
  }

  return {
    ok: false,
    configured: false,
    error: "Email delivery is not configured on the server yet (add SMTP_USER & SMTP_PASS or RESEND_API_KEY in .env).",
  };
}
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "game-cloud-db.json");
const PORT = Number(process.env.GAME_API_PORT || 3002);
const HOST = process.env.GAME_API_HOST || "127.0.0.1";
const handleSiteApi = createSiteAuthHandler({ rootDir: ROOT_DIR, sendOtpDelivery });

// ============================================================================
// ATOMIC FILE-BACKED KV STORE (Persistent across PM2 restarts & VPS reboots)
// ============================================================================
fs.mkdirSync(DATA_DIR, { recursive: true });

let db = {};
try {
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) || {};
  }
} catch (err) {
  console.error("[game-api] Failed to read DB file, starting fresh:", err.message);
  db = {};
}

let flushTimer = null;
function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      const tmp = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
      fs.renameSync(tmp, DB_FILE);
    } catch (err) {
      console.error("[game-api] Failed to persist DB:", err.message);
    }
  }, 150);
}

const fileKv = {
  async get(key) {
    const entry = db[key];
    if (!entry) return null;
    if (entry.exp && Date.now() > entry.exp) {
      delete db[key];
      scheduleFlush();
      return null;
    }
    return entry.val;
  },
  async put(key, val, opts) {
    const exp = opts?.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : null;
    db[key] = { val: String(val), exp };
    scheduleFlush();
  },
  async delete(key) {
    if (key in db) {
      delete db[key];
      scheduleFlush();
    }
  },
};

function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > maxBytes) {
        req.destroy();
        return reject(new Error("Payload too large"));
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const pathname = urlObj.pathname.replace(/\/+$/, "");

    // /api/health shortcut
    if (pathname === "/api/health") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      });
      return res.end(JSON.stringify({ ok: true, host: "vps-node", storage: "vps-json-kv", port: PORT }));
    }

    // /api/wallpapers (mode-aware anime character / anime / wallpapers / all aggregator)
    if (pathname === "/api/wallpapers" && req.method === "GET") {
      const q = urlObj.searchParams.get("q") || "hinata hyuga";
      const tag = urlObj.searchParams.get("tag") || "";
      const page = urlObj.searchParams.get("page") || "1";
      const mode = urlObj.searchParams.get("mode") || "character";
      const payload = await handleWallpapersSearch(q, tag, page, mode);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      });
      return res.end(JSON.stringify(payload));
    }

    // /api/site/* & /api/insta/* — Website Auth, RBAC, Watch Vault & Instagram Hub
    if (pathname.startsWith("/api/site/") || pathname.startsWith("/api/insta/")) {
      const hasBody = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
      const maxBytes = pathname === "/api/site/job-outreach/job-pack" ? 8 * 1024 * 1024 : 1024 * 1024;
      const bodyBuf = hasBody ? await readBody(req, maxBytes) : undefined;
      return await handleSiteApi(req, res, pathname, bodyBuf, urlObj);
    }

    // /api/game/:action
    const match = pathname.match(/^\/api\/game\/([a-z0-9-]+)$/i);
    if (!match) {
      res.writeHead(404, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: false, error: "Not found" }));
    }

    const action = match[1];
    const hasBody = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
    const bodyBuf = hasBody ? await readBody(req) : undefined;

    const webHeaders = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) webHeaders.set(k, v.join(", "));
      else if (v !== undefined) webHeaders.set(k, String(v));
    }

    const webReq = new Request(urlObj.toString(), {
      method: req.method,
      headers: webHeaders,
      body: hasBody && bodyBuf?.length ? bodyBuf : undefined,
    });

    const webRes = await handleGameApi({
      request: webReq,
      env: {
        GAME_KV: fileKv,
        GAME_AUTH_SECRET: process.env.GAME_AUTH_SECRET || undefined,
        sendOtpDelivery,
      },
      params: { action },
    });

    const outHeaders = {};
    webRes.headers.forEach((v, k) => {
      outHeaders[k] = v;
    });
    const outBuf = Buffer.from(await webRes.arrayBuffer());
    res.writeHead(webRes.status, outHeaders);
    res.end(outBuf);
  } catch (err) {
    res.writeHead(500, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(JSON.stringify({ ok: false, error: err.message || "Internal server error" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`☁️  BattamizDill VPS Cloud Game API running on http://${HOST}:${PORT}`);
  console.log(`💾 Persistent DB: ${DB_FILE}`);
});
