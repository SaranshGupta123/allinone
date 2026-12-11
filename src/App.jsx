import { lazy, Suspense, useEffect, useState } from "react";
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
} from "react-icons/fi";

import { PAGES } from "./data";
import { verifyOAuthState } from "./utils/security";
import { applyWebsiteGpuMode, getSavedGpuMode } from "./utils/gpuAccel";
import Footer from "./components/Footer";
import Home from "./components/Home";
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
const Collaborate = lazy(() => import("./components/Collaborate"));
const Contact = lazy(() => import("./components/Contact"));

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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [gpuState, setGpuState] = useState(() => applyWebsiteGpuMode(getSavedGpuMode()));

  const PRIMARY_NAV = ["home", "pulse", "hinata", "bots", "projects", "contact"];
  const MORE_NAV = ["gamestats", "game", "resume", "about", "collaborate"];
  const navLabel = (item) => {
    const map = {
      home: "Home",
      pulse: "Pulse Chat",
      hinata: "Hinata",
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

  // Close menus on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
          <img src={battamizLogo} alt="BattamizDill" width={44} height={44} decoding="async" />
          <div className="logo-text-wrapper">
            <span className="logo-main-text">BattamizDill</span>
            <small className="logo-tag-badge">Midnight Edition</small>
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

          <div className={`nav-more-wrap ${moreOpen ? "open" : ""}`}>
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
                <small className="mobile-menu-hinata-tag">Hinata x Midnight 🌸⚡</small>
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
                    {item === "gamestats"
                      ? "GameStats Hub"
                      : item === "pulse"
                        ? "Midnight Pulse Chat"
                        : item[0].toUpperCase() + item.slice(1)}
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
          {page === "home" && <Home />}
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

      <Footer />
    </>
  );
}

export default App;
