// ============================================================================
// AUTH, 2-STEP PASSWORD+OTP LOGIN, OTP SIGNUP, PASSWORD RESET & USER RBAC ROUTES
// ============================================================================

import crypto from "crypto";
import {
  LOGIN_CHALLENGE_TTL_MS,
  OTP_TTL_MS,
  SESSION_COOKIE_NAME,
  TOKEN_TTL_MS,
  VERIFY_TOKEN_TTL_MS,
  buildClearSessionCookie,
  buildSessionCookie,
  cleanStr,
  computeDeviceHash,
  hashPassword,
  jsonRes,
  parseCookies,
  signToken,
  verifyPassword,
  verifyToken,
} from "./cryptoSession.mjs";

export const OWNER_EMAIL = "saranshgupta14.sg@gmail.com";
export const MANAGER_PERMISSION_KEYS = ["editHero", "editBanner", "viewUsers", "manageGallery"];

export function defaultPermissionsForRole(role) {
  if (role === "owner") {
    return { editHero: true, editBanner: true, viewUsers: true, manageGallery: true };
  }
  if (role === "manager") {
    return { editHero: false, editBanner: true, viewUsers: true, manageGallery: true };
  }
  return { editHero: false, editBanner: false, viewUsers: false, manageGallery: false };
}

export function sanitizePermissions(raw = {}, role = "visitor") {
  if (role === "owner") return defaultPermissionsForRole("owner");
  if (role !== "manager") return defaultPermissionsForRole("visitor");
  const out = {};
  for (const k of MANAGER_PERMISSION_KEYS) out[k] = Boolean(raw?.[k]);
  return out;
}

export function resolveUserRole(user) {
  if (!user) return "visitor";
  if (String(user.email || "").toLowerCase() === OWNER_EMAIL) return "owner";
  return user.role === "manager" ? "manager" : "visitor";
}

function sha256Hex(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function generateSecureOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function maskContact(channel, target) {
  const t = String(target || "");
  if (channel === "sms") {
    return t.length > 4 ? `${t.slice(0, 3)}****${t.slice(-2)}` : "****";
  }
  const [name, dom] = t.split("@");
  if (!dom) return "***";
  const prefix = name.length <= 2 ? name[0] || "*" : `${name.slice(0, 2)}***`;
  return `${prefix}@${dom}`;
}

export function parseContactTarget(raw) {
  const trimmed = cleanStr(raw, 120);
  const lower = trimmed.toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower)) {
    return { ok: true, channel: "email", target: lower };
  }
  const cleanedPhone = trimmed.replace(/[\s()-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(cleanedPhone)) {
    return { ok: true, channel: "sms", target: cleanedPhone };
  }
  return {
    ok: false,
    error: "Enter a valid email address or mobile number with country code (e.g. +919876543210).",
  };
}

export function sanitizeUser(u) {
  if (!u) return null;
  const role = resolveUserRole(u);
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName || u.username,
    email: u.email || "",
    phone: u.phone || "",
    role,
    verified: Boolean(u.verified),
    verifiedVia: u.verifiedVia || (u.email ? "email" : "sms"),
    suspended: Boolean(u.suspended),
    permissions: sanitizePermissions(u.permissions, role),
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || u.createdAt,
  };
}

