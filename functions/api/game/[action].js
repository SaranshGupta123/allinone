// ============================================================================
// BATTAMIZDILL CLOUD GAME BACKEND — Cloudflare Pages Function: /api/game/:action
// Handles Online Accounts, 6-Digit OTP, Password Reset, Cross-Game Progression
// (Account Level, XP, Rank Tiers, Battle Pass 1-30, Achievements), Cloud Saves
// for all 4 games, and Global Cloud Leaderboard.
// Works seamlessly for BOTH https://battamizdill.com AND downloaded Windows games!
// ============================================================================

const OTP_TTL_MS = 180_000;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const DEFAULT_SECRET = "battamizdill_cloud_game_hmac_v1_2026_secret";

const RANK_TIERS = [
  { name: "IRON", minRp: 0, color: "#9ca3af", icon: "🪨" },
  { name: "BRONZE", minRp: 300, color: "#cd7f32", icon: "🥉" },
  { name: "SILVER", minRp: 700, color: "#cbd5e1", icon: "🥈" },
  { name: "GOLD", minRp: 1200, color: "#facc15", icon: "🥇" },
  { name: "PLATINUM", minRp: 1900, color: "#38bdf8", icon: "💎" },
  { name: "DIAMOND", minRp: 2800, color: "#a855f7", icon: "💠" },
  { name: "IMMORTAL", minRp: 4000, color: "#ff1e4b", icon: "🔥" },
  { name: "RADIANT", minRp: 5500, color: "#fef08a", icon: "👑" },
];

const BATTLE_PASS_REWARDS = [
  { tier: 1, label: "Recruit Badge", reward: "+150 Credits" },
  { tier: 3, label: "Cloud Operative Title", reward: "Title: Cloud Operative" },
  { tier: 5, label: "Primogem Cache", reward: "+320 Primogems" },
  { tier: 8, label: "Cyber Neon Pulse", reward: "Skin: Cyber Neon" },
  { tier: 10, label: "Tactical Veteran", reward: "+500 Credits & +150 RP" },
  { tier: 15, label: "Archon Blessing", reward: "+480 Primogems" },
  { tier: 20, label: "Elderflame Vanguard", reward: "Skin: Elderflame Pyro" },
  { tier: 25, label: "Radiant Vanguard", reward: "Title: Radiant Vanguard" },
  { tier: 30, label: "Celestial Overlord", reward: "5★ Mythic Crown +1000 CR" },
];

// In-memory fallback store for local dev when KV is not bound
const MEM_STORE = new Map();

function getStore(env) {
  const kv = env?.GAME_KV || env?.VISITOR_KV || null;
  if (kv) {
    return {
      source: env?.GAME_KV ? "cloudflare-game-kv" : "cloudflare-visitor-kv",
      async get(key) {
        const raw = await kv.get(key);
        return raw ? JSON.parse(raw) : null;
      },
      async put(key, val, opts) {
        await kv.put(key, JSON.stringify(val), opts);
      },
      async del(key) {
        await kv.delete(key);
      },
    };
  }
  return {
    source: "memory-dev",
    async get(key) {
      const entry = MEM_STORE.get(key);
      if (!entry) return null;
      if (entry.exp && Date.now() > entry.exp) {
        MEM_STORE.delete(key);
        return null;
      }
      return entry.val;
    },
    async put(key, val, opts) {
      const exp = opts?.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : null;
      MEM_STORE.set(key, { val, exp });
    },
    async del(key) {
      MEM_STORE.delete(key);
    },
  };
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(),
    },
  });
}

