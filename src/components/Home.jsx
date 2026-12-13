import { EXPERIENCE, ME, PROJECTS } from "../data";
import battamizLogo from "../assets/battamizdill-logo.png";
import Card from "./Card";
import Collaborate from "./Collaborate";

const TRIO_CHARACTERS = [
  {
    id: "elsa",
    name: "Elsa",
    title: "Frost Ice Sovereign",
    accent: "ice",
    badge: "❄️ FROST ICE · #7DD3FC",
    image: "/trio/elsa.jpg?v=9",
    quote: "Crystal-clear architecture, zero-lag performance, and ice-sharp UI precision.",
    traits: ["Frost Aura", "Ultra-Fast", "Crystal Clarity"],
    galleryHash: "#hinata?q=Elsa",
  },
  {
    id: "hinata",
    name: "Hinata Hyuga",
    title: "Midnight Crimson Core",
    accent: "crimson",
    badge: "🔴 MIDNIGHT BLUE & CRIMSON · #DC143C",
    image: "/trio/hinata.jpg?v=9",
    quote: "Byakugan-level security, quiet strength, and relentless 24/7 bot & web reliability.",
    traits: ["Byakugan Shield", "Midnight Core", "24/7 Suite"],
    galleryHash: "#hinata?q=Hinata",
  },
  {
    id: "ino",
    name: "Ino Yamanaka",
    title: "Royal Purple Tactician",
    accent: "purple",
    badge: "💜 ROYAL PURPLE · #A855F7",
    image: "/trio/ino.jpg?v=9",
    quote: "Real-time sync, sharp aesthetics, and effortless communication across every device.",
    traits: ["Royal Violet", "Real-Time Sync", "Sharp Design"],
    galleryHash: "#hinata?q=Ino%20Yamanaka",
  },
];

const PLATFORM_FEATURES = [
  {
    badge: "LIVE PWA · WEBRTC",
    title: "Midnight Pulse Super-App",
    desc: "Cross-platform Discord servers, WhatsApp groups, 24h stories, social feed, voice notes & HD video calls.",
    href: "#pulse",
    cta: "Launch Pulse →",
  },
  {
    badge: "24/7 DUAL BOT SUITE",
    title: "Rainfall & HinataCore Bots",
    desc: "AI Chatbot (Gemini + ChatGPT), AI Image Gen, Music, Anti-Nuke, Learning Bot, Quotes, Nezuko & UPI Payments.",
    href: "#bots",
    cta: "Open Bot Suite →",
  },
  {
    badge: "LIVE 2K / 4K ARCHIVE",
    title: "Ino × Hinata × Elsa Gallery",
    desc: "Multi-filter 2K/4K visual search across Characters, Anime, and Wallpapers with instant HD lightbox.",
    href: "#hinata",
    cta: "Browse Gallery →",
  },
  {
    badge: "THREE.JS · CLOUD SYNC",
    title: "Shadow Protocol 3D & Stats",
    desc: "Browser-native 3D action game with cloud accounts plus live Valorant, Genshin, Minecraft & Steam stats.",
    href: "#game",
    cta: "Play & Track →",
  },
];

const REALMS = [
  { id: "all", label: "✨ All Trio" },
  { id: "elsa", label: "❄️ Elsa Frost" },
  { id: "hinata", label: "🔴 Hinata Midnight" },
  { id: "ino", label: "💜 Ino Violet" },
];

