import { useEffect, useMemo, useState } from "react";
import {
  FiCrosshair,
  FiTrendingDown,
  FiGift,
  FiDollarSign,
  FiSliders,
  FiSearch,
  FiExternalLink,
  FiCpu,
  FiRefreshCw,
} from "react-icons/fi";
import "./GameStatsHub.css";

const USD_TO_INR = 84.5;
const ENV_API = (import.meta.env.VITE_BOT_API_URL || "").replace(/\/+$/, "");

function getApiCandidates() {
  const list = [];
  if (ENV_API) list.push(ENV_API);
  if (typeof window !== "undefined" && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    list.push("http://localhost:3001", "http://localhost:3005");
  }
  return Array.from(new Set(list));
}

async function fetchBackendJson(path, options = {}) {
  for (const base of getApiCandidates()) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 7000);
      const res = await fetch(`${base}${path}`, { ...options, signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) return { ok: true, base, data: await res.json() };
    } catch { }
  }
  return { ok: false, data: null };
}

const LOCAL_PROFILES = {
  valorant: {
    name: "Valorant",
    emoji: "🎯",
    edpi: [200, 360],
    config: {
      dpi: "800 DPI (1000Hz)",
      sens: "0.28 – 0.42 (eDPI 224–336)",
      crosshair: "0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0",
      graphics: "All Low + Multithreaded Rendering ON + Reflex ON+Boost + RawInputBuffer ON",
      audio: "HRTF ON (crucial for footsteps)",
    },
    thinking: [
      "Pre-aim head-level BEFORE swinging every corner (80% of aim is crosshair placement).",
      "Never dry-peek an Operator — jump-spot, jiggle, or ask for a flash/smoke.",
      "Trade your entry within 1.5s; baiting teammates loses rounds even with high K/D.",
      "Buy together or eco together — stop solo forcing at 2,400 creds.",
      "Play crossfires & bomb time in post-plants instead of hunting solo kills.",
    ],
    training: [
      "5m — Practice Range: 100 Bots Strafe + 2-bullet bursts (zero crouching).",
      "8m — Aim Lab Gridshot + Sixshot + Microflex (focus 95%+ accuracy).",
      "10m — 2 Deathmatches: 1 Guardian/Sheriff (head-level), 1 Vandal/Phantom (stop-shoot).",
      "5m — Review your last 2 deaths: 'Was I exposed to 2 angles? Did I swing dry?'",
    ],
    budgets: {
      zero: ["₹0: Grind Agent Contracts for free Sidearm skins (Omen Ghost, Chamber Classic) + free Aim Lab."],
      low: ["₹800–₹1,000 ($10): Battle Pass (1,000 VP) = #1 value (12+ skins, 1 Knife & ~160 Radianite!)."],
      mid: ["₹1,800–₹2,500 ($20–$30): Wait for Night Market (30–49% off Prime/Reaver/Ion/Oni) + 1 Battle Pass + large cloth mousepad (₹600)."],
      high: ["₹4,000+ ($50+): Pick 1 S-tier Vandal/Phantom (Kuronami/Prime/Reaver) + BP — prioritize a 60g mouse & 144Hz monitor before expensive bundles."],
    },
  },
  cs2: {
    name: "Counter-Strike 2",
    emoji: "💣",
    edpi: [600, 1000],
    config: {
      dpi: "800 DPI (1000Hz)",
      sens: "0.85 – 1.20 (eDPI 680–960)",
      crosshair: "CSGO-O4J9x-3bQ5v-8mK2r-7nH4d-9pL1A",
      graphics: "4:3 1280×960 or 16:9 Native, Boost Player Contrast ON, Shadows High, Reflex ON+Boost",
      audio: "Crisp EQ, L/R Isolation 60%",
    },
    thinking: [
      "Counter-strafe before every shot — moving ruins first-bullet accuracy.",
      "Learn 3 essential smokes per map (Mirage Window/Stairs/Jungle, Inferno Coffin/CT).",
      "Track enemy loss bonus to predict force buys and eco rushes.",
    ],
    training: [
      "10m — Aim Botz: 200 AK taps + 100 counter-strafe bursts + 50 spray transfers.",
      "10m — Recoil Master (first 10 bullets of AK-47 & M4A1-S).",
      "10m — Community FFA DM (Headshot-only / Multicfg).",
    ],
    budgets: {
      zero: ["₹0: Weekly Care Package drops free Cases + Skins — sell spare cases on Steam Market!"],
      low: ["₹1,250 ($15): CS2 Prime Status is #1 buy (pays itself back via weekly drops!)."],
      mid: ["₹2,000–₹3,500: Buy exact playskins (AK Slate/Redline, AWP Atheris) — NEVER gamble on weapon cases."],
      high: ["₹5,000+: Direct playskins + 144Hz/240Hz monitor or rapid-trigger keyboard."],
    },
  },
  genshin: {
    name: "Genshin Impact",
    emoji: "✨",
    edpi: [800, 1600],
    config: {
      dpi: "800–1200 DPI",
      sens: "Camera Sens 3–4 (PC) / High Gyro (Mobile)",
      crosshair: "Action RPG",
      graphics: "60 FPS ON, Motion Blur OFF, Bloom OFF for clear Spiral Abyss combat",
      audio: "Voice 100%, SFX 80%, Music 70%",
    },
    thinking: [
      "NEVER spend Primogems on Standard Banner — 100% Limited Character Banner only!",
      "Build 2 complete 4-unit teams (Hyperbloom + National/Vaporize) instead of 15 half-built characters.",
      "Resin Priority: Level 80/90 -> Weapon 90 -> Talents 8/9 -> Artifacts LAST (only after AR 45!).",
      "Energy Recharge (ER%) on supports beats +15% Crit DMG every time.",
    ],
    training: [
      "5m — Daily Commissions + spend 160 Resin in Emblem/Deepwood/Golden Troupe domains.",
      "10m — Practice Spiral Abyss Floor 12 rotation timing & particle funneling.",
      "5m — Weekly 30-Resin bosses + Teapot Transient Resin.",
    ],
    budgets: {
      zero: ["₹0 (F2P): Save 180 wishes for meta anchors (Furina, Nahida, Kazuha, Neuvillette, Arlecchino) + build Xingqiu, Bennett, Xiangling, Fischl, Kuki."],
      low: ["₹450 ($4.99): Blessing of the Welkin Moon (3,000 Primos — 10x better than raw top-ups!)."],
      mid: ["₹1,300 ($15): Welkin Moon + Gnostic Hymn BP (Serpent Spine / Deathmatch / Sacrificial Jade + huge Mora/Books)."],
      high: ["₹3,000+: Stack Welkin + BP — avoid raw Crystal top-ups unless 2x bonus is active near pity."],
    },
  },
  cod: {
    name: "Call of Duty / Warzone",
    emoji: "🪖",
    edpi: [3200, 5600],
    config: {
      dpi: "800 DPI (Mouse) or 6-6 Dynamic (Controller)",
      sens: "4.0 – 6.5 (ADS Relative)",
      crosshair: "Center Dot ON (Large)",
      graphics: "FOV 115–120 (Affected ADS), Motion Blur OFF, Depth of Field OFF, FidelityFX CAS 75%",
      audio: "Loudness Equalization ON / Headphones Bass Boost",
    },
    thinking: [
      "Rotate EARLY to power positions & high ground before zone 4–5.",
      "Keep center dot glued to doorways & head-glitches while sliding.",
      "Break line-of-sight while plating — never re-chall at 1 HP.",
    ],
    training: [
      "10m — Private Match vs Recruit Bots (Radar ON, 150 HP): slide-cancel centering.",
      "10m — Firing Range 25m/50m recoil control with meta AR/SMG.",
      "10m — Resurgence high-rep gunfights & fast plating.",
    ],
    budgets: {
      zero: ["₹0: Warzone & CODM are 100% Free — unlock meta guns through free Battle Pass tiers."],
      low: ["₹850 ($10): 1,100 CP Battle Pass — returns 1,100–1,400 CP so future BPs are FREE forever!"],
      mid: ["₹2,000 ($20): Battle Pass + 1 Pro Pack (gives 2,400 CP back + blueprints)."],
      high: ["₹4,000+: Hall-effect controller with back paddles (GameSir G7 SE) or good headset > tracer skins."],
    },
  },
  bgmi: {
    name: "BGMI / PUBG Mobile",
    emoji: "🔫",
    edpi: [300, 400],
    config: {
      dpi: "4-Finger Claw + Always-On Gyroscope",
      sens: "Gyro Red Dot 320–360% · 3x 220–260% · 4x 180–210%",
      crosshair: "Bright Green/Cyan Red Dot",
      graphics: "Smooth + Extreme / 90 FPS (NEVER HDR!), Colorful, Anti-Aliasing OFF",
      audio: "Ultra SFX + Wired IEMs (zero Bluetooth lag!)",
    },
    thinking: [
      "Always jiggle-peek from hard cover; carry 4+ Smokes & 2+ Nades for final zones.",
      "Pre-fire corners on close footsteps and use TPP camera peek before swinging.",
    ],
    training: [
      "8m — Training Grounds: 40m & 100m M416 3x/4x crouch+lean Gyro sprays.",
      "7m — Close-range hip-fire tracking on moving targets.",
      "10m — 2 TDM Warehouse matches focusing purely on head-level hip-fire.",
    ],
    budgets: {
      zero: ["₹0: Classic Crate coupons & events — 4-finger gyro skill beats any gun lab skin."],
      low: ["₹380–₹750: Royale Pass (RP) refunds 100% UC at max level — pay ONCE forever!"],
      mid: ["₹1,500–₹2,500: Skip Lucky Spins! Buy Royale Pass + wired IEM earphones (KZ/Moondrop) + ₹150 thumb sleeves."],
      high: ["₹4,000+: Phone cooling fan + IEMs stabilize 90 FPS far better than spins."],
    },
  },
  minecraft: {
    name: "Minecraft (Java / PvP)",
    emoji: "⛏️",
    edpi: [600, 1200],
    config: {
      dpi: "800 DPI",
      sens: "45%–70% In-Game (Raw Input ON)",
      crosshair: "Thin clean cross (Lunar / Sodium + Iris)",
      graphics: "Fabric + Sodium + Lithium + FerriteCore (3x–5x FPS!), Render 12, FOV 85–95",
      audio: "Subtitles ON (free directional radar!)",
    },
    thinking: [
      "1.9+ PvP: Full sword charge + Sprint-Reset (W-tap) + Axe shield break.",
      "BedWars/1.8: Master W-tapping, block-hitting & safe Ninja bridging.",
      "Survival: Rush Villager Trading Hall (Mending) + Fortune III early.",
    ],
    training: [
      "10m — PvP Legacy / Minemen duels: W-tap spacing & crit timing.",
      "10m — BedWars Practice: 50 clean Ninja Bridges + fireball jumps.",
      "5m — Hotkey drills (Sword / Blocks / Bow / Water Bucket MLG).",
    ],
    budgets: {
      zero: ["₹0: Free Fabric + Sodium + Prism Launcher + free BSL/Complementary shaders."],
      low: ["₹1,999 ($29): Official Minecraft Java & Bedrock Edition (permanent Hypixel/SMP/mod access)."],
      mid: ["₹2,500+: Skip P2W server ranks; host your own friend SMP on Oracle Free Tier or ₹400/mo VPS."],
      high: ["₹5,000+: Mechanical keyboard + lightweight mouse for fast hotbar switching."],
    },
  },
};