function cleanStr(val, maxLen = 120) {
  return String(val ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function getRankForRp(rp = 0) {
  let cur = RANK_TIERS[0];
  for (const t of RANK_TIERS) {
    if (rp >= t.minRp) cur = t;
  }
  return cur;
}

function xpForNextLevel(level = 1) {
  return 250 + Math.max(0, level - 1) * 140;
}

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes = 12) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function generateOtp() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64) {
  const norm = b64.replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm.length % 4 ? "=".repeat(4 - (norm.length % 4)) : "";
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function signToken(payloadObj, secret) {
  const body = toBase64Url(JSON.stringify(payloadObj));
  const sig = await sha256Hex(`${body}.${secret}`);
  return `${body}.${sig}`;
}

async function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = await sha256Hex(`${body}.${secret}`);
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(fromBase64Url(body));
    if (!payload.uid || (payload.exp && Date.now() > payload.exp)) return null;
    return payload;
  } catch {
    return null;
  }
}

function createDefaultCloudProfile(uid, username, email, passwordHash, salt) {
  const now = new Date().toISOString();
  return {
    id: uid,
    username,
    email,
    passwordHash,
    salt,
    verified: true,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
    title: "Cloud Operative",
    avatarEmoji: "⚡",
    // Unified Cross-Game Progression
    progression: {
      level: 1,
      xp: 0,
      xpToNext: xpForNextLevel(1),
      totalXp: 0,
      rankPoints: 120,
      rank: getRankForRp(120),
      battlePassTier: 1,
      battlePassXp: 0,
      credits: 600,
      primogems: 480,
      diamonds: 0,
      streakDays: 1,
      totalMatches: 0,
      totalKills: 0,
      totalWins: 0,
      achievements: ["cloud_linked"],
      unlockedRewards: ["Recruit Badge"],
    },
    // Individual Cloud Saves for all 4 standalone games
    games: {
      "shadow-protocol": {
        level: 1,
        xp: 0,
        rankPoints: 120,
        credits: 600,
        primogems: 480,
        wishPity: 0,
        equippedSkin: "tactical",
        unlockedSkins: ["tactical"],
        unlockedTitles: ["Cloud Operative"],
        selectedElement: "pyro",
        selectedAgent: "jett",
        crosshair: { color: "#00f0ff", size: 1, dot: true },
        claimedMissions: [],
        stats: {
          kills: 0, deaths: 0, headshots: 0, shotsFired: 0, shotsHit: 0,
          wins: 0, matches: 0, bestWave: 0, blocksMined: 0, blocksPlaced: 0,
          reactionsTriggered: 0, spikesPlanted: 0,
        },
        modeBest: { survival: 0, valorant: 0, genshin: 0, tdm: 0, ffa: 0, minecraft: 0 },
        history: [],
      },
      "valorant-protocol": {
        wins: 0,
        losses: 0,
        roundsWon: 0,
        kills: 0,
        headshots: 0,
        spikesPlanted: 0,
        bestScore: 0,
        favoriteAgent: "jett",
        favoriteMap: "ascent",
      },
      "aetheria-impact": {
        seedStr: "AETHER-777",
        primos: 480,
        atkMult: 1.0,
        wishes: 0,
        act: 1,
        actProgress: 0,
        talkedLyra: false,
        shrinesActivated: [],
        bossesDefeated: 0,
      },
      "voxelcraft-3d": {
        seedStr: "REALM-404",
        chapter: 1,
        mined: 0,
        placed: 0,
        oreMined: 0,
        tntBlasts: 0,
        mobKills: 0,
        diamonds: 0,
        discoveredBiome: false,
        edits: {},
      },
    },
  };
}

function sanitizeUserForClient(u) {
  if (!u) return null;
  const copy = structuredClone(u);
  delete copy.passwordHash;
  delete copy.salt;
  // Ensure rank metadata is always fresh
  copy.progression.rank = getRankForRp(copy.progression.rankPoints || 0);
  copy.progression.xpToNext = xpForNextLevel(copy.progression.level || 1);
  return copy;
}