export function createAuthHelpers({ store, authSecret, persistStore }) {
  function findUserByIdentifier(rawId) {
    const idClean = cleanStr(rawId, 120);
    const lower = idClean.toLowerCase();
    const cleanedPhone = idClean.replace(/[\s()-]/g, "");
    for (const u of Object.values(store.users)) {
      if (
        (u.email && u.email.toLowerCase() === lower) ||
        (u.username && u.username.toLowerCase() === lower) ||
        (u.phone && u.phone === cleanedPhone)
      ) {
        return u;
      }
    }
    return null;
  }

  function getAuthedUser(req) {
    const cookies = parseCookies(req);
    const cookieToken = cookies[SESSION_COOKIE_NAME] || "";
    const authHeader = String(req.headers.authorization || "");
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const token = cookieToken || bearerToken;
    if (!token) return null;

    const payload = verifyToken(token, authSecret);
    if (!payload?.uid) return null;

    const user = store.users[payload.uid];
    if (!user || user.suspended) return null;

    // Enforce single active session ID & browser/system device binding
    if (!user.activeSessionJti || payload.jti !== user.activeSessionJti) {
      return null;
    }
    const reqDeviceHash = computeDeviceHash(req);
    if (payload.dh && payload.dh !== reqDeviceHash) {
      return null;
    }
    return user;
  }

  function issueBoundSession(req, user) {
    const role = resolveUserRole(user);
    const jti = crypto.randomUUID();
    const deviceHash = computeDeviceHash(req);
    user.role = role;
    user.permissions = sanitizePermissions(user.permissions, role);
    user.activeSessionJti = jti;
    user.activeDeviceHash = deviceHash;
    user.lastLoginAt = new Date().toISOString();
    persistStore();

    const token = signToken(
      { uid: user.id, role, jti, dh: deviceHash, exp: Date.now() + TOKEN_TTL_MS },
      authSecret,
    );
    return { token, cookieHeader: buildSessionCookie(req, token) };
  }

  return { findUserByIdentifier, getAuthedUser, issueBoundSession };
}

