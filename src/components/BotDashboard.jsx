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
  FiSearch,
  FiSliders,
  FiSend,
  FiZap,
  FiTerminal,
  FiUsers,
  FiHash,
  FiHardDrive,
  FiMessageSquare,
  FiAward,
} from "react-icons/fi";
import { FaDiscord, FaCrown } from "react-icons/fa";

import { OAUTH_CONFIG } from "../utils/oauth";
import { createOAuthState } from "../utils/security";
import { BOTS } from "../botData";
import BotSuiteTabs from "./BotSuiteTabs";
import "./BotDashboard.css";

const TOKEN_STORAGE_KEY = "battamiz_discord_token";
const TOKEN_EXP_KEY = "battamiz_discord_token_exp";
const LOCAL_STATE_KEY = "battamiz_local_panel_state_v1";
const DEFAULT_GLOBAL_WHITELIST_IDS = new Set(["644230438746980355"]);

const BOT_API_URL = import.meta.env.VITE_BOT_API_URL || "";

const MODULE_META = [
  {
    key: "spam",
    label: "Anti-Spam & Flood",
    desc: "Blocks rapid message flooding & duplicate spam",
    limitKey: "spamCount",
    limitLabel: "Max msgs / 5s",
    min: 3,
    max: 15,
  },
  {
    key: "mentions",
    label: "Anti-Mass Mentions",
    desc: "Blocks @everyone/@here & mass mention raids",
    limitKey: "mentionLimit",
    limitLabel: "Max mentions / msg",
    min: 2,
    max: 15,
  },
  {
    key: "links",
    label: "Anti-Scam & Invites",
    desc: "Deletes phishing links & invite spam automatically",
  },
  {
    key: "channels",
    label: "Channel & Category Shield",
    desc: "Stops mass channel/category create, delete & rename",
    limitKey: "channelLimit",
    limitLabel: "Max actions / 12s",
    min: 1,
    max: 10,
  },
  {
    key: "roles",
    label: "Role & Duplicate Role Shield",
    desc: "Stops mass/duplicate role creation, deletion & admin escalation",
    limitKey: "roleLimit",
    limitLabel: "Max actions / 12s",
    min: 1,
    max: 10,
  },
  {
    key: "bans",
    label: "Anti-Mass Ban",
    desc: "Stops rogue moderators mass-banning members",
    limitKey: "banLimit",
    limitLabel: "Max bans / 15s",
    min: 1,
    max: 10,
  },
  {
    key: "kicks",
    label: "Anti-Mass Kick",
    desc: "Stops rogue moderators mass-kicking members",
    limitKey: "kickLimit",
    limitLabel: "Max kicks / 15s",
    min: 1,
    max: 10,
  },
  {
    key: "webhooks",
    label: "Anti-Webhook Nuke",
    desc: "Deletes unauthorized webhooks & punishes creator",
    limitKey: "webhookLimit",
    limitLabel: "Max edits / 12s",
    min: 1,
    max: 8,
  },
  {
    key: "bots",
    label: "Anti-Bot Add",
    desc: "Blocks & removes unwhitelisted bots added by non-whitelisted users",
  },
  {
    key: "guild",
    label: "Server Settings Guard",
    desc: "Reverts unauthorized server rename & settings changes",
  },
  {
    key: "emojis",
    label: "Emoji & Sticker Shield",
    desc: "Stops mass emoji/sticker create & delete",
    limitKey: "emojiLimit",
    limitLabel: "Max actions / 15s",
    min: 2,
    max: 15,
  },
];

const DEFAULT_LIMITS = {
  spamCount: 6,
  mentionLimit: 5,
  channelLimit: 3,
  roleLimit: 3,
  banLimit: 3,
  kickLimit: 3,
  webhookLimit: 2,
  emojiLimit: 4,
};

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
  limits: { ...DEFAULT_LIMITS },
  panelWhitelist: [],
  antinukeWhitelist: [],
  logs: [],
};

const PANEL_TABS = [
  { id: "overview", label: "Overview & Actions", icon: FiActivity },
  { id: "shields", label: "11 Shields & Limits", icon: FiShield },
  { id: "whitelists", label: "Whitelists & Roles", icon: FiUsers },
  { id: "backups", label: "Backups & Recovery", icon: FiHardDrive },
  { id: "tickets_vc", label: "Tickets & Temp VC", icon: FiMessageSquare },
  { id: "mod_verify", label: "Mod & Verify Gate", icon: FiSliders },
  { id: "leveling", label: "XP & Leaderboard", icon: FiAward },
  { id: "embed_auto", label: "Embeds & Auto-Reply", icon: FiSend },
  { id: "logs", label: "Audit Logs & Sync", icon: FiTerminal },
];

