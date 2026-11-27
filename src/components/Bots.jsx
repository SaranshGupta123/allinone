import { useMemo, useState } from "react";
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
} from "react-icons/fi";
import { FaDiscord } from "react-icons/fa";

import { BOTS, BOT_COMMANDS, BOT_DOCS_SECTIONS } from "../botData";
import BotDashboard from "./BotDashboard";
import "./Bots.css";

const SUB_TABS = [
  { id: "dashboard", label: "Login & Control Panel", icon: FiSliders },
  { id: "commands", label: "Commands", icon: FiTerminal },
  { id: "about", label: "About Bots", icon: FiInfo },
  { id: "docs", label: "Docs & Setup", icon: FiBookOpen },
  { id: "invite", label: "Invite & Perms", icon: FiUserPlus },
];

const BOT_FILTERS = [
  { id: "all", label: "All Bots" },
  { id: "bot1", label: "Bot 1 (Core & AI)" },
  { id: "bot2", label: "Bot 2 (Utility & Tags)" },
  { id: "rainfall", label: "Rainfall Music" },
];

const ACCESS_FILTERS = ["All", "Admin", "Public", "Whitelist"];

function Bots({ initialQuery = "" }) {
  const [activeTab, setActiveTab] = useState(() => {
    if (
      window.location.hash.includes("tab=dashboard") ||
      sessionStorage.getItem("battamiz_discord_token")
    ) {
      return "dashboard";
    }
    return "dashboard";
  });
  const [search, setSearch] = useState(initialQuery);
  const [botFilter, setBotFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [accessFilter, setAccessFilter] = useState("All");
  const [copiedId, setCopiedId] = useState("");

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

  const copyText = (text, id) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? "" : prev));
    }, 1800);
  };

  return (
    <section className="bots-page">
      {/* Header Hero */}
      <div className="bots-hero">
        <div className="bots-hero-badge">
          <FaDiscord aria-hidden="true" />
          <span>Discord Bot Suite · Node.js + discord.js v14</span>
        </div>

        <h1 className="bots-hero-title">
          BattamizDill &amp; Rainfall{" "}
          <span className="hero-gradient-text">Bot Command Hub</span>
        </h1>

        <p className="bots-hero-sub">
          Everything for <strong>Bot 1</strong> and <strong>Bot 2</strong> in
          one place — searchable commands, architecture breakdown, step-by-step
          setup docs, and direct Discord invite links.
        </p>

        {/* Quick Stats */}
        <div className="bots-kpi-row">
          <div className="bots-kpi">
            <strong>2 Live Bots</strong>
            <span>Dual-token architecture</span>
          </div>
          <div className="bots-kpi">
            <strong>{BOT_COMMANDS.length}+ Entries</strong>
            <span>Prefix (%) &amp; Slash (/)</span>
          </div>
          <div className="bots-kpi">
            <strong>20 JS Modules</strong>
            <span>SQLite + Gemini AI + Anti-Nuke</span>
          </div>
          <div className="bots-kpi">
            <strong>24/7 Ready</strong>
            <span>Persistent auto-sync</span>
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
                  {bot.shortName} · Prefix {bot.prefix}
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

      {/* ================= TAB 1: COMMANDS ================= */}
      {activeTab === "commands" && (
        <div className="bots-panel">
          <div className="bots-toolbar">
            <label className="bots-search-box">
              <FiSearch aria-hidden="true" />
              <input
                type="search"
                placeholder="Search commands, examples, or .js file (e.g. %giveaway, /panel, ai.js)..."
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
                      <span className={`meta-badge meta-access-${item.access.toLowerCase()}`}>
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
                Workload is cleanly split across <strong>Bot 1</strong> (Core
                Community, Gemini AI, Giveaways, Invites, 24/7 Lofi, Sticky &amp;
                Welcome) and <strong>Bot 2</strong> (Server Tag Rewards, Quiz
                Verification Panels, Live Minecraft Status, Polls, Purge,
                Unicode Channel Search &amp; Leave Logs) so heavy tasks never
                slow down moderation or slash commands.
              </p>
            </article>

            <article className="bot-info-card">
              <div className="bot-info-icon blue">
                <FiLayers />
              </div>
              <h3>Persistent Storage &amp; Restart Safety</h3>
              <p>
                Built with <strong>better-sqlite3 (WAL mode)</strong> for invite
                tracking (<code>invites.sqlite</code>) and leave logs (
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
              <h3>Admin-First Security Model</h3>
              <p>
                Administrative, configuration, AI, and moderation commands
                enforce Discord <strong>Administrator</strong> permission checks
                plus owner/whitelist guards for Lofi voice control. Public
                utility commands (<code>%vanity</code>, <code>/poll</code>, and{" "}
                <strong>Rainfall Music</strong>) stay open for everyone.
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