function applyProgressionDelta(user, delta = {}) {
  const p = user.progression;
  const xpGain = Math.max(0, Math.min(5000, Math.round(Number(delta.xpGain || 0))));
  const rpDelta = Math.max(-150, Math.min(500, Math.round(Number(delta.rpDelta || 0))));
  const creditsDelta = Math.max(-5000, Math.min(5000, Math.round(Number(delta.creditsDelta || 0))));
  const primosDelta = Math.max(-5000, Math.min(5000, Math.round(Number(delta.primosDelta || 0))));
  const diamondsDelta = Math.max(0, Math.min(500, Math.round(Number(delta.diamondsDelta || 0))));
  const killsAdd = Math.max(0, Math.min(500, Math.round(Number(delta.killsAdd || 0))));
  const winsAdd = Math.max(0, Math.min(20, Math.round(Number(delta.winsAdd || 0))));
  const matchesAdd = Math.max(0, Math.min(20, Math.round(Number(delta.matchesAdd || 0))));

  let leveledUp = false;
  let newBattlePassTier = false;
  const unlockedNow = [];

  p.totalXp = (p.totalXp || 0) + xpGain;
  p.xp = (p.xp || 0) + xpGain;
  while (p.xp >= xpForNextLevel(p.level)) {
    p.xp -= xpForNextLevel(p.level);
    p.level = Math.min(100, (p.level || 1) + 1);
    p.credits += 120;
    p.primogems += 80;
    leveledUp = true;
  }
  p.xpToNext = xpForNextLevel(p.level);

  // Battle Pass Progression (300 XP per tier, max Tier 30)
  p.battlePassXp = (p.battlePassXp || 0) + xpGain;
  while (p.battlePassXp >= 300 && p.battlePassTier < 30) {
    p.battlePassXp -= 300;
    p.battlePassTier += 1;
    newBattlePassTier = true;
    const reward = BATTLE_PASS_REWARDS.find((r) => r.tier === p.battlePassTier);
    if (reward && !p.unlockedRewards.includes(reward.label)) {
      p.unlockedRewards.push(reward.label);
      unlockedNow.push(reward.label);
      if (reward.tier === 5) p.primogems += 320;
      if (reward.tier === 10) { p.credits += 500; p.rankPoints += 150; }
      if (reward.tier === 15) p.primogems += 480;
      if (reward.tier === 30) p.credits += 1000;
    }
  }

  p.rankPoints = Math.max(0, (p.rankPoints || 0) + rpDelta);
  p.rank = getRankForRp(p.rankPoints);
  p.credits = Math.max(0, (p.credits || 0) + creditsDelta);
  p.primogems = Math.max(0, (p.primogems || 0) + primosDelta);
  p.diamonds = Math.max(0, (p.diamonds || 0) + diamondsDelta);
  p.totalKills = (p.totalKills || 0) + killsAdd;
  p.totalWins = (p.totalWins || 0) + winsAdd;
  p.totalMatches = (p.totalMatches || 0) + matchesAdd;

  // Cross-game Achievements
  const addAch = (id) => {
    if (!p.achievements.includes(id)) {
      p.achievements.push(id);
      unlockedNow.push(`Achievement: ${id}`);
    }
  };
  if (p.totalKills >= 1) addAch("first_blood");
  if (p.totalKills >= 25) addAch("sharpshooter_25");
  if (p.totalWins >= 1) addAch("first_victory");
  if (p.level >= 5) addAch("veteran_lvl_5");
  if (p.battlePassTier >= 5) addAch("pass_tier_5");
  if ((user.games["aetheria-impact"]?.act || 1) >= 5) addAch("archon_story_clear");
  if ((user.games["voxelcraft-3d"]?.chapter || 1) >= 6) addAch("voxel_warden_slayer");
  if ((user.games["valorant-protocol"]?.wins || 0) >= 1) addAch("valorant_champion");

  return { leveledUp, newBattlePassTier, unlockedNow, xpGain, rpDelta };
}

