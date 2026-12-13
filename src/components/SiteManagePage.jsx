import { useEffect, useMemo, useState } from "react";
import {
  FiShield,
  FiUsers,
  FiEdit3,
  FiSave,
  FiRefreshCw,
  FiTrash2,
  FiUserCheck,
  FiUserX,
  FiLock,
  FiSearch,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";
import { siteApi } from "../utils/siteAuthApi";

const PERMISSION_LABELS = [
  { key: "editHero", label: "Edit Hero & Bio" },
  { key: "editBanner", label: "Edit Banner & Notice" },
  { key: "viewUsers", label: "View Users List" },
  { key: "manageGallery", label: "Edit Gallery Header" },
];

export default function SiteManagePage({ user, siteConfig, onConfigUpdated, onNotify }) {
  const isOwner = user?.role === "owner";
  const isManager = user?.role === "manager";
  const perms = user?.permissions || {};
  const canEditSite = isOwner || (isManager && (perms.editHero || perms.editBanner || perms.manageGallery));
  const canViewUsers = isOwner || (isManager && perms.viewUsers);

  const [activeTab, setActiveTab] = useState(isOwner ? "users" : canEditSite ? "editor" : "overview");
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [feedback, setFeedback] = useState({ text: "", ok: true });

  // Live website editor state
  const [draft, setDraft] = useState(() => ({ ...siteConfig }));
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setDraft({ ...siteConfig });
  }, [siteConfig]);

  useEffect(() => {
    if (isOwner) setActiveTab((t) => (t === "overview" ? "users" : t));
    else if (canEditSite) setActiveTab((t) => (t === "overview" ? "editor" : t));
  }, [isOwner, canEditSite]);

  const fetchUsers = async () => {
    if (!canViewUsers) return;
    setLoadingUsers(true);
    try {
      const res = await siteApi("users");
      setUsersList(res.users || []);
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (canViewUsers) fetchUsers();
  }, [canViewUsers, user?.id]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username?.toLowerCase().includes(q) ||
        u.displayName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
      );
    });
  }, [usersList, userSearch, roleFilter]);

  const handleSetRole = async (targetUser, nextRole) => {
    setFeedback({ text: "", ok: true });
    try {
      const res = await siteApi(`users/${targetUser.id}`, {
        method: "PATCH",
        body: { role: nextRole },
      });
      setUsersList((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      const msg = `${targetUser.displayName || targetUser.username} is now ${nextRole.toUpperCase()}.`;
      setFeedback({ text: msg, ok: true });
      onNotify?.(msg);
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    }
  };

  const handleTogglePerm = async (targetUser, permKey) => {
    setFeedback({ text: "", ok: true });
    const nextVal = !targetUser.permissions?.[permKey];
    try {
      const res = await siteApi(`users/${targetUser.id}`, {
        method: "PATCH",
        body: {
          role: "manager",
          permissions: { ...targetUser.permissions, [permKey]: nextVal },
        },
      });
      setUsersList((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      onNotify?.(`Updated ${permKey} for @${targetUser.username}`);
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    }
  };

  const handleToggleSuspend = async (targetUser) => {
    setFeedback({ text: "", ok: true });
    try {
      const res = await siteApi(`users/${targetUser.id}`, {
        method: "PATCH",
        body: { suspended: !targetUser.suspended },
      });
      setUsersList((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      onNotify?.(
        res.user.suspended ? `Disabled @${targetUser.username}` : `Restored @${targetUser.username}`,
      );
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Delete verified account @${targetUser.username} (${targetUser.email || targetUser.phone})?`)) {
      return;
    }
    try {
      await siteApi(`users/${targetUser.id}`, { method: "DELETE" });
      setUsersList((prev) => prev.filter((u) => u.id !== targetUser.id));
      setFeedback({ text: `Deleted account @${targetUser.username}.`, ok: true });
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedback({ text: "", ok: true });
    try {
      const res = await siteApi("config", { method: "PUT", body: draft });
      onConfigUpdated?.(res.config);
      setFeedback({ text: "Live website changes saved and published for all visitors!", ok: true });
      onNotify?.("Live website updated!");
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!isOwner || !window.confirm("Restore all live website text back to defaults?")) return;
    setSavingConfig(true);
    try {
      const res = await siteApi("config", { method: "PUT", body: { resetDefaults: true } });
      onConfigUpdated?.(res.config);
      setDraft({ ...res.config });
      setFeedback({ text: "Restored default website copy.", ok: true });
    } catch (err) {
      setFeedback({ text: err.message, ok: false });
    } finally {
      setSavingConfig(false);
    }
  };

  // Not signed in -> friendly gate prompting OTP signup or owner/manager login
  if (!user) {
    return (
      <section className="manage-page">
        <div className="card manage-gate-card">
          <span className="trio-pill">🛡️ 3-TIER ACCESS CONTROL</span>
          <h1>Website Management &amp; User Access</h1>
          <p>
            Sign in with your verified account to open your dashboard. Only the Website Owner can
            grant Manager access and control user permissions; normal Visitors can browse and surf
            the whole website freely.
          </p>
          <div className="manage-gate-actions">
            <a href="#auth" className="btn btn-dual">
              Login / OTP Sign Up →
            </a>
            <a href="#home" className="btn ghost">
              Surf Website as Guest
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="manage-page">
      <div className="manage-header card">
        <div>
          <span className={`role-pill role-${user.role}`}>
            {isOwner ? "👑 OWNER CONTROL CENTER" : isManager ? "🛡️ MANAGER CONSOLE" : "👤 VISITOR ACCESS"}
          </span>
          <h1>Website &amp; User Access Manager</h1>
          <p>
            Signed in as <strong>{user.displayName || user.username}</strong> ({user.email || user.phone})
          </p>
        </div>

        <div className="manage-tabs">
          {canViewUsers && (
            <button
              type="button"
              className={activeTab === "users" ? "active" : ""}
              onClick={() => setActiveTab("users")}
            >
              <FiUsers />
              <span>Users &amp; Access ({usersList.length})</span>
            </button>
          )}
          {canEditSite && (
            <button
              type="button"
              className={activeTab === "editor" ? "active" : ""}
              onClick={() => setActiveTab("editor")}
            >
              <FiEdit3 />
              <span>Edit Website</span>
            </button>
          )}
          {!isOwner && !canEditSite && !canViewUsers && (
            <button type="button" className="active">
              <FiShield />
              <span>Visitor Status</span>
            </button>
          )}
        </div>
      </div>

      {feedback.text && (
        <div className={`site-auth-alert ${feedback.ok ? "ok" : "err"}`} role="status">
          {feedback.ok ? <FiCheckCircle /> : <FiAlertCircle />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* VISITOR VIEW (Normal user who can browse/surf website) */}
      {user.role === "visitor" && (
        <div className="card manage-visitor-card">
          <div className="visitor-lock-head">
            <FiLock />
            <div>
              <h2>Visitor Account — Normal Surf Access</h2>
              <p>
                Your account is OTP-verified for surfing BattamizDill cleanly. Website editing and
                role management belong strictly to the Website Owner and Owner-approved Managers.
              </p>
            </div>
          </div>
          <div className="manage-gate-actions">
            <a href="#home" className="btn btn-dual">Explore Home</a>
            <a href="#hinata" className="btn ghost">Trio 2K Gallery</a>
            <a href="#pulse" className="btn ghost">Midnight Pulse Chat</a>
            <a href="#game" className="btn ghost">3D Game Arcade</a>
          </div>
        </div>
      )}

      {/* TAB 1: OWNER / AUTHORIZED MANAGER — USERS & ACCESS CONTROL */}
      {activeTab === "users" && canViewUsers && (
        <div className="card manage-panel">
          <div className="manage-panel-top">
            <div>
              <h2>Registered Users &amp; Access Permissions</h2>
              <p>
                {isOwner
                  ? "Promote any verified Visitor to Manager, toggle exactly which website sections they can access, or disable accounts."
                  : "Read-only roster (only the Website Owner can change roles or permissions)."}
              </p>
            </div>
            <button type="button" className="btn ghost" onClick={fetchUsers} disabled={loadingUsers}>
              <FiRefreshCw className={loadingUsers ? "hinata-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="manage-filter-bar">
            <label className="manage-search">
              <FiSearch />
              <input
                type="search"
                placeholder="Search by username, name, email or phone..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </label>
            <div className="manage-role-filters">
              {["all", "owner", "manager", "visitor"].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={roleFilter === r ? "active" : ""}
                  onClick={() => setRoleFilter(r)}
                >
                  {r[0].toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="manage-users-list">
            {filteredUsers.length === 0 ? (
              <div className="empty">No matching users found.</div>
            ) : (
              filteredUsers.map((u) => {
                const isTargetOwner = u.role === "owner";
                return (
                  <article
                    key={u.id}
                    className={`manage-user-row role-${u.role} ${u.suspended ? "suspended" : ""}`}
                  >
                    <div className="manage-user-info">
                      <div className="manage-user-title-line">
                        <strong>{u.displayName || u.username}</strong>
                        <span className="muted-handle">@{u.username}</span>
                        <span className={`role-pill role-${u.role}`}>
                          {u.role === "owner" ? "👑 Owner" : u.role === "manager" ? "🛡️ Manager" : "👤 Visitor"}
                        </span>
                        {u.suspended && <span className="role-pill suspended-pill">⛔ Disabled</span>}
                      </div>
                      <div className="manage-user-meta">
                        <span>{u.email || u.phone}</span>
                        <span>· Verified via {u.verifiedVia === "sms" ? "Phone SMS" : "Email OTP"}</span>
                      </div>

                      {/* Owner can customize granular permissions for Managers */}
                      {u.role === "manager" && (
                        <div className="manage-perm-toggles">
                          {PERMISSION_LABELS.map((p) => (
                            <label key={p.key} className="perm-check-pill">
                              <input
                                type="checkbox"
                                checked={Boolean(u.permissions?.[p.key])}
                                disabled={!isOwner}
                                onChange={() => handleTogglePerm(u, p.key)}
                              />
                              <span>{p.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    {isOwner && !isTargetOwner && (
                      <div className="manage-user-controls">
                        {u.role !== "manager" ? (
                          <button
                            type="button"
                            className="ctrl-pill promote"
                            onClick={() => handleSetRole(u, "manager")}
                          >
                            <FiUserCheck />
                            <span>Make Manager</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="ctrl-pill demote"
                            onClick={() => handleSetRole(u, "visitor")}
                          >
                            <span>Set Visitor</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="ctrl-pill warn"
                          onClick={() => handleToggleSuspend(u)}
                        >
                          <FiUserX />
                          <span>{u.suspended ? "Enable" : "Disable"}</span>
                        </button>
                        <button
                          type="button"
                          className="ctrl-pill danger"
                          onClick={() => handleDeleteUser(u)}
                          title="Delete account"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE WEBSITE EDITOR (OWNER + AUTHORIZED MANAGERS) */}
      {activeTab === "editor" && canEditSite && (
        <form className="card manage-panel manage-editor-form" onSubmit={handleSaveConfig}>
          <div className="manage-panel-top">
            <div>
              <h2>Live Website Editor</h2>
              <p>
                Updates save automatically and publish immediately to the live homepage,
                announcement bar, and gallery header.
              </p>
            </div>
            {isOwner && (
              <button type="button" className="btn ghost" onClick={handleResetDefaults} disabled={savingConfig}>
                Restore Defaults
              </button>
            )}
          </div>

          <div className="editor-grid">
            {(isOwner || perms.editBanner) && (
              <div className="editor-section-box">
                <h3>📢 Live Announcement &amp; Showcase Banner</h3>
                <label className="editor-toggle-row">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.noticeEnabled)}
                    onChange={(e) => setDraft({ ...draft, noticeEnabled: e.target.checked })}
                  />
                  <span>Show Top Live Announcement Banner across Website</span>
                </label>

                <label>
                  <span>Announcement Message</span>
                  <input
                    type="text"
                    placeholder="e.g. New Midnight × Ino × Hinata × Elsa Update Live!"
                    value={draft.noticeText || ""}
                    onChange={(e) => setDraft({ ...draft, noticeText: e.target.value })}
                    maxLength={180}
                  />
                </label>

                <label>
                  <span>Showcase Banner Title</span>
                  <input
                    type="text"
                    value={draft.showcaseTitle || ""}
                    onChange={(e) => setDraft({ ...draft, showcaseTitle: e.target.value })}
                    maxLength={110}
                  />
                </label>

                <label>
                  <span>Showcase Banner Description</span>
                  <textarea
                    rows={3}
                    value={draft.showcaseDesc || ""}
                    onChange={(e) => setDraft({ ...draft, showcaseDesc: e.target.value })}
                    maxLength={360}
                  />
                </label>

                <label>
                  <span>Default Trio Theme Aura</span>
                  <select
                    value={draft.defaultRealm || "all"}
                    onChange={(e) => setDraft({ ...draft, defaultRealm: e.target.value })}
                  >
                    <option value="all">✨ All Trio Fusion (Blue · Ice · Purple · Red)</option>
                    <option value="elsa">❄️ Elsa Frost Ice</option>
                    <option value="hinata">🔴 Hinata Midnight Crimson</option>
                    <option value="ino">💜 Ino Royal Purple</option>
                  </select>
                </label>
              </div>
            )}

            {(isOwner || perms.editHero) && (
              <div className="editor-section-box">
                <h3>🏠 Hero &amp; Brand Header</h3>
                <label>
                  <span>Hero Eyebrow Badge</span>
                  <input
                    type="text"
                    value={draft.heroEyebrow || ""}
                    onChange={(e) => setDraft({ ...draft, heroEyebrow: e.target.value })}
                    maxLength={90}
                  />
                </label>

                <label>
                  <span>Owner / Display Name</span>
                  <input
                    type="text"
                    value={draft.heroName || ""}
                    onChange={(e) => setDraft({ ...draft, heroName: e.target.value })}
                    maxLength={60}
                  />
                </label>

                <label>
                  <span>Gradient Hero Headline</span>
                  <input
                    type="text"
                    value={draft.heroHeadline || ""}
                    onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                    maxLength={140}
                  />
                </label>

                <label>
                  <span>Hero Intro / Bio</span>
                  <textarea
                    rows={4}
                    value={draft.heroBio || ""}
                    onChange={(e) => setDraft({ ...draft, heroBio: e.target.value })}
                    maxLength={480}
                  />
                </label>
              </div>
            )}

            {(isOwner || perms.manageGallery) && (
              <div className="editor-section-box full-span">
                <h3>🖼️ Trio Gallery Title</h3>
                <label>
                  <span>Gallery Main Heading</span>
                  <input
                    type="text"
                    value={draft.featuredGalleryTitle || ""}
                    onChange={(e) => setDraft({ ...draft, featuredGalleryTitle: e.target.value })}
                    maxLength={100}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="editor-save-bar">
            <span className="editor-meta">
              {siteConfig.updatedAt
                ? `Last saved by ${siteConfig.updatedBy} · ${new Date(siteConfig.updatedAt).toLocaleString()}`
                : "Using default site configuration"}
            </span>
            <button type="submit" className="btn btn-dual" disabled={savingConfig}>
              <FiSave />
              <span>{savingConfig ? "Publishing..." : "Publish Live Changes"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
