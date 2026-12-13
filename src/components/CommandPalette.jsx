import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiSearch,
  FiX,
  FiArrowRight,
  FiMessageCircle,
  FiImage,
  FiCpu,
  FiFolder,
  FiCrosshair,
  FiFileText,
  FiUser,
  FiBriefcase,
  FiSend,
  FiHome,
  FiCopy,
  FiSliders,
  FiLogIn,
} from "react-icons/fi";

const COMMAND_ITEMS = [
  { id: "nav-home", group: "Pages", label: "Home — Midnight Trio Hub", hint: "#home", icon: FiHome, action: { type: "nav", hash: "home" } },
  { id: "nav-auth", group: "Pages", label: "Login / Verified OTP Sign Up", hint: "#auth", icon: FiLogIn, action: { type: "nav", hash: "auth" } },
  { id: "nav-manage", group: "Pages", label: "Manage Website & User Access", hint: "#manage", icon: FiSliders, action: { type: "nav", hash: "manage" } },
  { id: "nav-pulse", group: "Pages", label: "Midnight Pulse Chat & Calls", hint: "#pulse", icon: FiMessageCircle, action: { type: "nav", hash: "pulse" } },
  { id: "nav-gallery", group: "Pages", label: "Trio 2K Gallery (Ino × Hinata × Elsa)", hint: "#hinata", icon: FiImage, action: { type: "nav", hash: "hinata" } },
  { id: "nav-bots", group: "Pages", label: "Discord Bot Suite & Dashboard", hint: "#bots", icon: FiCpu, action: { type: "nav", hash: "bots" } },
  { id: "nav-projects", group: "Pages", label: "Featured Projects & Systems", hint: "#projects", icon: FiFolder, action: { type: "nav", hash: "projects" } },
  { id: "nav-game", group: "Pages", label: "Shadow Protocol 3D Game", hint: "#game", icon: FiCrosshair, action: { type: "nav", hash: "game" } },
  { id: "nav-gamestats", group: "Pages", label: "GameStats Live Hub", hint: "#gamestats", icon: FiCrosshair, action: { type: "nav", hash: "gamestats" } },
  { id: "nav-resume", group: "Pages", label: "Resume & Experience", hint: "#resume", icon: FiFileText, action: { type: "nav", hash: "resume" } },
  { id: "nav-about", group: "Pages", label: "About Saransh Gupta", hint: "#about", icon: FiUser, action: { type: "nav", hash: "about" } },
  { id: "nav-collab", group: "Pages", label: "Collaborate & Hire", hint: "#collaborate", icon: FiBriefcase, action: { type: "nav", hash: "collaborate" } },
  { id: "nav-contact", group: "Pages", label: "Contact Me", hint: "#contact", icon: FiSend, action: { type: "nav", hash: "contact" } },

  { id: "char-hinata", group: "Trio Galleries", label: "Hinata Hyuga — 2K Midnight Gallery", hint: "Crimson · Blue", icon: FiImage, action: { type: "nav", hash: "hinata?q=Hinata" } },
  { id: "char-ino", group: "Trio Galleries", label: "Ino Yamanaka — 2K Violet Gallery", hint: "Royal Purple", icon: FiImage, action: { type: "nav", hash: "hinata?q=Ino%20Yamanaka" } },
  { id: "char-elsa", group: "Trio Galleries", label: "Elsa — 2K Frost Ice Gallery", hint: "Frost Ice", icon: FiImage, action: { type: "nav", hash: "hinata?q=Elsa" } },

  { id: "realm-all", group: "Live Theme Aura", label: "All Trio Fusion (Blue · Ice · Purple · Red)", hint: "Default", icon: FiSliders, action: { type: "realm", realm: "all" } },
  { id: "realm-elsa", group: "Live Theme Aura", label: "Elsa Frost Aura (Ice Cyan & Midnight)", hint: "❄️ Elsa", icon: FiSliders, action: { type: "realm", realm: "elsa" } },
  { id: "realm-hinata", group: "Live Theme Aura", label: "Hinata Midnight Aura (Crimson & Sapphire)", hint: "🔴 Hinata", icon: FiSliders, action: { type: "realm", realm: "hinata" } },
  { id: "realm-ino", group: "Live Theme Aura", label: "Ino Yamanaka Aura (Royal Purple & Neon)", hint: "💜 Ino", icon: FiSliders, action: { type: "realm", realm: "ino" } },

  { id: "act-email", group: "Quick Actions", label: "Copy Email (Saranshgupta14.sg@gmail.com)", hint: "Clipboard", icon: FiCopy, action: { type: "copyEmail" } },
  { id: "act-pulse-direct", group: "Quick Actions", label: "Launch Midnight Pulse App Directly", hint: "/chat/", icon: FiMessageCircle, action: { type: "openUrl", url: "/chat/" } },
];

export default function CommandPalette({ open, onClose, onSelectRealm, onNotify }) {
  const [term, setTerm] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q),
    );
  }, [term]);

  useEffect(() => {
    if (open) {
      setTerm("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [term]);

  const executeItem = (item) => {
    if (!item) return;
    const { action } = item;
    if (action.type === "nav") {
      window.location.hash = action.hash;
    } else if (action.type === "realm") {
      onSelectRealm(action.realm);
    } else if (action.type === "copyEmail") {
      navigator.clipboard?.writeText("Saranshgupta14.sg@gmail.com").catch(() => {});
      onNotify?.("Copied Saranshgupta14.sg@gmail.com to clipboard");
    } else if (action.type === "openUrl") {
      window.location.assign(action.url);
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        executeItem(filtered[activeIdx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIdx]);

  if (!open) return null;

  return (
    <div
      className="cmdk-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Command Palette"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk-panel">
        <div className="cmdk-input-row">
          <FiSearch className="cmdk-search-ico" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Jump to page, Ino / Hinata / Elsa gallery, or switch theme aura..."
            aria-label="Search commands"
          />
          <button
            type="button"
            className="cmdk-close"
            onClick={onClose}
            aria-label="Close quick palette"
          >
            <FiX />
          </button>
        </div>

        <div className="cmdk-list" role="listbox">
          {filtered.length === 0 ? (
            <div className="cmdk-empty">No matching actions found. Try &ldquo;Elsa&rdquo;, &ldquo;Ino&rdquo;, &ldquo;Hinata&rdquo;, or &ldquo;Bots&rdquo;.</div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
              return (
                <div key={item.id}>
                  {item.group !== prevGroup && (
                    <div className="cmdk-group-label">{item.group}</div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === activeIdx}
                    className={`cmdk-item ${idx === activeIdx ? "active" : ""}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                  >
                    <span className="cmdk-item-left">
                      <Icon className="cmdk-item-ico" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span className="cmdk-item-right">
                      <span className="cmdk-hint">{item.hint}</span>
                      <FiArrowRight aria-hidden="true" />
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="cmdk-foot">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
          <span className="cmdk-foot-brand">Midnight × Ino × Hinata × Elsa</span>
        </div>
      </div>
    </div>
  );
}