export async function handleAuthAndUserRoutes({
  req,
  res,
  pathname,
  body,
  clientIp,
  store,
  authSecret,
  persistStore,
  checkRate,
  sendOtpDelivery,
  defaultSiteConfig,
  helpers,
}) {
  const { findUserByIdentifier, getAuthedUser, issueBoundSession } = helpers;

  if (pathname === "/api/site/config" && req.method === "GET") {
    return jsonRes(res, 200, { ok: true, config: store.siteConfig });
  }

  if (pathname === "/api/site/me" && req.method === "GET") {
    const user = getAuthedUser(req);
    if (!user) return jsonRes(res, 401, { ok: false, error: "Not signed in." });
    return jsonRes(res, 200, { ok: true, user: sanitizeUser(user), config: store.siteConfig });
  }

  if (pathname === "/api/site/logout" && req.method === "POST") {
    const user = getAuthedUser(req);
    if (user) {
      user.activeSessionJti = "";
      user.activeDeviceHash = "";
      persistStore();
    }
    return jsonRes(
      res,
      200,
      { ok: true, message: "Signed out securely." },
      { "Set-Cookie": buildClearSessionCookie(req) },
    );
  }

  if (pathname === "/api/site/otp" && req.method === "POST") {
    if (!checkRate(`otp:${clientIp}`, 10, 15 * 60 * 1000)) {
      return jsonRes(res, 429, { ok: false, error: "Too many OTP requests. Please wait a few minutes." });
    }
    const purpose = cleanStr(body.purpose || "signup", 20).toLowerCase();
    const rawTarget = cleanStr(body.target || body.email || body.phone || "", 120);
    if (!rawTarget) return jsonRes(res, 400, { ok: false, error: "Enter your email address or mobile number first." });

    let channel = "email";
    let deliveryTo = rawTarget.toLowerCase();
    let otpKey = "";

    if (purpose === "reset") {
      const user = findUserByIdentifier(rawTarget);
      if (!user || !user.email) {
        return jsonRes(res, 200, {
          ok: true,
          purpose: "reset",
          message: "If an account exists with a registered email, a 6-digit reset code has been sent.",
        });
      }
      channel = "email";
      deliveryTo = user.email.toLowerCase();
      otpKey = `reset:${deliveryTo}`;
    } else {
      const parsed = parseContactTarget(rawTarget);
      if (!parsed.ok) return jsonRes(res, 400, { ok: false, error: parsed.error });
      channel = parsed.channel;
      deliveryTo = parsed.target;

      const exists = Object.values(store.users).some((u) =>
        channel === "sms" ? u.phone && u.phone === deliveryTo : u.email && u.email.toLowerCase() === deliveryTo,
      );
      if (exists) {
        return jsonRes(res, 409, { ok: false, error: "That email or mobile number is already registered. Please sign in instead." });
      }
      otpKey = `signup:${channel}:${deliveryTo}`;
    }

    const prev = store.otps[otpKey];
    if (prev?.sentAt && Date.now() - prev.sentAt < 45 * 1000) {
      return jsonRes(res, 429, { ok: false, error: "Please wait 45 seconds before requesting another OTP." });
    }

    const code = generateSecureOtp();
    const salt = crypto.randomBytes(8).toString("hex");
    const codeHash = sha256Hex(`${salt}:${code}`);
    const now = Date.now();

    const delivered = await sendOtpDelivery({ channel, to: deliveryTo, code, purpose });
    if (!delivered?.ok) {
      return jsonRes(res, delivered?.configured === false ? 503 : 502, {
        ok: false,
        error: delivered?.error || "Could not send OTP right now.",
      });
    }

    store.otps[otpKey] = { salt, codeHash, attempts: 0, sentAt: now, expiresAt: now + OTP_TTL_MS };
    persistStore();

    return jsonRes(res, 200, {
      ok: true,
      purpose,
      channel,
      message:
        purpose === "reset"
          ? "If an account exists, a 6-digit reset code has been sent to its registered email."
          : channel === "sms"
            ? "6-digit verification OTP sent to your mobile number via SMS."
            : "6-digit verification OTP sent to your email inbox.",
    });
  }

  if (pathname === "/api/site/verify-otp" && req.method === "POST") {
    if (!checkRate(`votp:${clientIp}`, 20, 15 * 60 * 1000)) {
      return jsonRes(res, 429, { ok: false, error: "Too many verification attempts. Wait a few minutes." });
    }
    const parsed = parseContactTarget(body.target || body.email || body.phone || "");
    if (!parsed.ok) return jsonRes(res, 400, { ok: false, error: parsed.error });
    const otpCode = cleanStr(body.otpCode || body.otp || "", 10);
    if (!/^\d{6}$/.test(otpCode)) {
      return jsonRes(res, 400, { ok: false, error: "Enter the 6-digit OTP sent to your email or phone." });
    }

    const otpKey = `signup:${parsed.channel}:${parsed.target}`;
    const rec = store.otps[otpKey];
    if (!rec) return jsonRes(res, 400, { ok: false, error: "No active OTP found. Click 'Send OTP' first." });
    if (Date.now() > rec.expiresAt) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 400, { ok: false, error: "OTP expired. Please request a new code." });
    }
    if ((rec.attempts || 0) >= 5) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 429, { ok: false, error: "Too many wrong OTP attempts. Request a new code." });
    }
    if (sha256Hex(`${rec.salt}:${otpCode}`) !== rec.codeHash) {
      rec.attempts = (rec.attempts || 0) + 1;
      persistStore();
      return jsonRes(res, 400, { ok: false, error: "Invalid 6-digit OTP code. Please check your inbox and try again." });
    }

    delete store.otps[otpKey];
    const verifyToken = `sv_${crypto.randomBytes(20).toString("hex")}`;
    store.otps[`verified:${verifyToken}`] = {
      channel: parsed.channel,
      target: parsed.target,
      verifiedAt: Date.now(),
      expiresAt: Date.now() + VERIFY_TOKEN_TTL_MS,
    };
    persistStore();

    return jsonRes(res, 200, {
      ok: true,
      verifyToken,
      channel: parsed.channel,
      target: parsed.target,
      message: `${parsed.channel === "sms" ? "Mobile number" : "Email"} verified! Now set your username and password to finish.`,
    });
  }

  if (pathname === "/api/site/register" && req.method === "POST") {
    if (!checkRate(`reg:${clientIp}`, 12, 15 * 60 * 1000)) {
      return jsonRes(res, 429, { ok: false, error: "Too many signup attempts. Try again shortly." });
    }
    const verifyToken = cleanStr(body.verifyToken || "", 120);
    if (!verifyToken) {
      return jsonRes(res, 403, { ok: false, error: "Verify your email address or mobile number via OTP first before creating an account." });
    }

    const vKey = `verified:${verifyToken}`;
    const vRec = store.otps[vKey];
    if (!vRec || Date.now() > vRec.expiresAt) {
      if (vRec) {
        delete store.otps[vKey];
        persistStore();
      }
      return jsonRes(res, 403, { ok: false, error: "Verification expired or invalid. Please verify your email or phone with a fresh OTP." });
    }

    const username = cleanStr(body.username || "", 24).toLowerCase().replace(/[^a-z0-9_.-]/g, "");
    const displayName = cleanStr(body.displayName || body.name || username, 40);
    const password = String(body.password || "");

    if (username.length < 3) {
      return jsonRes(res, 400, { ok: false, error: "Username must be 3–24 characters (letters, numbers, _ . -)." });
    }
    if (password.length < 6 || password.length > 100) {
      return jsonRes(res, 400, { ok: false, error: "Password must be 6–100 characters." });
    }

    const email = vRec.channel === "email" ? vRec.target.toLowerCase() : "";
    const phone = vRec.channel === "sms" ? vRec.target : "";
    const dup = Object.values(store.users).some(
      (u) =>
        (u.username && u.username.toLowerCase() === username) ||
        (email && u.email && u.email.toLowerCase() === email) ||
        (phone && u.phone && u.phone === phone),
    );
    if (dup) {
      return jsonRes(res, 409, { ok: false, error: "That username, email, or mobile number is already registered." });
    }

    delete store.otps[vKey];
    const assignedRole = email === OWNER_EMAIL ? "owner" : "visitor";
    const uid = `usr_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
    const nowIso = new Date().toISOString();

    const newUser = {
      id: uid,
      username,
      displayName: displayName || username,
      email,
      phone,
      passwordHash: hashPassword(password),
      role: assignedRole,
      verified: true,
      verifiedVia: vRec.channel,
      suspended: false,
      permissions: defaultPermissionsForRole(assignedRole),
      createdAt: nowIso,
      lastLoginAt: nowIso,
    };
    store.users[uid] = newUser;

    const { cookieHeader } = issueBoundSession(req, newUser);
    return jsonRes(
      res,
      201,
      { ok: true, user: sanitizeUser(newUser), config: store.siteConfig },
      { "Set-Cookie": cookieHeader },
    );
  }

  // 2-STEP LOGIN STEP 1: Verify Password -> Issue Device-Bound Challenge & Send OTP
  if (pathname === "/api/site/login" && req.method === "POST") {
    if (!checkRate(`login:${clientIp}`, 25, 10 * 60 * 1000)) {
      return jsonRes(res, 429, { ok: false, error: "Too many login attempts. Please wait a few minutes." });
    }
    const identifier = cleanStr(body.identifier || body.username || body.email || "", 120);
    const password = String(body.password || "");
    if (!identifier || !password) {
      return jsonRes(res, 400, { ok: false, error: "Enter your email/username and password." });
    }

    const user = findUserByIdentifier(identifier);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonRes(res, 401, { ok: false, error: "Invalid email/username or password." });
    }
    if (user.suspended) {
      return jsonRes(res, 403, { ok: false, error: "This account has been disabled by the website Owner." });
    }

    const channel = user.email ? "email" : user.phone ? "sms" : "";
    const deliveryTo = user.email ? user.email.toLowerCase() : user.phone || "";
    if (!channel || !deliveryTo) {
      return jsonRes(res, 400, { ok: false, error: "Account has no verified email or phone for login OTP." });
    }

    const otpKey = `login:${user.id}`;
    const code = generateSecureOtp();
    const salt = crypto.randomBytes(8).toString("hex");
    const codeHash = sha256Hex(`${salt}:${code}`);
    const now = Date.now();

    const delivered = await sendOtpDelivery({ channel, to: deliveryTo, code, purpose: "login" });
    if (!delivered?.ok) {
      return jsonRes(res, delivered?.configured === false ? 503 : 502, {
        ok: false,
        error: delivered?.error || "Could not send login OTP right now.",
      });
    }

    const deviceHash = computeDeviceHash(req);
    const challengeId = crypto.randomBytes(12).toString("hex");
    store.otps[otpKey] = {
      salt,
      codeHash,
      challengeId,
      deviceHash,
      attempts: 0,
      sentAt: now,
      expiresAt: now + LOGIN_CHALLENGE_TTL_MS,
    };
    persistStore();

    const challengeToken = signToken(
      { kind: "login_mfa", uid: user.id, cid: challengeId, dh: deviceHash, exp: now + LOGIN_CHALLENGE_TTL_MS },
      authSecret,
    );

    const maskedTarget = maskContact(channel, deliveryTo);
    return jsonRes(res, 200, {
      ok: true,
      requiresOtp: true,
      challengeToken,
      channel,
      maskedTarget,
      message: `Password verified! Enter the 6-digit login OTP sent to ${maskedTarget}.`,
    });
  }

  // 2-STEP LOGIN RESEND OTP
  if (pathname === "/api/site/login/resend-otp" && req.method === "POST") {
    const challengeToken = cleanStr(body.challengeToken || "", 500);
    const challenge = verifyToken(challengeToken, authSecret);
    if (!challenge || challenge.kind !== "login_mfa") {
      return jsonRes(res, 401, { ok: false, error: "Login session expired. Enter your password again." });
    }
    if (challenge.dh !== computeDeviceHash(req)) {
      return jsonRes(res, 403, { ok: false, error: "Device/browser mismatch. Start login again." });
    }
    const user = store.users[challenge.uid];
    if (!user || user.suspended) {
      return jsonRes(res, 401, { ok: false, error: "Account unavailable." });
    }

    const otpKey = `login:${user.id}`;
    const prev = store.otps[otpKey];
    if (prev?.sentAt && Date.now() - prev.sentAt < 45 * 1000) {
      return jsonRes(res, 429, { ok: false, error: "Please wait 45 seconds before resending login OTP." });
    }

    const channel = user.email ? "email" : "sms";
    const deliveryTo = user.email ? user.email.toLowerCase() : user.phone;
    const code = generateSecureOtp();
    const salt = crypto.randomBytes(8).toString("hex");
    const codeHash = sha256Hex(`${salt}:${code}`);
    const now = Date.now();

    const delivered = await sendOtpDelivery({ channel, to: deliveryTo, code, purpose: "login" });
    if (!delivered?.ok) {
      return jsonRes(res, 502, { ok: false, error: delivered?.error || "Could not resend OTP." });
    }

    store.otps[otpKey] = {
      salt,
      codeHash,
      challengeId: challenge.cid,
      deviceHash: challenge.dh,
      attempts: 0,
      sentAt: now,
      expiresAt: now + LOGIN_CHALLENGE_TTL_MS,
    };
    persistStore();
    return jsonRes(res, 200, {
      ok: true,
      message: `Fresh 6-digit login OTP sent to ${maskContact(channel, deliveryTo)}.`,
    });
  }

  // 2-STEP LOGIN STEP 2: Verify OTP -> Set HttpOnly Device-Bound Cookie
  if (pathname === "/api/site/login/verify-otp" && req.method === "POST") {
    if (!checkRate(`vlogin:${clientIp}`, 25, 10 * 60 * 1000)) {
      return jsonRes(res, 429, { ok: false, error: "Too many OTP attempts. Wait a few minutes." });
    }
    const challengeToken = cleanStr(body.challengeToken || "", 500);
    const otpCode = cleanStr(body.otpCode || body.otp || "", 10);
    const challenge = verifyToken(challengeToken, authSecret);
    if (!challenge || challenge.kind !== "login_mfa") {
      return jsonRes(res, 401, { ok: false, error: "Login verification expired. Please enter your password again." });
    }
    if (challenge.dh !== computeDeviceHash(req)) {
      return jsonRes(res, 403, { ok: false, error: "Login blocked: OTP verification must happen on the same browser/system." });
    }
    if (!/^\d{6}$/.test(otpCode)) {
      return jsonRes(res, 400, { ok: false, error: "Enter the 6-digit OTP sent to your email or phone." });
    }

    const user = store.users[challenge.uid];
    if (!user || user.suspended) {
      return jsonRes(res, 403, { ok: false, error: "Account unavailable or disabled." });
    }

    const otpKey = `login:${user.id}`;
    const rec = store.otps[otpKey];
    if (!rec || rec.challengeId !== challenge.cid || Date.now() > rec.expiresAt) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 401, { ok: false, error: "Login OTP expired. Please enter your password again." });
    }
    if ((rec.attempts || 0) >= 5) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 429, { ok: false, error: "Too many wrong OTP attempts. Sign in again." });
    }
    if (sha256Hex(`${rec.salt}:${otpCode}`) !== rec.codeHash) {
      rec.attempts = (rec.attempts || 0) + 1;
      persistStore();
      return jsonRes(res, 401, { ok: false, error: "Invalid 6-digit login OTP. Check your inbox and try again." });
    }

    delete store.otps[otpKey];
    const { cookieHeader } = issueBoundSession(req, user);
    return jsonRes(
      res,
      200,
      { ok: true, user: sanitizeUser(user), config: store.siteConfig },
      { "Set-Cookie": cookieHeader },
    );
  }

  if (pathname === "/api/site/reset-password" && req.method === "POST") {
    const identifier = cleanStr(body.identifier || body.email || "", 120);
    const otpCode = cleanStr(body.otpCode || body.otp || "", 10);
    const newPassword = String(body.newPassword || "");

    if (newPassword.length < 6 || newPassword.length > 100) {
      return jsonRes(res, 400, { ok: false, error: "New password must be 6–100 characters." });
    }

    const user = findUserByIdentifier(identifier);
    if (!user?.email) {
      return jsonRes(res, 400, { ok: false, error: "Invalid or expired 6-digit email reset code." });
    }

    const otpKey = `reset:${user.email.toLowerCase()}`;
    const rec = store.otps[otpKey];
    if (!rec) return jsonRes(res, 400, { ok: false, error: "Request an email reset code first." });
    if (Date.now() > rec.expiresAt) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 400, { ok: false, error: "Reset OTP expired. Request a new code." });
    }
    if ((rec.attempts || 0) >= 5) {
      delete store.otps[otpKey];
      persistStore();
      return jsonRes(res, 429, { ok: false, error: "Too many wrong attempts. Request a new code." });
    }
    if (sha256Hex(`${rec.salt}:${otpCode}`) !== rec.codeHash) {
      rec.attempts = (rec.attempts || 0) + 1;
      persistStore();
      return jsonRes(res, 400, { ok: false, error: "Invalid 6-digit reset OTP." });
    }

    delete store.otps[otpKey];
    user.passwordHash = hashPassword(newPassword);
    user.activeSessionJti = "";
    user.activeDeviceHash = "";
    persistStore();
    return jsonRes(res, 200, { ok: true, message: "Password updated securely! Sign in with your new password." });
  }

  if (pathname === "/api/site/config" && req.method === "PUT") {
    const actor = getAuthedUser(req);
    if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in first." });

    const role = resolveUserRole(actor);
    const perms = sanitizePermissions(actor.permissions, role);
    const canEditAny =
      role === "owner" || (role === "manager" && (perms.editHero || perms.editBanner || perms.manageGallery));
    if (!canEditAny) {
      return jsonRes(res, 403, { ok: false, error: "Only the Website Owner or an authorized Manager can edit the website." });
    }

    const next = { ...store.siteConfig };
    if (role === "owner" || perms.editHero) {
      if (body.brandTag !== undefined) next.brandTag = cleanStr(body.brandTag, 90);
      if (body.heroEyebrow !== undefined) next.heroEyebrow = cleanStr(body.heroEyebrow, 90);
      if (body.heroName !== undefined) next.heroName = cleanStr(body.heroName, 60) || defaultSiteConfig.heroName;
      if (body.heroHeadline !== undefined) next.heroHeadline = cleanStr(body.heroHeadline, 140) || defaultSiteConfig.heroHeadline;
      if (body.heroBio !== undefined) next.heroBio = cleanStr(body.heroBio, 480) || defaultSiteConfig.heroBio;
    }
    if (role === "owner" || perms.editBanner) {
      if (body.showcaseTitle !== undefined) next.showcaseTitle = cleanStr(body.showcaseTitle, 110);
      if (body.showcaseDesc !== undefined) next.showcaseDesc = cleanStr(body.showcaseDesc, 360);
      if (body.noticeEnabled !== undefined) next.noticeEnabled = Boolean(body.noticeEnabled);
      if (body.noticeText !== undefined) next.noticeText = cleanStr(body.noticeText, 180);
      if (["all", "elsa", "hinata", "ino"].includes(body.defaultRealm)) next.defaultRealm = body.defaultRealm;
    }
    if (role === "owner" || perms.manageGallery) {
      if (body.featuredGalleryTitle !== undefined) next.featuredGalleryTitle = cleanStr(body.featuredGalleryTitle, 100);
    }
    if (body.resetDefaults === true && role === "owner") Object.assign(next, defaultSiteConfig);

    next.updatedAt = new Date().toISOString();
    next.updatedBy = actor.email || actor.username;
    store.siteConfig = next;
    persistStore();
    return jsonRes(res, 200, { ok: true, config: store.siteConfig });
  }

  if (pathname === "/api/site/users" && req.method === "GET") {
    const actor = getAuthedUser(req);
    if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });

    const role = resolveUserRole(actor);
    const perms = sanitizePermissions(actor.permissions, role);
    if (role !== "owner" && !(role === "manager" && perms.viewUsers)) {
      return jsonRes(res, 403, { ok: false, error: "Only the Owner or authorized Managers can view registered users." });
    }

    const list = Object.values(store.users)
      .map(sanitizeUser)
      .sort((a, b) => {
        const rank = { owner: 0, manager: 1, visitor: 2 };
        if (rank[a.role] !== rank[b.role]) return rank[a.role] - rank[b.role];
        return String(b.createdAt).localeCompare(String(a.createdAt));
      });
    return jsonRes(res, 200, { ok: true, users: list });
  }

  const userMatch = pathname.match(/^\/api\/site\/users\/([a-zA-Z0-9_-]+)$/);
  if (userMatch && req.method === "PATCH") {
    const actor = getAuthedUser(req);
    if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });
    if (resolveUserRole(actor) !== "owner") {
      return jsonRes(res, 403, { ok: false, error: "Only the Website Owner can manage user roles and access." });
    }

    const target = store.users[userMatch[1]];
    if (!target) return jsonRes(res, 404, { ok: false, error: "User not found." });
    if (String(target.email || "").toLowerCase() === OWNER_EMAIL) {
      return jsonRes(res, 400, { ok: false, error: "Owner account permissions cannot be restricted or demoted." });
    }

    if (body.role !== undefined) {
      if (body.role === "owner") return jsonRes(res, 400, { ok: false, error: "Owner role cannot be assigned." });
      const nextRole = body.role === "manager" ? "manager" : "visitor";
      const prevRole = target.role;
      target.role = nextRole;
      if (nextRole === "manager" && prevRole !== "manager" && !body.permissions) {
        target.permissions = defaultPermissionsForRole("manager");
      } else if (nextRole === "visitor") {
        target.permissions = defaultPermissionsForRole("visitor");
      }
    }
    if (body.permissions && typeof body.permissions === "object") {
      if (target.role !== "manager") target.role = "manager";
      target.permissions = sanitizePermissions({ ...(target.permissions || {}), ...body.permissions }, "manager");
    }
    if (body.suspended !== undefined) {
      target.suspended = Boolean(body.suspended);
      if (target.suspended) {
        target.activeSessionJti = "";
        target.activeDeviceHash = "";
      }
    }
    persistStore();
    return jsonRes(res, 200, { ok: true, user: sanitizeUser(target) });
  }

  if (userMatch && req.method === "DELETE") {
    const actor = getAuthedUser(req);
    if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in required." });
    if (resolveUserRole(actor) !== "owner") {
      return jsonRes(res, 403, { ok: false, error: "Only the Website Owner can remove accounts." });
    }
    const target = store.users[userMatch[1]];
    if (!target) return jsonRes(res, 404, { ok: false, error: "User not found." });
    if (String(target.email || "").toLowerCase() === OWNER_EMAIL) {
      return jsonRes(res, 400, { ok: false, error: "Owner account cannot be deleted." });
    }
    delete store.users[userMatch[1]];
    persistStore();
    return jsonRes(res, 200, { ok: true, deletedId: userMatch[1] });
  }

  return null;
}
