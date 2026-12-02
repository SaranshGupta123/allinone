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
import { onRequest as handleGameApi } from "../functions/api/game/[action].js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "game-cloud-db.json");
const PORT = Number(process.env.GAME_API_PORT || 3002);
const HOST = process.env.GAME_API_HOST || "127.0.0.1";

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