async function updateGlobalLeaderboard(store, user) {
  const list = (await store.get("game_leaderboard_v1")) || [];
  const entry = {
    id: user.id,
    username: user.username,
    level: user.progression.level,
    rankPoints: user.progression.rankPoints,
    rankName: user.progression.rank.name,
    rankIcon: user.progression.rank.icon,
    battlePassTier: user.progression.battlePassTier,
    totalKills: user.progression.totalKills,
    totalWins: user.progression.totalWins,
    aetheriaAct: user.games["aetheria-impact"]?.act || 1,
    voxelChapter: user.games["voxelcraft-3d"]?.chapter || 1,
    updatedAt: user.updatedAt,
  };
  const idx = list.findIndex((x) => x.id === user.id);
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  list.sort((a, b) => (b.rankPoints - a.rankPoints) || (b.level - a.level) || (b.totalKills - a.totalKills));
  await store.put("game_leaderboard_v1", list.slice(0, 60));
}

async function getAuthedUser(request, store, secret) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const payload = await verifyToken(token, secret);
  if (!payload) return null;
  const user = await store.get(`game_user:${payload.uid}`);
  return user || null;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const action = cleanStr(params?.action || "", 40).toLowerCase();

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const store = getStore(env);
  const secret = env?.GAME_AUTH_SECRET || DEFAULT_SECRET;

  // 1. HEALTH CHECK (Used by downloaded Windows games to verify online internet + backend!)
  if (action === "health" && request.method === "GET") {
    return jsonResponse({
      ok: true,
      service: "battamizdill-cloud-games",
      storage: store.source,
      timestamp: new Date().toISOString(),
    });
  }

  // 2. GLOBAL LEADERBOARD (Public read)
  if (action === "leaderboard" && request.method === "GET") {
    const list = (await store.get("game_leaderboard_v1")) || [];
    return jsonResponse({ ok: true, leaderboard: list, battlePassRewards: BATTLE_PASS_REWARDS });
  }

  // 3. REQUEST 6-DIGIT OTP (signup via Email/Phone · reset strictly via Email ONLY — NEVER returned on web!)
  if (action === "otp" && request.method === "POST") {
    try {
      const body = await request.json();
      const purpose = cleanStr(body.purpose || "signup", 20).toLowerCase();
      const rawTarget = cleanStr(body.target || "", 120);
      const target = rawTarget.toLowerCase();
      if (!target) return jsonResponse({ ok: false, error: "Enter your email address first." }, 400);

      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target);
      const isPhone = /^\+[1-9]\d{7,14}$/.test(rawTarget.replace(/[\s()-]/g, ""));

      let deliveryChannel = "email";
      let deliveryTo = target;
      let otpStoreKey = `game_otp:${purpose}:${target}`;

      if (purpose === "reset") {
        // Password reset is strictly EMAIL-ONLY (never returns whether an account exists, never exposes OTP!)
        const uid = (await store.get(`game_idx_email:${target}`)) || (await store.get(`game_idx_user:${target}`));
        if (!uid) {
          return jsonResponse({
            ok: true,
            purpose,
            message: "If an account exists for that email, a 6-digit reset code has been sent to its registered email.",
          });
        }
        const user = await store.get(`game_user:${uid}`);
        if (!user?.email) {
          return jsonResponse({
            ok: true,
            purpose,
            message: "If an account exists for that email, a 6-digit reset code has been sent to its registered email.",
          });
        }
        deliveryChannel = "email";
        deliveryTo = user.email.toLowerCase();
        otpStoreKey = `game_otp:reset:${deliveryTo}`;
      } else {
        if (!isEmail && !isPhone) {
          return jsonResponse({ ok: false, error: "Enter a valid email address (or phone like +919876543210)." }, 400);
        }
        deliveryChannel = isPhone ? "sms" : "email";
        deliveryTo = isPhone ? rawTarget.replace(/[\s()-]/g, "") : target;
        // Check if already registered BEFORE sending signup OTP
        const existingTarget = isPhone
          ? await store.get(`game_idx_phone:${deliveryTo}`)
          : await store.get(`game_idx_email:${deliveryTo}`);
        if (existingTarget) {
          return jsonResponse({ ok: false, error: "That email or phone number is already registered. Please log in." }, 409);
        }
        otpStoreKey = `game_otp:signup:${deliveryTo}`;
      }

      // 45-second anti-spam cooldown per target
      const existingOtp = await store.get(otpStoreKey);
      if (existingOtp?.sentAt && Date.now() - existingOtp.sentAt < 45 * 1000) {
        return jsonResponse({ ok: false, error: "Please wait 45 seconds before requesting another OTP." }, 429);
      }

      const code = generateOtp();
      const salt = randomHex(8);
      const codeHash = await sha256Hex(`${salt}:${code}`);
      const expiresAt = Date.now() + 10 * 60 * 1000;

      if (typeof env?.sendOtpDelivery !== "function") {
        return jsonResponse({ ok: false, error: "Secure OTP delivery is not configured on this server." }, 503);
      }

      const sent = await env.sendOtpDelivery({ channel: deliveryChannel, to: deliveryTo, code, purpose });
      if (!sent?.ok) {
        return jsonResponse({ ok: false, error: sent?.error || "Could not send OTP right now." }, sent?.configured === false ? 503 : 502);
      }

      await store.put(otpStoreKey, { salt, codeHash, expiresAt, attempts: 0, sentAt: Date.now() }, { expirationTtl: 600 });
      return jsonResponse({
        ok: true,
        purpose,
        channel: deliveryChannel,
        message:
          purpose === "reset"
            ? "If an account exists, a 6-digit reset code was sent to its registered email."
            : deliveryChannel === "sms"
              ? "6-digit verification OTP sent to your phone via SMS."
              : "6-digit verification OTP sent to your email inbox.",
      });
    } catch {
      return jsonResponse({ ok: false, error: "Invalid OTP request." }, 400);
    }
  }

  // 3B. VERIFY SIGNUP OTP FIRST -> ISSUES SINGLE-USE 15-MIN VERIFICATION TOKEN
  if (action === "verify-otp" && request.method === "POST") {
    try {
      const body = await request.json();
      const rawTarget = cleanStr(body.target || "", 120);
      const otpCode = cleanStr(body.otpCode || "", 10);
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTarget.toLowerCase());
      const cleanedPhone = rawTarget.replace(/[\s()-]/g, "");
      const isPhone = /^\+[1-9]\d{7,14}$/.test(cleanedPhone);

      if (!isEmail && !isPhone) {
        return jsonResponse({ ok: false, error: "Enter a valid email address or mobile number (+91...)." }, 400);
      }
      if (!/^\d{6}$/.test(otpCode)) {
        return jsonResponse({ ok: false, error: "Enter the 6-digit OTP sent to your email or phone." }, 400);
      }

      const channel = isPhone ? "sms" : "email";
      const deliveryTo = isPhone ? cleanedPhone : rawTarget.toLowerCase();
      const otpKey = `game_otp:signup:${deliveryTo}`;
      const otpEntry = await store.get(otpKey);

      if (!otpEntry) return jsonResponse({ ok: false, error: "No active OTP found. Click 'Send OTP' first." }, 400);
      if (Date.now() > otpEntry.expiresAt) {
        await store.del(otpKey);
        return jsonResponse({ ok: false, error: "OTP expired. Please request a new code." }, 400);
      }
      if ((otpEntry.attempts || 0) >= 5) {
        await store.del(otpKey);
        return jsonResponse({ ok: false, error: "Too many wrong attempts. Request a new OTP." }, 429);
      }

      const candidateHash = await sha256Hex(`${otpEntry.salt}:${otpCode}`);
      if (candidateHash !== otpEntry.codeHash) {
        otpEntry.attempts = (otpEntry.attempts || 0) + 1;
        await store.put(otpKey, otpEntry, { expirationTtl: 600 });
        return jsonResponse({ ok: false, error: "Invalid 6-digit OTP code. Please check and try again." }, 400);
      }

      // OTP verified! Delete OTP and issue a single-use 15-minute verification token
      await store.del(otpKey);
      const verifyToken = `vtok_${randomHex(20)}`;
      await store.put(
        `game_verified:${verifyToken}`,
        { target: deliveryTo, channel, verifiedAt: Date.now(), expiresAt: Date.now() + 15 * 60 * 1000 },
        { expirationTtl: 900 },
      );

      return jsonResponse({
        ok: true,
        verifyToken,
        channel,
        target: deliveryTo,
        message: `${channel === "sms" ? "Mobile number" : "Email"} verified! Now choose your username and password to finish creating your account.`,
      });
    } catch {
      return jsonResponse({ ok: false, error: "OTP verification failed." }, 400);
    }
  }

  // 4. REGISTER NEW CLOUD ACCOUNT (STRICTLY REQUIRES VERIFIED EMAIL OR PHONE FIRST!)
  if (action === "register" && request.method === "POST") {
    try {
      const body = await request.json();
      const username = cleanStr(body.username, 20);
      const rawTarget = cleanStr(body.target || body.email || "", 120);
      const password = String(body.password || "");
      const verifyToken = cleanStr(body.verifyToken || "", 120);
      const otpCode = cleanStr(body.otpCode || "", 10);

      if (username.length < 3) return jsonResponse({ ok: false, error: "Username must be 3–20 characters." }, 400);
      if (password.length < 6) return jsonResponse({ ok: false, error: "Password must be at least 6 characters." }, 400);

      let verifiedTarget = "";
      let verifiedChannel = "email";

      if (verifyToken) {
        const vRec = await store.get(`game_verified:${verifyToken}`);
        if (!vRec || Date.now() > vRec.expiresAt) {
          return jsonResponse({ ok: false, error: "Verification expired. Please verify your email or phone via OTP again." }, 403);
        }
        verifiedTarget = vRec.target;
        verifiedChannel = vRec.channel || "email";
        await store.del(`game_verified:${verifyToken}`);
      } else {
        // Fallback direct OTP verification in same request (still strictly verified against hashed OTP)
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTarget.toLowerCase());
        const cleanedPhone = rawTarget.replace(/[\s()-]/g, "");
        const isPhone = /^\+[1-9]\d{7,14}$/.test(cleanedPhone);
        if (!isEmail && !isPhone) {
          return jsonResponse({ ok: false, error: "Verify your email or mobile number via OTP first." }, 403);
        }
        verifiedChannel = isPhone ? "sms" : "email";
        verifiedTarget = isPhone ? cleanedPhone : rawTarget.toLowerCase();
        const otpKey = `game_otp:signup:${verifiedTarget}`;
        const otpEntry = await store.get(otpKey);
        if (!otpEntry) return jsonResponse({ ok: false, error: "Verify your email or phone number with OTP first." }, 403);
        if (Date.now() > otpEntry.expiresAt) {
          await store.del(otpKey);
          return jsonResponse({ ok: false, error: "OTP expired. Request a new code." }, 400);
        }
        if ((otpEntry.attempts || 0) >= 5) {
          await store.del(otpKey);
          return jsonResponse({ ok: false, error: "Too many wrong attempts. Request a new OTP." }, 429);
        }
        const candidateHash = await sha256Hex(`${otpEntry.salt}:${otpCode}`);
        if (candidateHash !== otpEntry.codeHash) {
          otpEntry.attempts = (otpEntry.attempts || 0) + 1;
          await store.put(otpKey, otpEntry, { expirationTtl: 600 });
          return jsonResponse({ ok: false, error: "Invalid 6-digit OTP code." }, 400);
        }
        await store.del(otpKey);
      }

      const idxKey = verifiedChannel === "sms" ? `game_idx_phone:${verifiedTarget}` : `game_idx_email:${verifiedTarget}`;
      const existingTarget = await store.get(idxKey);
      if (existingTarget) return jsonResponse({ ok: false, error: "That email or phone number is already registered. Please log in." }, 409);
      const existingUser = await store.get(`game_idx_user:${username.toLowerCase()}`);
      if (existingUser) return jsonResponse({ ok: false, error: "Username is already taken." }, 409);

      const uid = `usr_${Date.now().toString(36)}_${randomHex(4)}`;
      const salt = randomHex(10);
      const passwordHash = await sha256Hex(`${salt}:${password}`);
      const profile = createDefaultCloudProfile(
        uid,
        username,
        verifiedChannel === "email" ? verifiedTarget : "",
        passwordHash,
        salt,
      );
      if (verifiedChannel === "sms") profile.phone = verifiedTarget;
      profile.verified = true;
      profile.verifiedVia = verifiedChannel;

      await store.put(`game_user:${uid}`, profile);
      await store.put(idxKey, uid);
      await store.put(`game_idx_user:${username.toLowerCase()}`, uid);
      await updateGlobalLeaderboard(store, profile);

      const token = await signToken({ uid, username, exp: Date.now() + TOKEN_TTL_MS }, secret);
      return jsonResponse({ ok: true, token, user: sanitizeUserForClient(profile) }, 201);
    } catch {
      return jsonResponse({ ok: false, error: "Registration failed." }, 500);
    }
  }

  // 5. LOGIN EXISTING CLOUD ACCOUNT
  if (action === "login" && request.method === "POST") {
    try {
      const body = await request.json();
      const rawId = cleanStr(body.identifier, 120);
      const identifier = rawId.toLowerCase();
      const cleanedPhone = rawId.replace(/[\s()-]/g, "");
      const password = String(body.password || "");
      if (!identifier || !password) return jsonResponse({ ok: false, error: "Enter username/email/phone and password." }, 400);

      const uid =
        (await store.get(`game_idx_email:${identifier}`)) ||
        (await store.get(`game_idx_phone:${cleanedPhone}`)) ||
        (await store.get(`game_idx_user:${identifier}`));
      if (!uid) return jsonResponse({ ok: false, error: "Account not found. Sign up first!" }, 404);

      const user = await store.get(`game_user:${uid}`);
      if (!user) return jsonResponse({ ok: false, error: "Account record missing." }, 404);

      const hash = await sha256Hex(`${user.salt}:${password}`);
      if (hash !== user.passwordHash) return jsonResponse({ ok: false, error: "Incorrect password." }, 401);

      user.lastLoginAt = new Date().toISOString();
      await store.put(`game_user:${uid}`, user);

      const token = await signToken({ uid, username: user.username, exp: Date.now() + TOKEN_TTL_MS }, secret);
      return jsonResponse({ ok: true, token, user: sanitizeUserForClient(user) });
    } catch {
      return jsonResponse({ ok: false, error: "Login failed." }, 500);
    }
  }

  // 6. RESET / CHANGE PASSWORD WITH 6-DIGIT EMAIL OTP (STRICTLY EMAIL-ONLY)
  if (action === "reset-password" && request.method === "POST") {
    try {
      const body = await request.json();
      const identifier = cleanStr(body.identifier, 120).toLowerCase();
      const otpCode = cleanStr(body.otpCode, 10);
      const newPassword = String(body.newPassword || "");

      if (newPassword.length < 6) return jsonResponse({ ok: false, error: "New password must be at least 6 characters." }, 400);

      const uid = (await store.get(`game_idx_email:${identifier}`)) || (await store.get(`game_idx_user:${identifier}`));
      if (!uid) return jsonResponse({ ok: false, error: "Invalid or expired 6-digit OTP code." }, 400);
      const user = await store.get(`game_user:${uid}`);
      if (!user?.email) return jsonResponse({ ok: false, error: "Invalid or expired 6-digit OTP code." }, 400);

      const otpKey = `game_otp:reset:${user.email.toLowerCase()}`;
      const otpEntry = await store.get(otpKey);
      if (!otpEntry || Date.now() > otpEntry.expiresAt) {
        if (otpEntry) await store.del(otpKey);
        return jsonResponse({ ok: false, error: "Invalid or expired 6-digit OTP code." }, 400);
      }
      if ((otpEntry.attempts || 0) >= 5) {
        await store.del(otpKey);
        return jsonResponse({ ok: false, error: "Too many wrong attempts. Request a new email reset code." }, 429);
      }
      const candidateHash = await sha256Hex(`${otpEntry.salt}:${otpCode}`);
      if (candidateHash !== otpEntry.codeHash) {
        otpEntry.attempts = (otpEntry.attempts || 0) + 1;
        await store.put(otpKey, otpEntry, { expirationTtl: 600 });
        return jsonResponse({ ok: false, error: "Invalid or expired 6-digit OTP code." }, 400);
      }

      user.salt = randomHex(10);
      user.passwordHash = await sha256Hex(`${user.salt}:${newPassword}`);
      user.updatedAt = new Date().toISOString();
      await store.put(`game_user:${uid}`, user);
      await store.del(otpKey);

      return jsonResponse({ ok: true, message: "Password updated securely!" });
    } catch {
      return jsonResponse({ ok: false, error: "Password reset failed." }, 500);
    }
  }

  // 7. GET AUTHENTICATED CLOUD PROFILE & PROGRESSION
  if (action === "profile" && request.method === "GET") {
    const user = await getAuthedUser(request, store, secret);
    if (!user) return jsonResponse({ ok: false, error: "Unauthorized — please log in." }, 401);
    return jsonResponse({ ok: true, user: sanitizeUserForClient(user), battlePassRewards: BATTLE_PASS_REWARDS });
  }

  // 8. SAVE GAME DATA & AWARD CLOUD PROGRESSION (XP, LEVEL, RANK, BATTLE PASS)
  if (action === "save" && request.method === "POST") {
    const user = await getAuthedUser(request, store, secret);
    if (!user) return jsonResponse({ ok: false, error: "Unauthorized — please log in." }, 401);

    try {
      const body = await request.json();
      const gameId = cleanStr(body.gameId, 40);
      const allowedGames = ["shadow-protocol", "valorant-protocol", "aetheria-impact", "voxelcraft-3d"];
      if (!allowedGames.includes(gameId)) {
        return jsonResponse({ ok: false, error: "Unknown gameId." }, 400);
      }

      if (body.gameData && typeof body.gameData === "object") {
        // Bound voxel edits size so cloud KV stays super fast & safe (<2000 edits)
        if (gameId === "voxelcraft-3d" && body.gameData.edits && typeof body.gameData.edits === "object") {
          const entries = Object.entries(body.gameData.edits);
          if (entries.length > 2000) {
            body.gameData.edits = Object.fromEntries(entries.slice(-2000));
          }
        }
        user.games[gameId] = {
          ...(user.games[gameId] || {}),
          ...body.gameData,
        };
      }

      const progResult = applyProgressionDelta(user, body.progressionDelta || {});
      user.updatedAt = new Date().toISOString();

      await store.put(`game_user:${user.id}`, user);
      await updateGlobalLeaderboard(store, user);

      return jsonResponse({
        ok: true,
        progressionResult: progResult,
        user: sanitizeUserForClient(user),
      });
    } catch {
      return jsonResponse({ ok: false, error: "Failed to save cloud progress." }, 500);
    }
  }

  return jsonResponse({ ok: false, error: `Unknown endpoint: /api/game/${action}` }, 404);
}
