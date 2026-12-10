import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiSearch,
  FiX,
  FiCopy,
  FiCheck,
  FiExternalLink,
  FiTerminal,
  FiBookOpen,
  FiInfo,
  FiUserPlus,
  FiShield,
  FiCpu,
  FiLayers,
  FiCode,
  FiSliders,
  FiActivity,
  FiZap,
} from "react-icons/fi";
import { FaDiscord } from "react-icons/fa";

import { BOTS, BOT_COMMANDS, BOT_DOCS_SECTIONS } from "../botData";
import BotDashboard from "./BotDashboard";
import "./Bots.css";

const BOT_API_URL = import.meta.env.VITE_BOT_API_URL || "";

const SUB_TABS = [
  { id: "dashboard", label: "Login & Control Panel", icon: FiSliders },
  { id: "commands", label: "Commands", icon: FiTerminal },
  { id: "about", label: "About Bots", icon: FiInfo },
  { id: "docs", label: "Docs & Setup", icon: FiBookOpen },
  { id: "invite", label: "Invite & Perms", icon: FiUserPlus },
];

const BOT_FILTERS = [
  { id: "all", label: "All Bots" },
  { id: "bot1", label: "Bot 1 (Core & Anti-Nuke)" },
  { id: "bot2", label: "Bot 2 (Utility & Tags)" },
  { id: "rainfall", label: "Rainfall Music" },
];

const ACCESS_FILTERS = ["All", "Public", "Mod", "Admin", "Whitelist"];

