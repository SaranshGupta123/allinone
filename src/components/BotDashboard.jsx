import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiShield,
  FiLock,
  FiUnlock,
  FiLogOut,
  FiRefreshCw,
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiUserPlus,
  FiTrash2,
  FiAlertTriangle,
  FiSettings,
  FiActivity,
  FiServer,
} from "react-icons/fi";
import { FaDiscord, FaCrown } from "react-icons/fa";

import { OAUTH_CONFIG } from "../utils/oauth";
import { BOTS } from "../botData";
import "./BotDashboard.css";

const TOKEN_STORAGE_KEY = "battamiz_discord_token";
const TOKEN_EXP_KEY = "battamiz_discord_token_exp";
const LOCAL_STATE_KEY = "battamiz_local_panel_state_v1";

const BOT_API_URL = import.meta.env.VITE_BOT_API_URL || "";

const MODULE_META = [
  { key: "spam", label: "Anti-Spam & Flood", desc: "Blocks rapid message flooding & duplicate spam" },
  { key: "mentions", label: "Anti-Mass Mentions", desc: "Blocks @everyone/@here & 5+ mention raids" },
  { key: "links", label: "Anti-Scam & Invites", desc: "Deletes phishing links & invite spam" },
  { key: "channels", label: "Channel & Category Shield", desc: "Stops mass channel/category create, delete & rename" },
  { key: "roles", label: "Role & Duplicate Role Shield", desc: "Stops mass/duplicate role creation, deletion & admin escalation" },
  { key: "bans", label: "Anti-Mass Ban", desc: "Stops rogue moderators mass-banning members" },
  { key: "kicks", label: "Anti-Mass Kick", desc: "Stops rogue moderators mass-kicking members" },
  { key: "webhooks", label: "Anti-Webhook Nuke", desc: "Deletes unauthorized webhooks & punishes creator" },
  { key: "bots", label: "Anti-Bot Add", desc: "Blocks & removes unwhitelisted bots added by non-whitelisted users" },
  { key: "guild", label: "Server Settings Guard", desc: "Reverts unauthorized server rename & settings changes" },
  { key: "emojis", label: "Emoji & Sticker Shield", desc: "Stops mass emoji/sticker create & delete" },
];

const DEFAULT_SERVER_CONFIG = {
  enabled: true,
  punishment: "ban",
  lockdown: false,
  logChannelId: "",
  banStopped: false,
  modules: {
    spam: true,
    mentions: true,
    links: true,
    channels: true,
    roles: true,
    bans: true,
    kicks: true,
    webhooks: true,
    bots: true,
    guild: true,
    emojis: true,
  },
  panelWhitelist: [],
  antinukeWhitelist: [],
  logs: [],
};

const DEMO_USER = {
  id: "693808757112569877",
  username: "battamiz_admin",
  global_name: "Demo Admin",
  avatar: null,
};

const DEMO_GUILDS = [
  {
    id: "1527635730044813462",
    name: "Rainfall Community (Owner)",
    icon: null,
    isOwner: true,
    botPresent: true,
    isPanelWhitelisted: true,
    memberCount: 1420,
    banStopped: false,
  },
  {
    id: "998877665544332211",
    name: "Hinata Esports (Whitelisted Admin)",
    icon: null,
    isOwner: false,
    botPresent: true,
    isPanelWhitelisted: true,
    memberCount: 530,
    banStopped: false,
  },
  {
    id: "112233445566778899",
    name: "Partner Clan (Needs Owner Whitelist)",
    icon: null,
    isOwner: false,
    botPresent: true,
    isPanelWhitelisted: false,
    memberCount: 280,
    banStopped: false,
  },
  {
    id: "445566778899001122",
    name: "New Gaming Server (Invite Bot)",
    icon: null,
    isOwner: true,
    botPresent: false,
    isPanelWhitelisted: true,
    memberCount: null,
    banStopped: false,
  },
];

