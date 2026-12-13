import { useEffect, useRef, useState } from "react";
import {
  FiCrosshair,
  FiMaximize2,
  FiMinimize2,
  FiExternalLink,
  FiRotateCw,
  FiDownload,
  FiPlay,
  FiMonitor,
} from "react-icons/fi";
import "./ShadowProtocolGame.css";

const GAMES = [
  {
    id: "shadow-protocol",
    title: "SHADOW PROTOCOL",
    genre: "TACTICAL FPS · MULTIPLAYER",
    accent: "#00e5ff",
    icon: "🎯",
    src: "/games/shadow-protocol/index.html",
    downloadUrl: "/downloads/Shadow-Protocol-Windows.zip",
    downloadName: "Shadow-Protocol-Windows.zip",
    sizeLabel: "188 KB",
    desc: "Realistic military compound FPS with 3 selectable map themes (Dusk Compound, Desert Outpost, Arctic Hangar), [M] Full Tactical Map, Single Player & WebSocket Multiplayer Rooms, 5v5 TDM, FFA, Accounts + 6-Digit OTP & Hardware Auto-DRS.",
    controls: [
      { key: "WASD", label: "Move" },
      { key: "LMB / RMB", label: "Shoot / ADS" },
      { key: "1–4", label: "Weapons" },
      { key: "R / G", label: "Reload / Frag" },
      { key: "M / TAB", label: "Full Map / Board" },
      { key: "T / ESC", label: "MP Chat / Pause" },
    ],
  },
  {
    id: "valorant-protocol",
    title: "VALORANT PROTOCOL",
    genre: "5v5 TACTICAL · 3 MAPS",
    accent: "#ff4655",
    icon: "⚡",
    src: "/games/valorant-protocol/index.html",
    downloadUrl: "/downloads/Valorant-Protocol-Windows.zip",
    downloadName: "Valorant-Protocol-Windows.zip",
    sizeLabel: "132 KB",
    desc: "Realistic 5v5 Tactical Shooter across 3 selectable PBR maps (Ascent Courtyard, Bind Desert Bazaar, Icebox Arctic Port)! Features articulated armored agents, gloved weapons, live corner radar + [M] Full Map, Buy Menu [B] & Spike Plant [F].",
    controls: [
      { key: "WASD", label: "Move" },
      { key: "LMB / RMB", label: "Fire / Scope" },
      { key: "1–4", label: "Vandal/Phantom/Op/Sheriff" },
      { key: "C / Q / E / X", label: "Dash/Flash/Smoke/Ult" },
      { key: "M / F / B", label: "Map / Spike / Buy" },
      { key: "ESC", label: "Pause" },
    ],
  },
  {
    id: "aetheria-impact",
    title: "AETHERIA IMPACT",
    genre: "OPEN-WORLD 3D RPG",
    accent: "#facc15",
    icon: "✨",
    src: "/games/aetheria-impact/index.html",
    downloadUrl: "/downloads/Aetheria-Impact-Windows.zip",
    downloadName: "Aetheria-Impact-Windows.zip",
    sizeLabel: "136 KB",
    desc: "Realistic PBR multi-biome infinite open world (Meadow, Desert, Dragonspine Peaks & Obsidian Caldera) with 360° sky dome, sculpted temples & trees, articulated Abyssal Sovereign Boss, 5-Act Archon Story & live Biome Minimap + [M] World Atlas!",
    controls: [
      { key: "WASD", label: "Explore" },
      { key: "1–4", label: "Switch Hero" },
      { key: "LMB", label: "Elemental Attack" },
      { key: "E / Q", label: "Skill / Burst" },
      { key: "M / F", label: "World Map / Talk" },
      { key: "Hold Space", label: "Wind Glider" },
    ],
  },
  {
    id: "voxelcraft-3d",
    title: "VOXELCRAFT 3D",
    genre: "INFINITE VOXEL + STORY",
    accent: "#4ade80",
    icon: "⛏️",
    src: "/games/voxelcraft-3d/index.html",
    downloadUrl: "/downloads/VoxelCraft-3D-Windows.zip",
    downloadName: "VoxelCraft-3D-Windows.zip",
    sizeLabel: "133 KB",
    desc: "Infinite chunk-streaming seeded world across 4 Biomes with dynamic Sun/Moon starry sky dome, articulated Creepers/Zombies & Obsidian Warden Golem, Enchanted Diamond Pickaxe, 5-Chapter Story, persistent saves [K] & live [M] Biome Map!",
    controls: [
      { key: "WASD", label: "Walk" },
      { key: "LMB / RMB", label: "Mine / Place" },
      { key: "1–9, 0", label: "10 Blocks + TNT" },
      { key: "M", label: "Full Biome Map" },
      { key: "V", label: "Creative Flight" },
      { key: "K / F", label: "Save / Story" },
    ],
  },
];