const RECOMMENDATIONS = [
  { title: "Valorant", price: "FREE", specs: "Low-End PC", tags: ["free", "lowpc", "fps", "competitive"], why: "120+ FPS on almost any PC, zero pay-to-win, massive APAC/India servers." },
  { title: "Counter-Strike 2", price: "FREE (Prime $15)", specs: "Mid PC", tags: ["free", "fps", "competitive"], why: "Highest tactical FPS skill ceiling + weekly drops that pay for Steam games." },
  { title: "Genshin Impact", price: "FREE", specs: "Low/Mid PC & Mobile", tags: ["free", "lowpc", "story", "openworld", "rpg"], why: "100+ hr open world, incredible OST, 100% playable F2P." },
  { title: "Wuthering Waves", price: "FREE", specs: "Mid PC & Mobile", tags: ["free", "openworld", "action", "rpg"], why: "Fast parry/dodge combat, generous pulls & fluid open-world traversal." },
  { title: "Warframe", price: "FREE", specs: "Low-End PC", tags: ["free", "lowpc", "coop", "action"], why: "Best F2P economy in gaming — earn premium currency by trading." },
  { title: "Minecraft (Java/Bedrock)", price: "~₹1,999 / $29", specs: "Low-End PC", tags: ["lowpc", "chill", "coop", "sandbox"], why: "Infinite replayability — SMPs, Hypixel BedWars, modpacks." },
  { title: "Terraria", price: "~₹240 on Sale ($5)", specs: "Potato PC", tags: ["budget", "lowpc", "coop", "chill"], why: "100+ hrs of bosses, loot & co-op madness for snack money on sale." },
  { title: "The Witcher 3: Complete", price: "~₹399 on Sale ($9.99)", specs: "Mid PC", tags: ["budget", "story", "openworld", "rpg"], why: "Highest-value open-world RPG when it drops -80% on Steam/GOG." },
  { title: "Hades", price: "~₹400 on Sale ($8)", specs: "Low-End PC", tags: ["budget", "lowpc", "story", "action"], why: "Masterpiece roguelike combat loop, replayability & storytelling." },
  { title: "GTA V / FiveM RP", price: "~₹999 on Sale ($14.99)", specs: "Mid PC", tags: ["openworld", "coop", "action"], why: "Endless sandbox, Online Heists & FiveM Roleplay servers." },
  { title: "Rocket League", price: "FREE", specs: "Low-End PC", tags: ["free", "lowpc", "coop", "competitive"], why: "5-min adrenaline matches, zero pay-to-win, crazy skill ceiling." },
  { title: "Stardew Valley", price: "~₹240 on Sale ($7.50)", specs: "Potato PC", tags: ["budget", "lowpc", "chill", "coop"], why: "Relaxing co-op farming, mining & town building." },
];

