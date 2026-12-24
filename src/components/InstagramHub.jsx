import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiInstagram,
  FiSearch,
  FiRefreshCw,
  FiExternalLink,
  FiPlay,
  FiImage,
  FiVideo,
  FiLink,
  FiSettings,
  FiTrash2,
  FiX,
  FiCheck,
  FiHeart,
  FiMessageCircle,
} from "react-icons/fi";
import { siteApi } from "../utils/siteAuthApi";

async function instaApi(endpoint, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`/api/insta/${endpoint}`, {
    method: opts.method || "GET",
    credentials: "include",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function fmtCount(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function InstagramHub({ user, onNotify }) {
  const isOwner = user?.role === "owner";

  const [status, setStatus] = useState({
    connected: false,
    hasBusinessDiscovery: false,
    oauthConfigured: false,
    pinnedEmbeds: [],
  });
  const [profile, setProfile] = useState(null);
  const [media, setMedia] = useState([]);
  const [pinnedEmbeds, setPinnedEmbeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filters & search
  const [tab, setTab] = useState("ALL"); // ALL | PHOTO | REEL | EMBEDS
  const [lookupUser, setLookupUser] = useState("");
  const [activeViewer, setActiveViewer] = useState(null);

  // Owner connect / pin state
  const [showConnect, setShowConnect] = useState(false);
  const [accessToken, setAccessToken] = useState("");
  const [igBusinessId, setIgBusinessId] = useState("");
  const [pinUrl, setPinUrl] = useState("");
  const [pinTitle, setPinTitle] = useState("");
  const [pinAuthor, setPinAuthor] = useState("");
  const [saving, setSaving] = useState(false);

  const loadStatusAndFeed = async (targetUser = "") => {
    setLoading(true);
    setError("");
    try {
      const st = await instaApi("status");
      setStatus(st);
      setPinnedEmbeds(Array.isArray(st.pinnedEmbeds) ? st.pinnedEmbeds : []);
      if (st.profilePreview && !targetUser) setProfile(st.profilePreview);

      if (st.connected) {
        const q = targetUser ? `?username=${encodeURIComponent(targetUser.replace(/^@+/, ""))}` : "";
        const feed = await instaApi(`feed${q}`);
        if (feed.profile) setProfile(feed.profile);
        setMedia(Array.isArray(feed.media) ? feed.media : []);
        if (Array.isArray(feed.pinnedEmbeds)) setPinnedEmbeds(feed.pinnedEmbeds);
      } else if (targetUser) {
        setError("Connect an Instagram Graph Token + IG Business ID in Owner Connect Settings to look up other profiles.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatusAndFeed();
  }, []);

  useEffect(() => {
    if (!activeViewer) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setActiveViewer(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeViewer]);

  const filteredMedia = useMemo(() => {
    if (tab === "PHOTO") return media.filter((m) => m.type === "PHOTO" || m.type === "CAROUSEL");
    if (tab === "REEL") return media.filter((m) => m.type === "REEL");
    return media;
  }, [media, tab]);

  const handleLookup = (e) => {
    e.preventDefault();
    loadStatusAndFeed(lookupUser.trim());
  };

  const handleConnectToken = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await instaApi("connect", {
        method: "POST",
        body: {
          accessToken: accessToken.trim(),
          igBusinessId: igBusinessId.trim(),
        },
      });
      setAccessToken("");
      setProfile(res.profile || null);
      setMedia(Array.isArray(res.media) ? res.media : []);
      setStatus((prev) => ({
        ...prev,
        connected: true,
        hasBusinessDiscovery: Boolean(res.hasBusinessDiscovery),
      }));
      setShowConnect(false);
      onNotify?.(`Connected Instagram @${res.profile?.username || "account"}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleOAuthConnect = async () => {
    try {
      const res = await instaApi("oauth/url");
      if (res.url) window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm("Disconnect Instagram account from the website?")) return;
    try {
      await instaApi("disconnect", { method: "POST" });
      setStatus((prev) => ({ ...prev, connected: false, hasBusinessDiscovery: false }));
      setProfile(null);
      setMedia([]);
      onNotify?.("Instagram disconnected.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePinEmbed = async (e) => {
    e.preventDefault();
    if (!pinUrl.trim()) return;
    setSaving(true);
    setError("");
    try {
      const res = await instaApi("embeds", {
        method: "POST",
        body: {
          url: pinUrl.trim(),
          title: pinTitle.trim(),
          author: pinAuthor.trim(),
        },
      });
      setPinnedEmbeds(res.pinnedEmbeds || []);
      setPinUrl("");
      setPinTitle("");
      setPinAuthor("");
      setTab("EMBEDS");
      onNotify?.("Pinned Instagram Reel / Post to Hub!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEmbed = async (id) => {
    try {
      const res = await instaApi(`embeds/${id}`, { method: "DELETE" });
      setPinnedEmbeds(res.pinnedEmbeds || []);
      onNotify?.("Removed pinned Reel/Post.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="insta-page">
      <div className="card insta-hero-card">
        <div className="insta-hero-head">
          <div>
            <span className="trio-pill">
              <FiInstagram /> INSTAGRAM CONNECT · PHOTOS &amp; REELS
            </span>
            <h1>Instagram Profile, Photos &amp; Reels Hub</h1>
            <p>
              Connect an official Instagram Creator/Business account to stream profile stats, Photos,
              Carousels &amp; Reels directly here — or look up other public Creator/Business profiles via
              Meta Business Discovery.
            </p>
          </div>
          <div className="insta-hero-actions">
            {isOwner && (
              <button type="button" className="btn btn-dual" onClick={() => setShowConnect((v) => !v)}>
                <FiSettings />
                <span>{showConnect ? "Close Setup" : status.connected ? "Manage Instagram" : "Connect Instagram"}</span>
              </button>
            )}
            <button type="button" className="btn ghost" onClick={() => loadStatusAndFeed(lookupUser.trim())} disabled={loading}>
              <FiRefreshCw className={loading ? "hinata-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Profile Lookup Bar */}
        <form className="insta-lookup-bar" onSubmit={handleLookup}>
          <label className="manage-search" style={{ flex: 1 }}>
            <FiSearch />
            <input
              type="text"
              placeholder="Lookup public Creator/Business @username (requires Business Discovery token) or leave blank for connected profile"
              value={lookupUser}
              onChange={(e) => setLookupUser(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-dual" disabled={loading}>
            Fetch Profile &amp; Reels
          </button>
          {lookupUser && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setLookupUser("");
                loadStatusAndFeed("");
              }}
            >
              My Profile
            </button>
          )}
        </form>
      </div>

      {error && (
        <div className="site-auth-alert err" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* Owner-Only Connection & Pin Reel Panel */}
      {isOwner && showConnect && (
        <div className="insta-admin-grid">
          <form className="card insta-admin-card" onSubmit={handleConnectToken}>
            <h2>🔗 Connect Instagram Account (Owner Only)</h2>
            <p className="insta-muted">
              Paste a Meta / Instagram Graph API Access Token. Add your <strong>IG Business User ID</strong>{" "}
              too if you want to search other public Creator/Business profiles via{" "}
              <code>business_discovery</code>.
            </p>
            {status.oauthConfigured && (
              <button type="button" className="btn ghost" onClick={handleOAuthConnect}>
                <FiInstagram />
                <span>Connect via Official Instagram OAuth ↗</span>
              </button>
            )}
            <input
              type="password"
              placeholder="Instagram / Meta Graph Access Token"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Optional IG Business Account ID (for searching other @usernames)"
              value={igBusinessId}
              onChange={(e) => setIgBusinessId(e.target.value.replace(/\D/g, ""))}
            />
            <div className="insta-admin-btns">
              <button type="submit" className="btn btn-dual" disabled={saving}>
                <FiCheck />
                <span>{saving ? "Validating..." : "Save & Connect"}</span>
              </button>
              {status.connected && (
                <button type="button" className="btn ghost danger-outline" onClick={handleDisconnect}>
                  Disconnect
                </button>
              )}
            </div>
          </form>

          <form className="card insta-admin-card" onSubmit={handlePinEmbed}>
            <h2>📌 Pin Public Reel or Post (No Token Needed)</h2>
            <p className="insta-muted">
              Paste any public <code>instagram.com/reel/...</code> or <code>instagram.com/p/...</code> link
              to embed it cleanly on this page.
            </p>
            <input
              type="url"
              placeholder="https://www.instagram.com/reel/..."
              value={pinUrl}
              onChange={(e) => setPinUrl(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Title / Caption (optional)"
              value={pinTitle}
              onChange={(e) => setPinTitle(e.target.value)}
              maxLength={120}
            />
            <input
              type="text"
              placeholder="@creator username (optional)"
              value={pinAuthor}
              onChange={(e) => setPinAuthor(e.target.value)}
              maxLength={50}
            />
            <button type="submit" className="btn btn-dual" disabled={saving}>
              <FiLink />
              <span>Pin Reel / Post</span>
            </button>
          </form>
        </div>
      )}

      {/* Connected Profile Header */}
      {profile && (
        <div className="card insta-profile-card">
          <div className="insta-profile-left">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.username} className="insta-avatar" />
            ) : (
              <div className="insta-avatar placeholder">
                <FiInstagram />
              </div>
            )}
            <div>
              <div className="insta-username-row">
                <h2>@{profile.username}</h2>
                {profile.name && <span className="insta-fullname">{profile.name}</span>}
              </div>
              {profile.biography && <p className="insta-bio">{profile.biography}</p>}
              <div className="insta-stats-row">
                <span>
                  <strong>{fmtCount(profile.mediaCount)}</strong> Posts
                </span>
                <span>
                  <strong>{fmtCount(profile.followers)}</strong> Followers
                </span>
                <span>
                  <strong>{fmtCount(profile.following)}</strong> Following
                </span>
              </div>
            </div>
          </div>
          <a
            href={`https://www.instagram.com/${encodeURIComponent(profile.username)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn ghost"
          >
            <span>Open on Instagram</span>
            <FiExternalLink />
          </a>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="insta-tabs-row">
        <button type="button" className={`vault-filter-pill ${tab === "ALL" ? "active" : ""}`} onClick={() => setTab("ALL")}>
          All Media ({media.length})
        </button>
        <button type="button" className={`vault-filter-pill ${tab === "PHOTO" ? "active" : ""}`} onClick={() => setTab("PHOTO")}>
          <FiImage /> Photos ({media.filter((m) => m.type !== "REEL").length})
        </button>
        <button type="button" className={`vault-filter-pill ${tab === "REEL" ? "active" : ""}`} onClick={() => setTab("REEL")}>
          <FiVideo /> Reels ({media.filter((m) => m.type === "REEL").length})
        </button>
        <button type="button" className={`vault-filter-pill ${tab === "EMBEDS" ? "active" : ""}`} onClick={() => setTab("EMBEDS")}>
          📌 Pinned Reels &amp; Posts ({pinnedEmbeds.length})
        </button>
      </div>

      {/* Media Grid OR Pinned Embeds */}
      {tab === "EMBEDS" ? (
        pinnedEmbeds.length === 0 ? (
          <div className="card empty" style={{ padding: 36, textAlign: "center" }}>
            No pinned Instagram Reels or Posts yet.{isOwner ? " Open Manage Instagram above to pin any public Reel URL." : ""}
          </div>
        ) : (
          <div className="insta-embeds-grid">
            {pinnedEmbeds.map((emb) => (
              <article key={emb.id} className="card insta-embed-card">
                <div className="insta-embed-head">
                  <div>
                    <strong>{emb.title}</strong>
                    {emb.author && <span>@{emb.author}</span>}
                  </div>
                  <div className="insta-embed-head-btns">
                    <a href={emb.permalink} target="_blank" rel="noopener noreferrer" className="ctrl-pill demote" title="Open on Instagram">
                      <FiExternalLink />
                    </a>
                    {isOwner && (
                      <button type="button" className="ctrl-pill danger" onClick={() => handleRemoveEmbed(emb.id)} title="Remove">
                        <FiTrash2 />
                      </button>
                    )}
                  </div>
                </div>
                <iframe
                  src={emb.embedUrl}
                  title={emb.title}
                  loading="lazy"
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                />
              </article>
            ))}
          </div>
        )
      ) : filteredMedia.length === 0 ? (
        <div className="card empty" style={{ padding: 36, textAlign: "center" }}>
          {status.connected
            ? "No photos or reels found for this selection."
            : "Instagram account not connected yet. Sign in as Owner and click Connect Instagram to link your Meta / Instagram Graph token (or switch to Pinned Reels & Posts)."}
        </div>
      ) : (
        <div className="insta-media-grid">
          {filteredMedia.map((item) => (
            <article key={item.id} className="card insta-media-card" onClick={() => setActiveViewer(item)}>
              <div className="insta-media-thumb">
                <img src={item.thumbnailUrl || item.mediaUrl} alt={item.caption.slice(0, 60) || "Instagram media"} loading="lazy" />
                <span className="vault-type-badge">{item.type === "REEL" ? "🎬 REEL" : item.type === "CAROUSEL" ? "🖼️ ALBUM" : "📸 PHOTO"}</span>
                {item.type === "REEL" && (
                  <span className="vault-play-overlay-btn">
                    <FiPlay />
                  </span>
                )}
              </div>
              <div className="insta-media-body">
                <p>{item.caption || "Instagram post"}</p>
                <div className="insta-media-meta">
                  {item.likes !== null && (
                    <span>
                      <FiHeart /> {fmtCount(item.likes)}
                    </span>
                  )}
                  {item.comments !== null && (
                    <span>
                      <FiMessageCircle /> {fmtCount(item.comments)}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Inline Reel Video Player / Photo Lightbox Modal */}
      {activeViewer &&
        createPortal(
          <div
            className="vault-video-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setActiveViewer(null);
            }}
          >
            <div className="vault-video-box">
              <div className="vault-video-top">
                <div className="vault-video-title-wrap">
                  <span className="vault-name-pill">{activeViewer.type}</span>
                  <strong>{profile?.username ? `@${profile.username}` : "Instagram"}</strong>
                </div>
                <div className="vault-video-top-btns">
                  {activeViewer.permalink && (
                    <a href={activeViewer.permalink} target="_blank" rel="noopener noreferrer" className="btn ghost">
                      <span>Open on Instagram</span>
                      <FiExternalLink />
                    </a>
                  )}
                  <button type="button" className="ctrl-pill danger" onClick={() => setActiveViewer(null)} aria-label="Close">
                    <FiX />
                  </button>
                </div>
              </div>
              <div className="vault-video-stage">
                {activeViewer.type === "REEL" ? (
                  <video src={activeViewer.mediaUrl} poster={activeViewer.thumbnailUrl} controls autoPlay playsInline />
                ) : (
                  <img
                    src={activeViewer.mediaUrl || activeViewer.thumbnailUrl}
                    alt={activeViewer.caption || "Instagram Photo"}
                    style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
                  />
                )}
              </div>
              {activeViewer.caption && <p className="vault-video-desc">{activeViewer.caption}</p>}
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