const CLOUD_TOKEN_KEY = "battamizdill_cloud_token_v1";

async function webCloudApi(action, opts = {}) {
  const token = localStorage.getItem(CLOUD_TOKEN_KEY) || "";
  const headers = { Accept: "application/json" };
  if (opts.body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api/game/${action}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) throw new Error(data.error || "Cloud request failed");
  return data;
}

function ShadowProtocolGame() {
  const stageRef = useRef(null);
  const iframeRef = useRef(null);
  const [activeId, setActiveId] = useState(GAMES[0].id);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Unified Cloud Account, Progression & Global Leaderboard State
  const [cloudUser, setCloudUser] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [authTab, setAuthTab] = useState("login");
  const [authMsg, setAuthMsg] = useState({ text: "", ok: false });
  const [verifiedSignup, setVerifiedSignup] = useState(null);
  const [form, setForm] = useState({ id: "", user: "", email: "", pw: "", otp: "" });

  const activeGame = GAMES.find((g) => g.id === activeId) || GAMES[0];

  const refreshCloud = async () => {
    try {
      const lb = await webCloudApi("leaderboard");
      if (Array.isArray(lb.leaderboard)) setLeaderboard(lb.leaderboard);
    } catch { }
    if (localStorage.getItem(CLOUD_TOKEN_KEY)) {
      try {
        const prof = await webCloudApi("profile");
        if (prof.user) setCloudUser(prof.user);
      } catch {
        setCloudUser(null);
      }
    }
  };

  useEffect(() => {
    refreshCloud();
    const onStorage = (e) => {
      if (e.key === CLOUD_TOKEN_KEY) refreshCloud();
    };
    window.addEventListener("storage", onStorage);
    const poll = setInterval(refreshCloud, 15000);
    return () => {
      window.removeEventListener("storage", onStorage);
      clearInterval(poll);
    };
  }, []);

  const handleCloudLogin = async (e) => {
    e.preventDefault();
    setAuthMsg({ text: "Signing in to website backend...", ok: true });
    try {
      const res = await webCloudApi("login", { method: "POST", body: { identifier: form.id, password: form.pw } });
      localStorage.setItem(CLOUD_TOKEN_KEY, res.token);
      setCloudUser(res.user);
      setAuthMsg({ text: "", ok: true });
      setReloadKey((k) => k + 1);
      refreshCloud();
    } catch (err) {
      setAuthMsg({ text: err.message, ok: false });
    }
  };

  const handleRequestOtp = async () => {
    try {
      const target = authTab === "signup" ? form.email : form.email || form.id;
      const res = await webCloudApi("otp", { method: "POST", body: { purpose: authTab === "signup" ? "signup" : "reset", target } });
      setAuthMsg({
        text: res.message || "6-digit OTP sent! Check your email inbox or phone SMS.",
        ok: true,
      });
    } catch (err) {
      setAuthMsg({ text: err.message, ok: false });
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setAuthMsg({ text: "Verifying 6-digit OTP...", ok: true });
    try {
      const res = await webCloudApi("verify-otp", {
        method: "POST",
        body: { target: form.email, otpCode: form.otp },
      });
      setVerifiedSignup({ verifyToken: res.verifyToken, target: res.target, channel: res.channel });
      setForm((f) => ({ ...f, otp: "" }));
      setAuthMsg({ text: res.message || "Verified! Now set your username and password.", ok: true });
    } catch (err) {
      setAuthMsg({ text: err.message, ok: false });
    }
  };

  const handleCloudResetPassword = async (e) => {
    e.preventDefault();
    setAuthMsg({ text: "Updating password securely...", ok: true });
    try {
      const res = await webCloudApi("reset-password", {
        method: "POST",
        body: { identifier: form.email || form.id, otpCode: form.otp, newPassword: form.pw },
      });
      setForm((f) => ({ ...f, pw: "", otp: "" }));
      setAuthTab("login");
      setAuthMsg({ text: res.message || "Password updated! Sign in with your new password.", ok: true });
    } catch (err) {
      setAuthMsg({ text: err.message, ok: false });
    }
  };

  const handleCloudSignup = async (e) => {
    e.preventDefault();
    if (!verifiedSignup?.verifyToken) {
      setAuthMsg({ text: "Please verify your email or phone number with OTP first.", ok: false });
      return;
    }
    setAuthMsg({ text: "Creating verified cloud account...", ok: true });
    try {
      const res = await webCloudApi("register", {
        method: "POST",
        body: {
          username: form.user,
          target: verifiedSignup.target,
          password: form.pw,
          verifyToken: verifiedSignup.verifyToken,
        },
      });
      localStorage.setItem(CLOUD_TOKEN_KEY, res.token);
      setCloudUser(res.user);
      setVerifiedSignup(null);
      setAuthMsg({ text: "", ok: true });
      setReloadKey((k) => k + 1);
      refreshCloud();
    } catch (err) {
      setAuthMsg({ text: err.message, ok: false });
    }
  };

  const handleCloudLogout = () => {
    localStorage.removeItem(CLOUD_TOKEN_KEY);
    setCloudUser(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const target = stageRef.current || iframeRef.current;
        if (target?.requestFullscreen) await target.requestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch { }
  };

  return (
    <section className="sp-page">
      {/* Header + All-4-Games Windows Pack Download */}
      <div className="sp-header">
        <div className="sp-title-group">
          <span className="sp-badge">
            <FiCrosshair aria-hidden="true" />
            4 SEPARATE GPU 3D GAMES · PLAY ONLINE OR DOWNLOAD FOR WINDOWS
          </span>
          <h1>
            BATTAMIZ <span>3D GAME ARCADE</span>
          </h1>
          <p className="sp-subtitle">
            Four completely separate 3D WebGL games — <strong>Shadow Protocol FPS</strong>,{" "}
            <strong>Valorant Protocol</strong>, <strong>Aetheria Impact RPG</strong>, and{" "}
            <strong>VoxelCraft 3D</strong>. Play directly with dedicated GPU acceleration or
            download any game as a standalone <strong>Windows Desktop App (.zip)</strong>.
          </p>
        </div>

        <div className="sp-actions">
          <a
            className="btn btn-dual sp-action-btn"
            href="/downloads/BattamizDill-All-4-Games-Windows.zip"
            download="BattamizDill-All-4-Games-Windows.zip"
          >
            <FiMonitor />
            <span>Download All 4 Games (Windows · 581 KB)</span>
          </a>

          <a
            className="btn ghost btn-cyan sp-action-btn"
            href={activeGame.downloadUrl}
            download={activeGame.downloadName}
          >
            <FiDownload />
            <span>Download {activeGame.title} ({activeGame.sizeLabel})</span>
          </a>
        </div>
      </div>

      {/* 4 Separate Game Selector + Individual Windows Downloads */}
      <div className="sp-arcade-grid">
        {GAMES.map((g) => {
          const isSelected = g.id === activeGame.id;
          return (
            <article
              key={g.id}
              className={`sp-game-card ${isSelected ? "selected" : ""}`}
              style={{ "--game-accent": g.accent }}
            >
              <div className="sp-game-card-top">
                <span className="sp-game-emoji">{g.icon}</span>
                <span className="sp-game-genre">{g.genre}</span>
              </div>
              <h3>{g.title}</h3>
              <p>{g.desc}</p>
              <div className="sp-game-card-actions">
                <button
                  type="button"
                  className={isSelected ? "btn btn-dual sp-sm-btn" : "btn ghost btn-cyan sp-sm-btn"}
                  onClick={() => {
                    setActiveId(g.id);
                    setReloadKey((k) => k + 1);
                  }}
                >
                  <FiPlay />
                  <span>{isSelected ? "Playing Below" : "Play Game"}</span>
                </button>
                <a
                  className="sp-win-dl-link"
                  href={g.downloadUrl}
                  download={g.downloadName}
                  title={`Download ${g.title} for Windows (${g.sizeLabel})`}
                >
                  <FiDownload />
                  <span>Windows .zip</span>
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Active Game Stage */}
      <div className="sp-stage-wrap" ref={stageRef} style={{ borderColor: activeGame.accent }}>
        <div className="sp-stage-bar">
          <div className="sp-stage-status">
            <span className="sp-dot" style={{ background: activeGame.accent, boxShadow: `0 0 10px ${activeGame.accent}` }} />
            <span>
              <strong>{activeGame.icon} {activeGame.title}</strong> · Dedicated GPU Viewport (Website background auto-paused for max FPS)
            </span>
          </div>
          <div className="sp-stage-tools">
            <a
              className="sp-stage-fs-btn"
              href={activeGame.src}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in full browser tab"
            >
              <FiExternalLink />
            </a>
            <button
              type="button"
              className="sp-stage-fs-btn"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Reload game"
            >
              <FiRotateCw />
            </button>
            <button
              type="button"
              className="sp-stage-fs-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <FiMinimize2 /> : <FiMaximize2 />}
            </button>
          </div>
        </div>

        <div
          className="sp-direct-stage"
          style={{
            minHeight: 360,
            padding: "44px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 16,
            background: `radial-gradient(circle at 50% 25%, ${activeGame.accent}24, #060914 70%)`,
          }}
        >
          <div style={{ fontSize: "3.2rem", lineHeight: 1 }}>{activeGame.icon}</div>
          <h2 style={{ margin: 0, fontSize: "clamp(1.5rem, 3vw, 2.2rem)" }}>{activeGame.title}</h2>
          <p style={{ margin: 0, maxWidth: 580, opacity: 0.82, lineHeight: 1.6 }}>
            {activeGame.tagline || activeGame.description || "Launch in dedicated full-screen WebGL GPU mode for maximum FPS and full pointer-lock mouse controls."}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 8 }}>
            <a
              className="btn btn-dual"
              href={activeGame.src}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 24px" }}
            >
              <span>▶ Play {activeGame.title} Now</span>
            </a>
            <a
              className="btn ghost"
              href={activeGame.src}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 20px" }}
            >
              <FiExternalLink />
              <span>Open in New Tab</span>
            </a>
          </div>
          <small style={{ opacity: 0.65 }}>
            Dedicated full-window launch — smooth 60–144 FPS with full keyboard &amp; mouse lock
          </small>
        </div>
      </div>

      {/* Cloud Account, Cross-Game Progression & Global Backend Leaderboard */}
      <div className="sp-cloud-grid">
        <div className="sp-cloud-card">
          <div className="sp-cloud-head">
            <span className="sp-controls-label">☁️ CLOUD ACCOUNT &amp; PROGRESSION (WEB + WINDOWS SYNC)</span>
            {cloudUser && (
              <button type="button" className="sp-cloud-mini-btn" onClick={handleCloudLogout}>
                Sign Out
              </button>
            )}
          </div>

          {cloudUser ? (
            <div className="sp-prog-wrap">
              <div className="sp-prog-user">
                <div>
                  <strong>⚡ {cloudUser.username}</strong>
                  <span className="sp-rank-chip" style={{ color: cloudUser.progression?.rank?.color || "#facc15" }}>
                    {cloudUser.progression?.rank?.icon} {cloudUser.progression?.rank?.name} ({cloudUser.progression?.rankPoints || 0} RP)
                  </span>
                </div>
                <div className="sp-prog-currencies">
                  <span>🪙 {cloudUser.progression?.credits || 0} CR</span>
                  <span>✨ {cloudUser.progression?.primogems || 0}</span>
                  <span>💎 {cloudUser.progression?.diamonds || 0}</span>
                </div>
              </div>

              <div className="sp-bars-row">
                <div className="sp-bar-col">
                  <div className="sp-bar-lbl">
                    <span>Account Level {cloudUser.progression?.level || 1}</span>
                    <span>{cloudUser.progression?.xp || 0} / {cloudUser.progression?.xpToNext || 250} XP</span>
                  </div>
                  <div className="sp-bar-track">
                    <div
                      className="sp-bar-fill xp"
                      style={{ width: `${Math.min(100, Math.round(((cloudUser.progression?.xp || 0) / Math.max(1, cloudUser.progression?.xpToNext || 250)) * 100))}%` }}
                    />
                  </div>
                </div>
                <div className="sp-bar-col">
                  <div className="sp-bar-lbl">
                    <span>🎟️ Season Battle Pass Tier {cloudUser.progression?.battlePassTier || 1} / 30</span>
                    <span>{cloudUser.progression?.battlePassXp || 0} / 300 XP</span>
                  </div>
                  <div className="sp-bar-track">
                    <div
                      className="sp-bar-fill bp"
                      style={{ width: `${Math.min(100, Math.round(((cloudUser.progression?.battlePassXp || 0) / 300) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="sp-pergame-pills">
                <span>🎯 Shadow Kills: <b>{cloudUser.games?.["shadow-protocol"]?.stats?.kills || 0}</b></span>
                <span>⚡ Valorant Wins: <b>{cloudUser.games?.["valorant-protocol"]?.wins || 0}</b></span>
                <span>✨ Aetheria Story: <b>Act {cloudUser.games?.["aetheria-impact"]?.act || 1}/5</b></span>
                <span>⛏️ VoxelCraft Story: <b>Ch {cloudUser.games?.["voxelcraft-3d"]?.chapter || 1}/5</b></span>
                <span>🏆 Achievements: <b>{cloudUser.progression?.achievements?.length || 1}</b></span>
              </div>
            </div>
          ) : (
            <div className="sp-cloud-auth">
              <div className="sp-cloud-tabs">
                <button type="button" className={authTab === "login" ? "active" : ""} onClick={() => { setAuthTab("login"); setAuthMsg({ text: "", ok: true }); }}>Login</button>
                <button type="button" className={authTab === "signup" ? "active" : ""} onClick={() => { setAuthTab("signup"); setAuthMsg({ text: "", ok: true }); }}>Sign Up</button>
                <button type="button" className={authTab === "reset" ? "active" : ""} onClick={() => { setAuthTab("reset"); setAuthMsg({ text: "", ok: true }); }}>Reset Password</button>
              </div>
              {authTab === "login" ? (
                <form className="sp-cloud-form" onSubmit={handleCloudLogin}>
                  <input placeholder="Username, Email or Phone" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} required />
                  <input type="password" placeholder="Password" value={form.pw} onChange={(e) => setForm({ ...form, pw: e.target.value })} required />
                  <button type="submit" className="btn btn-dual sp-sm-btn">Sign In &amp; Sync</button>
                </form>
              ) : authTab === "signup" ? (
                !verifiedSignup ? (
                  <form className="sp-cloud-form" onSubmit={handleVerifySignupOtp}>
                    <small style={{ opacity: 0.8 }}>Step 1 of 2 — Verify your Email or Phone (+91...) via OTP first</small>
                    <input
                      type="text"
                      placeholder="Email Address or Phone (+919876543210)"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                    <div className="sp-otp-line">
                      <input
                        placeholder="6-Digit OTP"
                        value={form.otp}
                        onChange={(e) => setForm({ ...form, otp: e.target.value })}
                        maxLength={6}
                        required
                      />
                      <button type="button" className="sp-cloud-mini-btn" onClick={handleRequestOtp}>Send OTP</button>
                    </div>
                    <button type="submit" className="btn btn-dual sp-sm-btn">Verify OTP &amp; Continue →</button>
                  </form>
                ) : (
                  <form className="sp-cloud-form" onSubmit={handleCloudSignup}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: 8, background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.4)", fontSize: "0.82rem", color: "#bbf7d0" }}>
                      <span>✅ Verified: {verifiedSignup.target}</span>
                      <button type="button" className="sp-cloud-mini-btn" onClick={() => setVerifiedSignup(null)}>Change</button>
                    </div>
                    <input placeholder="Choose Username (3-20 chars)" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} required />
                    <input type="password" placeholder="Create Password (min 6 chars)" value={form.pw} onChange={(e) => setForm({ ...form, pw: e.target.value })} required />
                    <button type="submit" className="btn btn-dual sp-sm-btn">Create Verified Account</button>
                  </form>
                )
              ) : (
                <form className="sp-cloud-form" onSubmit={handleCloudResetPassword}>
                  <input type="email" placeholder="Registered Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  <div className="sp-otp-line">
                    <input placeholder="6-Digit Reset OTP (from Email)" value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value })} maxLength={6} required />
                    <button type="button" className="sp-cloud-mini-btn" onClick={handleRequestOtp}>Email Code</button>
                  </div>
                  <input type="password" placeholder="New Password (min 6 chars)" value={form.pw} onChange={(e) => setForm({ ...form, pw: e.target.value })} required />
                  <button type="submit" className="btn btn-dual sp-sm-btn">Reset Password</button>
                </form>
              )}
              {authMsg.text && <div className={`sp-cloud-msg ${authMsg.ok ? "ok" : "err"}`}>{authMsg.text}</div>}
            </div>
          )}
        </div>

        <div className="sp-cloud-card">
          <div className="sp-cloud-head">
            <span className="sp-controls-label">🏆 GLOBAL CLOUD LEADERBOARD (LIVE BACKEND)</span>
            <button type="button" className="sp-cloud-mini-btn" onClick={refreshCloud}>↻ Refresh</button>
          </div>
          <div className="sp-lb-list">
            {leaderboard.length > 0 ? (
              leaderboard.slice(0, 6).map((p, i) => (
                <div className={`sp-lb-row ${cloudUser?.id === p.id ? "me" : ""}`} key={p.id || i}>
                  <span className="sp-lb-rank">#{i + 1}</span>
                  <strong>{p.rankIcon || "⚡"} {p.username}</strong>
                  <small>LVL {p.level} · BP T{p.battlePassTier || 1}</small>
                  <span className="sp-lb-rp">{p.rankPoints} RP</span>
                </div>
              ))
            ) : (
              <p className="sp-lb-empty">Sign up and play any of the 4 games (Web or Windows PC) to claim #1 on the live BattamizDill cloud leaderboard!</p>
            )}
          </div>
        </div>
      </div>

      {/* Active Game Controls Strip + Windows Cloud Guide */}
      <div className="sp-controls-card">
        <div className="sp-controls-head">
          <div className="sp-controls-label">{activeGame.title} CONTROLS</div>
          <div className="sp-win-hint">
            🪟 <strong>Windows Cloud App Guide:</strong> Download any <code>.zip</code> ➔ Extract ➔ Connect to Internet ➔ Double-click <code>Play-*.bat</code> &amp; log in with your <code>battamizdill.com</code> account to sync all progression to the website backend!
          </div>
        </div>
        <div className="sp-controls-list">
          {activeGame.controls.map((ctrl) => (
            <div className="sp-control-pill" key={ctrl.key}>
              <kbd>{ctrl.key}</kbd>
              <span>{ctrl.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ShadowProtocolGame;
