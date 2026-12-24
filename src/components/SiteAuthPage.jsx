import { useState } from "react";
import {
  FiShield,
  FiMail,
  FiLock,
  FiUser,
  FiCheckCircle,
  FiLogOut,
  FiSliders,
  FiKey,
  FiArrowRight,
  FiAlertCircle,
} from "react-icons/fi";
import { siteApi } from "../utils/siteAuthApi";

const ROLE_META = {
  owner: {
    badge: "👑 WEBSITE OWNER",
    label: "Owner",
    desc: "Full administrative control: edit live website content, appoint Managers, and control every user's access.",
  },
  manager: {
    badge: "🛡️ WEBSITE MANAGER",
    label: "Manager",
    desc: "Assigned by the Owner to manage permitted website sections and notices.",
  },
  visitor: {
    badge: "👤 VERIFIED VISITOR",
    label: "Visitor",
    desc: "Verified member access to browse and surf all public features, Trio Gallery, Pulse Chat, Bots & 3D Games.",
  },
};

export default function SiteAuthPage({ user, onAuthSuccess, onLogout }) {
  const [tab, setTab] = useState("login"); // login | signup | reset
  const [target, setTarget] = useState("");
  const [otp, setOtp] = useState("");
  const [verifiedSignup, setVerifiedSignup] = useState(null); // { verifyToken, target, channel }
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [loginChallenge, setLoginChallenge] = useState(null); // { challengeToken, channel, maskedTarget }
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ text: "", ok: true });

  const clearFeedback = () => setStatus({ text: "", ok: true });

  const switchTab = (next) => {
    setTab(next);
    setPassword("");
    setOtp("");
    setLoginChallenge(null);
    if (next !== "signup") setVerifiedSignup(null);
    clearFeedback();
  };

  const handleSendOtp = async () => {
    const val = (tab === "signup" ? target : target || loginId).trim();
    if (!val) {
      setStatus({
        text: "Enter your email address or mobile number (+91...) first.",
        ok: false,
      });
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("otp", {
        method: "POST",
        body: { purpose: tab === "signup" ? "signup" : "reset", target: val },
      });
      setStatus({ text: res.message || "6-digit OTP sent! Check your email or SMS.", ok: true });
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("verify-otp", {
        method: "POST",
        body: { target: target.trim(), otpCode: otp.trim() },
      });
      setVerifiedSignup({
        verifyToken: res.verifyToken,
        target: res.target,
        channel: res.channel,
      });
      setOtp("");
      setStatus({ text: res.message || "Identity verified! Complete your profile below.", ok: true });
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!verifiedSignup?.verifyToken) {
      setStatus({ text: "Verify your email or mobile number with OTP first.", ok: false });
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("register", {
        method: "POST",
        body: {
          verifyToken: verifiedSignup.verifyToken,
          username: username.trim(),
          displayName: displayName.trim() || username.trim(),
          password,
        },
      });
      setVerifiedSignup(null);
      setPassword("");
      onAuthSuccess(res);
      setStatus({ text: `Welcome! Verified account created as ${res.user.role.toUpperCase()}.`, ok: true });
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("login", {
        method: "POST",
        body: { identifier: loginId.trim(), password },
      });
      setPassword("");
      if (res.requiresOtp && res.challengeToken) {
        setOtp("");
        setLoginChallenge({
          challengeToken: res.challengeToken,
          channel: res.channel,
          maskedTarget: res.maskedTarget,
        });
        setStatus({
          text: res.message || `Password verified! Enter the 6-digit OTP sent to ${res.maskedTarget}.`,
          ok: true,
        });
      } else {
        onAuthSuccess(res);
      }
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    if (!loginChallenge?.challengeToken) return;
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("login/verify-otp", {
        method: "POST",
        body: {
          challengeToken: loginChallenge.challengeToken,
          otpCode: otp.trim(),
        },
      });
      setOtp("");
      setLoginChallenge(null);
      onAuthSuccess(res);
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleResendLoginOtp = async () => {
    if (!loginChallenge?.challengeToken) return;
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("login/resend-otp", {
        method: "POST",
        body: { challengeToken: loginChallenge.challengeToken },
      });
      setStatus({ text: res.message || "Fresh login OTP sent!", ok: true });
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      const res = await siteApi("reset-password", {
        method: "POST",
        body: {
          identifier: (target || loginId).trim(),
          otpCode: otp.trim(),
          newPassword: password,
        },
      });
      setPassword("");
      setOtp("");
      setTab("login");
      setStatus({ text: res.message || "Password updated! Sign in now.", ok: true });
    } catch (err) {
      setStatus({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    const meta = ROLE_META[user.role] || ROLE_META.visitor;
    return (
      <section className="site-auth-page">
        <div className="card site-auth-card wide">
          <div className="site-auth-header">
            <span className={`role-pill role-${user.role}`}>{meta.badge}</span>
            <h1>{user.displayName || user.username}</h1>
            <p className="site-auth-sub">
              @{user.username} · {user.email || user.phone} · Verified via{" "}
              <strong>{user.verifiedVia === "sms" ? "Mobile SMS" : "Email OTP"}</strong>
            </p>
          </div>

          <div className="site-role-summary card">
            <FiShield aria-hidden="true" />
            <div>
              <strong>Role Access: {meta.label}</strong>
              <p>{meta.desc}</p>
            </div>
          </div>

          {user.role === "manager" && (
            <div className="site-perms-chips">
              <span>Granted Permissions:</span>
              {Object.entries(user.permissions || {}).map(([k, v]) => (
                <b key={k} className={v ? "granted" : "denied"}>
                  {v ? "✓" : "✕"} {k}
                </b>
              ))}
            </div>
          )}

          <div className="site-auth-actions-row">
            {(user.role === "owner" || user.role === "manager") && (
              <a href="#manage" className="btn btn-dual">
                <FiSliders aria-hidden="true" />
                <span>Open Manage Console</span>
              </a>
            )}
            <a href="#home" className="btn ghost">
              Back to Home
            </a>
            <button type="button" className="btn ghost danger-outline" onClick={onLogout}>
              <FiLogOut aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="site-auth-page">
      <div className="site-auth-layout single">
        {/* Clean Centered Auth Card */}
        <div className="card site-auth-card wide">
          <div className="site-auth-header">
            <span className="trio-pill">🔐 OTP-VERIFIED WEBSITE ACCESS</span>
            <h1>
              {tab === "login"
                ? "Sign In to BattamizDill"
                : tab === "signup"
                  ? "Verify Identity & Sign Up"
                  : "Reset Password via Email"}
            </h1>
            <p className="site-auth-sub">
              {tab === "signup"
                ? "New accounts require real Email or Mobile OTP verification before creation."
                : tab === "reset"
                  ? "We send a 6-digit recovery OTP strictly to your registered email inbox."
                  : "Sign in across the entire website with your verified account."}
            </p>
          </div>

          <div className="site-auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              className={tab === "login" ? "active" : ""}
              onClick={() => switchTab("login")}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              className={tab === "signup" ? "active" : ""}
              onClick={() => switchTab("signup")}
            >
              Sign Up (OTP)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "reset"}
              className={tab === "reset" ? "active" : ""}
              onClick={() => switchTab("reset")}
            >
              Reset
            </button>
          </div>

          {status.text && (
            <div className={`site-auth-alert ${status.ok ? "ok" : "err"}`} role="alert">
              {status.ok ? <FiCheckCircle /> : <FiAlertCircle />}
              <span>{status.text}</span>
            </div>
          )}

          {tab === "login" && !loginChallenge && (
            <form className="site-auth-form" onSubmit={handleLogin}>
              <div className="step-indicator">Step 1 of 2 — Enter Account &amp; Password</div>
              <label>
                <span>Email, @Username, or Phone</span>
                <div className="site-input-wrap">
                  <FiUser />
                  <input
                    type="text"
                    placeholder="you@gmail.com or @username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </label>

              <label>
                <span>Password</span>
                <div className="site-input-wrap">
                  <FiLock />
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </div>
              </label>

              <button type="submit" className="btn btn-dual site-submit-btn" disabled={busy}>
                <span>{busy ? "Verifying Password..." : "Verify Password & Send OTP"}</span>
                <FiArrowRight />
              </button>
            </form>
          )}

          {tab === "login" && loginChallenge && (
            <form className="site-auth-form" onSubmit={handleVerifyLoginOtp}>
              <div className="step-indicator">Step 2 of 2 — Enter 6-Digit Login OTP</div>
              <div className="verified-target-bar">
                <span>
                  <FiCheckCircle /> Password verified · OTP sent to{" "}
                  <strong>{loginChallenge.maskedTarget}</strong>
                </span>
                <button
                  type="button"
                  className="mini-link-btn"
                  onClick={() => {
                    setLoginChallenge(null);
                    setOtp("");
                    clearFeedback();
                  }}
                >
                  Change Account
                </button>
              </div>

              <div className="site-otp-row">
                <label style={{ flex: 1 }}>
                  <span>6-Digit Login OTP</span>
                  <div className="site-input-wrap">
                    <FiKey />
                    <input
                      type="text"
                      placeholder="123456"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      autoComplete="one-time-code"
                      required
                    />
                  </div>
                </label>
                <button
                  type="button"
                  className="btn ghost site-otp-send-btn"
                  onClick={handleResendLoginOtp}
                  disabled={busy}
                >
                  Resend OTP
                </button>
              </div>

              <button type="submit" className="btn btn-dual site-submit-btn" disabled={busy}>
                <span>{busy ? "Signing In..." : "Verify OTP & Sign In"}</span>
                <FiArrowRight />
              </button>
            </form>
          )}

          {tab === "signup" && !verifiedSignup && (
            <form className="site-auth-form" onSubmit={handleVerifySignupOtp}>
              <div className="step-indicator">Step 1 of 2 — Verify Email or Mobile Number</div>
              <label>
                <span>Email Address or Mobile (+91...)</span>
                <div className="site-input-wrap">
                  <FiMail />
                  <input
                    type="text"
                    placeholder="you@gmail.com or +919876543210"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    required
                  />
                </div>
              </label>

              <div className="site-otp-row">
                <label style={{ flex: 1 }}>
                  <span>6-Digit Verification OTP</span>
                  <div className="site-input-wrap">
                    <FiKey />
                    <input
                      type="text"
                      placeholder="123456"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      required
                    />
                  </div>
                </label>
                <button
                  type="button"
                  className="btn ghost site-otp-send-btn"
                  onClick={handleSendOtp}
                  disabled={busy}
                >
                  Send OTP
                </button>
              </div>

              <button type="submit" className="btn btn-dual site-submit-btn" disabled={busy}>
                <span>{busy ? "Verifying..." : "Verify Identity & Continue"}</span>
                <FiArrowRight />
              </button>
            </form>
          )}

          {tab === "signup" && verifiedSignup && (
            <form className="site-auth-form" onSubmit={handleCreateAccount}>
              <div className="verified-target-bar">
                <span>
                  <FiCheckCircle /> Verified{" "}
                  {verifiedSignup.channel === "sms" ? "Phone" : "Email"}:{" "}
                  <strong>{verifiedSignup.target}</strong>
                </span>
                <button
                  type="button"
                  className="mini-link-btn"
                  onClick={() => setVerifiedSignup(null)}
                >
                  Change
                </button>
              </div>

              <div className="step-indicator">Step 2 of 2 — Choose Profile &amp; Password</div>
              <label>
                <span>@Username (3–24 chars)</span>
                <div className="site-input-wrap">
                  <FiUser />
                  <input
                    type="text"
                    placeholder="e.g. hinata_fan"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    minLength={3}
                    maxLength={24}
                    required
                  />
                </div>
              </label>

              <label>
                <span>Display Name</span>
                <div className="site-input-wrap">
                  <FiUser />
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={40}
                  />
                </div>
              </label>

              <label>
                <span>Create Password (min 6 chars)</span>
                <div className="site-input-wrap">
                  <FiLock />
                  <input
                    type="password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </label>

              <button type="submit" className="btn btn-dual site-submit-btn" disabled={busy}>
                <span>{busy ? "Creating..." : "Create Verified Account"}</span>
                <FiArrowRight />
              </button>
            </form>
          )}

          {tab === "reset" && (
            <form className="site-auth-form" onSubmit={handleResetPassword}>
              <label>
                <span>Registered Email Address</span>
                <div className="site-input-wrap">
                  <FiMail />
                  <input
                    type="email"
                    placeholder="you@gmail.com"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    required
                  />
                </div>
              </label>

              <div className="site-otp-row">
                <label style={{ flex: 1 }}>
                  <span>6-Digit Email Code</span>
                  <div className="site-input-wrap">
                    <FiKey />
                    <input
                      type="text"
                      placeholder="123456"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      required
                    />
                  </div>
                </label>
                <button
                  type="button"
                  className="btn ghost site-otp-send-btn"
                  onClick={handleSendOtp}
                  disabled={busy}
                >
                  Send Code
                </button>
              </div>

              <label>
                <span>New Password</span>
                <div className="site-input-wrap">
                  <FiLock />
                  <input
                    type="password"
                    placeholder="New password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </label>

              <button type="submit" className="btn btn-dual site-submit-btn" disabled={busy}>
                <span>{busy ? "Updating..." : "Reset Password"}</span>
                <FiArrowRight />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
