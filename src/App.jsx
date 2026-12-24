import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  FiSearch,
  FiX,
  FiMenu,
  FiHome,
  FiFolder,
  FiFileText,
  FiUser,
  FiSend,
  FiMail,
  FiBriefcase,
  FiCpu,
  FiCrosshair,
  FiArrowUp,
  FiImage,
  FiMessageCircle,
  FiChevronDown,
  FiCommand,
  FiSliders,
  FiLogIn,
  FiFilm,
  FiInstagram,
} from "react-icons/fi";

import { ME, PAGES } from "./data";
import { verifyOAuthState } from "./utils/security";
import { applyWebsiteGpuMode, getSavedGpuMode } from "./utils/gpuAccel";
import { broadcastAuthSync, siteApi, subscribeAuthSync } from "./utils/siteAuthApi";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Collaborate from "./components/Collaborate";
import CommandPalette from "./components/CommandPalette";
import Player from "./components/Player";
import Stars from "./components/Stars";
import Mascot from "./components/Mascot";
import battamizLogo from "./assets/battamizdill-logo.png";

const PulseChatHub = lazy(() => import("./components/PulseChatHub"));
const HinataGallery = lazy(() => import("./components/HinataGallery"));
const Bots = lazy(() => import("./components/Bots"));
const GameStatsHub = lazy(() => import("./components/GameStatsHub"));
const ShadowProtocolGame = lazy(() => import("./components/ShadowProtocolGame"));
const Projects = lazy(() => import("./components/Projects"));
const Resume = lazy(() => import("./components/Resume"));
const About = lazy(() => import("./components/About"));
const Contact = lazy(() => import("./components/Contact"));
const SiteAuthPage = lazy(() => import("./components/SiteAuthPage"));
const SiteManagePage = lazy(() => import("./components/SiteManagePage"));
const OwnerVaultPage = lazy(() => import("./components/OwnerVaultPage"));
const OwnerJobMailPage = lazy(() => import("./components/OwnerJobMailPage"));
const InstagramHub = lazy(() => import("./components/InstagramHub"));

const DEFAULT_SITE_CFG = {
  heroEyebrow: "Midnight × Ino × Hinata × Elsa · Fast · Secure · Interactive",
  heroName: ME.name,
  heroHeadline: "Midnight Blue, Frost Ice, Royal Purple & Crimson Craft.",
  heroBio: ME.bio,
  showcaseTitle: "Unified Web, Pulse Chat & Discord Ecosystem",
  showcaseDesc:
    "Built for speed, clarity, and security — featuring TLS 1.3 edge protection, OTP-verified identity auth, live character theme switching, and Ctrl+K instant navigation.",
  noticeEnabled: false,
  noticeText: "",
  defaultRealm: "all",
  featuredGalleryTitle: "Midnight × Ino × Hinata × Elsa Gallery",
};

const REALM_LABELS = {
  all: "All Trio Fusion · Blue · Ice · Purple · Red",
  elsa: "Elsa Frost Aura ❄️",
  hinata: "Hinata Midnight Crimson 🔴",
  ino: "Ino Royal Purple 💜",
};

