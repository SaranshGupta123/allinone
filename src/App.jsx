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
} from "react-icons/fi";

import { PAGES } from "./data";
import { verifyOAuthState } from "./utils/security";
import { applyWebsiteGpuMode, getSavedGpuMode } from "./utils/gpuAccel";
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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [gpuState, setGpuState] = useState(() => applyWebsiteGpuMode(getSavedGpuMode()));

  const PRIMARY_NAV = ["home", "pulse", "hinata", "bots", "projects", "contact"];
  const MORE_NAV = ["gamestats", "game", "resume", "about", "collaborate"];
  const navLabel = (item) => {
    const map = {
      home: "Home",
      pulse: "Pulse Chat",
      hinata: "Trio Gallery",
      bots: "Bots",
      projects: "Projects",
      contact: "Contact",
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
            {PAGES.map((item) => {
              const icons = {
                home: FiHome,
                pulse: FiMessageCircle,
                hinata: FiImage,
                bots: FiCpu,
                gamestats: FiCrosshair,
                game: FiCrosshair,
                projects: FiFolder,
                resume: FiFileText,
                about: FiUser,
                collaborate: FiBriefcase,
                contact: FiSend,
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
        <Suspense
          fallback={
            <div className="empty" style={{ marginTop: 24 }}>
              Loading…
            </div>
          }
        >
          {page === "home" && (
            <Home realm={realm} onSelectRealm={selectRealm} onOpenCmdk={() => setCmdkOpen(true)} />
          )}
          {page === "pulse" && <PulseChatHub />}
          {page === "hinata" && <HinataGallery />}
          {page === "bots" && <Bots />}
          {page === "gamestats" && <GameStatsHub />}
          {page === "game" && <ShadowProtocolGame />}
          {page === "projects" && <Projects q={query} />}
          {page === "resume" && <Resume />}
          {page === "about" && <About />}
          {page === "collaborate" && <Collaborate />}
          {page === "contact" && <Contact />}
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
