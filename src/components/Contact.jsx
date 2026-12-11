import { useState, useEffect } from "react";
import {
  FiSend,
  FiMail,
  FiCheck,
  FiCopy,
  FiAlertCircle,
  FiUser,
  FiMessageSquare,
  FiCheckCircle,
  FiClock,
  FiCornerDownRight,
  FiBell,
  FiBellOff,
} from "react-icons/fi";
import { FaDiscord, FaBolt } from "react-icons/fa";
import {
  sendEmailDirect,
  TARGET_EMAIL,
  getMailSubscription,
  saveMailSubscription,
  updateEmailSubscription,
} from "../utils/sendEmail";
import {
  sanitizeInput,
  isValidEmail,
  checkSubmissionCooldown,
  markSubmissionTimestamp,
} from "../utils/security";
import TurnstileWidget, { isTurnstileEnabled } from "./TurnstileWidget";

const TOPICS = [
  "General Inquiry",
  "Discord Bot Suite / Commission",
  "Web Development & Frontend",
  "Collaboration & Team Up",
  "Website Feedback / Suggestions",
  "Other",
];

function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("General Inquiry");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [wantSubscribe, setWantSubscribe] = useState(() => {
    const s = getMailSubscription();
    return s.email ? s.subscribed : true;
  });
  const [subBanner, setSubBanner] = useState("");
  const [subToggling, setSubToggling] = useState(false);

  // Auto-handle one-click Subscribe / Unsubscribe links from delivered emails
  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const hashQuery = window.location.hash.includes("?")
        ? new URLSearchParams(window.location.hash.split("?")[1])
        : new URLSearchParams();
      const unsubEmail = searchParams.get("unsubscribe") || hashQuery.get("unsubscribe");
      const subEmailParam = searchParams.get("subscribe") || hashQuery.get("subscribe");
      if (unsubEmail && isValidEmail(unsubEmail)) {
        setEmail(unsubEmail);
        setWantSubscribe(false);
        saveMailSubscription(unsubEmail, false);
        setSubBanner(`🔕 ${unsubEmail} has been unsubscribed from email updates.`);
      } else if (subEmailParam && isValidEmail(subEmailParam)) {
        setEmail(subEmailParam);
        setWantSubscribe(true);
        saveMailSubscription(subEmailParam, true);
        setSubBanner(`🔔 ${subEmailParam} is now subscribed to email updates!`);
      }
    } catch { }
  }, []);

  const handleQuickSubToggle = async (targetEmail, nextSubscribe) => {
    if (!isValidEmail(targetEmail)) {
      setFormNotice("Enter a valid email address to subscribe or unsubscribe.");
      return;
    }
    setSubToggling(true);
    try {
      await updateEmailSubscription({
        email: targetEmail,
        action: nextSubscribe ? "subscribe" : "unsubscribe",
        source: "Contact Page",
      });
      setWantSubscribe(nextSubscribe);
      setSubBanner(
        nextSubscribe
          ? `🔔 ${targetEmail} subscribed to email updates!`
          : `🔕 ${targetEmail} unsubscribed from email updates.`
      );
    } finally {
      setSubToggling(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormNotice("");

    // Silent honeypot trap for automated spam bots
    if (honeypot.trim()) {
      setSubmittedData({
        name,
        email,
        topic,
        message,
        mailtoUrl: `mailto:${TARGET_EMAIL}`,
        result: { success: true },
      });
      return;
    }

    const cooldown = checkSubmissionCooldown("contact", 20000);
    if (!cooldown.allowed) {
      setFormNotice(`Please wait ${cooldown.waitSec}s before sending another message.`);
      return;
    }

    if (isTurnstileEnabled && !turnstileToken) {
      setFormNotice("Please complete the Cloudflare security check below.");
      return;
    }

    setSubmitting(true);

    const safeName = sanitizeInput(name, 100);
    const safeEmail = sanitizeInput(email, 160);
    const safeMessage = sanitizeInput(message, 4000);

    if (!isValidEmail(safeEmail)) {
      setSubmitting(false);
      setFormNotice("Please enter a valid email address so I can reply to you.");
      return;
    }
    if (safeMessage.length < 10) {
      setSubmitting(false);
      setFormNotice("Please write at least 10 characters in your message.");
      return;
    }
    const formattedSubject = `[Website Contact] ${topic} - from ${safeName || "Visitor"}`;

    saveMailSubscription(safeEmail, wantSubscribe);

    const res = await sendEmailDirect({
      name: safeName,
      email: safeEmail,
      subject: formattedSubject,
      message: safeMessage,
      type: "Contact Page",
      subscribed: wantSubscribe,
      extra: {
        Topic: topic,
      },
    });

    // Also notify Cloudflare Edge Function if deployed on Cloudflare Pages
    fetch("/api/collaborate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "contact",
        title: formattedSubject,
        name: safeName,
        contact: safeEmail,
        summary: safeMessage.slice(0, 600),
        _gotcha: honeypot,
        turnstileToken,
      }),
    }).catch(() => {});

    markSubmissionTimestamp("contact");

    const mailtoUrl = `mailto:${TARGET_EMAIL}?subject=${encodeURIComponent(
      formattedSubject
    )}&body=${encodeURIComponent(
      `Hi Saransh,\n\nName: ${safeName}\nEmail: ${safeEmail}\nTopic: ${topic}\n\nMessage:\n${safeMessage}\n\nSent via BattamizDill Contact Page`
    )}`;

    setSubmitting(false);
    setSubmittedData({
      name: safeName,
      email: safeEmail,
      topic,
      message: safeMessage,
      mailtoUrl,
      result: res,
    });
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(TARGET_EMAIL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const handleReset = () => {
    setSubmittedData(null);
    setMessage("");
  };

  return (
    <div className="contact-page-wrapper">
      {/* Header Banner */}
      <div className="contact-page-header">
        <div className="contact-header-badge">
          <FaBolt />
          <span>Direct Contact · Instant Inbox Delivery</span>
        </div>
        <h2 className="contact-page-title">Get in Touch with Saransh</h2>
        <p className="contact-page-desc">
          Have an inquiry, custom project, Discord bot commission, or just want
          to connect? Drop a message below and it delivers directly into my
          Gmail inbox!
        </p>
      </div>

      <div className="contact-main-grid">
        {/* Left Column: Quick Info Cards */}
        <div className="contact-info-column">
          {/* Direct Email Card */}
          <div className="contact-info-card">
            <div className="contact-card-icon-wrap email">
              <FiMail />
            </div>
            <div className="contact-card-content">
              <span className="contact-card-label">Direct Mailbox</span>
              <strong className="contact-card-value">{TARGET_EMAIL}</strong>
              <div className="contact-card-actions">
                <button
                  type="button"
                  className={`btn ghost contact-btn-sm ${copied ? "copied" : ""}`}
                  onClick={handleCopyEmail}
                  title="Copy email address"
                >
                  {copied ? <FiCheck /> : <FiCopy />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
                <a
                  href={`mailto:${TARGET_EMAIL}`}
                  className="btn ghost contact-btn-sm"
                  title="Open mail draft in your email app"
                >
                  <FiCornerDownRight />
                  <span>Mail App</span>
                </a>
              </div>
            </div>
          </div>

          {/* Discord Community Card */}
          <div className="contact-info-card">
            <div className="contact-card-icon-wrap discord">
              <FaDiscord />
            </div>
            <div className="contact-card-content">
              <span className="contact-card-label">Discord Community</span>
              <strong className="contact-card-value">Rainfall </strong>
              <div className="contact-card-actions">
                <a
                  href="https://discord.gg/rainfall"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn ghost contact-btn-sm"
                >
                  <FaDiscord />
                  <span>Join Server</span>
                </a>
              </div>
            </div>
          </div>

          {/* Response Time Guarantee */}
          <div className="contact-info-card">
            <div className="contact-card-icon-wrap time">
              <FiClock />
            </div>
            <div className="contact-card-content">
              <span className="contact-card-label">Response Time</span>
              <strong className="contact-card-value">Under 24 Hours</strong>
              <p className="contact-card-subtext">
                Active in IST timezone (New Delhi, India). High-priority inquiries receive same-day replies.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Submission Form or Success View */}
        <div className="contact-form-column">
          <div className="contact-card-surface">
            {submittedData ? (
              /* Success / Result State */
              <div className="contact-success-box">
                <div
                  className={`contact-success-glow-icon ${submittedData.result?.needsActivation ? "warning" : ""
                    }`}
                >
                  {submittedData.result?.needsActivation ? (
                    <FiAlertCircle />
                  ) : (
                    <FiCheck />
                  )}
                </div>

                {submittedData.result?.success ? (
                  <>
                    <h3 className="contact-success-heading" style={{ color: "#34d399" }}>
                      Message Delivered to Saransh's Mailbox!
                    </h3>
                    <p className="contact-success-text">
                      Your message has been sent directly to{" "}
                      <strong>{TARGET_EMAIL}</strong>. I will review it and reply back to you at{" "}
                      <strong>{submittedData.email}</strong> shortly!
                    </p>
                    <div className="contact-status-pill success">
                      <FiCheckCircle />
                      <span>Direct Inbox Delivery Confirmed</span>
                    </div>
                  </>
                ) : submittedData.result?.needsActivation ? (
                  <>
                    <h3 className="contact-success-heading" style={{ color: "#fbbf24" }}>
                      Message Logged · One-Time Gmail Activation Sent
                    </h3>
                    <p className="contact-success-text">
                      FormSubmit sent a one-time activation link to{" "}
                      <strong>{TARGET_EMAIL}</strong>. Please open your Gmail and click{" "}
                      <em>"Activate Form"</em> once to enable instant inbox delivery for all future messages!
                    </p>
                    <div className="contact-status-pill warning">
                      <FiAlertCircle />
                      <span>Check {TARGET_EMAIL} to activate</span>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="contact-success-heading">Message Prepared!</h3>
                    <p className="contact-success-text">
                      You can also send this message via your email client using the button below:
                    </p>
                  </>
                )}

                <div className="contact-success-btn-group">
                  <a
                    href={submittedData.mailtoUrl}
                    className="btn contact-btn-draft"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FiMail />
                    <span>
                      {submittedData.result?.success
                        ? "Open Email App Draft (Optional Copy)"
                        : "Open Email Draft to Send"}
                    </span>
                  </a>

                  <button
                    type="button"
                    className={`btn contact-sub-btn ${wantSubscribe ? "unsub" : "sub"}`}
                    disabled={subToggling}
                    onClick={() =>
                      handleQuickSubToggle(submittedData.email, !wantSubscribe)
                    }
                  >
                    {wantSubscribe ? <FiBellOff /> : <FiBell />}
                    <span>
                      {subToggling
                        ? "Updating..."
                        : wantSubscribe
                        ? "Unsubscribe from Updates"
                        : "Subscribe to Updates"}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn ghost contact-btn-reset"
                    onClick={handleReset}
                  >
                    + Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              /* Input Form */
              <form className="contact-form-body" onSubmit={handleSubmit}>
                <div className="contact-input-grid">
                  {/* Name field */}
                  <div className="contact-field-group">
                    <label className="contact-field-label" htmlFor="contact-name">
                      <FiUser />
                      <span>Your Name *</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      className="contact-text-input"
                      placeholder="e.g. Alex Hunter"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  {/* Email field */}
                  <div className="contact-field-group">
                    <label className="contact-field-label" htmlFor="contact-email">
                      <FiMail />
                      <span>Your Email Address *</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      className="contact-text-input"
                      placeholder="you@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {/* Topic / Subject Select */}
                <div className="contact-field-group">
                  <label className="contact-field-label" htmlFor="contact-topic">
                    <FiMessageSquare />
                    <span>Topic / Inquiry Type</span>
                  </label>
                  <select
                    id="contact-topic"
                    className="contact-select-input"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    {TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Message Textarea */}
                <div className="contact-field-group">
                  <div className="contact-label-with-count">
                    <label className="contact-field-label" htmlFor="contact-message">
                      <FiMessageSquare />
                      <span>Your Message *</span>
                    </label>
                    <span className="contact-char-indicator">
                      {message.length} chars
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    rows="6"
                    className="contact-textarea-input"
                    placeholder="Tell me about your project, idea, or questions..."
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                {/* Honeypot anti-spam trap (hidden from real users) */}
                <input
                  type="text"
                  name="_gotcha"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  style={{ position: "absolute", left: "-9999px", opacity: 0, pointerEvents: "none" }}
                  aria-hidden="true"
                />

                <TurnstileWidget onVerify={setTurnstileToken} />

                {/* Subscribe / Unsubscribe Toggle */}
                <div className="contact-sub-row">
                  <div className="contact-sub-info">
                    {wantSubscribe ? <FiBell /> : <FiBellOff />}
                    <span>
                      Email updates:{" "}
                      <strong>{wantSubscribe ? "Subscribed" : "Unsubscribed"}</strong>
                    </span>
                  </div>
                  <div className="contact-sub-actions">
                    <button
                      type="button"
                      className={`contact-sub-pill ${wantSubscribe ? "active-sub" : ""}`}
                      onClick={() => setWantSubscribe(true)}
                    >
                      <FiBell /> Subscribe
                    </button>
                    <button
                      type="button"
                      className={`contact-sub-pill ${!wantSubscribe ? "active-unsub" : ""}`}
                      onClick={() => setWantSubscribe(false)}
                    >
                      <FiBellOff /> Unsubscribe
                    </button>
                  </div>
                </div>

                {subBanner && (
                  <div className="contact-status-pill success" style={{ marginBottom: 10 }}>
                    <FiCheckCircle />
                    <span>{subBanner}</span>
                  </div>
                )}

                {formNotice && (
                  <div className="contact-status-pill warning" style={{ marginBottom: 10 }}>
                    <FiAlertCircle />
                    <span>{formNotice}</span>
                  </div>
                )}

                {/* Submit Row */}
                <div className="contact-submit-row">
                  <button
                    type="submit"
                    className="btn contact-submit-btn"
                    disabled={submitting}
                  >
                    <FiSend />
                    <span>
                      {submitting ? "Sending directly to Saransh..." : "Send Message Directly"}
                    </span>
                  </button>

                  <div className="contact-deliver-guarantee">
                    <FiCheckCircle />
                    <span>Direct Gmail delivery to Saranshgupta14.sg@gmail.com</span>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Contact;