const DISCORD_PREVIEWS = [
  {
    id: "antinuke",
    label: "🛡️ Anti-Nuke Alert",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#security-logs",
    commandUsed: "Triggered automatically by antinuke.js",
    color: "#ff1e4b",
    title: "🛡️ Anti-Nuke Triggered — Duplicate Role Creation Spam",
    description:
      "Created **3** duplicate roles rapidly (role: `nuked-by-raid`). Rogue roles deleted immediately.",
    fields: [
      { name: "👤 Executor", value: "@raider_99 (918273645512009123)", inline: true },
      { name: "⚡ Action Taken", value: "🔨 Banned + Roles Purged", inline: true },
      { name: "⏱️ Response Time", value: "142 ms", inline: true },
    ],
    footer: "Rainfall Community • BattamizDill Anti-Nuke Shield • Today at 22:41",
    reactions: [],
    buttons: [],
  },
  {
    id: "aigen",
    label: "🎨 AI Image & Video",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#ai-studio",
    commandUsed: "/imagine prompt:Midnight neon samurai city style:anime",
    color: "#d946ef",
    title: "🎨 AI Image Generated (Imagen 4 / Veo 3)",
    description:
      "**Prompt:** Midnight neon samurai city with crimson & electric blue rain reflections.\nAlso supports `/animate` for Text-to-Video and Image-to-Video MP4 rendering!",
    fields: [
      { name: "📐 Aspect", value: "16:9", inline: true },
      { name: "✨ Style", value: "Anime / Midnight Neon", inline: true },
      { name: "🤖 Model", value: "imagen-4.0-generate-001", inline: true },
    ],
    footer: "Requested by Saransh • Click Regenerate to re-roll",
    reactions: [],
    buttons: [{ label: "🔄 Regenerate", style: "success" }],
  },
  {
    id: "giveaway",
    label: "🎉 Giveaway",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#giveaways",
    commandUsed: "%giveaway 1h Discord Nitro Boost",
    color: "#5865f2",
    title: "🎁 Prize: Discord Nitro Boost",
    description:
      "Click the 🎉 reaction below to enter! Make sure your DMs are open in case you win.",
    fields: [
      { name: "👑 Hosted By", value: "@Saransh", inline: true },
      { name: "⏳ Ends In", value: "in 59 minutes", inline: true },
      { name: "🏆 Winners", value: "1", inline: true },
    ],
    footer: "Giveaway ID: 849201 • Persisted across restarts",
    reactions: [{ emoji: "🎉", count: 84 }],
    buttons: [],
  },
  {
    id: "minecraft",
    label: "⛏️ Minecraft Status",
    botName: "Rainfall Utility",
    botBadge: "BOT 2",
    channel: "#mc-status",
    commandUsed: "/mcstatus setup edition:Java address:play.rainfall.gg",
    color: "#22c55e",
    title: "🟢 Rainfall SMP — Server Online",
    description: "Auto-refreshes every 60 seconds via `api.mcstatus.io`.",
    fields: [
      { name: "🌐 Address", value: "play.rainfall.gg", inline: true },
      { name: "👥 Players", value: "47 / 100", inline: true },
      { name: "📦 Version", value: "Paper 1.21.4", inline: true },
      { name: "⏱️ Tracked Uptime", value: "14d 6h 22m", inline: true },
    ],
    footer: "Java Edition • Live Status Panel",
    reactions: [],
    buttons: [],
  },
  {
    id: "quiz",
    label: "📝 Quiz Verification",
    botName: "Rainfall Utility",
    botBadge: "BOT 2",
    channel: "#verify",
    commandUsed: "/panel post panel:Verification channel:#verify",
    color: "#00e5ff",
    title: "Server Rules & Verification Quiz",
    description:
      "1. Respect every community member.\n2. No spam, raids, or phishing links.\n3. Pass the 3-question quiz to unlock @Verified automatically.",
    fields: [
      { name: "🎯 Passing Score", value: "3 / 3 points", inline: true },
      { name: "🏅 Reward Role", value: "@Verified", inline: true },
      { name: "⏳ Retry Cooldown", value: "10 minutes on fail", inline: true },
    ],
    footer: "3 question(s) • Rolesgiving.js interactive panel",
    reactions: [],
    buttons: [{ label: "Start Verification Quiz", style: "success" }],
  },
  {
    id: "tags",
    label: "🏷️ Tag Rewards",
    botName: "Rainfall Utility",
    botBadge: "BOT 2",
    channel: "#tag-log",
    commandUsed: "%status (gifpic2.js Server Tag Engine)",
    color: "#4fc3f7",
    title: "🌧️ Rainfall Community — Server Tag Status",
    description:
      "Automatically grants reward roles when a member equips your server's Discord Tag and sweeps every 5 minutes.",
    fields: [
      { name: "🏷️ Tag Holders", value: "128 members", inline: true },
      { name: "🔄 Auto-Remove", value: "Yes (Enabled)", inline: true },
      { name: "📜 Events Logged", value: "642 / 1,000", inline: true },
    ],
    footer: "Health: ✅ Manage Roles • ✅ View Audit Log • ✅ Synced",
    reactions: [],
    buttons: [],
  },
  {
    id: "invites",
    label: "📨 Invites Leaderboard",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#admin-logs",
    commandUsed: "/invites all (SQLite WAL Tracker)",
    color: "#a855f7",
    title: "📊 Invite Leaderboard",
    description:
      "1. **saransh** • 64 invites\n2. **hinata_dev** • 41 invites\n3. **midnight_mod** • 29 invites\n4. **rainfall_vip** • 18 invites",
    fields: [
      { name: "🛡️ Anti-Duplicate", value: "Active (SQLite WAL)", inline: true },
      { name: "🌎 Tracking Mode", value: "Server + Global Lifetime", inline: true },
    ],
    footer: "Rainfall Community • Top 25",
    reactions: [],
    buttons: [],
  },
  {
    id: "gamestats",
    label: "🎯 Gaming Stats",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#🎯-gaming-stats",
    commandUsed: "%gamer @Saransh (modules/gameStats.js)",
    color: "#38bdf8",
    title: "🪪 Saransh's Connected Gaming Profile",
    description:
      "• 🎯 **Valorant:** `TenZ#0505` (AP)\n• ✨ **Genshin Impact:** `800000001` (AR 60 · Abyss 12-3)\n• ⛏️ **Minecraft:** `Notch` (Java 3D Skin)\n• 🟥 **Roblox:** `Builderman` ✅",
    fields: [
      { name: "🔌 Zero-Key Live APIs", value: "Genshin · Minecraft · Roblox", inline: true },
      { name: "🏆 Squad Directory", value: "%gamers val · %gamers mc", inline: true },
    ],
    footer: "Click any button below to fetch live stats • %gconnect to add games",
    reactions: [],
    buttons: [
      { label: "✨ Live Genshin", style: "primary" },
      { label: "⛏️ Live Minecraft", style: "success" },
    ],
  },
  {
    id: "drawing",
    label: "🎨 Pixel Art & r/place",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#🎨-drawing",
    commandUsed: "%draw 16 / %place (Pure-JS PNG Engine)",
    color: "#ec4899",
    title: "🎨 Interactive Pixel Studio (16×16) & Server r/place (32×32)",
    description:
      "Artist: @Saransh · Cursor: **(8, 8)** · Brush: 🩷 **Pink**\nPure Node.js `zlib` PNG renderer — zero native dependencies, 16-color palette, Flood Fill, Undo & Community Art Gallery!",
    fields: [
      { name: "🗺️ Server r/place", value: "32×32 Shared SQLite Canvas", inline: true },
      { name: "🖼️ Vector Script", value: "%canvas bg; circle; rect; line", inline: true },
    ],
    footer: "Save masterpieces to %gallery with ❤️ Likes",
    reactions: [{ emoji: "❤️", count: 32 }],
    buttons: [
      { label: "🖌️ Paint", style: "primary" },
      { label: "💾 Save Art", style: "success" },
    ],
  },
  {
    id: "channels",
    label: "📡 Dedicated Channels",
    botName: "Battamiz Core",
    botBadge: "BOT 1",
    channel: "#admin-setup",
    commandUsed: "%setchannel create all (34 Bot Routes)",
    color: "#22c55e",
    title: "✅ Dedicated Bot Channels Ready! (24 Modules · 34 Routes)",
    description:
      "• `aiassistant` → #🤖-ai-assistant ✅\n• `voicetotext` → #🎙️-voice-to-text ✅\n• `gamestats` → #🎯-gaming-stats ✅\n• `memes` → #😂-memes ✅ · `shipping` → #💘-shipping ✅\n• `confessions` → #🤫-confessions ✅ · `drawing` → #🎨-drawing ✅",
    fields: [
      { name: "🔒 Strict Lock Mode", value: "%setchannel lock all on", inline: true },
      { name: "🟢 Suite Health", value: "%botstatus (SuiteGuard ON)", inline: true },
    ],
    footer: "Every bot throws messages ONLY in its own channel",
    reactions: [],
    buttons: [],
  },
];