function App() {
  // Capture Discord OAuth2 Implicit Grant callback (#access_token=...) with CSRF state check
  const captureDiscordOAuth = () => {
    const hash = window.location.hash;
    if (hash && hash.includes("access_token=")) {
      const params = new URLSearchParams(hash.slice(1));
      const accessToken = params.get("access_token");
      const returnedState = params.get("state");
      const expiresIn = Number(params.get("expires_in") || 604800);
      if (accessToken && verifyOAuthState(returnedState)) {
        sessionStorage.setItem("battamiz_discord_token", accessToken);
        sessionStorage.setItem(
          "battamiz_discord_token_exp",
          String(Date.now() + expiresIn * 1000),
        );
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}#bots?tab=dashboard`,
        );
        return "bots";
      }
      // Strip tampered/unverified token from URL hash immediately
      window.history.replaceState(null, "", `${window.location.pathname}#bots`);
      return "bots";
    }
    return null;
  };

  const getPage = () => {
    const oauthTarget = captureDiscordOAuth();
    if (oauthTarget) return oauthTarget;
    const rawPage = window.location.hash.slice(1);
    const page = rawPage.split("?")[0].split("/")[0];
    return PAGES.includes(page) ? page : "home";
  };

  const [page, setPage] = useState(getPage);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [siteUser, setSiteUser] = useState(null);
  const [siteConfig, setSiteConfig] = useState(DEFAULT_SITE_CFG);
  const [realm, setRealm] = useState(() => {
    try {
      const saved = localStorage.getItem("battamiz_trio_realm");
      return saved && REALM_LABELS[saved] ? saved : "all";
    } catch {
      return "all";
    }
  });
  const moreMenuRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2600);
  };

  const selectRealm = (nextRealm) => {
    const valid = REALM_LABELS[nextRealm] ? nextRealm : "all";
    setRealm(valid);
    try {
      localStorage.setItem("battamiz_trio_realm", valid);
    } catch {
      // ignore storage restrictions
    }
    showToast(`Theme switched to ${REALM_LABELS[valid]}`);
  };

  useEffect(() => {
    document.documentElement.dataset.realm = realm;
  }, [realm]);

  // Load live public website config + restore signed-in user session on boot
  useEffect(() => {
    siteApi("config")
      .then((res) => {
        if (res?.config) {
          setSiteConfig((prev) => ({ ...prev, ...res.config }));
          if (!localStorage.getItem("battamiz_trio_realm") && res.config.defaultRealm) {
            setRealm(res.config.defaultRealm);
          }
        }
      })
      .catch(() => {});

    siteApi("me")
      .then((res) => {
        if (res?.user) setSiteUser(res.user);
        if (res?.config) setSiteConfig((prev) => ({ ...prev, ...res.config }));
      })
      .catch(() => {
        setSiteUser(null);
      });

    return subscribeAuthSync((evType) => {
      if (evType === "logout") {
        setSiteUser(null);
        if (["manage", "vault"].includes(window.location.hash.replace("#", "").toLowerCase())) {
          window.location.hash = "home";
        }
      } else if (evType === "login") {
        siteApi("me")
          .then((res) => {
            if (res?.user) setSiteUser(res.user);
          })
          .catch(() => {});
      }
    });
  }, []);

  const handleSiteAuthSuccess = (res) => {
    if (res?.user) {
      setSiteUser(res.user);
      broadcastAuthSync("login");
      const roleTag =
        res.user.role === "owner" ? "👑 Owner" : res.user.role === "manager" ? "🛡️ Manager" : "👤 Visitor";
      showToast(`Signed in as ${res.user.displayName || res.user.username} (${roleTag})`);
      if (res.user.role === "owner" || res.user.role === "manager") {
        window.location.hash = "manage";
      } else {
        window.location.hash = "home";
      }
    }
    if (res?.config) setSiteConfig((prev) => ({ ...prev, ...res.config }));
  };

  const handleSiteLogout = async () => {
    await siteApi("logout", { method: "POST" }).catch(() => {});
    setSiteUser(null);
    broadcastAuthSync("logout");
    if (["manage", "vault", "jobmail"].includes(window.location.hash.replace("#", "").toLowerCase())) {
      window.location.hash = "home";
    }
    showToast("Signed out safely");
  };

  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [gpuState, setGpuState] = useState(() => applyWebsiteGpuMode(getSavedGpuMode()));

  const isOwnerUser = siteUser?.role === "owner";
  const canAccessManage = siteUser?.role === "owner" || siteUser?.role === "manager";
  const PRIMARY_NAV = [
    "home",
    "pulse",
    "hinata",
    "bots",
    "projects",
    "contact",
    ...(canAccessManage ? ["manage"] : []),
    ...(isOwnerUser ? ["vault", "jobmail"] : []),
  ];
  const MORE_NAV = ["instagram", "gamestats", "game", "resume", "about", "collaborate"];
  const navLabel = (item) => {
    const map = {
      home: "Home",
      pulse: "Pulse Chat",
      hinata: "Trio Gallery",
      instagram: "Instagram",
      bots: "Bots",
      projects: "Projects",
      contact: "Contact",
      manage: "Manage",
      vault: "Watch Vault",
      jobmail: "Job Mailer",
      auth: siteUser ? `${siteUser.displayName || siteUser.username}` : "Login / Sign Up",
      gamestats: "GameStats",
      game: "3D Game",
      resume: "Resume",
      about: "About",
      collaborate: "Collaborate",
    };
    return map[item] || item[0].toUpperCase() + item.slice(1);
  };

  const cycleGpuMode = () => {
    const order = ["auto", "max", "eco"];
    const next = order[(order.indexOf(gpuState.mode) + 1) % order.length];
    setGpuState(applyWebsiteGpuMode(next));
  };

  // GPU-friendly scroll progress indicator & floating back-to-top button
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY || 0;
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(docH > 0 ? Math.min(100, (y / docH) * 100) : 0);
        setShowBackTop(y > 420);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setPage(getPage());
      setMenuOpen(false);
      setMoreOpen(false);
      window.scrollTo(0, 0);
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  // Close menus on Escape key press, Ctrl+K quick launcher, or clicking outside More dropdown
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMoreOpen(false);
        setMenuOpen(false);
        setCmdkOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMoreOpen(false);
        setCmdkOpen(false);
      }
    };
    const handlePointerOutside = (e) => {
      if (
        moreOpen &&
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target)
      ) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerOutside);
    };
  }, [moreOpen]);

  // Lock background scroll when mobile menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const search = (value) => {
    setQuery(value);

    if (value.trim() && page !== "projects") {
      window.location.hash = "projects";
    }
  };

  const clearSearch = () => {
    setQuery("");
  };

  return (
    <>
      <div
        className="scroll-progress-bar"
        style={{ transform: `scaleX(${scrollProgress / 100})` }}
        aria-hidden="true"
      />
      <Stars paused={page === "game"} />
      <Player paused={page === "game"} />
      {page !== "game" && <Mascot />}

      <nav className={`navbar ${menuOpen ? "menu-open" : ""}`}>
        <a
          className="logo"
          href="#home"
          onClick={() => {
            setMenuOpen(false);
            setMoreOpen(false);
          }}
        >
          <img src={battamizLogo} alt="Midnight × Ino × Hinata × Elsa" width={44} height={44} decoding="async" />
          <div className="logo-text-wrapper">
            <span className="logo-main-text">BattamizDill</span>
            <small className="logo-tag-badge">Midnight × Ino × Hinata × Elsa ❄️</small>
          </div>
        </a>

        {/* Clean Desktop Navigation Links */}
        <div className="links desktop-nav">
          {PRIMARY_NAV.map((item) => (
            <a
              key={item}
              href={`#${item}`}
              className={item === page ? "on" : ""}
              onClick={() => setMoreOpen(false)}
            >
              {navLabel(item)}
            </a>
          ))}

          <div ref={moreMenuRef} className={`nav-more-wrap ${moreOpen ? "open" : ""}`}>
            <button
              type="button"
              className={`nav-more-btn ${MORE_NAV.includes(page) ? "on" : ""}`}
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
            >
              <span>More</span>
              <FiChevronDown className="nav-more-chevron" />
            </button>
            {moreOpen && (
              <div className="nav-more-menu" role="menu">
                {MORE_NAV.map((item) => (
                  <a
                    key={item}
                    href={`#${item}`}
                    className={`nav-more-item ${item === page ? "on" : ""}`}
                    onClick={() => setMoreOpen(false)}
                  >
                    {navLabel(item)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clean Desktop Tools */}
        <div className="nav-right-tools">
          <label className="search desktop-search">
            <FiSearch className="search-icon" aria-hidden="true" />

            <input
              type="search"
              placeholder="Search..."
              value={query}
              onChange={(event) => search(event.target.value)}
              aria-label="Search projects"
            />

            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={clearSearch}
                aria-label="Clear search"
                title="Clear search"
              >
                <FiX aria-hidden="true" />
              </button>
            )}
          </label>

          <button
            type="button"
            className="cmdk-trigger-btn"
            onClick={() => setCmdkOpen(true)}
            title="Quick Jump & Theme Switcher (Ctrl+K)"
            aria-label="Open Quick Command Palette"
          >
            <FiCommand aria-hidden="true" />
            <span>K</span>
          </button>

          <a
            href="#auth"
            className={`nav-auth-pill ${page === "auth" ? "on" : ""} ${siteUser ? `role-${siteUser.role}` : ""}`}
            title={
              siteUser
                ? `Signed in as ${siteUser.displayName || siteUser.username} (${siteUser.role})`
                : "Login or Verify OTP Sign Up"
            }
          >
            {siteUser ? (
              <>
                <span className="nav-auth-dot" />
                <span>
                  {siteUser.role === "owner" ? "👑" : siteUser.role === "manager" ? "🛡️" : "👤"}{" "}
                  {(siteUser.displayName || siteUser.username).slice(0, 12)}
                </span>
              </>
            ) : (
              <>
                <FiLogIn aria-hidden="true" />
                <span>Login / Sign Up</span>
              </>
            )}
          </a>

          <button
            type="button"
            className={`gpu-pill tier-${gpuState.effectiveTier}`}
            onClick={cycleGpuMode}
            title={`GPU Engine: ${gpuState.hw.gpuName} — Click to switch Auto / Max / Eco`}
          >
            ⚡ {gpuState.mode === "auto" ? gpuState.effectiveTier.toUpperCase() : gpuState.mode.toUpperCase()}
          </button>
        </div>

        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          className={`hamburger-btn ${menuOpen ? "active" : ""}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <span className="hamburger-icon-wrapper">
            {menuOpen ? <FiX /> : <FiMenu />}
          </span>
        </button>
      </nav>

      {/* Mobile Hamburger Navigation Drawer Overlay */}
      <div
        id="mobile-navigation"
        className={`mobile-menu-overlay ${menuOpen ? "open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div
          className="mobile-menu-backdrop"
          onClick={() => setMenuOpen(false)}
        />
        <div className="mobile-menu-drawer">
          <div className="mobile-menu-top">
            <div className="mobile-menu-brand">
              <img src={battamizLogo} alt="" className="mobile-menu-logo" />
              <div className="mobile-menu-title-wrap">
                <span>BattamizDill</span>
                <small className="mobile-menu-hinata-tag">Midnight × Ino × Hinata × Elsa ❄️</small>
              </div>
            </div>
            <button
              type="button"
              className="mobile-close-btn"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              <FiX />
            </button>
          </div>

          {/* Search inside Mobile Menu */}
          <div className="mobile-search-section">
            <label className="search mobile-search">
              <FiSearch className="search-icon" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search projects..."
                value={query}
                onChange={(event) => search(event.target.value)}
                aria-label="Search projects"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <FiX aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          {/* Mobile Navigation Links */}
          <div className="mobile-nav-links">
            {PAGES.filter((item) => (!["vault", "jobmail"].includes(item) || isOwnerUser) && (item !== "manage" || canAccessManage)).map((item) => {
              const icons = {
                home: FiHome,
                pulse: FiMessageCircle,
                hinata: FiImage,
                instagram: FiInstagram,
                bots: FiCpu,
                gamestats: FiCrosshair,
                game: FiCrosshair,
                projects: FiFolder,
                resume: FiFileText,
                about: FiUser,
                collaborate: FiBriefcase,
                contact: FiSend,
                manage: FiSliders,
                vault: FiFilm,
                jobmail: FiMail,
                auth: FiLogIn,
              };
              const Icon = icons[item] || FiHome;

              return (
                <a
                  key={item}
                  href={`#${item}`}
                  className={`mobile-nav-item ${item === page ? "active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="mobile-nav-icon">
                    <Icon />
                  </span>
                  <span className="mobile-nav-title">
                    {navLabel(item)}
                  </span>
                  {item === page && (
                    <span className="mobile-nav-badge">Current</span>
                  )}
                </a>
              );
            })}
          </div>

          {/* Mobile Menu Footer: Quick contact */}
          <div className="mobile-menu-bottom">
            <a
              href="mailto:Saranshgupta14.sg@gmail.com"
              className="mobile-drawer-contact"
              onClick={() => setMenuOpen(false)}
            >
              <FiMail />
              <span>Say Hello · Email Me</span>
            </a>
          </div>
        </div>
      </div>

      <main key={page} className="page-transition">
        {siteConfig.noticeEnabled && siteConfig.noticeText && (
          <div className="site-live-notice" role="status">
            <span className="site-live-notice-badge">📢 NOTICE</span>
            <span>{siteConfig.noticeText}</span>
          </div>
        )}
        <Suspense
          fallback={
            <div className="empty" style={{ marginTop: 24 }}>
              Loading…
            </div>
          }
        >
          {page === "home" && (
            <Home
              realm={realm}
              onSelectRealm={selectRealm}
              onOpenCmdk={() => setCmdkOpen(true)}
              siteConfig={siteConfig}
              siteUser={siteUser}
            />
          )}
          {page === "pulse" && <PulseChatHub />}
          {page === "hinata" && <HinataGallery customTitle={siteConfig.featuredGalleryTitle} />}
          {page === "instagram" && <InstagramHub user={siteUser} onNotify={showToast} />}
          {page === "bots" && <Bots />}
          {page === "gamestats" && <GameStatsHub />}
          {page === "game" && <ShadowProtocolGame />}
          {page === "projects" && <Projects q={query} />}
          {page === "resume" && <Resume />}
          {page === "about" && <About />}
          {page === "collaborate" && <Collaborate />}
          {page === "contact" && <Contact />}
          {page === "auth" && (
            <SiteAuthPage
              user={siteUser}
              onAuthSuccess={handleSiteAuthSuccess}
              onLogout={handleSiteLogout}
            />
          )}
          {page === "manage" && (
            <SiteManagePage
              user={siteUser}
              siteConfig={siteConfig}
              onConfigUpdated={(cfg) => setSiteConfig((prev) => ({ ...prev, ...cfg }))}
              onNotify={showToast}
            />
          )}
          {page === "vault" && <OwnerVaultPage user={siteUser} onNotify={showToast} />}
          {page === "jobmail" && <OwnerJobMailPage user={siteUser} onNotify={showToast} />}
        </Suspense>
      </main>

      <button
        type="button"
        className={`floating-top-btn ${showBackTop ? "visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll back to top"
        title="Back to top"
      >
        <FiArrowUp aria-hidden="true" />
      </button>

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        onSelectRealm={selectRealm}
        onNotify={showToast}
      />

      {toastMsg && (
        <div className="site-toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}

      <Footer />
    </>
  );
}

export default App;
