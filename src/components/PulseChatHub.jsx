import { useEffect, useState } from "react";
import {
  FiExternalLink,
  FiMessageCircle,
  FiVideo,
  FiCircle,
  FiGlobe,
  FiSmartphone,
  FiShield,
} from "react-icons/fi";

function PulseChatHub() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    fetch("/chat/api/health")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (active) setStatus(d?.ok ? "online" : "offline");
      })
      .catch(() => {
        if (active) setStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const features = [
    {
      icon: FiMessageCircle,
      title: "Discord Servers & WhatsApp DMs",
      desc: "Create servers with multiple channels & invite codes, private groups, 1-on-1 DMs, replies, reactions, and voice notes.",
    },
    {
      icon: FiVideo,
      title: "Voice, HD Video & Screen Share",
      desc: "Jump into voice/video rooms or start ringing 1-on-1 & group WebRTC calls with mic mute, camera toggle, and screen share.",
    },
    {
      icon: FiCircle,
      title: "24-Hour Stories",
      desc: "Share photo, video, or gradient text stories with glowing Midnight rings, viewer counters, and automatic 24h expiry.",
    },
    {
      icon: FiGlobe,
      title: "Social Feed (X + Instagram)",
      desc: "Publish posts with photos or videos, follow creators, switch between For You & Following timelines, like, repost, and comment.",
    },
  ];

  return (
    <section className="pulse-hub-section">
      <div className="card pulse-hero-card">
        <div className="pulse-status-pill">
          <span className={`pulse-live-dot ${status === "offline" ? "off" : ""}`} />
          <span>
            {status === "online"
              ? "Midnight Pulse Server Online"
              : status === "checking"
                ? "Checking server status..."
                : "Reconnecting..."}
          </span>
        </div>

        <h1 className="pulse-hero-title">
          Midnight Pulse
          <span className="hero-gradient-text">
            Chat, Voice, Video, Stories &amp; Social Feed — Everywhere.
          </span>
        </h1>

        <p className="clean-lead" style={{ margin: "12px auto 24px", textAlign: "center" }}>
          One fast, secure cross-platform app combining the best of Discord, WhatsApp, Instagram, and X. Runs right in your browser and installs natively on Windows, macOS, Android, and iOS.
        </p>

        <div className="pulse-hero-actions">
          <a href="/chat/" className="btn btn-dual pulse-launch-btn">
            <FiMessageCircle />
            <span>Launch Midnight Pulse</span>
          </a>
          <a
            href="/chat/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn ghost pulse-launch-btn"
          >
            <FiExternalLink />
            <span>Open in New Tab</span>
          </a>
        </div>

        <div className="pulse-trust-row">
          <span>
            <FiShield /> Scrypt Password Hashing &amp; HttpOnly Cookies
          </span>
          <span>
            <FiSmartphone /> 1-Click Install PWA (Win · Mac · Android · iOS)
          </span>
        </div>
      </div>

      <div className="grid pulse-feature-grid">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <article className="card pulse-feature-card" key={f.title}>
              <div className="pulse-feature-ico">
                <Icon />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </article>
          );
        })}
      </div>

      <div className="card pulse-install-guide">
        <h3>Install as a Native App on Any Device</h3>
        <div className="pulse-install-grid">
          <div>
            <strong>Windows &amp; macOS</strong>
            <p>Open Midnight Pulse in Chrome or Edge and click the Install icon in the address bar.</p>
          </div>
          <div>
            <strong>Android</strong>
            <p>Open in Chrome and tap Install App or Add to Home Screen.</p>
          </div>
          <div>
            <strong>iPhone &amp; iPad (iOS)</strong>
            <p>Open in Safari, tap the Share button, then choose Add to Home Screen.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PulseChatHub;