function formatUptime(sec) {
  if (!sec || sec < 60) return `${sec || 0}s`;
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function Bots({ initialQuery = "" }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState(initialQuery);
  const [botFilter, setBotFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [accessFilter, setAccessFilter] = useState("All");
  const [copiedId, setCopiedId] = useState("");
  const [previewId, setPreviewId] = useState("antinuke");
  const [liveHealth, setLiveHealth] = useState(null);
  const searchInputRef = useRef(null);

  // Fetch real live telemetry from antinuke.js API when VITE_BOT_API_URL is set
  useEffect(() => {
    const cleanApi = BOT_API_URL.replace(/\/+$/, "");
    if (!cleanApi) return;

    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    fetch(`${cleanApi}/api/health`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok) {
          setLiveHealth(data);
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Keyboard shortcut: press "/" inside Commands tab to focus command search
  useEffect(() => {
    const onKey = (e) => {
      if (
        e.key === "/" &&
        activeTab === "commands" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTab]);

  const categories = useMemo(
    () => ["All", ...new Set(BOT_COMMANDS.map((c) => c.category))],
    [],
  );

  const filteredCommands = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BOT_COMMANDS.filter((item) => {
      if (botFilter !== "all" && item.bot !== botFilter) return false;
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }
      if (accessFilter !== "All" && item.access !== accessFilter) return false;
      if (!q) return true;
      return (
        item.cmd.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q) ||
        item.file.toLowerCase().includes(q)
      );
    });
  }, [search, botFilter, categoryFilter, accessFilter]);

  const activePreview = useMemo(
    () =>
      DISCORD_PREVIEWS.find((p) => p.id === previewId) || DISCORD_PREVIEWS[0],
    [previewId],
  );

  const copyText = (text, id) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? "" : prev));
    }, 1800);
  };

  return (
    <section className="bots-page">
      {/* Live Telemetry Bar */}
      <div className="bots-telemetry-strip">
        <div className="bots-telemetry-left">
          <span className="live-pulse-dot" aria-hidden="true" />
          <strong>
            {liveHealth?.botTag
              ? `${liveHealth.botTag} · Online`
              : "BattamizDill × Rainfall Suite · Operational"}
          </strong>
          <span className="bots-telemetry-tag">discord.js v14</span>
        </div>

        <div className="bots-telemetry-metrics">
          <span>
            <FiZap aria-hidden="true" />
            {liveHealth ? `${liveHealth.pingMs} ms WS` : "Low-Latency Gateway"}
          </span>
          <span>
            <FiShield aria-hidden="true" />
            {liveHealth
              ? `${liveHealth.blockedIncidentsTotal} Threats Logged`
              : "11 Anti-Nuke Shields"}
          </span>
          {liveHealth?.guildsCount ? (
            <span>
              <FiActivity aria-hidden="true" />
              {liveHealth.guildsCount} Guilds ·{" "}
              {(liveHealth.totalMembers || 0).toLocaleString()} Members · Up{" "}
              {formatUptime(liveHealth.uptimeSec)}
            </span>
          ) : (
            <span>
              <FiActivity aria-hidden="true" />
              24/7 SQLite WAL Persistence
            </span>
          )}
        </div>
      </div>

      {/* Header Hero */}
      <div className="bots-hero">
        <div className="bots-hero-badge">
          <FaDiscord aria-hidden="true" />
          <span>Official Discord Bot Platform · Anti-Nuke · AI · Utility</span>
        </div>

        <h1 className="bots-hero-title">
          BattamizDill &amp; Rainfall{" "}
          <span className="hero-gradient-text">Bot Command Hub</span>
        </h1>

        <p className="bots-hero-sub">
          Everything for <strong>Bot 1</strong> and <strong>Bot 2</strong> in
          one finished platform — Discord OAuth2 server control panel with
          owner-first whitelisting, real-time 11-layer Anti-Nuke protection,
          live embed previews, searchable commands, and step-by-step docs.
        </p>

        {/* Quick Stats */}
        <div className="bots-kpi-row">
          <div className="bots-kpi">
            <strong>2 Live Bots</strong>
            <span>Dual-token isolation</span>
          </div>
          <div className="bots-kpi">
            <strong>{BOT_COMMANDS.length}+ Commands</strong>
            <span>Prefix (%) &amp; Slash (/)</span>
          </div>
          <div className="bots-kpi">
            <strong>11 Shields</strong>
            <span>Real-time Anti-Nuke</span>
          </div>
          <div className="bots-kpi">
            <strong>21 JS Modules</strong>
            <span>SQLite + Gemini AI + Veo/Imagen</span>
          </div>
        </div>
      </div>

      {/* Quick Invite Strip for Bot 1 & Bot 2 */}
      <div className="bots-invite-grid">
        {BOTS.map((bot) => (
          <article key={bot.id} className={`bot-hero-card accent-${bot.accent}`}>
            <div className="bot-hero-card-top">
              <div>
                <span className={`bot-pill pill-${bot.accent}`}>
                  <span className="bot-online-mini" /> {bot.shortName} · Prefix{" "}
                  {bot.prefix}
                </span>
                <h2>{bot.name}</h2>
                <p className="bot-card-badge">{bot.badge}</p>
              </div>
              <span className="bot-client-id">ID: {bot.clientId}</span>
            </div>

            <p className="bot-card-desc">{bot.tagline}</p>

            <ul className="bot-highlight-list">
              {bot.highlights.map((hl) => (
                <li key={hl}>{hl}</li>
              ))}
            </ul>

            <div className="bot-card-actions">
              <a
                href={bot.inviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  bot.accent === "red"
                    ? "btn btn-dual bot-action-btn"
                    : "btn btn-cyan bot-action-btn"
                }
              >
                <FaDiscord aria-hidden="true" />
                <span>Invite {bot.shortName}</span>
                <FiExternalLink aria-hidden="true" />
              </a>

              <button
                type="button"
                className="bot-copy-btn"
                onClick={() => copyText(bot.inviteUrl, `invite-${bot.id}`)}
              >
                {copiedId === `invite-${bot.id}` ? <FiCheck /> : <FiCopy />}
                <span>
                  {copiedId === `invite-${bot.id}`
                    ? "Copied Invite!"
                    : "Copy Link"}
                </span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Section Sub-Navigation Tabs */}
      <div className="bots-subtabs" role="tablist" aria-label="Bot hub sections">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`bots-subtab ${isActive ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= TAB 0: DISCORD LOGIN & SERVER CONTROL PANEL ================= */}
      {activeTab === "dashboard" && (
        <div className="bots-panel">
          <BotDashboard />
        </div>
      )}

      {/* ================= TAB 1: COMMANDS + DISCORD LIVE PREVIEW ================= */}
      {activeTab === "commands" && (
        <div className="bots-panel">
          {/* Authentic Interactive Discord Embed Preview */}
          <div className="discord-sim-card">
            <div className="discord-sim-header">
              <div>
                <span className="bot-pill pill-blue">Live Discord UI Preview</span>
                <h3>See How Your Bots Look Inside Discord</h3>
              </div>
              <div className="discord-sim-tabs">
                {DISCORD_PREVIEWS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`discord-sim-pill ${previewId === p.id ? "on" : ""}`}
                    onClick={() => setPreviewId(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="discord-chat-canvas">
              <div className="discord-channel-bar">
                <span className="discord-hash">#</span>
                <strong>{activePreview.channel.replace(/^#/, "")}</strong>
                <span className="discord-cmd-trigger">
                  {activePreview.commandUsed}
                </span>
              </div>

              <div className="discord-msg-row">
                <div className="discord-bot-avatar">
                  <FaDiscord />
                </div>
                <div className="discord-msg-body">
                  <div className="discord-msg-author">
                    <strong>{activePreview.botName}</strong>
                    <span className="discord-app-tag">✓ APP</span>
                    <span className="discord-msg-time">Today at 22:41</span>
                  </div>

                  <div
                    className="discord-embed"
                    style={{ borderLeftColor: activePreview.color }}
                  >
                    <div className="discord-embed-title">
                      {activePreview.title}
                    </div>
                    <p className="discord-embed-desc">
                      {activePreview.description}
                    </p>
                    <div className="discord-embed-fields">
                      {activePreview.fields.map((f) => (
                        <div key={f.name} className="discord-embed-field">
                          <span className="discord-field-name">{f.name}</span>
                          <span className="discord-field-val">{f.value}</span>
                        </div>
                      ))}
                    </div>
                    <div className="discord-embed-footer">
                      {activePreview.footer}
                    </div>
                  </div>

                  {activePreview.buttons.length > 0 && (
                    <div className="discord-action-row">
                      {activePreview.buttons.map((b) => (
                        <span
                          key={b.label}
                          className={`discord-btn-mock ${b.style}`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {activePreview.reactions.length > 0 && (
                    <div className="discord-reactions-row">
                      {activePreview.reactions.map((r) => (
                        <span key={r.emoji} className="discord-reaction-chip">
                          {r.emoji} <b>{r.count}</b>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bots-toolbar">
            <label className="bots-search-box">
              <FiSearch aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                placeholder='Search commands, examples, or .js file (press "/" to focus)...'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search bot commands"
              />
              {search && (
                <button
                  type="button"
                  className="bots-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear command search"
                >
                  <FiX />
                </button>
              )}
            </label>

            <div className="bots-filter-group">
              {BOT_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${botFilter === f.id ? "on" : ""}`}
                  onClick={() => setBotFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bots-secondary-filters">
            <div className="chips" style={{ marginBottom: 0 }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip ${categoryFilter === cat ? "on" : ""}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="bots-access-pills">
              {ACCESS_FILTERS.map((acc) => (
                <button
                  key={acc}
                  type="button"
                  className={`bots-access-pill ${accessFilter === acc ? "on" : ""}`}
                  onClick={() => setAccessFilter(acc)}
                >
                  {acc === "All" ? "Any Access" : acc}
                </button>
              ))}
            </div>
          </div>

          <div className="bots-results-bar">
            <span>
              Showing <strong>{filteredCommands.length}</strong> of{" "}
              {BOT_COMMANDS.length} command entries
            </span>
            {(search ||
              botFilter !== "all" ||
              categoryFilter !== "All" ||
              accessFilter !== "All") && (
              <button
                type="button"
                className="bots-reset-link"
                onClick={() => {
                  setSearch("");
                  setBotFilter("all");
                  setCategoryFilter("All");
                  setAccessFilter("All");
                }}
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredCommands.length ? (
            <div className="bots-cmd-grid">
              {filteredCommands.map((item) => {
                const copyKey = `cmd-${item.cmd}-${item.file}`;
                const botLabel =
                  item.bot === "bot1"
                    ? "Bot 1"
                    : item.bot === "bot2"
                      ? "Bot 2"
                      : "Rainfall Music";

                return (
                  <article key={copyKey} className="bot-cmd-card">
                    <div className="bot-cmd-head">
                      <code className="bot-cmd-syntax">{item.cmd}</code>
                      <button
                        type="button"
                        className="bot-cmd-copy"
                        onClick={() => copyText(item.example, copyKey)}
                        title="Copy example command"
                        aria-label={`Copy ${item.example}`}
                      >
                        {copiedId === copyKey ? <FiCheck /> : <FiCopy />}
                        <span>{copiedId === copyKey ? "Copied" : "Copy"}</span>
                      </button>
                    </div>

                    <p className="bot-cmd-desc">{item.desc}</p>

                    <div className="bot-cmd-example">
                      <span>Example:</span>
                      <code>{item.example}</code>
                    </div>

                    <div className="bot-cmd-meta">
                      <span className={`meta-badge meta-${item.bot}`}>
                        {botLabel}
                      </span>
                      <span
                        className={`meta-badge meta-access-${item.access.toLowerCase()}`}
                      >
                        {item.access}
                      </span>
                      <span className="meta-badge meta-cat">{item.category}</span>
                      <span className="meta-badge meta-file">{item.file}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty">
              No commands match your current search or filters. Try clearing a
              filter!
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: ABOUT BOTS ================= */}
      {activeTab === "about" && (
        <div className="bots-panel">
          <div className="bots-about-grid">
            <article className="bot-info-card">
              <div className="bot-info-icon red">
                <FiCpu />
              </div>
              <h3>Dual-Bot Modular Architecture</h3>
              <p>
                Workload is cleanly split across <strong>Bot 1</strong> (11-Shield
                Anti-Nuke + REST API, Gemini AI, Giveaways, Invites, 24/7 Lofi,
                Sticky &amp; Welcome) and <strong>Bot 2</strong> (Server Tag
                Rewards, Quiz Verification Panels, Live Minecraft Status, Polls,
                Purge, Unicode Channel Search &amp; Leave Logs) so heavy tasks
                never slow down moderation or slash commands.
              </p>
            </article>

            <article className="bot-info-card">
              <div className="bot-info-icon blue">
                <FiLayers />
              </div>
              <h3>Persistent Storage &amp; Restart Safety</h3>
              <p>
                Built with <strong>better-sqlite3 (WAL mode)</strong> for
                anti-nuke configs &amp; audit logs (<code>antinuke.sqlite</code>),
                invite tracking (<code>invites.sqlite</code>), and leave logs (
                <code>servers.sqlite</code>), atomic JSON writes for server tag
                tracking (<code>data.json</code>), restart-resilient timers for
                giveaways (<code>giveaways.json</code>), and vector memory
                storage (<code>memory.json</code>).
              </p>
            </article>

            <article className="bot-info-card">
              <div className="bot-info-icon purple">
                <FiShield />
              </div>
              <h3>Owner-First Security Model</h3>
              <p>
                Server Owners are always supreme. Administrative, configuration,
                AI, and moderation commands enforce Discord{" "}
                <strong>Administrator</strong> checks, while the Web Control
                Panel enforces an explicit <strong>Owner Whitelist</strong> so
                only Server Owner-approved admins can modify server shields.
              </p>
            </article>
          </div>

          <h3 className="bots-section-heading">
            <FiCode aria-hidden="true" /> Merged JavaScript Modules
          </h3>

          <div className="bots-modules-split">
            {BOTS.map((bot) => (
              <div key={bot.id} className="bot-module-box">
                <div className="bot-module-box-head">
                  <h4>{bot.name}</h4>
                  <span className={`bot-pill pill-${bot.accent}`}>
                    {bot.modules.length} JS Files
                  </span>
                </div>
                <ul className="bot-module-list">
                  {bot.modules.map((mod) => (
                    <li key={mod.file}>
                      <code>{mod.file}</code>
                      <span>{mod.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3: DOCS & SETUP ================= */}
      {activeTab === "docs" && (
        <div className="bots-panel">
          <div className="bots-docs-list">
            {BOT_DOCS_SECTIONS.map((sec) => (
              <article key={sec.id} className="bot-doc-card">
                <div className="bot-doc-head">
                  <h3>{sec.title}</h3>
                  <span className="bot-doc-badge">{sec.badge}</span>
                </div>

                <p className="bot-doc-summary">{sec.summary}</p>

                {sec.steps && (
                  <ol className="bot-doc-steps">
                    {sec.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}

                {sec.code && (
                  <div className="bot-doc-code-wrap">
                    <div className="bot-doc-code-bar">
                      <span>Commands</span>
                      <button
                        type="button"
                        className="bot-cmd-copy"
                        onClick={() => copyText(sec.code, `doc-${sec.id}`)}
                      >
                        {copiedId === `doc-${sec.id}` ? (
                          <FiCheck />
                        ) : (
                          <FiCopy />
                        )}
                        <span>
                          {copiedId === `doc-${sec.id}` ? "Copied" : "Copy"}
                        </span>
                      </button>
                    </div>
                    <pre className="bot-doc-code">
                      <code>{sec.code}</code>
                    </pre>
                  </div>
                )}

                {sec.notes && (
                  <ul className="bot-doc-notes">
                    {sec.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4: INVITE & PERMISSIONS ================= */}
      {activeTab === "invite" && (
        <div className="bots-panel">
          <div className="bots-invite-detail-grid">
            {BOTS.map((bot) => (
              <article
                key={bot.id}
                className={`bot-invite-detail-card accent-${bot.accent}`}
              >
                <span className={`bot-pill pill-${bot.accent}`}>
                  {bot.shortName} · Official OAuth2
                </span>
                <h3>{bot.name}</h3>

                <div className="bot-meta-kv">
                  <div>
                    <span>Client ID</span>
                    <code>{bot.clientId}</code>
                  </div>
                  <div>
                    <span>Permissions Integer</span>
                    <code>8 (Administrator)</code>
                  </div>
                  <div>
                    <span>OAuth2 Scope</span>
                    <code>bot</code>
                  </div>
                  <div>
                    <span>Prefix &amp; Commands</span>
                    <code>{bot.prefix}</code>
                  </div>
                </div>

                <div className="bot-invite-url-box">
                  <code>{bot.inviteUrl}</code>
                </div>

                <div className="bot-card-actions">
                  <a
                    href={bot.inviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      bot.accent === "red"
                        ? "btn btn-dual bot-action-btn"
                        : "btn btn-cyan bot-action-btn"
                    }
                  >
                    <FaDiscord aria-hidden="true" />
                    <span>Authorize {bot.shortName}</span>
                    <FiExternalLink aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    className="bot-copy-btn"
                    onClick={() => copyText(bot.inviteUrl, `perm-${bot.id}`)}
                  >
                    {copiedId === `perm-${bot.id}` ? <FiCheck /> : <FiCopy />}
                    <span>
                      {copiedId === `perm-${bot.id}`
                        ? "Copied!"
                        : "Copy OAuth URL"}
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          <article className="bot-doc-card" style={{ marginTop: 22 }}>
            <div className="bot-doc-head">
              <h3>Need Help or Custom Bot Features?</h3>
              <span className="bot-doc-badge">Support</span>
            </div>
            <p className="bot-doc-summary">
              Join the Rainfall Discord community for live support, feature
              requests, or custom server automation built by Saransh.
            </p>
            <div className="bot-card-actions" style={{ marginTop: 14 }}>
              <a
                href="https://discord.gg/rainfall"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-dual bot-action-btn"
              >
                <FaDiscord aria-hidden="true" />
                <span>Join Support Server</span>
                <FiExternalLink aria-hidden="true" />
              </a>
              <a href="#collaborate" className="btn ghost btn-cyan bot-action-btn">
                <span>Request Custom Bot</span>
              </a>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}

export default Bots;