function getGuildIconUrl(guild) {
  if (!guild?.icon) return null;
  const ext = String(guild.icon).startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${ext}?size=128`;
}

function getUserAvatarUrl(user) {
  if (!user?.avatar) return null;
  const ext = String(user.avatar).startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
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

function computeSecurityScore(config) {
  if (!config) return 0;
  let score = 0;
  if (config.enabled) score += 20;
  if (config.logChannelId) score += 15;
  if (config.punishment === "ban") score += 15;
  else if (config.punishment === "kick" || config.punishment === "strip") score += 12;
  else score += 8;

  const mods = config.modules || {};
  const enabledCount = MODULE_META.filter((m) => Boolean(mods[m.key])).length;
  score += Math.round((enabledCount / MODULE_META.length) * 50);
  return Math.min(100, score);
}

function formatFeatureTag(feat) {
  const map = {
    VANITY_URL: "Vanity URL",
    COMMUNITY: "Community",
    PARTNERED: "Partnered",
    VERIFIED: "Verified",
    DISCOVERABLE: "Discoverable",
    ANIMATED_ICON: "Animated Icon",
  };
  return map[feat] || null;
}

function BotDashboard() {
  const [token, setToken] = useState(() => {
    const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const exp = Number(sessionStorage.getItem(TOKEN_EXP_KEY) || 0);
    if (saved && (!exp || Date.now() < exp)) return saved;
    return "";
  });

  const [apiOnline, setApiOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [user, setUser] = useState(null);
  const [guilds, setGuilds] = useState([]);
  const [serverSearch, setServerSearch] = useState("");
  const [serverFilter, setServerFilter] = useState("all"); // all | owner | admin
  const [selectedGuildId, setSelectedGuildId] = useState("");
  const [panelTab, setPanelTab] = useState("overview");
  const [panelData, setPanelData] = useState(null);
  const [panelError, setPanelError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [newPanelAdminId, setNewPanelAdminId] = useState("");
  const [newShieldUserId, setNewShieldUserId] = useState("");
  const [modTargetId, setModTargetId] = useState("");
  const [modDuration, setModDuration] = useState("10m");
  const [modReason, setModReason] = useState("");
  const [logSearch, setLogSearch] = useState("");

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

  // Start Discord OAuth2 Implicit Login (identify + guilds) with CSRF state nonce
  const startDiscordLogin = () => {
    const clientId = OAUTH_CONFIG.discord.clientId;
    const state = createOAuthState();
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "token",
      scope: "identify guilds",
      state,
      prompt: "consent",
    });
    window.location.href = `https://discord.com/api/oauth2/authorize?${params.toString()}`;
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_EXP_KEY);
    setToken("");
    setUser(null);
    setGuilds([]);
    setSelectedGuildId("");
    setPanelData(null);
    setPanelError(null);
  };

  // Load Discord User & Admin Guilds
  const fetchServers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");

    const cleanApi = BOT_API_URL.replace(/\/+$/, "");
    let connectedLive = false;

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
          throw new Error(
            "Could not load Discord servers right now. Please try again in a moment.",
          );
        }

        const uData = await uRes.json();
        const gData = await gRes.json();
        const localStore = loadLocalStore();

        const isDefaultGlobal = DEFAULT_GLOBAL_WHITELIST_IDS.has(String(uData.id));
        const adminOnly = (Array.isArray(gData) ? gData : [])
          .filter((g) => {
            if (isDefaultGlobal) return true;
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
              isDefaultGlobal ||
              panelWl.some((item) => item.user_id === uData.id);
            return {
              id: g.id,
              name: g.name,
              icon: g.icon,
              features: Array.isArray(g.features) ? g.features : [],
              isOwner: Boolean(g.owner) || isDefaultGlobal,
              botPresent: true,
              isPanelWhitelisted: whitelisted,
              memberCount: null,
              boostTier: 0,
              shieldArmed: saved?.enabled ?? true,
              lockdownActive: Boolean(saved?.lockdown),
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
  }, [token]);

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  const filteredGuilds = useMemo(() => {
    const q = serverSearch.trim().toLowerCase();
    return guilds.filter((g) => {
      if (serverFilter === "owner" && !g.isOwner) return false;
      if (serverFilter === "admin" && g.isOwner) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.id.includes(q);
    });
  }, [guilds, serverSearch, serverFilter]);

  // Open selected server panel
  const openServerPanel = useCallback(
    async (guild) => {
      setSelectedGuildId(guild.id);
      setPanelError(null);
      setPanelData(null);
      setPanelTab("overview");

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

      if (apiOnline && BOT_API_URL && token) {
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
            config: {
              ...data.config,
              limits: { ...DEFAULT_LIMITS, ...(data.config?.limits || {}) },
            },
            banStopped: data.banStopped,
            antinukeWhitelist: data.antinukeWhitelist || [],
            panelWhitelist: data.panelWhitelist || [],
            channels: data.channels || [],
            roles: data.roles || [],
            logs: data.logs || [],
          });
          return;
        } catch (err) {
          setError(err.message);
        }
      }

      const store = loadLocalStore();
      const saved = store[guild.id] || DEFAULT_SERVER_CONFIG;
      setPanelData({
        guild: {
          id: guild.id,
          name: guild.name,
          icon: guild.icon,
          features: guild.features || [],
          ownerTag: guild.isOwner ? user?.global_name || user?.username : null,
          memberCount: guild.memberCount,
        },
        isOwner: guild.isOwner,
        config: {
          enabled: saved.enabled ?? true,
          punishment: saved.punishment || "ban",
          lockdown: saved.lockdown ?? false,
          logChannelId: saved.logChannelId || "",
          modules: { ...DEFAULT_SERVER_CONFIG.modules, ...(saved.modules || {}) },
          limits: { ...DEFAULT_LIMITS, ...(saved.limits || {}) },
        },
        banStopped: Boolean(saved.banStopped),
        antinukeWhitelist: saved.antinukeWhitelist || [],
        panelWhitelist: saved.panelWhitelist || [],
        channels: [],
        roles: [],
        logs: saved.logs || [],
      });
    },
    [apiOnline, token, user],
  );

  // Save config updates
  const updateServerConfig = async (patch) => {
    if (!panelData) return;
    const guildId = panelData.guild.id;

    const nextConfig = {
      ...panelData.config,
      ...patch,
      modules: patch.modules
        ? { ...panelData.config.modules, ...patch.modules }
        : panelData.config.modules,
      limits: patch.limits
        ? { ...panelData.config.limits, ...patch.limits }
        : panelData.config.limits,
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

    if (apiOnline && BOT_API_URL && token) {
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
            limits: nextConfig.limits,
            banStopped: nextBanStopped,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Save failed");
        }
        showToast("Synced live with Discord!");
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
      showToast("Saved server configuration");
    }
  };

  // Presets: Max Fortress vs Balanced
  const applyPreset = (preset) => {
    if (preset === "fortress") {
      const allOn = {};
      MODULE_META.forEach((m) => {
        allOn[m.key] = true;
      });
      updateServerConfig({
        enabled: true,
        punishment: "ban",
        modules: allOn,
        limits: {
          spamCount: 5,
          mentionLimit: 4,
          channelLimit: 2,
          roleLimit: 2,
          banLimit: 2,
          kickLimit: 2,
          webhookLimit: 1,
          emojiLimit: 3,
        },
      });
      showToast("Applied Max Fortress preset (all 11 shields + strict limits)");
    } else {
      updateServerConfig({
        enabled: true,
        punishment: "strip",
        limits: { ...DEFAULT_LIMITS },
      });
      showToast("Applied Balanced preset (strip roles + standard limits)");
    }
  };

  // Owner Whitelist Add / Remove / Auto-Whitelist All Bots
  const modifyWhitelist = async (type, op, rawUserId = "") => {
    if (!panelData || !panelData.isOwner) return;
    const guildId = panelData.guild.id;

    if (op !== "addbots") {
      const userId = String(rawUserId || "").replace(/\D/g, "");
      if (!/^\d{17,20}$/.test(userId)) {
        showToast("Enter a valid 17–20 digit Discord User ID");
        return;
      }
      rawUserId = userId;
    }

    if (apiOnline && BOT_API_URL && token) {
      setSaving(true);
      try {
        const cleanApi = BOT_API_URL.replace(/\/+$/, "");
        const res = await fetch(`${cleanApi}/api/guilds/${guildId}/whitelist`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ type, op, userId: rawUserId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Whitelist update failed");
        setPanelData((prev) => ({
          ...prev,
          panelWhitelist: data.panelWhitelist || [],
          antinukeWhitelist: data.antinukeWhitelist || [],
        }));
        showToast(
          op === "addbots"
            ? `Auto-whitelisted ${data.addedBots || 0} server bot(s)!`
            : op === "add"
              ? `Whitelisted ${rawUserId} live on Discord!`
              : `Removed ${rawUserId} from whitelist`,
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    } else {
      if (op === "addbots") {
        copyText("%antinuke whitelist addbots", "addbots-cmd");
        showToast("Copied %antinuke whitelist addbots — run in Discord!");
        return;
      }
      const listKey = type === "panel" ? "panelWhitelist" : "antinukeWhitelist";
      const curr = panelData[listKey] || [];
      const next =
        op === "add"
          ? curr.some((i) => i.user_id === rawUserId)
            ? curr
            : [...curr, { user_id: rawUserId, added_at: new Date().toISOString() }]
          : curr.filter((i) => i.user_id !== rawUserId);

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
          ? `Added ${rawUserId} to ${type} whitelist`
          : `Removed ${rawUserId}`,
      );
    }

    if (type === "panel" && op === "add") setNewPanelAdminId("");
    if (type === "antinuke" && op === "add") setNewShieldUserId("");
  };

  // Send Test Security Alert to #security-logs
  const sendTestAlert = async () => {
    if (!panelData || !apiOnline || !BOT_API_URL || !token) return;
    setSaving(true);
    try {
      const cleanApi = BOT_API_URL.replace(/\/+$/, "");
      const res = await fetch(
        `${cleanApi}/api/guilds/${panelData.guild.id}/test-log`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Test alert failed");
      setPanelData((prev) => ({ ...prev, logs: data.logs || prev.logs }));
      showToast("Test security alert delivered to Discord!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Execute Quick Moderation Action (Ban or Timeout by User ID)
  const runQuickMod = async (op) => {
    const cleanId = modTargetId.replace(/\D/g, "");
    if (!/^\d{17,20}$/.test(cleanId)) {
      showToast("Enter a valid 17–20 digit Discord User ID");
      return;
    }

    if (apiOnline && BOT_API_URL && token && panelData) {
      setSaving(true);
      try {
        const cleanApi = BOT_API_URL.replace(/\/+$/, "");
        const res = await fetch(
          `${cleanApi}/api/guilds/${panelData.guild.id}/quick-action`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              op,
              userId: cleanId,
              duration: modDuration,
              reason: modReason,
            }),
          },
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Action failed");
        setPanelData((prev) => ({ ...prev, logs: data.logs || prev.logs }));
        setModTargetId("");
        setModReason("");
        showToast(data.message || "Moderation action executed!");
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    } else {
      const cmd =
        op === "ban"
          ? `%ban ${cleanId}`
          : `%antinuke t ${cleanId} ${modDuration || "10m"}`;
      copyText(cmd, `quick-${op}`);
      showToast(`Copied "${cmd}" — paste in your Discord server!`);
    }
  };

  const securityScore = useMemo(
    () => computeSecurityScore(panelData?.config),
    [panelData],
  );

  const scoreLabel =
    securityScore >= 90
      ? { text: "FORTRESS", cls: "fortress" }
      : securityScore >= 70
        ? { text: "STRONG", cls: "strong" }
        : securityScore >= 45
          ? { text: "MODERATE", cls: "moderate" }
          : { text: "AT RISK", cls: "risk" };

  // Auto-generated Discord sync commands reflecting current panel state
  const generatedSyncCommands = useMemo(() => {
    if (!panelData) return "";
    const lines = [
      `%antinuke ${panelData.config.enabled ? "on" : "off"}`,
      `%antinuke punish ${panelData.config.punishment}`,
      panelData.banStopped ? "%banstop" : "%banstart",
    ];
    for (const m of MODULE_META) {
      if (!panelData.config.modules?.[m.key]) {
        lines.push(`%antinuke toggle ${m.key} off`);
      }
    }
    for (const w of panelData.panelWhitelist || []) {
      lines.push(`%antinuke panel add ${w.user_id}`);
    }
    return lines.join("\n");
  }, [panelData]);

  const filteredLogs = useMemo(() => {
    const logs = panelData?.logs || [];
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.action || "").toLowerCase().includes(q) ||
        (l.details || "").toLowerCase().includes(q) ||
        (l.executor_tag || "").toLowerCase().includes(q) ||
        (l.punishment || "").toLowerCase().includes(q),
    );
  }, [panelData, logSearch]);

  // ================= UNAUTHENTICATED LOGIN VIEW =================
  if (!token) {
    return (
      <div className="dash-login-wrap">
        <div className="dash-login-card">
          <div className="dash-login-icon">
            <FaDiscord />
          </div>
          <h3>Discord Server Control Panel</h3>
          <p className="dash-login-desc">
            Sign in with Discord to fetch every server where you hold{" "}
            <strong>Administrator</strong> permission, invite{" "}
            <strong>Bot 1</strong> &amp; <strong>Bot 2</strong> directly to
            that server, configure all <strong>11 Anti-Nuke shields</strong> &amp;
            thresholds, and manage{" "}
            <strong>Server Owner Panel Whitelists</strong>.
          </p>

          <div className="dash-login-steps">
            <div>
              <strong>1. Sign In with Discord</strong>
              <span>Fetches your real Discord profile &amp; Admin/Owned servers</span>
            </div>
            <div>
              <strong>2. One-Click Server Invite</strong>
              <span>Pre-selects your exact server for Bot 1 &amp; Bot 2 OAuth</span>
            </div>
            <div>
              <strong>3. Owner Whitelist Security</strong>
              <span>Server Owner unlocks immediately &amp; approves admins for panel access</span>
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

      {/* Top User Profile Bar */}
      <div className="dash-topbar">
        <div className="dash-user-info">
          {getUserAvatarUrl(user) ? (
            <img
              src={getUserAvatarUrl(user)}
              alt={user.username}
              className="dash-avatar"
              width={46}
              height={46}
            />
          ) : (
            <div className="dash-avatar-fallback">
              <FaDiscord />
            </div>
          )}
          <div>
            <div className="dash-user-name">
              <strong>
                {user?.global_name || user?.username || "Discord User"}
              </strong>
              {user?.username && user?.global_name && (
                <span className="dash-handle">@{user.username}</span>
              )}
            </div>
            <span className="dash-user-sub">
              ID: <code>{user?.id}</code> ·{" "}
              <strong>{guilds.filter((g) => g.isOwner).length}</strong> Owned ·{" "}
              <strong>{guilds.length}</strong> Admin Server(s)
            </span>
          </div>
        </div>

        <div className="dash-topbar-controls">
          <div className={`dash-api-pill ${apiOnline ? "online" : "offline"}`}>
            <span className="dash-dot" />
            <span>
              {apiOnline ? "Live Bot Sync Active" : "Discord OAuth Connected"}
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
          <button
            type="button"
            className="dash-alert-close"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Admin Servers Header + Filter/Search */}
      <div className="dash-servers-toolbar">
        <div className="dash-section-head">
          <h3>
            <FiServer aria-hidden="true" /> Your Admin &amp; Owned Servers
          </h3>
          <span>
            Showing {filteredGuilds.length} of {guilds.length} Admin servers
          </span>
        </div>

        <div className="dash-server-filters">
          <label className="dash-mini-search">
            <FiSearch aria-hidden="true" />
            <input
              type="search"
              placeholder="Filter servers..."
              value={serverSearch}
              onChange={(e) => setServerSearch(e.target.value)}
            />
          </label>
          <div className="dash-filter-pills">
            {[
              ["all", "All"],
              ["owner", "Owner 👑"],
              ["admin", "Admin 🛡️"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${serverFilter === id ? "on" : ""}`}
                onClick={() => setServerFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty">Fetching your Discord Admin servers…</div>
      ) : filteredGuilds.length === 0 ? (
        <div className="empty">
          No matching servers found where you have Administrator permission.
        </div>
      ) : (
        <div className="dash-servers-grid">
          {filteredGuilds.map((g) => {
            const iconUrl = getGuildIconUrl(g);
            const isSelected = selectedGuildId === g.id;
            const accessUnlocked = g.isOwner || g.isPanelWhitelisted;
            const featureLabels = (g.features || [])
              .map(formatFeatureTag)
              .filter(Boolean)
              .slice(0, 2);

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
                      width={50}
                      height={50}
                      loading="lazy"
                    />
                  ) : (
                    <div className="dash-server-icon-fallback">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="dash-server-meta">
                    <h4 title={g.name}>{g.name}</h4>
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
                          <FiLock /> Whitelist Needed
                        </span>
                      )}

                      {g.memberCount ? (
                        <span className="dash-badge neutral">
                          {g.memberCount.toLocaleString()} members
                        </span>
                      ) : null}

                      {featureLabels.map((fl) => (
                        <span key={fl} className="dash-badge feat">
                          {fl}
                        </span>
                      ))}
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
                        {accessUnlocked ? "Manage Server Panel" : "Check Access"}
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
                      + Invite Bot 1
                    </a>
                    <a
                      href={buildServerInviteUrl(BOTS[1].inviteUrl, g.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dash-mini-invite cyan"
                    >
                      + Invite Bot 2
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
            Anti-Nuke safety the <strong>Server Owner</strong> must whitelist
            your Discord ID before you can unlock this server&apos;s control
            panel.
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
            Or the Server Owner can sign in here and add your User ID (
            <code>{user?.id}</code>) under{" "}
            <strong>Whitelists &amp; Roles</strong>.
          </p>
        </div>
      )}

      {/* ================= ACTIVE SERVER CONTROL PANEL ================= */}
      {panelData && (
        <div className="dash-panel-shell">
          {/* Panel Header + Security Score Meter */}
          <div className="dash-panel-header">
            <div className="dash-panel-title-block">
              <span className="bot-pill pill-blue">
                {panelData.isOwner
                  ? "👑 Server Owner Full Access"
                  : "✅ Owner-Whitelisted Admin Access"}
              </span>
              <h3>{panelData.guild.name}</h3>
              <span className="dash-panel-guild-id">
                Server ID: <code>{panelData.guild.id}</code>
                {panelData.guild.ownerTag && (
                  <>
                    {" "}
                    · Owner: <strong>{panelData.guild.ownerTag}</strong>
                  </>
                )}
              </span>
            </div>

            {/* Security Score Widget */}
            <div className={`dash-score-card ${scoreLabel.cls}`}>
              <div className="dash-score-top">
                <span>Security Score</span>
                <strong className="dash-score-grade">{scoreLabel.text}</strong>
              </div>
              <div className="dash-score-val">
                <b>{securityScore}</b>
                <small>/ 100</small>
              </div>
              <div className="dash-score-bar">
                <div style={{ width: `${securityScore}%` }} />
              </div>
            </div>
          </div>

          {/* Inner Panel Tabs */}
          <div className="dash-inner-tabs" role="tablist">
            {PANEL_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={panelTab === t.id}
                  className={`dash-inner-tab ${panelTab === t.id ? "active" : ""}`}
                  onClick={() => setPanelTab(t.id)}
                >
                  <Icon aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* ================= INNER TAB 1: OVERVIEW & ACTIONS ================= */}
          {panelTab === "overview" && (
            <div className="dash-tab-body">
              {/* Live Fetched Server Telemetry Strip */}
              <div className="dash-telemetry-grid">
                <div className="dash-stat-tile">
                  <span>Members</span>
                  <strong>
                    {panelData.guild.memberCount
                      ? panelData.guild.memberCount.toLocaleString()
                      : "Synced"}
                  </strong>
                </div>
                <div className="dash-stat-tile">
                  <span>Channels / Cats</span>
                  <strong>
                    {panelData.guild.channelCount != null
                      ? `${panelData.guild.channelCount} / ${panelData.guild.categoryCount ?? 0}`
                      : "Protected"}
                  </strong>
                </div>
                <div className="dash-stat-tile">
                  <span>Roles / Bots</span>
                  <strong>
                    {panelData.guild.roleCount != null
                      ? `${panelData.guild.roleCount} / ${panelData.guild.botCount ?? 0}`
                      : "Monitored"}
                  </strong>
                </div>
                <div className="dash-stat-tile">
                  <span>Boost / Vanity</span>
                  <strong>
                    {panelData.guild.vanityURLCode
                      ? `/${panelData.guild.vanityURLCode}`
                      : `Tier ${panelData.guild.boostTier ?? 0}`}
                  </strong>
                </div>
              </div>

              {/* Primary Switches */}
              <div className="dash-primary-switches">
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
                    Anti-Nuke Master Shield:{" "}
                    {panelData.config.enabled ? "ARMED" : "OFF"}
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
                    Emergency Raid Lockdown:{" "}
                    {panelData.config.lockdown ? "LOCKED" : "OFF"}
                  </span>
                </button>

                <button
                  type="button"
                  className={`dash-toggle-pill ${!panelData.banStopped ? "on" : "off"}`}
                  disabled={saving}
                  onClick={() =>
                    updateServerConfig({ banStopped: !panelData.banStopped })
                  }
                >
                  <span>
                    {panelData.banStopped
                      ? "🛑 ban.js STOPPED (This Server Only)"
                      : "🟢 ban.js ACTIVE (This Server)"}
                  </span>
                </button>
              </div>

              {/* Punishment, Presets & Log Channel */}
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
                  <label>Quick Security Presets</label>
                  <div className="dash-punish-pills">
                    <button
                      type="button"
                      className="bot-cmd-copy"
                      onClick={() => applyPreset("fortress")}
                    >
                      <FiZap /> Max Fortress
                    </button>
                    <button
                      type="button"
                      className="bot-cmd-copy"
                      onClick={() => applyPreset("balanced")}
                    >
                      <FiSliders /> Balanced
                    </button>
                  </div>
                </div>

                {panelData.channels?.length > 0 && (
                  <div className="dash-control-box">
                    <label htmlFor="dash-log-channel">
                      <FiHash /> Security Logs Channel
                    </label>
                    <div className="dash-log-select-row">
                      <select
                        id="dash-log-channel"
                        className="dash-select"
                        value={panelData.config.logChannelId || ""}
                        onChange={(e) =>
                          updateServerConfig({
                            logChannelId: e.target.value || null,
                          })
                        }
                      >
                        <option value="">-- Select #security-logs --</option>
                        {panelData.channels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            #{ch.name}
                            {ch.parentName ? ` (${ch.parentName})` : ""}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="bot-cmd-copy"
                        disabled={saving || !panelData.config.logChannelId}
                        onClick={sendTestAlert}
                        title="Send a live verification embed to #security-logs"
                      >
                        <FiSend /> Test
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Moderation Console */}
              <div className="dash-mod-console">
                <div className="dash-mod-console-head">
                  <h4>
                    <FiZap /> Quick Security Action (ID Ban / Timeout)
                  </h4>
                  <span>
                    {apiOnline
                      ? "Executes live in Discord & logs to audit feed"
                      : "Generates instant copy-ready command for Discord"}
                  </span>
                </div>
                <div className="dash-mod-console-form">
                  <input
                    type="text"
                    placeholder="Target Discord User ID (17–20 digits)"
                    value={modTargetId}
                    onChange={(e) => setModTargetId(e.target.value)}
                  />
                  <input
                    type="text"
                    className="dash-mod-dur"
                    placeholder="Timeout (10m, 1h)"
                    value={modDuration}
                    onChange={(e) => setModDuration(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Reason (optional)"
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                  />
                  <div className="dash-mod-console-btns">
                    <button
                      type="button"
                      className="btn dash-wl-add-btn"
                      disabled={saving}
                      onClick={() => runQuickMod("ban")}
                    >
                      🔨 Ban ID
                    </button>
                    <button
                      type="button"
                      className="btn btn-cyan dash-wl-add-btn"
                      disabled={saving}
                      onClick={() => runQuickMod("timeout")}
                    >
                      ⏱️ Timeout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= INNER TAB 2: 11 SHIELDS & THRESHOLDS ================= */}
          {panelTab === "shields" && (
            <div className="dash-tab-body">
              <div className="dash-modules-grid">
                {MODULE_META.map((mod) => {
                  const isOn = Boolean(panelData.config.modules?.[mod.key]);
                  const limitVal = mod.limitKey
                    ? panelData.config.limits?.[mod.limitKey] ??
                      DEFAULT_LIMITS[mod.limitKey]
                    : null;

                  return (
                    <div
                      key={mod.key}
                      className={`dash-mod-card ${isOn ? "active" : ""}`}
                    >
                      <div className="dash-mod-card-top">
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

                      {mod.limitKey && (
                        <div className="dash-limit-row">
                          <span>{mod.limitLabel}</span>
                          <div className="dash-stepper">
                            <button
                              type="button"
                              disabled={!isOn || limitVal <= mod.min}
                              onClick={() =>
                                updateServerConfig({
                                  limits: { [mod.limitKey]: Math.max(mod.min, limitVal - 1) },
                                })
                              }
                            >
                              −
                            </button>
                            <b>{limitVal}</b>
                            <button
                              type="button"
                              disabled={!isOn || limitVal >= mod.max}
                              onClick={() =>
                                updateServerConfig({
                                  limits: { [mod.limitKey]: Math.min(mod.max, limitVal + 1) },
                                })
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= INNER TAB 3: WHITELISTS & ROLE AUDIT ================= */}
          {panelTab === "whitelists" && (
            <div className="dash-tab-body">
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
                    Server Admins must be approved here by the Server Owner to
                    unlock this website control panel.
                  </p>

                  {panelData.isOwner && (
                    <div className="dash-wl-form">
                      <input
                        type="text"
                        placeholder="Discord User ID (17–20 digits)"
                        value={newPanelAdminId}
                        onChange={(e) => setNewPanelAdminId(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-cyan dash-wl-add-btn"
                        disabled={saving}
                        onClick={() =>
                          modifyWhitelist("panel", "add", newPanelAdminId)
                        }
                      >
                        Approve Admin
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
                          <div className="dash-wl-user">
                            {item.avatar && (
                              <img
                                src={item.avatar}
                                alt=""
                                width={26}
                                height={26}
                              />
                            )}
                            <div>
                              {item.username && <strong>{item.username}</strong>}
                              <code>{item.user_id}</code>
                            </div>
                          </div>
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

                {/* Anti-Nuke Immunity Whitelist */}
                <div className="dash-wl-box">
                  <div className="dash-wl-head">
                    <h4>
                      <FiShield /> Anti-Nuke Immunity Whitelist
                    </h4>
                    {panelData.isOwner && (
                      <button
                        type="button"
                        className="bot-cmd-copy"
                        disabled={saving}
                        onClick={() => modifyWhitelist("antinuke", "addbots")}
                      >
                        + Auto-Whitelist Bots
                      </button>
                    )}
                  </div>
                  <p className="dash-wl-desc">
                    Trusted admins &amp; bots exempt from Anti-Nuke triggers
                    (Server Owner is always auto-whitelisted).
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
                        disabled={saving}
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
                        No extra users whitelisted yet (Server Owner is
                        auto-whitelisted).
                      </li>
                    ) : (
                      panelData.antinukeWhitelist.map((item) => (
                        <li key={item.user_id}>
                          <div className="dash-wl-user">
                            {item.avatar && (
                              <img
                                src={item.avatar}
                                alt=""
                                width={26}
                                height={26}
                              />
                            )}
                            <div>
                              {item.username && (
                                <strong>
                                  {item.username}
                                  {item.isBot && (
                                    <span className="dash-bot-mini-tag">
                                      BOT
                                    </span>
                                  )}
                                </strong>
                              )}
                              <code>{item.user_id}</code>
                            </div>
                          </div>
                          {panelData.isOwner && (
                            <button
                              type="button"
                              className="dash-wl-remove"
                              onClick={() =>
                                modifyWhitelist(
                                  "antinuke",
                                  "remove",
                                  item.user_id,
                                )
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

              {/* Fetched Server Roles Security Audit */}
              {panelData.roles?.length > 0 && (
                <div className="dash-roles-audit">
                  <div className="dash-mod-console-head">
                    <h4>
                      <FiShield /> Live Server Role Hierarchy Audit
                    </h4>
                    <span>
                      Roles marked High-Privilege are protected against
                      unauthorized escalation
                    </span>
                  </div>
                  <div className="dash-roles-chips">
                    {panelData.roles.map((r) => (
                      <span
                        key={r.id}
                        className={`dash-role-chip ${r.isDangerous ? "danger" : ""}`}
                      >
                        <i
                          style={{
                            background:
                              r.color && r.color !== "#000000"
                                ? r.color
                                : "#99aab5",
                          }}
                        />
                        <span>{r.name}</span>
                        {r.isDangerous && <b>HIGH-PRIV</b>}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= INNER TABS 5–9: FULL SERVER SUITE ================= */}
          {["backups", "tickets_vc", "mod_verify", "leveling", "embed_auto"].includes(
            panelTab,
          ) && (
            <BotSuiteTabs
              key={`${panelData.guild.id}-${panelTab}`}
              panelTab={panelTab}
              panelData={panelData}
              setPanelData={setPanelData}
              apiBase={BOT_API_URL.replace(/\/+$/, "")}
              token={token}
              apiOnline={apiOnline}
              showToast={showToast}
              setError={setError}
            />
          )}

          {/* ================= INNER TAB 4: AUDIT LOGS & SYNC COMMANDS ================= */}
          {panelTab === "logs" && (
            <div className="dash-tab-body">
              <div className="dash-logs-head">
                <h4>
                  <FiActivity /> Security Incident Feed ({filteredLogs.length})
                </h4>
                <label className="dash-mini-search">
                  <FiSearch aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Search incidents..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                  />
                </label>
              </div>

              {filteredLogs.length ? (
                <div className="dash-logs-list">
                  {filteredLogs.map((log) => (
                    <div key={log.id} className="dash-log-row">
                      <div className="dash-log-main">
                        <strong>{log.action}</strong>
                        <span>{log.details}</span>
                      </div>
                      <div className="dash-log-right">
                        <code>{log.punishment}</code>
                        {log.created_at && (
                          <small>
                            {new Date(log.created_at).toLocaleString()}
                          </small>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  No security incidents recorded for this server yet.
                </div>
              )}

              {/* Ready-to-Copy Sync Commands reflecting exact panel state */}
              <div className="bot-doc-code-wrap" style={{ marginTop: 10 }}>
                <div className="bot-doc-code-bar">
                  <span>
                    Current Configuration Discord Commands (One-Click Sync)
                  </span>
                  <button
                    type="button"
                    className="bot-cmd-copy"
                    onClick={() =>
                      copyText(generatedSyncCommands, "sync-cmds-all")
                    }
                  >
                    {copiedKey === "sync-cmds-all" ? <FiCheck /> : <FiCopy />}
                    <span>
                      {copiedKey === "sync-cmds-all" ? "Copied!" : "Copy All"}
                    </span>
                  </button>
                </div>
                <pre className="bot-doc-code">
                  <code>{generatedSyncCommands}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default BotDashboard;
