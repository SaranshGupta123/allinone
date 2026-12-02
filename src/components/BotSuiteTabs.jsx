import { useState } from "react";
import {
  FiHardDrive,
  FiRefreshCw,
  FiTrash2,
  FiMessageSquare,
  FiMic,
  FiShield,
  FiAward,
  FiSend,
  FiPlus,
  FiClock,
  FiAlertTriangle,
  FiCheckCircle,
  FiSliders,
  FiZap,
} from "react-icons/fi";
import "./BotSuiteTabs.css";

function BotSuiteTabs({
  panelTab,
  panelData,
  setPanelData,
  apiBase,
  token,
  apiOnline,
  showToast,
  setError,
}) {
  const guildId = panelData?.guild?.id;
  const channels = panelData?.channels || [];
  const categories = panelData?.categories || [];
  const voiceChannels = panelData?.voiceChannels || [];
  const roles = (panelData?.roles || []).filter((r) => !r.managed);
  const suite = panelData?.suite || {};

  const [busy, setBusy] = useState(false);

  // Backups state
  const [backupLabel, setBackupLabel] = useState("");

  // Tickets state
  const ticketCfg = suite.tickets?.config || {};
  const [tktPanelCh, setTktPanelCh] = useState(ticketCfg.panel_channel_id || "");
  const [tktLogCh, setTktLogCh] = useState(ticketCfg.log_channel_id || "");
  const [tktCatId, setTktCatId] = useState(ticketCfg.category_id || "");
  const [tktStaffRole, setTktStaffRole] = useState(ticketCfg.staff_role_id || "");

  // Temp VC state
  const vcCfg = suite.tempvc?.config || {};
  const [vcEnabled, setVcEnabled] = useState(Boolean(vcCfg.enabled));
  const [vcCreatorId, setVcCreatorId] = useState(vcCfg.creator_channel_id || "");
  const [vcCatId, setVcCatId] = useState(vcCfg.category_id || "");
  const [vcNameTpl, setVcNameTpl] = useState(vcCfg.default_name_tpl || "🔊 {user}'s VC");
  const [vcLimit, setVcLimit] = useState(vcCfg.default_user_limit || 0);

  // Moderation state
  const modCfg = suite.moderation?.config || {};
  const [modLogCh, setModLogCh] = useState(modCfg.logChannelId || "");

  // Verification state
  const vfyCfg = suite.verification?.config || {};
  const [vfyCh, setVfyCh] = useState(vfyCfg.verifyChannelId || "");
  const [vfyRole, setVfyRole] = useState(vfyCfg.verifiedRoleId || "");
  const [vfyQuarRole, setVfyQuarRole] = useState(vfyCfg.quarantineRoleId || "");
  const [vfyMinDays, setVfyMinDays] = useState(vfyCfg.minAccountAgeDays ?? 7);
  const [vfyAltAction, setVfyAltAction] = useState(vfyCfg.altAction || "quarantine");

  // Leveling state
  const lvlCfg = suite.leveling?.config || {};
  const [lbSort, setLbSort] = useState("xp");
  const [lvlAnnounceCh, setLvlAnnounceCh] = useState(lvlCfg.announceChannelId || "");
  const [lvlMult, setLvlMult] = useState(lvlCfg.xpMultiplier ?? 1.0);
  const [lvlVoiceXp, setLvlVoiceXp] = useState(lvlCfg.voiceXpPerMin ?? 12);
  const [newMilestoneLvl, setNewMilestoneLvl] = useState("5");
  const [newMilestoneRole, setNewMilestoneRole] = useState("");

  // Embed Builder state
  const [embChannelId, setEmbChannelId] = useState(channels[0]?.id || "");
  const [embContent, setEmbContent] = useState("");
  const [embTitle, setEmbTitle] = useState("⚡ Server Announcement");
  const [embDesc, setEmbDesc] = useState(
    "Write your custom rich embed announcement here — supports **bold**, *italic*, and links!",
  );
  const [embColor, setEmbColor] = useState("#00e5ff");
  const [embFooter, setEmbFooter] = useState("Sent from BattamizDill Web Control Panel");
  const [embImage, setEmbImage] = useState("");
  const [embThumb, setEmbThumb] = useState("");

  // Self-Role Menu state
  const [srChannelId, setSrChannelId] = useState(channels[0]?.id || "");
  const [srTitle, setSrTitle] = useState("🎭 Pick Your Roles");
  const [srDesc, setSrDesc] = useState("Click any button below to toggle a role on or off.");
  const [srButtons, setSrButtons] = useState([
    { roleId: "", label: "Announcements", emoji: "📢", style: "primary" },
  ]);

  // Auto-Responder state
  const [arTrigger, setArTrigger] = useState("");
  const [arMatchType, setArMatchType] = useState("contains");
  const [arResponse, setArResponse] = useState("");
  const [arUseEmbed, setArUseEmbed] = useState(false);

  // Scheduled Announcement state
  const [schChannelId, setSchChannelId] = useState(channels[0]?.id || "");
  const [schTitle, setSchTitle] = useState("");
  const [schMsg, setSchMsg] = useState("");
  const [schInterval, setSchInterval] = useState("60");
  const [schRunAt, setSchRunAt] = useState("");

  async function callSuiteApi(endpoint, method = "POST", body = null) {
    if (!apiOnline || !apiBase) {
      setError("Connect your live Bot API (VITE_BOT_API_URL) to run live Discord actions.");
      return null;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/api/guilds/${guildId}/${endpoint}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Request failed (${res.status})`);
        return null;
      }
      return data;
    } catch (err) {
      setError(err.message || "Network error");
      return null;
    } finally {
      setBusy(false);
    }
  }

  function patchSuiteState(key, value) {
    setPanelData((prev) =>
      prev ? { ...prev, suite: { ...(prev.suite || {}), [key]: value } } : prev,
    );
  }

  // ==================== TAB: BACKUPS & RECOVERY ====================
  if (panelTab === "backups") {
    const backups = suite.backups || [];
    const autoOn = Boolean(suite.backupSettings?.autoBackup);

    const handleCreateBackup = async () => {
      const data = await callSuiteApi("backups", "POST", {
        op: "create",
        label: backupLabel.trim() || "Web Panel Snapshot",
      });
      if (data?.ok) {
        patchSuiteState("backups", data.backups);
        patchSuiteState("backupSettings", data.settings);
        setBackupLabel("");
        showToast("💾 Server snapshot saved!");
      }
    };

    const handleRestore = async (backupId, clearExisting) => {
      const ok = window.confirm(
        clearExisting
          ? `FULL REBUILD (${backupId}): Delete current channels and rebuild from snapshot?`
          : `SAFE RESTORE (${backupId}): Recreate any deleted roles, categories, and channels from this snapshot?`,
      );
      if (!ok) return;
      const data = await callSuiteApi("backups", "POST", {
        op: "restore",
        backupId,
        clearExisting,
      });
      if (data?.ok) {
        const s = data.stats || {};
        showToast(
          `♻️ Restored +${s.rolesCreated || 0} roles, +${s.categoriesCreated || 0} cats, +${s.channelsCreated || 0} channels`,
        );
      }
    };

    const handleDelete = async (backupId) => {
      const data = await callSuiteApi("backups", "POST", { op: "delete", backupId });
      if (data?.ok) {
        patchSuiteState("backups", data.backups);
        showToast("🗑️ Backup deleted");
      }
    };

    const handleToggleAuto = async () => {
      const data = await callSuiteApi("backups", "POST", { op: "auto", enabled: !autoOn });
      if (data?.ok) {
        patchSuiteState("backupSettings", data.settings);
        showToast(`⏰ 12h Auto-Backup ${!autoOn ? "enabled" : "disabled"}`);
      }
    };

    return (
      <div className="dash-tab-body suite-stack">
        <div className="suite-card">
          <div className="suite-card-head">
            <div>
              <h4>
                <FiHardDrive /> Server Backup &amp; Instant Nuke Recovery
              </h4>
              <p>
                Saves full snapshots of roles, categories, channels &amp; permission overwrites to
                atomic SQLite + JSON. Pairs directly with Anti-Nuke for 1-click disaster recovery.
              </p>
            </div>
            <button
              type="button"
              className={`dash-toggle-pill ${autoOn ? "on" : "off"}`}
              disabled={busy}
              onClick={handleToggleAuto}
            >
              <FiClock />
              <span>12h Auto-Backup: {autoOn ? "ON" : "OFF"}</span>
            </button>
          </div>

          <div className="suite-inline-form">
            <input
              type="text"
              placeholder="Snapshot label (e.g. Pre-Event Clean Backup)"
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-dual"
              disabled={busy}
              onClick={handleCreateBackup}
            >
              <FiPlus /> Create Snapshot Now
            </button>
          </div>
        </div>

        <div className="suite-list-grid">
          {backups.length === 0 ? (
            <div className="empty">
              No snapshots saved yet. Click <strong>Create Snapshot Now</strong> or run{" "}
              <code>%backup create</code> in Discord.
            </div>
          ) : (
            backups.map((b) => (
              <article key={b.backup_id} className="suite-item-card">
                <div className="suite-item-top">
                  <div>
                    <strong>{b.label}</strong>
                    <code>{b.backup_id}</code>
                  </div>
                  <small>{new Date(b.created_at).toLocaleString()}</small>
                </div>
                <div className="suite-pill-row">
                  <span>{b.roles_count} Roles</span>
                  <span>{b.categories_count} Categories</span>
                  <span>{b.channels_count} Channels</span>
                </div>
                {panelData.isOwner && (
                  <div className="suite-item-actions">
                    <button
                      type="button"
                      className="btn btn-cyan suite-sm-btn"
                      disabled={busy}
                      onClick={() => handleRestore(b.backup_id, false)}
                    >
                      <FiRefreshCw /> Safe Restore
                    </button>
                    <button
                      type="button"
                      className="btn ghost suite-sm-btn danger"
                      disabled={busy}
                      onClick={() => handleRestore(b.backup_id, true)}
                    >
                      <FiAlertTriangle /> Full Rebuild
                    </button>
                    <button
                      type="button"
                      className="dash-wl-remove"
                      disabled={busy}
                      onClick={() => handleDelete(b.backup_id)}
                      title="Delete snapshot"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== TAB: TICKETS & TEMP VC ====================
  if (panelTab === "tickets_vc") {
    const openTickets = suite.tickets?.openTickets || [];
    const activeRooms = suite.tempvc?.activeRooms || [];

    const saveTicketSettings = async () => {
      const data = await callSuiteApi("tickets", "POST", {
        panelChannelId: tktPanelCh,
        logChannelId: tktLogCh,
        categoryId: tktCatId,
        staffRoleId: tktStaffRole,
      });
      if (data?.ok) {
        patchSuiteState("tickets", data);
        showToast("✅ Ticket settings saved");
      }
    };

    const deployTicketPanel = async () => {
      const data = await callSuiteApi("tickets", "POST", {
        op: "send-panel",
        channelId: tktPanelCh || channels[0]?.id,
      });
      if (data?.ok) showToast("🎫 Ticket panel deployed to Discord!");
    };

    const saveTempVcSettings = async () => {
      const data = await callSuiteApi("tempvc", "POST", {
        enabled: vcEnabled,
        creatorChannelId: vcCreatorId,
        categoryId: vcCatId,
        defaultNameTpl: vcNameTpl,
        defaultUserLimit: Number(vcLimit) || 0,
      });
      if (data?.ok) {
        patchSuiteState("tempvc", data);
        showToast("🎙️ VC Master settings saved");
      }
    };

    const autoSetupVc = async () => {
      const data = await callSuiteApi("tempvc", "POST", {
        op: "auto-setup",
        categoryId: vcCatId || null,
      });
      if (data?.ok) {
        patchSuiteState("tempvc", data);
        setVcEnabled(true);
        setVcCreatorId(data.config?.creator_channel_id || "");
        setVcCatId(data.config?.category_id || "");
        showToast("🎙️ Created ➕ Create VC & Control Panel in Discord!");
      }
    };

    return (
      <div className="dash-tab-body suite-two-col">
        {/* Ticket System Card */}
        <div className="suite-card">
          <div className="suite-card-head">
            <div>
              <h4>
                <FiMessageSquare /> Ticket System + HTML Transcripts
              </h4>
              <p>
                Support, Staff Apply, Ban Appeal &amp; Partner tickets with Claim, Lock, Add User
                and automatic <code>.html</code> transcripts.
              </p>
            </div>
            <span className="bot-pill pill-blue">{openTickets.length} Open</span>
          </div>

          <div className="suite-form-grid">
            <label>
              <span>Panel Channel</span>
              <select value={tktPanelCh} onChange={(e) => setTktPanelCh(e.target.value)}>
                <option value="">-- Select channel --</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>HTML Transcript Logs Channel</span>
              <select value={tktLogCh} onChange={(e) => setTktLogCh(e.target.value)}>
                <option value="">-- Select log channel --</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Ticket Category</span>
              <select value={tktCatId} onChange={(e) => setTktCatId(e.target.value)}>
                <option value="">-- Top level --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Staff Support Role</span>
              <select value={tktStaffRole} onChange={(e) => setTktStaffRole(e.target.value)}>
                <option value="">-- Admins Only --</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    @{r.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="suite-btn-row">
            <button type="button" className="btn btn-cyan" disabled={busy} onClick={saveTicketSettings}>
              Save Ticket Config
            </button>
            <button type="button" className="btn btn-dual" disabled={busy} onClick={deployTicketPanel}>
              <FiSend /> Deploy Ticket Panel
            </button>
          </div>
        </div>

        {/* Join-to-Create Temp VC Card */}
        <div className="suite-card">
          <div className="suite-card-head">
            <div>
              <h4>
                <FiMic /> Join-to-Create Temp VC (&ldquo;VC Master&rdquo;)
              </h4>
              <p>
                Members join one hub VC to spawn their own room with Rename, Lock, Hide, Limit,
                Kick &amp; Transfer controls — auto-deletes when empty.
              </p>
            </div>
            <span className="bot-pill pill-red">{activeRooms.length} Live VCs</span>
          </div>

          <div className="suite-form-grid">
            <label>
              <span>Status</span>
              <select
                value={vcEnabled ? "on" : "off"}
                onChange={(e) => setVcEnabled(e.target.value === "on")}
              >
                <option value="on">🟢 Enabled</option>
                <option value="off">🔴 Disabled</option>
              </select>
            </label>

            <label>
              <span>Join-to-Create Voice Hub</span>
              <select value={vcCreatorId} onChange={(e) => setVcCreatorId(e.target.value)}>
                <option value="">-- Select voice channel --</option>
                {voiceChannels.map((c) => (
                  <option key={c.id} value={c.id}>
                    🔊 {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Temp VC Category</span>
              <select value={vcCatId} onChange={(e) => setVcCatId(e.target.value)}>
                <option value="">-- Same as Hub --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Room Name Template</span>
              <input
                type="text"
                value={vcNameTpl}
                onChange={(e) => setVcNameTpl(e.target.value)}
                placeholder="🔊 {user}'s VC"
              />
            </label>

            <label>
              <span>Default User Limit (0 = unlimited)</span>
              <input
                type="number"
                min="0"
                max="99"
                value={vcLimit}
                onChange={(e) => setVcLimit(e.target.value)}
              />
            </label>
          </div>

          <div className="suite-btn-row">
            <button type="button" className="btn btn-cyan" disabled={busy} onClick={saveTempVcSettings}>
              Save VC Master
            </button>
            <button type="button" className="btn btn-dual" disabled={busy} onClick={autoSetupVc}>
              <FiZap /> 1-Click Auto-Create Hub
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== TAB: MODERATION & VERIFICATION GATE ====================
  if (panelTab === "mod_verify") {
    const cases = suite.moderation?.recentCases || [];
    const quarantined = suite.verification?.quarantined || [];

    const updateMod = async (patch) => {
      const data = await callSuiteApi("moderation", "POST", patch);
      if (data?.ok) {
        patchSuiteState("moderation", data);
        showToast("✅ Moderation & logger settings updated");
      }
    };

    const updateVerify = async (patch) => {
      const data = await callSuiteApi("verification", "POST", patch);
      if (data?.ok) {
        patchSuiteState("verification", data);
        showToast("🛡️ Verification gate updated");
      }
    };

    const deployVerifyPanel = async () => {
      const data = await callSuiteApi("verification", "POST", {
        op: "send-panel",
        channelId: vfyCh || channels[0]?.id,
      });
      if (data?.ok) showToast("✅ Verification Gate Panel posted to Discord!");
    };

    return (
      <div className="dash-tab-body suite-stack">
        <div className="suite-two-col">
          {/* Event Logger & Escalation */}
          <div className="suite-card">
            <div className="suite-card-head">
              <div>
                <h4>
                  <FiSliders /> Mod Cases, Ghost-Ping &amp; Event Logger
                </h4>
                <p>
                  Auto-escalation (3 warns ➔ 1h timeout, 5 warns ➔ kick) plus live deleted/edited
                  messages, ghost-ping catcher &amp; VC logger.
                </p>
              </div>
            </div>

            <div className="suite-form-grid">
              <label>
                <span>Mod &amp; Event Logs Channel</span>
                <select
                  value={modLogCh}
                  onChange={(e) => {
                    setModLogCh(e.target.value);
                    updateMod({ logChannelId: e.target.value });
                  }}
                >
                  <option value="">-- Select log channel --</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="suite-toggle-grid">
              {[
                ["logDeletes", "Deleted Messages"],
                ["logEdits", "Edited Messages"],
                ["logGhostPings", "Ghost-Ping Catcher"],
                ["logVoice", "VC Join / Move Logs"],
              ].map(([key, label]) => {
                const on = Boolean(modCfg[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`suite-mini-toggle ${on ? "on" : ""}`}
                    disabled={busy}
                    onClick={() => updateMod({ [key]: !on })}
                  >
                    <span>{label}</span>
                    <b>{on ? "ON" : "OFF"}</b>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Alt-Account & Raid Verification Gate */}
          <div className="suite-card">
            <div className="suite-card-head">
              <div>
                <h4>
                  <FiShield /> Alt-Account &amp; Raid Verification Gate
                </h4>
                <p>
                  Auto-quarantines new accounts (&lt; N days old) and join floods with 1-click button
                  or Math Captcha verification.
                </p>
              </div>
              <button
                type="button"
                className={`dash-toggle-pill ${vfyCfg.raidMode ? "off" : "on"}`}
                disabled={busy}
                onClick={() => updateVerify({ raidMode: !vfyCfg.raidMode })}
              >
                <span>{vfyCfg.raidMode ? "🚨 Raid Mode: ON" : "🟢 Raid Standby"}</span>
              </button>
            </div>

            <div className="suite-form-grid">
              <label>
                <span>Verify Gate Channel</span>
                <select value={vfyCh} onChange={(e) => setVfyCh(e.target.value)}>
                  <option value="">-- Select channel --</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Verified Role</span>
                <select value={vfyRole} onChange={(e) => setVfyRole(e.target.value)}>
                  <option value="">-- Select role --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      @{r.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Quarantine Role (Optional)</span>
                <select value={vfyQuarRole} onChange={(e) => setVfyQuarRole(e.target.value)}>
                  <option value="">-- None --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      @{r.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Min Account Age (Days)</span>
                <input
                  type="number"
                  min="0"
                  max="365"
                  value={vfyMinDays}
                  onChange={(e) => setVfyMinDays(e.target.value)}
                />
              </label>

              <label>
                <span>New-Account Action</span>
                <select value={vfyAltAction} onChange={(e) => setVfyAltAction(e.target.value)}>
                  <option value="quarantine">🔒 Quarantine Role</option>
                  <option value="flag">⚠️ Log &amp; Flag Only</option>
                  <option value="kick">👢 Auto-Kick Alt</option>
                </select>
              </label>
            </div>

            <div className="suite-btn-row">
              <button
                type="button"
                className="btn btn-cyan"
                disabled={busy}
                onClick={() =>
                  updateVerify({
                    enabled: true,
                    verifyChannelId: vfyCh,
                    verifiedRoleId: vfyRole,
                    quarantineRoleId: vfyQuarRole,
                    minAccountAgeDays: Number(vfyMinDays) || 0,
                    altAction: vfyAltAction,
                  })
                }
              >
                Save &amp; Enable Gate
              </button>
              <button type="button" className="btn btn-dual" disabled={busy} onClick={deployVerifyPanel}>
                <FiCheckCircle /> Deploy Verify Panel
              </button>
            </div>
          </div>
        </div>

        {/* Recent Mod Cases Table */}
        <div className="suite-card">
          <div className="suite-card-head">
            <h4>Recent Moderation Cases ({cases.length}) · Quarantined ({quarantined.length})</h4>
          </div>
          {cases.length === 0 ? (
            <div className="empty">No moderation cases logged yet. Use <code>%warn @user reason</code> in Discord.</div>
          ) : (
            <div className="dash-logs-list">
              {cases.slice(0, 12).map((c) => (
                <div key={c.id} className="dash-log-row">
                  <div className="dash-log-main">
                    <strong>
                      Case #{c.case_number} · {c.action} — {c.target_tag || c.target_id}
                    </strong>
                    <span>
                      {c.reason} (by {c.moderator_tag || c.moderator_id})
                    </span>
                  </div>
                  <div className="dash-log-right">
                    <code>{c.active ? "ACTIVE" : "CLEARED"}</code>
                    <small>{new Date(c.created_at).toLocaleString()}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== TAB: LEVELING, VOICE XP & LEADERBOARD ====================
  if (panelTab === "leveling") {
    const rawLb = suite.leveling?.leaderboard || [];
    const levelRoles = suite.leveling?.levelRoles || [];
    const sortedLb = [...rawLb].sort((a, b) => {
      if (lbSort === "voice") return (b.voice_minutes || 0) - (a.voice_minutes || 0);
      if (lbSort === "coins") return (b.coins || 0) - (a.coins || 0);
      return (b.xp || 0) - (a.xp || 0);
    });

    const saveLevelConfig = async () => {
      const data = await callSuiteApi("leveling", "POST", {
        enabled: true,
        announceChannelId: lvlAnnounceCh,
        xpMultiplier: Number(lvlMult) || 1,
        voiceXpPerMin: Number(lvlVoiceXp) || 12,
      });
      if (data?.ok) {
        patchSuiteState("leveling", data);
        showToast("⚡ Leveling & Voice XP config saved");
      }
    };

    const addMilestoneRole = async () => {
      const data = await callSuiteApi("leveling", "POST", {
        op: "add-role",
        level: Number(newMilestoneLvl),
        roleId: newMilestoneRole,
      });
      if (data?.ok) {
        patchSuiteState("leveling", data);
        showToast(`🏅 Added Level ${newMilestoneLvl} reward role!`);
      }
    };

    const removeMilestoneRole = async (level) => {
      const data = await callSuiteApi("leveling", "POST", { op: "del-role", level });
      if (data?.ok) {
        patchSuiteState("leveling", data);
        showToast("🗑️ Milestone role removed");
      }
    };

    return (
      <div className="dash-tab-body suite-stack">
        <div className="suite-two-col">
          <div className="suite-card">
            <div className="suite-card-head">
              <h4>
                <FiAward /> XP, Voice XP &amp; Economy Settings
              </h4>
            </div>
            <div className="suite-form-grid">
              <label>
                <span>Level-Up Announce Channel</span>
                <select value={lvlAnnounceCh} onChange={(e) => setLvlAnnounceCh(e.target.value)}>
                  <option value="">-- Current active channel --</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>XP Multiplier (0.25x – 5x)</span>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="5"
                  value={lvlMult}
                  onChange={(e) => setLvlMult(e.target.value)}
                />
              </label>
              <label>
                <span>Voice XP / Minute</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={lvlVoiceXp}
                  onChange={(e) => setLvlVoiceXp(e.target.value)}
                />
              </label>
            </div>
            <div className="suite-btn-row">
              <button type="button" className="btn btn-cyan" disabled={busy} onClick={saveLevelConfig}>
                Save XP Config
              </button>
            </div>
          </div>

          <div className="suite-card">
            <div className="suite-card-head">
              <h4>🏅 Milestone Level Roles</h4>
            </div>
            <div className="suite-inline-form">
              <input
                type="number"
                min="1"
                max="200"
                style={{ maxWidth: 92 }}
                value={newMilestoneLvl}
                onChange={(e) => setNewMilestoneLvl(e.target.value)}
                placeholder="Lvl"
              />
              <select value={newMilestoneRole} onChange={(e) => setNewMilestoneRole(e.target.value)}>
                <option value="">-- Select reward role --</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    @{r.name}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-dual" disabled={busy} onClick={addMilestoneRole}>
                Add
              </button>
            </div>
            <div className="suite-pill-row" style={{ marginTop: 12 }}>
              {levelRoles.length === 0 ? (
                <small style={{ color: "var(--mute)" }}>No milestone roles yet.</small>
              ) : (
                levelRoles.map((lr) => {
                  const roleObj = roles.find((r) => r.id === lr.role_id);
                  return (
                    <span key={lr.level} className="suite-removable-pill">
                      Lvl {lr.level} ➔ @{roleObj?.name || lr.role_id}
                      <button type="button" onClick={() => removeMilestoneRole(lr.level)}>
                        ✕
                      </button>
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Live Leaderboard */}
        <div className="suite-card">
          <div className="suite-card-head">
            <h4>🏆 Live Server Leaderboard ({sortedLb.length})</h4>
            <div className="dash-filter-pills">
              {[
                ["xp", "⚡ XP & Level"],
                ["voice", "🎙️ Voice Time"],
                ["coins", "🪙 Coins"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${lbSort === id ? "on" : ""}`}
                  onClick={() => setLbSort(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {sortedLb.length === 0 ? (
            <div className="empty">
              No XP recorded yet — chat in Discord, join voice channels, or run <code>%daily</code> &amp;{" "}
              <code>%rank</code>!
            </div>
          ) : (
            <div className="suite-lb-table">
              {sortedLb.map((u, idx) => (
                <div key={u.user_id} className="suite-lb-row">
                  <div className="suite-lb-rank">
                    {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                  </div>
                  <div className="suite-lb-user">
                    {u.avatar && <img src={u.avatar} alt="" width={30} height={30} />}
                    <div>
                      <strong>{u.username || u.user_id}</strong>
                      <small>{u.messages || 0} msgs · 🔥 {u.daily_streak || 0}d streak</small>
                    </div>
                  </div>
                  <div className="suite-lb-metrics">
                    <span className="lb-lvl">LVL {u.level}</span>
                    <span>{(u.xp || 0).toLocaleString()} XP</span>
                    <span>🎙️ {u.voice_minutes || 0}m</span>
                    <span>🪙 {(u.coins || 0).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== TAB: WEB EMBED BUILDER, SELF-ROLES & AUTO-RESPONDER ====================
  if (panelTab === "embed_auto") {
    const autoResponders = suite.automation?.autoResponders || [];
    const schedules = suite.automation?.schedules || [];

    const handleSendEmbed = async () => {
      const targetCh = embChannelId || channels[0]?.id;
      if (!targetCh) return setError("Select a channel to send the embed.");
      const data = await callSuiteApi("automation", "POST", {
        op: "send-embed",
        channelId: targetCh,
        embed: {
          content: embContent,
          title: embTitle,
          description: embDesc,
          color: embColor,
          footerText: embFooter,
          image: embImage,
          thumbnail: embThumb,
        },
      });
      if (data?.ok) showToast("📨 Rich Embed delivered to Discord!");
    };

    const handleSendSelfRoles = async () => {
      const targetCh = srChannelId || channels[0]?.id;
      if (!targetCh) return setError("Select a channel for the Self-Role Menu.");
      const data = await callSuiteApi("automation", "POST", {
        op: "send-selfrole",
        channelId: targetCh,
        title: srTitle,
        description: srDesc,
        color: "#a855f7",
        buttons: srButtons,
      });
      if (data?.ok) showToast(`🎭 Deployed ${data.sent?.buttonCount || 0}-button Self-Role Menu!`);
    };

    const handleAddAr = async () => {
      const data = await callSuiteApi("automation", "POST", {
        op: "ar-add",
        trigger: arTrigger,
        matchType: arMatchType,
        response: arResponse,
        useEmbed: arUseEmbed,
      });
      if (data?.ok) {
        patchSuiteState("automation", data);
        setArTrigger("");
        setArResponse("");
        showToast("🤖 Auto-Responder rule added!");
      }
    };

    const handleDelAr = async (id) => {
      const data = await callSuiteApi("automation", "POST", { op: "ar-del", id });
      if (data?.ok) {
        patchSuiteState("automation", data);
        showToast("🗑️ Auto-Responder deleted");
      }
    };

    const handleAddSchedule = async () => {
      const targetCh = schChannelId || channels[0]?.id;
      const data = await callSuiteApi("automation", "POST", {
        op: "schedule-add",
        channelId: targetCh,
        title: schTitle,
        messageText: schMsg,
        intervalMinutes: Number(schInterval) || 0,
        nextRunAt: schRunAt ? new Date(schRunAt).toISOString() : new Date(Date.now() + 60_000).toISOString(),
        useEmbed: true,
      });
      if (data?.ok) {
        patchSuiteState("automation", data);
        setSchTitle("");
        setSchMsg("");
        showToast("⏰ Scheduled announcement created!");
      }
    };

    const handleDelSchedule = async (id) => {
      const data = await callSuiteApi("automation", "POST", { op: "schedule-del", id });
      if (data?.ok) {
        patchSuiteState("automation", data);
        showToast("🗑️ Schedule deleted");
      }
    };

    return (
      <div className="dash-tab-body suite-stack">
        {/* 1. Rich Embed Builder + Live Preview */}
        <div className="suite-card">
          <div className="suite-card-head">
            <div>
              <h4>
                <FiSend /> Live Discord Embed Builder
              </h4>
              <p>Design and send custom rich embeds to any channel straight from battamizdill.com.</p>
            </div>
          </div>

          <div className="suite-embed-layout">
            <div className="suite-form-grid">
              <label>
                <span>Target Channel</span>
                <select value={embChannelId} onChange={(e) => setEmbChannelId(e.target.value)}>
                  <option value="">-- Select channel --</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Accent Color</span>
                <input type="color" value={embColor} onChange={(e) => setEmbColor(e.target.value)} />
              </label>

              <label>
                <span>Message Content / Ping (Optional)</span>
                <input
                  type="text"
                  placeholder="e.g. @everyone New drop is live!"
                  value={embContent}
                  onChange={(e) => setEmbContent(e.target.value)}
                />
              </label>

              <label>
                <span>Embed Title</span>
                <input type="text" value={embTitle} onChange={(e) => setEmbTitle(e.target.value)} />
              </label>

              <label style={{ gridColumn: "1 / -1" }}>
                <span>Description</span>
                <textarea rows={3} value={embDesc} onChange={(e) => setEmbDesc(e.target.value)} />
              </label>

              <label>
                <span>Footer Text</span>
                <input type="text" value={embFooter} onChange={(e) => setEmbFooter(e.target.value)} />
              </label>

              <label>
                <span>Banner Image URL (Optional)</span>
                <input
                  type="url"
                  placeholder="https://..."
                  value={embImage}
                  onChange={(e) => setEmbImage(e.target.value)}
                />
              </label>

              <label>
                <span>Thumbnail URL (Optional)</span>
                <input
                  type="url"
                  placeholder="https://..."
                  value={embThumb}
                  onChange={(e) => setEmbThumb(e.target.value)}
                />
              </label>
            </div>

            {/* Live Discord Embed Preview */}
            <div className="suite-embed-preview">
              <div className="suite-preview-label">LIVE DISCORD PREVIEW</div>
              {embContent && <div className="suite-preview-content">{embContent}</div>}
              <div className="suite-discord-embed" style={{ borderLeftColor: embColor }}>
                <div className="suite-discord-embed-main">
                  {embTitle && <h5>{embTitle}</h5>}
                  {embDesc && <p>{embDesc}</p>}
                  {embImage && <img className="suite-preview-img" src={embImage} alt="" />}
                  {embFooter && <small>{embFooter}</small>}
                </div>
                {embThumb && <img className="suite-preview-thumb" src={embThumb} alt="" />}
              </div>
              <button
                type="button"
                className="btn btn-dual"
                style={{ marginTop: 14, width: "100%" }}
                disabled={busy}
                onClick={handleSendEmbed}
              >
                <FiSend /> Send Embed to Discord
              </button>
            </div>
          </div>
        </div>

        {/* 2. Button Self-Role Menu Deployer */}
        <div className="suite-card">
          <div className="suite-card-head">
            <div>
              <h4>🎭 Button Self-Role Menu Builder</h4>
              <p>Members click buttons in Discord to add or remove roles instantly.</p>
            </div>
            <button
              type="button"
              className="btn ghost btn-cyan"
              onClick={() =>
                setSrButtons((prev) =>
                  prev.length < 10
                    ? [...prev, { roleId: "", label: "New Role", emoji: "✨", style: "secondary" }]
                    : prev,
                )
              }
            >
              <FiPlus /> Add Button
            </button>
          </div>

          <div className="suite-form-grid">
            <label>
              <span>Target Channel</span>
              <select value={srChannelId} onChange={(e) => setSrChannelId(e.target.value)}>
                <option value="">-- Select channel --</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Menu Title</span>
              <input type="text" value={srTitle} onChange={(e) => setSrTitle(e.target.value)} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              <span>Description</span>
              <input type="text" value={srDesc} onChange={(e) => setSrDesc(e.target.value)} />
            </label>
          </div>

          <div className="suite-sr-list">
            {srButtons.map((btn, idx) => (
              <div key={idx} className="suite-sr-row">
                <select
                  value={btn.roleId}
                  onChange={(e) =>
                    setSrButtons((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, roleId: e.target.value } : x)),
                    )
                  }
                >
                  <option value="">-- Select Role --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      @{r.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Button Label"
                  value={btn.label}
                  onChange={(e) =>
                    setSrButtons((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                    )
                  }
                />
                <input
                  type="text"
                  placeholder="Emoji"
                  style={{ maxWidth: 74 }}
                  value={btn.emoji}
                  onChange={(e) =>
                    setSrButtons((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, emoji: e.target.value } : x)),
                    )
                  }
                />
                <select
                  style={{ maxWidth: 120 }}
                  value={btn.style}
                  onChange={(e) =>
                    setSrButtons((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, style: e.target.value } : x)),
                    )
                  }
                >
                  <option value="primary">Blue</option>
                  <option value="success">Green</option>
                  <option value="secondary">Gray</option>
                  <option value="danger">Red</option>
                </select>
                <button
                  type="button"
                  className="dash-wl-remove"
                  onClick={() => setSrButtons((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <FiTrash2 />
                </button>
              </div>
            ))}
          </div>

          <div className="suite-btn-row">
            <button type="button" className="btn btn-dual" disabled={busy} onClick={handleSendSelfRoles}>
              <FiSend /> Deploy Self-Role Menu
            </button>
          </div>
        </div>

        {/* 3. Auto-Responder + Scheduled Announcements */}
        <div className="suite-two-col">
          <div className="suite-card">
            <div className="suite-card-head">
              <h4>🤖 Keyword Auto-Responder ({autoResponders.length})</h4>
            </div>
            <div className="suite-form-grid">
              <label>
                <span>Trigger Keyword</span>
                <input
                  type="text"
                  placeholder="e.g. ip or discord link"
                  value={arTrigger}
                  onChange={(e) => setArTrigger(e.target.value)}
                />
              </label>
              <label>
                <span>Match Mode</span>
                <select value={arMatchType} onChange={(e) => setArMatchType(e.target.value)}>
                  <option value="contains">Contains</option>
                  <option value="exact">Exact Match</option>
                  <option value="startswith">Starts With</option>
                </select>
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                <span>Bot Reply (supports {"{user}"}, {"{server}"})</span>
                <input
                  type="text"
                  placeholder="Hey {user}! Join at play.example.com"
                  value={arResponse}
                  onChange={(e) => setArResponse(e.target.value)}
                />
              </label>
            </div>
            <div className="suite-btn-row">
              <label className="suite-check">
                <input
                  type="checkbox"
                  checked={arUseEmbed}
                  onChange={(e) => setArUseEmbed(e.target.checked)}
                />
                <span>Send as Embed</span>
              </label>
              <button type="button" className="btn btn-cyan" disabled={busy} onClick={handleAddAr}>
                <FiPlus /> Add Auto-Reply
              </button>
            </div>
            <div className="suite-mini-list">
              {autoResponders.map((r) => (
                <div key={r.id} className="suite-mini-row">
                  <div>
                    <code>{r.trigger_text}</code> <small>[{r.match_type}]</small>
                    <p>{r.response_text}</p>
                  </div>
                  <button type="button" className="dash-wl-remove" onClick={() => handleDelAr(r.id)}>
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="suite-card">
            <div className="suite-card-head">
              <h4>⏰ Scheduled Announcements ({schedules.length})</h4>
            </div>
            <div className="suite-form-grid">
              <label>
                <span>Channel</span>
                <select value={schChannelId} onChange={(e) => setSchChannelId(e.target.value)}>
                  <option value="">-- Select channel --</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Repeat Every (mins, 0 = once)</span>
                <input
                  type="number"
                  min="0"
                  max="43200"
                  value={schInterval}
                  onChange={(e) => setSchInterval(e.target.value)}
                />
              </label>
              <label>
                <span>Title (Optional)</span>
                <input
                  type="text"
                  placeholder="Daily Reminder"
                  value={schTitle}
                  onChange={(e) => setSchTitle(e.target.value)}
                />
              </label>
              <label>
                <span>First Run (Local Time)</span>
                <input
                  type="datetime-local"
                  value={schRunAt}
                  onChange={(e) => setSchRunAt(e.target.value)}
                />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                <span>Announcement Message</span>
                <textarea
                  rows={2}
                  placeholder="Don't forget to vote and claim %daily!"
                  value={schMsg}
                  onChange={(e) => setSchMsg(e.target.value)}
                />
              </label>
            </div>
            <div className="suite-btn-row">
              <button type="button" className="btn btn-dual" disabled={busy} onClick={handleAddSchedule}>
                <FiClock /> Schedule Announcement
              </button>
            </div>
            <div className="suite-mini-list">
              {schedules.map((s) => (
                <div key={s.id} className="suite-mini-row">
                  <div>
                    <strong>{s.title || "Scheduled Post"}</strong>{" "}
                    <small>
                      {s.interval_minutes > 0 ? `Every ${s.interval_minutes}m` : "One-time"} · Next:{" "}
                      {new Date(s.next_run_at).toLocaleString()}
                    </small>
                    <p>{s.message_text}</p>
                  </div>
                  <button type="button" className="dash-wl-remove" onClick={() => handleDelSchedule(s.id)}>
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default BotSuiteTabs;