const TABS = [
  { id: "deals", label: "Price Compare & Drops", icon: FiTrendingDown },
  { id: "coach", label: "Pro Coach & Aim Config", icon: FiCrosshair },
  { id: "budget", label: "Budget Buyer (BP/Skins)", icon: FiDollarSign },
  { id: "free", label: "Free Games & Picks", icon: FiGift },
  { id: "stats", label: "Live Player Stats", icon: FiCpu },
];

function GameStatsHub() {
  const [tab, setTab] = useState("deals");
  const [apiMode, setApiMode] = useState("checking");

  // Deals & Price Compare state
  const [priceQuery, setPriceQuery] = useState("Cyberpunk 2077");
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceCompare, setPriceCompare] = useState(null);
  const [hotDeals, setHotDeals] = useState([]);
  const [maxDealUsd, setMaxDealUsd] = useState(25);
  const [dealsError, setDealsError] = useState("");

  // Coach & Budget state
  const [coachGame, setCoachGame] = useState("valorant");
  const [rank, setRank] = useState("Gold 2");
  const [kd, setKd] = useState("0.98");
  const [hsPct, setHsPct] = useState("19");
  const [dpi, setDpi] = useState("800");
  const [sens, setSens] = useState("0.38");
  const [budgetInr, setBudgetInr] = useState(1000);

  // Free Games & What-to-Play state
  const [freeData, setFreeData] = useState(null);
  const [freeLoading, setFreeLoading] = useState(false);
  const [recFilter, setRecFilter] = useState("all");

  // Live Player Lookup state
  const [lookupGame, setLookupGame] = useState("genshin");
  const [lookupHandle, setLookupHandle] = useState("800000001");
  const [lookupRegion, setLookupRegion] = useState("ap");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);

  // Store map cache for direct browser CheapShark fallback
  const [storeMap, setStoreMap] = useState({});

  const ensureStores = async () => {
    if (Object.keys(storeMap).length > 0) return storeMap;
    try {
      const r = await fetch("https://www.cheapshark.com/api/1.0/stores");
      const arr = await r.json();
      const map = {};
      for (const s of arr) map[String(s.storeID)] = s.storeName;
      setStoreMap(map);
      return map;
    } catch {
      return {};
    }
  };

  const loadHotDeals = async (cap = maxDealUsd) => {
    setDealsError("");
    const backend = await fetchBackendJson(`/api/gamestats/deals?maxPrice=${cap}&limit=12`);
    if (backend.ok && backend.data?.deals) {
      setApiMode(`VPS/Local API (${backend.base})`);
      setHotDeals(backend.data.deals);
      return;
    }
    setApiMode("Direct Live Browser Mode");
    try {
      const stores = await ensureStores();
      const r = await fetch(`https://www.cheapshark.com/api/1.0/deals?onSale=1&upperPrice=${cap}&sortBy=Savings&pageSize=12`);
      const arr = await r.json();
      setHotDeals(
        (arr || []).map((d) => ({
          dealId: d.dealID,
          title: d.title,
          storeName: stores[String(d.storeID)] || `Store #${d.storeID}`,
          saleUsd: Number(d.salePrice || 0),
          saleInr: Math.round(Number(d.salePrice || 0) * USD_TO_INR),
          normalUsd: Number(d.normalPrice || 0),
          savings: Math.round(Number(d.savings || 0)),
          thumb: d.thumb || "",
          dealUrl: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(d.dealID)}`,
        })),
      );
    } catch {
      setDealsError("Could not reach live store deals right now. Click Refresh to retry.");
    }
  };

  const runPriceCompare = async (q = priceQuery) => {
    const clean = String(q || "").trim();
    if (!clean) return;
    setPriceLoading(true);
    setDealsError("");

    const backend = await fetchBackendJson(`/api/gamestats/price?q=${encodeURIComponent(clean)}`);
    if (backend.ok && backend.data?.ok) {
      setPriceCompare(backend.data);
      setPriceLoading(false);
      return;
    }

    // Browser-direct CheapShark fallback (works on Cloudflare Pages too!)
    try {
      const stores = await ensureStores();
      const sRes = await fetch(`https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(clean)}&limit=5`);
      const list = await sRes.json();
      if (!Array.isArray(list) || !list.length) {
        setDealsError(`No store listings found for "${clean}".`);
        setPriceCompare(null);
        setPriceLoading(false);
        return;
      }
      const best = list[0];
      const dRes = await fetch(`https://www.cheapshark.com/api/1.0/games?id=${encodeURIComponent(best.gameID)}`);
      const detail = await dRes.json();
      const cheapEverUsd = Number(detail.cheapestPriceEver?.price || 0);
      const cheapDate = detail.cheapestPriceEver?.date
        ? new Date(Number(detail.cheapestPriceEver.date) * 1000).toISOString().slice(0, 10)
        : "Unknown";
      const offers = (detail.deals || [])
        .map((d) => ({
          storeName: stores[String(d.storeID)] || `Store #${d.storeID}`,
          priceUsd: Number(d.price || 0),
          priceInr: Math.round(Number(d.price || 0) * USD_TO_INR),
          retailUsd: Number(d.retailPrice || 0),
          savings: Math.round(Number(d.savings || 0)),
          dealUrl: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(d.dealID)}`,
        }))
        .sort((a, b) => a.priceUsd - b.priceUsd);
      const cur = offers[0] || null;
      let trendBadge = "FULL PRICE (WAIT)";
      let trendVerdict = "⏳ Currently near full retail price — wait for Steam/Epic seasonal sale.";
      if (cur) {
        if (cur.priceUsd === 0) {
          trendBadge = "FREE";
          trendVerdict = "🎁 100% FREE right now — claim immediately!";
        } else if (cheapEverUsd > 0 && cur.priceUsd <= cheapEverUsd * 1.05) {
          trendBadge = "ALL-TIME LOW";
          trendVerdict = "📉 ALL-TIME LOW! Best time to buy across all stores.";
        } else if (cur.savings >= 50) {
          trendBadge = "BIG PRICE DROP";
          trendVerdict = `🔥 Strong -${cur.savings}% discount right now!`;
        } else if (cur.savings >= 20) {
          trendBadge = "ON SALE";
          trendVerdict = `💛 Moderate -${cur.savings}% sale (all-time low was $${cheapEverUsd.toFixed(2)}).`;
        }
      }
      setPriceCompare({
        ok: true,
        title: detail.info?.title || best.external,
        thumb: detail.info?.thumb || best.thumb || "",
        cheapestEverUsd: cheapEverUsd,
        cheapestEverInr: Math.round(cheapEverUsd * USD_TO_INR),
        cheapestEverDate: cheapDate,
        currentBest: cur,
        trendBadge,
        trendVerdict,
        offers: offers.slice(0, 12),
      });
    } catch {
      setDealsError("Price comparison request failed. Try again in a moment.");
    }
    setPriceLoading(false);
  };

  const loadFreeGames = async () => {
    setFreeLoading(true);
    const backend = await fetchBackendJson("/api/gamestats/free-games");
    if (backend.ok && backend.data?.ok) {
      setFreeData(backend.data);
      setFreeLoading(false);
      return;
    }
    // Graceful static + links fallback if VPS isn't running
    setFreeData({
      epicFreeNow: [],
      giveaways: [],
      fallbackOnly: true,
    });
    setFreeLoading(false);
  };

  const runLiveLookup = async () => {
    if (!lookupHandle.trim()) return;
    setLookupLoading(true);
    setLookupResult(null);

    const backend = await fetchBackendJson(
      `/api/gamestats/lookup?game=${encodeURIComponent(lookupGame)}&handle=${encodeURIComponent(lookupHandle)}&region=${encodeURIComponent(lookupRegion)}`,
    );
    if (backend.ok && backend.data?.ok && backend.data.embed) {
      setLookupResult({ ok: true, embed: backend.data.embed });
      setLookupLoading(false);
      return;
    }

    // Direct browser lookup for Minecraft (zero-CORS PlayerDB + Minotar)
    if (lookupGame === "minecraft") {
      try {
        const r = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(lookupHandle.trim())}`);
        const d = await r.json();
        if (d?.success && d.data?.player) {
          const p = d.data.player;
          setLookupResult({
            ok: true,
            embed: {
              title: `⛏️ Minecraft Profile — ${p.username}`,
              description: `UUID: \`${p.id}\``,
              thumbnail: { url: `https://minotar.net/armor/body/${encodeURIComponent(p.username)}/140.png` },
              fields: [
                { name: "Edition", value: "Java Edition" },
                { name: "NameMC", value: `https://namemc.com/profile/${p.username}` },
              ],
            },
          });
          setLookupLoading(false);
          return;
        }
      } catch { }
    }

    setLookupResult({
      ok: false,
      error:
        backend.data?.error ||
        "Start your VPS / local GameStats API (`node modules/gameStats.js` or `node antinuke.js`) for live Valorant, Genshin, Roblox, Steam & Clash Royale lookups, or try Minecraft right here!",
    });
    setLookupLoading(false);
  };

  useEffect(() => {
    loadHotDeals(25);
    runPriceCompare("Cyberpunk 2077");
    loadFreeGames();
  }, []);

  // Live computed Coach + eDPI + Budget intelligence (always instant!)
  const coachReport = useMemo(() => {
    const prof = LOCAL_PROFILES[coachGame] || LOCAL_PROFILES.valorant;
    const d = Number(dpi) || 0;
    const s = Number(sens) || 0;
    const edpi = d && s ? Math.round(d * s * 10) / 10 : 0;
    const [low, high] = prof.edpi;
    let edpiStatus = "sweet";
    let edpiMsg = `✅ Perfect Pro Sweet-Spot (${low}–${high})!`;
    if (edpi > high) {
      edpiStatus = "high";
      edpiMsg = `⚠️ Too High (${edpi}) — Lower sens toward ${(high / d).toFixed(3)} for crisp headshots.`;
    } else if (edpi > 0 && edpi < low) {
      edpiStatus = "low";
      edpiMsg = `⚠️ Too Low (${edpi}) — Raise sens toward ${(low / d).toFixed(3)} for faster 180° flicks.`;
    }

    const improvements = [];
    const kdNum = parseFloat(kd);
    const hsNum = parseFloat(hsPct);
    if (!Number.isNaN(kdNum)) {
      if (kdNum < 0.95) improvements.push(`K/D (${kdNum}): Stop taking solo 50/50 dry peeks. Trade teammates and fight with utility.`);
      else if (kdNum < 1.18) improvements.push(`K/D (${kdNum}): Good base! Push 1.25+ by slicing angles and holding head-level.`);
      else improvements.push(`K/D (${kdNum}): Strong fragger! Convert kills into round wins with comms & objective control.`);
    }
    if (!Number.isNaN(hsNum)) {
      if (hsNum < 18) improvements.push(`HS% (${hsNum}%): Break crouch-spray habit! Keep crosshair glued to head-height boxes/doors.`);
      else if (hsNum < 26) improvements.push(`HS% (${hsNum}%): Clean aim — practice calm 2-shot strafe bursts at medium/long range.`);
      else improvements.push(`HS% (${hsNum}%): Crisp precision! Focus more on mid-round macro & utility timing.`);
    }
    if (edpi > 0) improvements.push(`Aim eDPI (${edpi}): ${edpiMsg}`);
    if (rank) improvements.push(`Rank (${rank}): Cap ranked to 3–4 focused games/day; stop after 2 losses to protect RR & mental.`);

    const tier = budgetInr >= 4000 ? "high" : budgetInr >= 1500 ? "mid" : budgetInr >= 350 ? "low" : "zero";
    return { prof, edpi, edpiStatus, edpiMsg, improvements, tier, budgetAdvice: prof.budgets[tier] || prof.budgets.zero };
  }, [coachGame, rank, kd, hsPct, dpi, sens, budgetInr]);

  const filteredRecs = useMemo(() => {
    if (recFilter === "all") return RECOMMENDATIONS;
    return RECOMMENDATIONS.filter((g) => g.tags.includes(recFilter));
  }, [recFilter]);

  return (
    <section className="gs-hub">
      <div className="gs-header card">
        <div>
          <span className="gs-pill">🎯 Cross-Platform · Discord · VPS · Windows · Website</span>
          <h2>GameStats Hub — Pro Coach, Live Deals &amp; Free Games</h2>
          <p className="gs-sub">
            Compare live prices across <strong>25+ stores</strong> (Steam, Epic, GOG, Humble, GMG, Fanatical),
            track <strong>Price Drops &amp; All-Time Lows</strong> in <code>$</code> &amp; <code>₹</code>, claim{" "}
            <strong>100% Free Games</strong>, optimize your <strong>Aim / Config / Training</strong>, and plan{" "}
            <strong>Smart Budget Buys</strong> (Battle Pass, Skins &amp; Gear).
          </p>
        </div>
        <div className="gs-mode-box">
          <small>Engine Mode</small>
          <strong>{apiMode}</strong>
          <small style={{ opacity: 0.75 }}>Discord: <code>%coach</code> · <code>%price</code> · <code>%deals</code> · <code>%freegames</code></small>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div className="gs-tabs">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`gs-tab${tab === t.id ? " active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <Icon />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MULTI-STORE PRICE COMPARE & HOT DROPS */}
      {tab === "deals" && (
        <div className="gs-section">
          <div className="card gs-search-card">
            <h3>🔍 Compare Game Prices Across 25+ Websites (USD &amp; INR)</h3>
            <div className="gs-search-row">
              <input
                type="text"
                value={priceQuery}
                onChange={(e) => setPriceQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runPriceCompare()}
                placeholder="Search any PC game (e.g. Cyberpunk 2077, Elden Ring, GTA V, Witcher 3)..."
              />
              <button type="button" className="btn btn-dual" onClick={() => runPriceCompare()} disabled={priceLoading}>
                <FiSearch /> {priceLoading ? "Scanning..." : "Compare Prices"}
              </button>
            </div>
            <div className="gs-quick-picks">
              {["Cyberpunk 2077", "Red Dead Redemption 2", "Elden Ring", "The Witcher 3", "GTA V", "Hades"].map((g) => (
                <button key={g} type="button" className="chip" onClick={() => { setPriceQuery(g); runPriceCompare(g); }}>
                  {g}
                </button>
              ))}
            </div>
            {dealsError && <p className="gs-error">{dealsError}</p>}

            {priceCompare && (
              <div className="gs-compare-box">
                <div className="gs-compare-top">
                  {priceCompare.thumb && <img src={priceCompare.thumb} alt={priceCompare.title} className="gs-thumb" />}
                  <div>
                    <span className={`gs-trend-badge ${priceCompare.trendBadge.includes("LOW") || priceCompare.trendBadge === "FREE" ? "good" : priceCompare.trendBadge.includes("DROP") ? "hot" : "wait"}`}>
                      {priceCompare.trendBadge}
                    </span>
                    <h4>{priceCompare.title}</h4>
                    <p>{priceCompare.trendVerdict}</p>
                    <div className="gs-compare-metrics">
                      <span>
                        <strong>Best Now:</strong>{" "}
                        {priceCompare.currentBest
                          ? `$${priceCompare.currentBest.priceUsd.toFixed(2)} (~₹${priceCompare.currentBest.priceInr.toLocaleString("en-IN")}) on ${priceCompare.currentBest.storeName}`
                          : "N/A"}
                      </span>
                      <span>
                        <strong>All-Time Low Ever:</strong> ${priceCompare.cheapestEverUsd.toFixed(2)} (~₹{priceCompare.cheapestEverInr.toLocaleString("en-IN")}) on {priceCompare.cheapestEverDate}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="gs-offers-grid">
                  {priceCompare.offers.map((o, idx) => (
                    <a key={`${o.storeName}-${idx}`} href={o.dealUrl} target="_blank" rel="noopener noreferrer" className={`gs-offer-card${idx === 0 ? " best" : ""}`}>
                      <div>
                        <strong>{idx === 0 ? "🏆 " : ""}{o.storeName}</strong>
                        <small>{o.savings > 0 ? `-${o.savings}% off $${o.retailUsd.toFixed(2)}` : "Regular price"}</small>
                      </div>
                      <div className="gs-offer-price">
                        <strong>${o.priceUsd.toFixed(2)}</strong>
                        <small>~₹{o.priceInr.toLocaleString("en-IN")}</small>
                      </div>
                      <FiExternalLink />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card gs-drops-card">
            <div className="gs-drops-head">
              <h3>📉 Hottest Live Price Drops Right Now</h3>
              <div className="gs-drops-controls">
                {[5, 15, 25, 50].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    className={`chip${maxDealUsd === cap ? " on" : ""}`}
                    onClick={() => { setMaxDealUsd(cap); loadHotDeals(cap); }}
                  >
                    Under ${cap} (~₹{Math.round(cap * USD_TO_INR)})
                  </button>
                ))}
                <button type="button" className="chip" onClick={() => loadHotDeals(maxDealUsd)}>
                  <FiRefreshCw /> Refresh
                </button>
              </div>
            </div>

            <div className="gs-deals-grid">
              {hotDeals.map((d) => (
                <a key={d.dealId} href={d.dealUrl} target="_blank" rel="noopener noreferrer" className="gs-deal-tile">
                  {d.thumb && <img src={d.thumb} alt={d.title} loading="lazy" />}
                  <div className="gs-deal-body">
                    <span className="gs-save-tag">-{d.savings}%</span>
                    <h4>{d.title}</h4>
                    <small>{d.storeName}</small>
                    <div className="gs-deal-prices">
                      <strong>{d.saleUsd === 0 ? "FREE" : `$${d.saleUsd.toFixed(2)} (~₹${d.saleInr.toLocaleString("en-IN")})`}</strong>
                      <del>${d.normalUsd.toFixed(2)}</del>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRO COACH, AIM, CONFIG & TRAINING */}
      {tab === "coach" && (
        <div className="gs-section">
          <div className="card gs-coach-form">
            <h3>🧠 Personal Pro Gaming Coach &amp; eDPI Aim Analyzer</h3>
            <div className="gs-form-grid">
              <label>
                <span>Game</span>
                <select value={coachGame} onChange={(e) => setCoachGame(e.target.value)}>
                  {Object.entries(LOCAL_PROFILES).map(([k, p]) => (
                    <option key={k} value={k}>{p.emoji} {p.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Current Rank / AR</span>
                <input value={rank} onChange={(e) => setRank(e.target.value)} placeholder="e.g. Gold 2 / AR 55" />
              </label>
              <label>
                <span>K/D Ratio</span>
                <input value={kd} onChange={(e) => setKd(e.target.value)} placeholder="e.g. 0.98" />
              </label>
              <label>
                <span>Headshot %</span>
                <input value={hsPct} onChange={(e) => setHsPct(e.target.value)} placeholder="e.g. 19" />
              </label>
              <label>
                <span>Mouse DPI</span>
                <input value={dpi} onChange={(e) => setDpi(e.target.value)} placeholder="800" />
              </label>
              <label>
                <span>In-Game Sens</span>
                <input value={sens} onChange={(e) => setSens(e.target.value)} placeholder="0.38" />
              </label>
            </div>
            {coachReport.edpi > 0 && (
              <div className={`gs-edpi-banner ${coachReport.edpiStatus}`}>
                <strong>eDPI: {coachReport.edpi}</strong> ({dpi} × {sens}) — {coachReport.edpiMsg}
              </div>
            )}
          </div>

          <div className="gs-coach-grid">
            <div className="card">
              <h4>🎯 What You Need to Improve</h4>
              <ul className="gs-list">{coachReport.improvements.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="card">
              <h4>⚙️ Optimal Pro Game Config</h4>
              <ul className="gs-list">
                <li><strong>DPI:</strong> {coachReport.prof.config.dpi}</li>
                <li><strong>Sensitivity:</strong> {coachReport.prof.config.sens}</li>
                <li><strong>Crosshair:</strong> <code>{coachReport.prof.config.crosshair}</code></li>
                <li><strong>Graphics:</strong> {coachReport.prof.config.graphics}</li>
                <li><strong>Audio:</strong> {coachReport.prof.config.audio}</li>
              </ul>
            </div>
            <div className="card">
              <h4>🧠 Proper Thinking &amp; Game Sense</h4>
              <ul className="gs-list">{coachReport.prof.thinking.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="card">
              <h4>🏋️ Daily Proper Training Routine (25–30 min)</h4>
              <ul className="gs-list">{coachReport.prof.training.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SMART BUDGET BUYER */}
      {tab === "budget" && (
        <div className="gs-section">
          <div className="card gs-coach-form">
            <h3>💰 Smart Budget Buyer — Battle Pass, Skins, Packs &amp; Gear</h3>
            <div className="gs-form-grid">
              <label>
                <span>Select Game</span>
                <select value={coachGame} onChange={(e) => setCoachGame(e.target.value)}>
                  {Object.entries(LOCAL_PROFILES).map(([k, p]) => (
                    <option key={k} value={k}>{p.emoji} {p.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Your Budget (₹ INR) — ~${(budgetInr / USD_TO_INR).toFixed(2)} USD</span>
                <input
                  type="range"
                  min={0}
                  max={6000}
                  step={100}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value))}
                />
                <strong>₹{budgetInr.toLocaleString("en-IN")} (~${(budgetInr / USD_TO_INR).toFixed(2)} USD) · Tier: {coachReport.tier.toUpperCase()}</strong>
              </label>
            </div>
            <div className="gs-quick-picks">
              {[0, 500, 1000, 2000, 4500].map((v) => (
                <button key={v} type="button" className={`chip${budgetInr === v ? " on" : ""}`} onClick={() => setBudgetInr(v)}>
                  ₹{v.toLocaleString("en-IN")} {v === 0 ? "(F2P)" : ""}
                </button>
              ))}
            </div>
          </div>

          <div className="gs-coach-grid">
            <div className="card">
              <h4>✅ Best Value Buys for {coachReport.prof.name} (₹{budgetInr.toLocaleString("en-IN")})</h4>
              <ul className="gs-list">{coachReport.budgetAdvice.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="card">
              <h4>🚫 Money Traps to AVOID</h4>
              <ul className="gs-list">
                <li>Never open random lootboxes, weapon cases, or lucky spins — worst ROI in gaming.</li>
                <li>Never buy full-price day-1 bundles when Night Market / Steam Seasonal Sales drop 30%–80%.</li>
                <li>Fix real hardware bottlenecks first: large cloth mousepad (₹500), wired IEMs (₹1,200), lightweight mouse, 144Hz monitor.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE FREE GAMES & WHAT TO PLAY */}
      {tab === "free" && (
        <div className="gs-section">
          <div className="card">
            <div className="gs-drops-head">
              <h3>🎁 Live 100% Free Games &amp; Giveaways</h3>
              <button type="button" className="chip" onClick={loadFreeGames} disabled={freeLoading}>
                <FiRefreshCw /> {freeLoading ? "Refreshing..." : "Refresh Live Freebies"}
              </button>
            </div>

            {freeData?.epicFreeNow?.length > 0 ? (
              <div className="gs-deals-grid" style={{ marginTop: 12 }}>
                {freeData.epicFreeNow.map((g) => (
                  <a key={g.title} href={g.url} target="_blank" rel="noopener noreferrer" className="gs-deal-tile">
                    {g.image && <img src={g.image} alt={g.title} loading="lazy" />}
                    <div className="gs-deal-body">
                      <span className="gs-save-tag free">FREE NOW</span>
                      <h4>{g.title}</h4>
                      <small>{g.store}</small>
                      <div className="gs-deal-prices"><strong>FREE</strong><del>{g.originalPrice}</del></div>
                    </div>
                  </a>
                ))}
                {(freeData.giveaways || []).slice(0, 6).map((g) => (
                  <a key={g.id} href={g.url} target="_blank" rel="noopener noreferrer" className="gs-deal-tile">
                    {g.image && <img src={g.image} alt={g.title} loading="lazy" />}
                    <div className="gs-deal-body">
                      <span className="gs-save-tag free">{g.worth}</span>
                      <h4>{g.title}</h4>
                      <small>{g.platforms}</small>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="gs-free-links">
                <p>Live Epic &amp; GamerPower feed syncs automatically when your VPS/Windows API is connected (`%freegames` on Discord or `Launch-GameStats-Hub.bat`). Direct portals:</p>
                <div className="gs-quick-picks">
                  <a className="btn ghost btn-cyan" href="https://store.epicgames.com/en-US/free-games" target="_blank" rel="noopener noreferrer">Epic Games Weekly Freebies ↗</a>
                  <a className="btn ghost" href="https://store.steampowered.com/genre/Free%20to%20Play/" target="_blank" rel="noopener noreferrer">Steam Free-to-Play ↗</a>
                  <a className="btn ghost" href="https://www.gamerpower.com/" target="_blank" rel="noopener noreferrer">GamerPower Live Giveaways ↗</a>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3>🎮 What Game Should You Play Next?</h3>
            <div className="gs-quick-picks" style={{ marginBottom: 14 }}>
              {[
                ["all", "All Picks"],
                ["free", "100% Free"],
                ["lowpc", "Low-End / Potato PC"],
                ["budget", "Budget (<₹400 Sale)"],
                ["fps", "Competitive FPS"],
                ["openworld", "Open World"],
                ["story", "Story / RPG"],
                ["coop", "Co-op with Friends"],
                ["chill", "Chill"],
              ].map(([id, lbl]) => (
                <button key={id} type="button" className={`chip${recFilter === id ? " on" : ""}`} onClick={() => setRecFilter(id)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="gs-coach-grid">
              {filteredRecs.map((g) => (
                <div key={g.title} className="gs-rec-card">
                  <div className="gs-rec-top">
                    <strong>{g.title}</strong>
                    <span className="gs-save-tag free">{g.price}</span>
                  </div>
                  <small style={{ color: "var(--mute)" }}>🖥️ {g.specs}</small>
                  <p>{g.why}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LIVE PLAYER STATS LOOKUP */}
      {tab === "stats" && (
        <div className="gs-section">
          <div className="card gs-coach-form">
            <h3>🎯 Live Player Stats Lookup (Discord · VPS · Windows · Web)</h3>
            <div className="gs-form-grid">
              <label>
                <span>Game</span>
                <select value={lookupGame} onChange={(e) => setLookupGame(e.target.value)}>
                  <option value="genshin">✨ Genshin Impact (UID)</option>
                  <option value="minecraft">⛏️ Minecraft (Java Username)</option>
                  <option value="roblox">🟥 Roblox (Username)</option>
                  <option value="valorant">🎯 Valorant (Name#TAG)</option>
                  <option value="steam">🎮 Steam (SteamID64)</option>
                  <option value="clash">👑 Clash Royale (#TAG)</option>
                  <option value="cod">🪖 Call of Duty (Activision ID)</option>
                </select>
              </label>
              <label>
                <span>Player ID / Tag / UID</span>
                <input value={lookupHandle} onChange={(e) => setLookupHandle(e.target.value)} placeholder="e.g. 800000001 or Notch or TenZ#0505" />
              </label>
              <label>
                <span>Region (Optional)</span>
                <input value={lookupRegion} onChange={(e) => setLookupRegion(e.target.value)} placeholder="ap / na / eu" />
              </label>
            </div>
            <button type="button" className="btn btn-dual" style={{ marginTop: 12 }} onClick={runLiveLookup} disabled={lookupLoading}>
              <FiSliders /> {lookupLoading ? "Fetching Live Stats..." : "Fetch Live Stats"}
            </button>

            {lookupResult && (
              <div className="gs-lookup-result">
                {lookupResult.ok ? (
                  <div className="gs-compare-top">
                    {lookupResult.embed.thumbnail?.url && (
                      <img src={lookupResult.embed.thumbnail.url} alt="" className="gs-skin-thumb" />
                    )}
                    <div>
                      <h4>{lookupResult.embed.title}</h4>
                      {lookupResult.embed.description && <p>{lookupResult.embed.description}</p>}
                      <div className="gs-lookup-fields">
                        {(lookupResult.embed.fields || []).map((f) => (
                          <div key={f.name} className="gs-lookup-field">
                            <small>{f.name}</small>
                            <strong>{String(f.value).replace(/\*\*/g, "")}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="gs-error">{lookupResult.error}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default GameStatsHub;