function getGuildIconUrl(guild) {
  if (!guild?.icon) return null;
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`;
}

function getUserAvatarUrl(user) {
  if (!user?.avatar) return null;
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
}

function buildServerInviteUrl(baseUrl, guildId) {
  return `${baseUrl}&guild_id=${guildId}&disable_guild_select=true`;
}

function loadLocalStore() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STATE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveLocalStore(data) {
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(data));
  } catch {}
}

function BotDashboard() {
  const [token, setToken] = useState(() => {
    const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const exp = Number(sessionStorage.getItem(TOKEN_EXP_KEY) || 0);
    if (saved && (!exp || Date.now() < exp)) return saved;
    return "";
  });

  const [demoMode, setDemoMode] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [user, setUser] = useState(null);
  const [guilds, setGuilds] = useState([]);
  const [selectedGuildId, setSelectedGuildId] = useState("");
  const [panelData, setPanelData] = useState(null);
  const [panelError, setPanelError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [newPanelAdminId, setNewPanelAdminId] = useState("");
  const [newShieldUserId, setNewShieldUserId] = useState("");

  const redirectUri = useMemo(
    () => `${window.location.origin}${window.location.pathname}`,
    [],
  );

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? "" : curr));
    }, 2800);
  }, []);

  const copyText = (text, key) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? "" : prev));
    }, 1800);
  };

  // Start Discord OAuth2 Implicit Login (identify + guilds)
  const startDiscordLogin = () => {
    const clientId = OAUTH_CONFIG.discord.clientId;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "token",
      scope: "identify guilds",
      prompt: "consent",
    });
    window.location.href = `https://discord.com/api/oauth2/authorize?${params.toString()}`;
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_EXP_KEY);
    setToken("");
    setDemoMode(false);
    setUser(null);
    setGuilds([]);
    setSelectedGuildId("");
    setPanelData(null);
    setPanelError(null);
  };

  // Load Discord User & Admin Guilds (prefers live antinuke.js API, gracefully falls back to direct Discord API)
  const fetchServers = useCallback(async () => {
    if (demoMode) {
      setUser(DEMO_USER);
      setGuilds(DEMO_GUILDS);
      setApiOnline(false);
      setError("");
      return;
    }

    if (!token) return;
    setLoading(true);
    setError("");

    const cleanApi = BOT_API_URL.replace(/\/+$/, "");
    let connectedLive = false;

    // 1. Try live Bot Dashboard API when VITE_BOT_API_URL is configured
    if (cleanApi) {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`${cleanApi}/api/guilds`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        clearTimeout(t);

        if (res.status === 401) {
          logout();
          setError("Discord session expired — please login again.");
          setLoading(false);
          return;
        }

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setGuilds(data.guilds || []);
          setApiOnline(true);
          connectedLive = true;
        }
      } catch {
        setApiOnline(false);
      }
    }

    // 2. Fallback: Fetch directly from official Discord API (works anywhere, even on static Netlify)
    if (!connectedLive) {
      try {
        const [uRes, gRes] = await Promise.all([
          fetch("https://discord.com/api/v10/users/@me", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("https://discord.com/api/v10/users/@me/guilds", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (uRes.status === 401 || gRes.status === 401) {
          logout();
          setError("Discord session expired — please sign in again.");
          setLoading(false);
          return;
        }

        if (!uRes.ok || !gRes.ok) {
          throw new Error("Could not load Discord servers right now (rate limit or network).");
        }

        const uData = await uRes.json();
        const gData = await gRes.json();
        const localStore = loadLocalStore();

        const adminOnly = (Array.isArray(gData) ? gData : [])
          .filter((g) => {
            try {
              return g.owner || (BigInt(g.permissions) & 0x8n) === 0x8n;
            } catch {
              return Boolean(g.owner);
            }
          })
          .map((g) => {
            const saved = localStore[g.id];
            const panelWl = saved?.panelWhitelist || [];
            const whitelisted =
              Boolean(g.owner) ||
              panelWl.some((item) => item.user_id === uData.id);
            return {
              id: g.id,
              name: g.name,
              icon: g.icon,
              isOwner: Boolean(g.owner),
              botPresent: true, // User can invite anytime via the card buttons
              isPanelWhitelisted: whitelisted,
              memberCount: null,
              banStopped: Boolean(saved?.banStopped),
            };
          });

        setUser(uData);
        setGuilds(adminOnly);
      } catch (err) {
        setError(err.message || "Failed to load Discord account.");
      }
    }

    setLoading(false);
  }, [token, demoMode]);

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  // Open selected server panel
  const openServerPanel = useCallback(
    async (guild) => {
      setSelectedGuildId(guild.id);
      setPanelError(null);
      setPanelData(null);

      if (!guild.botPresent) {
        setPanelError({ type: "not_invited", guild });
        return;
      }

      if (!guild.isOwner && !guild.isPanelWhitelisted) {
        setPanelError({
          type: "needs_whitelist",
          guild,
          ownerCommand: `%antinuke panel add ${user?.id || "<yourUserId>"}`,
        });
        return;
      }

      // Live API fetch
      if (apiOnline && BOT_API_URL && token && !demoMode) {
        try {
          const cleanApi = BOT_API_URL.replace(/\/+$/, "");
          const res = await fetch(`${cleanApi}/api/guilds/${guild.id}/panel`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json();
          if (res.status === 403 && data.needsOwnerWhitelist) {
            setPanelError({
              type: "needs_whitelist",
              guild,
              ownerCommand: data.ownerCommand,
            });
            return;
          }
          if (!res.ok) throw new Error(data.error || "Failed to load panel");
          setPanelData({
            guild: data.guild,
            isOwner: data.isOwner,
            config: data.config,
            banStopped: data.banStopped,
            antinukeWhitelist: data.antinukeWhitelist || [],
            panelWhitelist: data.panelWhitelist || [],
            channels: data.channels || [],
            logs: data.logs || [],
          });
          return;
        } catch (err) {
          setError(err.message);
        }
      }

      // Offline / Demo fallback state persisted locally
      const store = loadLocalStore();
      const saved = store[guild.id] || DEFAULT_SERVER_CONFIG;
      setPanelData({
        guild: { id: guild.id, name: guild.name, memberCount: guild.memberCount },
        isOwner: guild.isOwner,
        config: {
          enabled: saved.enabled ?? true,
          punishment: saved.punishment || "ban",
          lockdown: saved.lockdown ?? false,
          logChannelId: saved.logChannelId || "",
          modules: { ...DEFAULT_SERVER_CONFIG.modules, ...(saved.modules || {}) },
        },
        banStopped: Boolean(saved.banStopped),
        antinukeWhitelist: saved.antinukeWhitelist || [],
        panelWhitelist: saved.panelWhitelist || [],
        channels: [],
        logs: saved.logs || [],
      });
    },
    [apiOnline, token, user, demoMode],
  );

  // Save config updates (live API or local config + Discord sync command)
  const updateServerConfig = async (patch) => {
    if (!panelData) return;
    const guildId = panelData.guild.id;

    const nextConfig = {
      ...panelData.config,
      ...patch,
      modules: patch.modules
        ? { ...panelData.config.modules, ...patch.modules }
        : panelData.config.modules,
    };
    const nextBanStopped =
      typeof patch.banStopped === "boolean"
        ? patch.banStopped
        : panelData.banStopped;

    setPanelData((prev) => ({
      ...prev,
      config: nextConfig,
      banStopped: nextBanStopped,
    }));

    if (apiOnline && BOT_API_URL && token && !demoMode) {
      setSaving(true);
      try {
        const cleanApi = BOT_API_URL.replace(/\/+$/, "");
        const res = await fetch(`${cleanApi}/api/guilds/${guildId}/config`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            enabled: nextConfig.enabled,
            punishment: nextConfig.punishment,
            lockdown: nextConfig.lockdown,
            logChannelId: nextConfig.logChannelId || null,
            modules: nextConfig.modules,
            banStopped: nextBanStopped,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Save failed");
        }
        showToast("Synced live with Discord bot!");
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    } else {
      const store = loadLocalStore();
      store[guildId] = {
        ...(store[guildId] || DEFAULT_SERVER_CONFIG),
        ...nextConfig,
        banStopped: nextBanStopped,
        panelWhitelist: panelData.panelWhitelist,
        antinukeWhitelist: panelData.antinukeWhitelist,
      };
      saveLocalStore(store);
      showToast(
        demoMode
          ? "Updated in Demo Preview"
          : "Settings saved for this server",
      );
    }
  };

  // Owner Whitelist Add / Remove (for Website Panel access OR Anti-Nuke immunity)
  const modifyWhitelist = async (type, op, rawUserId) => {
    if (!panelData || !panelData.isOwner) return;
    const userId = String(rawUserId || "").replace(/\D/g, "");
    if (!/^\d{17,20}$/.test(userId)) {
      showToast("Enter a valid 17–20 digit Discord User ID");
      return;
    }

    const guildId = panelData.guild.id;

    if (apiOnline && BOT_API_URL && token && !demoMode) {
      setSaving(true);
      try {
        const cleanApi = BOT_API_URL.replace(/\/+$/, "");
        const res = await fetch(`${cleanApi}/api/guilds/${guildId}/whitelist`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ type, op, userId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Whitelist update failed");
        setPanelData((prev) => ({
          ...prev,
          panelWhitelist: data.panelWhitelist || [],
          antinukeWhitelist: data.antinukeWhitelist || [],
        }));
        showToast(
          op === "add"
            ? `Whitelisted ${userId} live on Discord!`
            : `Removed ${userId} from whitelist`,
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    } else {
      const listKey = type === "panel" ? "panelWhitelist" : "antinukeWhitelist";
      const curr = panelData[listKey] || [];
      const next =
        op === "add"
          ? curr.some((i) => i.user_id === userId)
            ? curr
            : [...curr, { user_id: userId, added_at: new Date().toISOString() }]
          : curr.filter((i) => i.user_id !== userId);

      setPanelData((prev) => ({ ...prev, [listKey]: next }));
      const store = loadLocalStore();
      store[guildId] = {
        ...(store[guildId] || DEFAULT_SERVER_CONFIG),
        ...panelData.config,
        banStopped: panelData.banStopped,
        panelWhitelist: type === "panel" ? next : panelData.panelWhitelist,
        antinukeWhitelist:
          type === "antinuke" ? next : panelData.antinukeWhitelist,
      };
      saveLocalStore(store);
      showToast(
        op === "add"
          ? `Added ${userId} to ${type} whitelist`
          : `Removed ${userId}`,
      );
    }

    if (type === "panel" && op === "add") setNewPanelAdminId("");
    if (type === "antinuke" && op === "add") setNewShieldUserId("");
  };

  // ================= UNAUTHENTICATED LOGIN VIEW =================
  if (!token && !demoMode) {
    return (
      <div className="dash-login-wrap">
        <div className="dash-login-card">
          <div className="dash-login-icon">
            <FaDiscord />
          </div>
          <h3>Discord Server Control Panel</h3>
          <p className="dash-login-desc">
            Sign in with Discord to view every server where you have{" "}
            <strong>Administrator</strong> permission, invite{" "}
            <strong>Bot 1</strong> &amp; <strong>Bot 2</strong> directly to
            that server, manage <strong>Anti-Nuke protection</strong>, and
            control <strong>Server Owner Panel Whitelists</strong>.
          </p>

          <div className="dash-login-steps">
            <div>
              <strong>1. Login with Discord</strong>
              <span>Detects all servers where you are Owner or Admin</span>
            </div>
            <div>
              <strong>2. Invite Bot to Your Server</strong>
              <span>One-click server-targeted OAuth2 invite for Bot 1 &amp; Bot 2</span>
            </div>
            <div>
              <strong>3. Owner Whitelist Gate</strong>
              <span>Server Owner unlocks instantly &amp; whitelists admins to use the panel</span>
            </div>
          </div>

          <div className="dash-login-actions">
            <button
              type="button"
              className="btn btn-dual dash-discord-btn"
              onClick={startDiscordLogin}
            >
              <FaDiscord aria-hidden="true" />
              <span>Login with Discord</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= LOGGED-IN DASHBOARD VIEW =================
  return (
    <div className="dash-root">
      {toast && <div className="dash-toast">{toast}</div>}

      {/* Top User & API Connection Bar */}
      <div className="dash-topbar">
        <div className="dash-user-info">
          {getUserAvatarUrl(user) ? (
            <img
              src={getUserAvatarUrl(user)}
              alt={user.username}
              className="dash-avatar"
              width={44}
              height={44}
            />
          ) : (
            <div className="dash-avatar-fallback">
              <FaDiscord />
            </div>
          )}
          <div>
            <div className="dash-user-name">
              <strong>{user?.global_name || user?.username || "Discord User"}</strong>
              {demoMode && <span className="dash-demo-tag">DEMO PREVIEW</span>}
            </div>
            <span className="dash-user-sub">
              ID: <code>{user?.id}</code> · {guilds.length} Admin Server(s)
            </span>
          </div>
        </div>

        <div className="dash-topbar-controls">
          <div className={`dash-api-pill ${apiOnline ? "online" : "offline"}`}>
            <span className="dash-dot" />
            <span>
              {apiOnline ? "Live Bot Sync Connected" : "Discord Connected"}
            </span>
          </div>

          <button
            type="button"
            className="bot-cmd-copy"
            onClick={fetchServers}
            title="Refresh servers"
          >
            <FiRefreshCw />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="dash-logout-btn"
            onClick={logout}
            title="Sign out"
          >
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="dash-alert error">
          <FiAlertTriangle />
          <span>{error}</span>
        </div>
      )}

      {/* Admin Servers Grid */}
      <div className="dash-section-head">
        <h3>
          <FiServer aria-hidden="true" /> Your Admin &amp; Owned Discord Servers
        </h3>
        <span>Only servers where you have Administrator permission are shown</span>
      </div>

      {loading ? (
        <div className="empty">Loading your Discord Admin servers…</div>
      ) : guilds.length === 0 ? (
        <div className="empty">
          No servers found where you have Administrator permission.
        </div>
      ) : (
        <div className="dash-servers-grid">
          {guilds.map((g) => {
            const iconUrl = getGuildIconUrl(g);
            const isSelected = selectedGuildId === g.id;
            const accessUnlocked = g.isOwner || g.isPanelWhitelisted;

            return (
              <article
                key={g.id}
                className={`dash-server-card ${isSelected ? "selected" : ""}`}
              >
                <div className="dash-server-top">
                  {iconUrl ? (
                    <img
                      src={iconUrl}
                      alt={g.name}
                      className="dash-server-icon"
                      width={48}
                      height={48}
                    />
                  ) : (
                    <div className="dash-server-icon-fallback">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="dash-server-meta">
                    <h4>{g.name}</h4>
                    <div className="dash-server-badges">
                      {g.isOwner ? (
                        <span className="dash-badge owner">
                          <FaCrown /> Owner
                        </span>
                      ) : (
                        <span className="dash-badge admin">
                          <FiShield /> Admin
                        </span>
                      )}

                      {!g.botPresent ? (
                        <span className="dash-badge warn">Bot Not Invited</span>
                      ) : accessUnlocked ? (
                        <span className="dash-badge ok">
                          <FiUnlock /> Panel Unlocked
                        </span>
                      ) : (
                        <span className="dash-badge locked">
                          <FiLock /> Owner Whitelist Needed
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="dash-server-actions">
                  {g.botPresent ? (
                    <button
                      type="button"
                      className={
                        accessUnlocked
                          ? "btn btn-dual dash-open-btn"
                          : "btn ghost btn-cyan dash-open-btn"
                      }
                      onClick={() => openServerPanel(g)}
                    >
                      <FiSettings aria-hidden="true" />
                      <span>
                        {accessUnlocked ? "Open Control Panel" : "Check Access"}
                      </span>
                    </button>
                  ) : (
                    <a
                      href={buildServerInviteUrl(BOTS[0].inviteUrl, g.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-dual dash-open-btn"
                    >
                      <FaDiscord aria-hidden="true" />
                      <span>Invite Bot 1 Here</span>
                      <FiExternalLink aria-hidden="true" />
                    </a>
                  )}

                  <div className="dash-server-invite-row">
                    <a
                      href={buildServerInviteUrl(BOTS[0].inviteUrl, g.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dash-mini-invite"
                    >
                      + Bot 1
                    </a>
                    <a
                      href={buildServerInviteUrl(BOTS[1].inviteUrl, g.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dash-mini-invite cyan"
                    >
                      + Bot 2
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ================= ACCESS GATE: OWNER WHITELIST REQUIRED ================= */}
      {panelError?.type === "needs_whitelist" && (
        <div className="dash-gate-card">
          <div className="dash-gate-icon">
            <FiLock />
          </div>
          <h3>Server Owner Whitelist Required for {panelError.guild.name}</h3>
          <p>
            You are an <strong>Administrator</strong> in this server, but for
            maximum Anti-Nuke security the <strong>Server Owner</strong> must
            first whitelist your Discord ID before you can control the bots from
            the website panel.
          </p>

          <div className="dash-gate-cmd">
            <span>Ask the Server Owner to run this command in Discord:</span>
            <div className="dash-uri-row">
              <code>{panelError.ownerCommand}</code>
              <button
                type="button"
                className="bot-cmd-copy"
                onClick={() =>
                  copyText(panelError.ownerCommand, "owner-wl-cmd")
                }
              >
                {copiedKey === "owner-wl-cmd" ? <FiCheck /> : <FiCopy />}
                <span>
                  {copiedKey === "owner-wl-cmd" ? "Copied!" : "Copy Command"}
                </span>
              </button>
            </div>
          </div>

          <p className="dash-gate-hint">
            Or the Server Owner can log into this Website Panel and add your ID (
            <code>{user?.id}</code>) under{" "}
            <strong>Owner Whitelist Manager</strong>.
          </p>
        </div>
      )}

      {/* ================= ACTIVE SERVER CONTROL PANEL ================= */}
      {panelData && (
        <div className="dash-panel-shell">
          <div className="dash-panel-header">
            <div>
              <span className="bot-pill pill-blue">
                {panelData.isOwner
                  ? "👑 Server Owner Full Access"
                  : "✅ Owner-Whitelisted Admin Access"}
              </span>
              <h3>{panelData.guild.name} — Bot &amp; Anti-Nuke Panel</h3>
            </div>
            <div className="dash-panel-header-actions">
              <button
                type="button"
                className={`dash-toggle-pill ${panelData.config.enabled ? "on" : "off"}`}
                disabled={saving}
                onClick={() =>
                  updateServerConfig({ enabled: !panelData.config.enabled })
                }
              >
                <FiShield />
                <span>
                  Anti-Nuke Shield: {panelData.config.enabled ? "ARMED" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                className={`dash-toggle-pill danger ${panelData.config.lockdown ? "on" : "off"}`}
                disabled={saving}
                onClick={() =>
                  updateServerConfig({ lockdown: !panelData.config.lockdown })
                }
              >
                {panelData.config.lockdown ? <FiLock /> : <FiUnlock />}
                <span>
                  Panic Lockdown: {panelData.config.lockdown ? "LOCKED" : "OFF"}
                </span>
              </button>
            </div>
          </div>

          {/* Core Controls Row: Punishment, Log Channel & ban.js Per-Server Toggle */}
          <div className="dash-controls-row">
            <div className="dash-control-box">
              <label>Nuker Auto-Punishment</label>
              <div className="dash-punish-pills">
                {["ban", "kick", "strip", "timeout"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`chip ${panelData.config.punishment === mode ? "on" : ""}`}
                    onClick={() => updateServerConfig({ punishment: mode })}
                  >
                    {mode.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="dash-control-box">
              <label>ban.js Status (This Server Only)</label>
              <div className="dash-ban-toggle-row">
                <button
                  type="button"
                  className={`dash-toggle-pill ${!panelData.banStopped ? "on" : "off"}`}
                  onClick={() =>
                    updateServerConfig({ banStopped: !panelData.banStopped })
                  }
                >
                  <span>
                    {panelData.banStopped
                      ? "🛑 ban.js STOPPED in this server"
                      : "🟢 ban.js ACTIVE in this server"}
                  </span>
                </button>
              </div>
            </div>

            {panelData.channels?.length > 0 && (
              <div className="dash-control-box">
                <label htmlFor="dash-log-channel">Security Logs Channel</label>
                <select
                  id="dash-log-channel"
                  className="dash-select"
                  value={panelData.config.logChannelId || ""}
                  onChange={(e) =>
                    updateServerConfig({ logChannelId: e.target.value || null })
                  }
                >
                  <option value="">-- Select #security-logs --</option>
                  {panelData.channels.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      #{ch.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 11 Anti-Nuke Protection Modules Grid */}
          <div className="dash-subsection">
            <h4>
              <FiShield /> Anti-Nuke Protection Modules (11 Shields)
            </h4>
            <div className="dash-modules-grid">
              {MODULE_META.map((mod) => {
                const isOn = Boolean(panelData.config.modules?.[mod.key]);
                return (
                  <div
                    key={mod.key}
                    className={`dash-mod-card ${isOn ? "active" : ""}`}
                  >
                    <div>
                      <strong>{mod.label}</strong>
                      <p>{mod.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      className={`dash-switch ${isOn ? "on" : ""}`}
                      onClick={() =>
                        updateServerConfig({
                          modules: { [mod.key]: !isOn },
                        })
                      }
                    >
                      <span className="dash-switch-thumb" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Owner Whitelist Manager (Panel Whitelist + Anti-Nuke Whitelist) */}
          <div className="dash-whitelists-grid">
            {/* Website Panel Whitelist */}
            <div className="dash-wl-box">
              <div className="dash-wl-head">
                <h4>
                  <FiUserPlus /> Website Panel Whitelist
                </h4>
                <span className="bot-pill pill-blue">
                  {panelData.isOwner ? "Owner Can Edit" : "Owner Managed"}
                </span>
              </div>
              <p className="dash-wl-desc">
                Server Admins must be whitelisted here by the Server Owner to
                access this server&apos;s website control panel.
              </p>

              {panelData.isOwner && (
                <div className="dash-wl-form">
                  <input
                    type="text"
                    placeholder="Discord User ID (e.g. 693808757112569877)"
                    value={newPanelAdminId}
                    onChange={(e) => setNewPanelAdminId(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-cyan dash-wl-add-btn"
                    onClick={() =>
                      modifyWhitelist("panel", "add", newPanelAdminId)
                    }
                  >
                    Add Admin
                  </button>
                </div>
              )}

              <ul className="dash-wl-list">
                {(panelData.panelWhitelist || []).length === 0 ? (
                  <li className="dash-wl-empty">
                    Only the Server Owner currently has panel access.
                  </li>
                ) : (
                  panelData.panelWhitelist.map((item) => (
                    <li key={item.user_id}>
                      <code>{item.user_id}</code>
                      {panelData.isOwner && (
                        <button
                          type="button"
                          className="dash-wl-remove"
                          onClick={() =>
                            modifyWhitelist("panel", "remove", item.user_id)
                          }
                          aria-label={`Remove ${item.user_id}`}
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>

            {/* Anti-Nuke Shield Immunity Whitelist */}
            <div className="dash-wl-box">
              <div className="dash-wl-head">
                <h4>
                  <FiShield /> Anti-Nuke Immunity Whitelist
                </h4>
                <span className="bot-pill pill-red">
                  {panelData.isOwner ? "Owner Can Edit" : "Owner Managed"}
                </span>
              </div>
              <p className="dash-wl-desc">
                Trusted admins &amp; bots exempt from Anti-Nuke triggers (Server
                Owner is always immune).
              </p>

              {panelData.isOwner && (
                <div className="dash-wl-form">
                  <input
                    type="text"
                    placeholder="Discord User / Bot ID"
                    value={newShieldUserId}
                    onChange={(e) => setNewShieldUserId(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn dash-wl-add-btn"
                    onClick={() =>
                      modifyWhitelist("antinuke", "add", newShieldUserId)
                    }
                  >
                    Whitelist
                  </button>
                </div>
              )}

              <ul className="dash-wl-list">
                {(panelData.antinukeWhitelist || []).length === 0 ? (
                  <li className="dash-wl-empty">
                    No extra users whitelisted yet (Server Owner is auto-whitelisted).
                  </li>
                ) : (
                  panelData.antinukeWhitelist.map((item) => (
                    <li key={item.user_id}>
                      <code>{item.user_id}</code>
                      {panelData.isOwner && (
                        <button
                          type="button"
                          className="dash-wl-remove"
                          onClick={() =>
                            modifyWhitelist("antinuke", "remove", item.user_id)
                          }
                          aria-label={`Remove ${item.user_id}`}
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>

          {/* Security Incident Logs */}
          <div className="dash-subsection">
            <h4>
              <FiActivity /> Recent Security Logs
            </h4>
            {panelData.logs?.length ? (
              <div className="dash-logs-list">
                {panelData.logs.map((log) => (
                  <div key={log.id} className="dash-log-row">
                    <strong>{log.action}</strong>
                    <span>{log.details}</span>
                    <code>{log.punishment}</code>
                  </div>
                ))}
              </div>
            ) : (
              <p className="dash-wl-empty">
                No security incidents recorded yet for this server.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default BotDashboard;