function Home({ realm = "all", onSelectRealm, onOpenCmdk, siteConfig = {}, siteUser }) {
  const heroEyebrow = siteConfig.heroEyebrow || "Midnight × Ino × Hinata × Elsa · Fast · Secure · Interactive";
  const heroName = siteConfig.heroName || ME.name;
  const heroHeadline = siteConfig.heroHeadline || "Midnight Blue, Frost Ice, Royal Purple & Crimson Craft.";
  const heroBio = siteConfig.heroBio || ME.bio;
  const showcaseTitle = siteConfig.showcaseTitle || "Unified Web, Pulse Chat & Discord Ecosystem";
  const showcaseDesc =
    siteConfig.showcaseDesc ||
    "Built for speed, clarity, and security — featuring TLS 1.3 edge protection, OTP-verified identity auth, live character theme switching, and Ctrl+K instant navigation.";

  return (
    <>
      <section className="hero clean-hero">
        <div className="clean-hero-copy">
          <div className="clean-eyebrow">
            <span className="clean-dot" />
            <span>{heroEyebrow}</span>
          </div>

          <h1>
            Hi, I&apos;m {heroName}
            <span className="hero-gradient-text">
              {heroHeadline}
            </span>
          </h1>

          <p className="clean-lead">{heroBio}</p>

          <div className="hero-cta-group clean-cta-group">
            <a className="btn btn-dual" href={siteUser ? "#manage" : "#auth"}>
              {siteUser ? (siteUser.role === "owner" || siteUser.role === "manager" ? "Open Manage Console" : "My Verified Account") : "Login / OTP Sign Up"}
            </a>
            <a className="btn ghost" href="#pulse">
              Open Pulse Chat
            </a>
            <a className="btn ghost" href="#hinata">
              Trio 2K Gallery
            </a>
            <a className="btn ghost" href="#bots">
              Discord Bots
            </a>
            {onOpenCmdk && (
              <button
                type="button"
                className="btn ghost hero-cmdk-btn"
                onClick={onOpenCmdk}
              >
                ⌘K Quick Jump
              </button>
            )}
          </div>

          {/* Live Interactive Realm Aura Switcher */}
          <div className="realm-switcher" role="group" aria-label="Switch live character theme aura">
            <span className="realm-switcher-label">Live Aura:</span>
            {REALMS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`realm-pill ${realm === r.id ? "active" : ""}`}
                onClick={() => onSelectRealm?.(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="clean-quick-links">
            <a href="#hinata?q=Elsa">Elsa 2K</a>
            <span>·</span>
            <a href="#hinata?q=Hinata">Hinata 2K</a>
            <span>·</span>
            <a href="#hinata?q=Ino%20Yamanaka">Ino 2K</a>
            <span>·</span>
            <a href="#projects">Projects</a>
            <span>·</span>
            <a href="#game">3D Game</a>
            <span>·</span>
            <a href="#gamestats">GameStats</a>
            <span>·</span>
            <a href="#resume">Resume</a>
          </div>
        </div>

        <div className="hero-logo-stage">
          <div className="hero-logo-orb" aria-hidden="true" />
          <div className="hero-logo-ring">
            <img
              src={battamizLogo}
              alt="Midnight × Ino × Hinata × Elsa Official Logo"
              width={320}
              height={320}
              className="hero-logo-img"
              decoding="async"
            />
          </div>
          <div className="hero-logo-caption">
            <span className="hero-logo-title">MIDNIGHT × INO × HINATA × ELSA</span>
            <div className="hero-logo-chips">
              <button
                type="button"
                className={`hero-logo-chip ice ${realm === "elsa" ? "active" : ""}`}
                onClick={() => onSelectRealm?.(realm === "elsa" ? "all" : "elsa")}
              >
                ❄️ Elsa
              </button>
              <button
                type="button"
                className={`hero-logo-chip crimson ${realm === "hinata" ? "active" : ""}`}
                onClick={() => onSelectRealm?.(realm === "hinata" ? "all" : "hinata")}
              >
                🔴 Hinata
              </button>
              <button
                type="button"
                className={`hero-logo-chip purple ${realm === "ino" ? "active" : ""}`}
                onClick={() => onSelectRealm?.(realm === "ino" ? "all" : "ino")}
              >
                💜 Ino
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Trio Character Spotlight Cards */}
      <div className="clean-section-head">
        <h2>Midnight × Ino × Hinata × Elsa Universe</h2>
        <a href="#hinata" className="clean-section-link">
          Open full 2K gallery →
        </a>
      </div>
      <section className="trio-spotlight-grid" aria-label="Ino, Hinata, and Elsa Character Spotlights">
        {TRIO_CHARACTERS.map((char) => {
          const isSelected = realm === char.id;
          return (
            <article
              key={char.id}
              className={`card trio-char-card accent-${char.accent} ${isSelected ? "is-active-realm" : ""}`}
            >
              <div className="trio-char-media">
                <img
                  src={char.image}
                  alt={`${char.name} — ${char.title}`}
                  width={480}
                  height={640}
                  loading="eager"
                  decoding="async"
                />
                <span className="trio-char-badge">{char.badge}</span>
              </div>
              <div className="trio-char-body">
                <div className="trio-char-head">
                  <h3>{char.name}</h3>
                  <span className="trio-char-role">{char.title}</span>
                </div>
                <p className="trio-char-quote">{char.quote}</p>
                <div className="trio-char-traits">
                  {char.traits.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <div className="trio-char-actions">
                  <a className="btn btn-dual trio-card-btn" href={char.galleryHash}>
                    2K Gallery →
                  </a>
                  <button
                    type="button"
                    className={`btn ghost trio-card-btn ${isSelected ? "active-aura" : ""}`}
                    onClick={() => onSelectRealm?.(isSelected ? "all" : char.id)}
                  >
                    {isSelected ? "✓ Aura Active" : "Use Aura"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Official Wide Trio Showcase Banner */}
      <section className="trio-showcase-banner card" aria-label="Midnight Trio Edition Showcase">
        <div className="trio-showcase-img-wrap">
          <img
            src="/midnight-trio-banner.jpg?v=9"
            alt="Midnight × Ino × Hinata × Elsa Official Edition Banner"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="trio-showcase-meta">
          <div>
            <span className="trio-pill">❄️ MIDNIGHT BLUE · FROST ICE · ROYAL PURPLE · CRIMSON RED</span>
            <h2>{showcaseTitle}</h2>
            <p>{showcaseDesc}</p>
          </div>
          <div className="trio-showcase-actions">
            <a className="btn btn-dual" href="#pulse">
              Launch Midnight Pulse
            </a>
            <a className="btn ghost" href="#bots">
              Manage Discord Bots
            </a>
          </div>
        </div>
      </section>

      {/* Interactive Platform Ecosystem Quick Hub */}
      <div className="clean-section-head">
        <h2>Interactive Ecosystem</h2>
        <span className="clean-section-sub">Press Ctrl+K anywhere to jump instantly</span>
      </div>
      <section className="eco-feature-grid" aria-label="Platform Features">
        {PLATFORM_FEATURES.map((feat) => (
          <a key={feat.title} href={feat.href} className="card eco-feature-card">
            <span className="eco-badge">{feat.badge}</span>
            <h3>{feat.title}</h3>
            <p>{feat.desc}</p>
            <span className="eco-cta">{feat.cta}</span>
          </a>
        ))}
      </section>

      <div className="stats clean-stats">
        {[
          ["4+ Yrs", "Experience", "2022 – Present"],
          ["80+", "GitHub Repos", "Full-Stack & AI"],
          ["30+", "Shipped Systems", "Web · 3D · Security"],
          ["24/7", "Live Suite", "Chat & Discord Bots"],
        ].map(([number, label, sub]) => (
          <div className="card stat-card" key={label}>
            <h3>{number}</h3>
            <p className="stat-title">{label}</p>
            <small className="stat-sub">{sub}</small>
          </div>
        ))}
      </div>

      <div className="clean-section-head">
        <h2>Featured Work</h2>
        <a href="#projects" className="clean-section-link">
          View all projects →
        </a>
      </div>
      <div className="grid">
        {PROJECTS.slice(0, 6).map((project) => (
          <Card key={project.t} {...project} />
        ))}
      </div>

      <div className="clean-section-head">
        <h2>Experience</h2>
        <a href="#resume" className="clean-section-link">
          Full resume →
        </a>
      </div>
      <div className="exp-timeline">
        {EXPERIENCE.map((item) => (
          <article className="card exp-card" key={`${item.company}-${item.period}`}>
            <div className="exp-card-top">
              <div>
                <span className="exp-badge">{item.badge}</span>
                <h3>{item.role}</h3>
                <p className="exp-meta">
                  <strong>{item.company}</strong> · {item.location}
                </p>
              </div>
              <span className="exp-period">{item.period}</span>
            </div>
            <ul className="exp-bullets">
              {item.highlights.slice(0, 2).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="tags" style={{ marginTop: 12 }}>
              {item.stack.slice(0, 5).map((tech) => (
                <b key={tech}>{tech}</b>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div style={{ marginTop: 56 }}>
        <Collaborate isHomeSection={true} />
      </div>
    </>
  );
}

export default Home;
