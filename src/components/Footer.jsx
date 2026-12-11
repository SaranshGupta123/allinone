import { useState, useEffect } from "react";
import {
  FaGithub,
  FaDiscord,
  FaYoutube,
  FaLinkedin,
  FaInstagram,
  FaEnvelope,
} from "react-icons/fa";
import { FiCopy, FiCheck, FiShield, FiBell, FiBellOff } from "react-icons/fi";

import { ME, PAGES, SKILLS } from "../data";
import VisitorCounter from "./VisitorCounter";
import {
  getMailSubscription,
  updateEmailSubscription,
} from "../utils/sendEmail";
import { isValidEmail } from "../utils/security";

const socialIcons = {
  github: FaGithub,
  discord: FaDiscord,
  youtube: FaYoutube,
  linkedin: FaLinkedin,
  instagram: FaInstagram,
  email: FaEnvelope,
};

function Footer() {
  const [copied, setCopied] = useState(false);
  const [subState, setSubState] = useState(() => getMailSubscription());
  const [subEmail, setSubEmail] = useState(() => getMailSubscription().email || "");
  const [subBusy, setSubBusy] = useState(false);
  const [subFeedback, setSubFeedback] = useState("");

  useEffect(() => {
    const onSubChange = (e) => {
      const rec = e?.detail || getMailSubscription();
      setSubState(rec);
      if (rec.email) setSubEmail(rec.email);
    };
    window.addEventListener("battamiz-mail-sub-change", onSubChange);
    return () => window.removeEventListener("battamiz-mail-sub-change", onSubChange);
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText("Saranshgupta14.sg@gmail.com");
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleToggleSubscription = async (action) => {
    const target = (subEmail || subState.email || "").trim();
    if (!isValidEmail(target)) {
      setSubFeedback("Enter a valid email address first.");
      return;
    }
    setSubBusy(true);
    setSubFeedback("");
    try {
      const res = await updateEmailSubscription({
        email: target,
        action,
        source: "Website Footer",
      });
      setSubState(res.record);
      setSubFeedback(
        action === "subscribe"
          ? "Subscribed to email updates!"
          : "Unsubscribed from email updates."
      );
    } catch {
      setSubFeedback("Could not update subscription right now.");
    } finally {
      setSubBusy(false);
    }
  };

  return (
    <footer>
      <div className="fgrid">
        <div>
          <h4 style={{ color: "var(--red)", fontSize: 24 }}>{ME.name}</h4>

          <p style={{ color: "var(--mute)" }}>
            {ME.role}. Open for freelance and collabs.
          </p>

          <div className="soc" style={{ marginTop: 16 }}>
            {ME.socials.map(([icon, name, href]) => {
              const Icon = socialIcons[icon];

              return (
                <a
                  key={name}
                  href={href}
                  title={name}
                  aria-label={name}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    href.startsWith("http") ? "noopener noreferrer" : undefined
                  }
                >
                  <Icon />
                </a>
              );
            })}
          </div>
        </div>

        <div>
          <h4>Pages</h4>

          <ul>
            {PAGES.map((page) => (
              <li key={page}>
                <a href={`#${page}`}>{page[0].toUpperCase() + page.slice(1)}</a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Stack</h4>

          <ul>
            {SKILLS.slice(0, 5).map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Say hello</h4>

          <div className="footer-email-card">
            <a
              href="mailto:Saranshgupta14.sg@gmail.com"
              className="footer-email-link"
              title="Send email to Saransh (Saranshgupta14.sg@gmail.com)"
            >
              <FaEnvelope className="footer-email-icon" />
              <span>Email me</span>
            </a>
            <button
              type="button"
              className={`footer-email-copy-btn ${copied ? "copied" : ""}`}
              onClick={handleCopyEmail}
              title="Copy Saranshgupta14.sg@gmail.com"
              aria-label="Copy email address"
            >
              {copied ? <FiCheck /> : <FiCopy />}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
          </div>

          <ul>
            <li>Replies within a day</li>
            <li>India · IST</li>
          </ul>

          <div className="footer-sub-box">
            <input
              type="email"
              className="footer-sub-input"
              placeholder="Your email for updates..."
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              aria-label="Email address for subscribe or unsubscribe"
            />
            <div className="footer-sub-actions">
              {subState.subscribed &&
              subState.email &&
              subState.email === subEmail.trim().toLowerCase() ? (
                <button
                  type="button"
                  className="footer-sub-btn unsub"
                  disabled={subBusy}
                  onClick={() => handleToggleSubscription("unsubscribe")}
                >
                  <FiBellOff />
                  <span>{subBusy ? "Updating..." : "Unsubscribe"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="footer-sub-btn sub"
                  disabled={subBusy}
                  onClick={() => handleToggleSubscription("subscribe")}
                >
                  <FiBell />
                  <span>{subBusy ? "Saving..." : "Subscribe"}</span>
                </button>
              )}
              {(!subState.subscribed ||
                subState.email !== subEmail.trim().toLowerCase()) && (
                <button
                  type="button"
                  className="footer-sub-btn unsub ghost"
                  disabled={subBusy}
                  onClick={() => handleToggleSubscription("unsubscribe")}
                  title="Unsubscribe this email from updates"
                >
                  <FiBellOff />
                  <span>Unsubscribe</span>
                </button>
              )}
            </div>
            {subFeedback && <div className="footer-sub-note">{subFeedback}</div>}
          </div>

          <a
            className="btn"
            href="#home"
            style={{ marginTop: 14 }}
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: "smooth",
              })
            }
          >
            Back to top
          </a>
        </div>
      </div>

      {/* Visitor Counter & Edge Security Pill */}
      <div className="footer-trust-strip">
        <VisitorCounter />
        <div className="cf-edge-badge" title="Protected with HTTPS/TLS 1.3, CSP & Cloudflare Edge Security">
          <FiShield aria-hidden="true" />
          <span>Protected by Cloudflare Edge · TLS 1.3</span>
        </div>
      </div>

      <div className="copy">
        <span>
          © 2026 {ME.name}. Hinata x BattamizDill · Midnight Red &amp; Blue Edition.
        </span>

        <span className="copy-subtext">Byakugan focus · 100% Battamiz energy 🌸💋</span>
      </div>
    </footer>
  );
}

export default Footer;
