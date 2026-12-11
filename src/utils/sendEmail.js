// src/utils/sendEmail.js

export const TARGET_EMAIL = "Saranshgupta14.sg@gmail.com";
export const SITE_ORIGIN = "https://battamizdill.com";
const SUB_STORAGE_KEY = "battamiz_mail_subscription_v1";

export function getMailSubscription() {
  try {
    const raw = window.localStorage.getItem(SUB_STORAGE_KEY);
    if (!raw) return { email: "", subscribed: false, updatedAt: null };
    const parsed = JSON.parse(raw);
    return {
      email: typeof parsed?.email === "string" ? parsed.email : "",
      subscribed: Boolean(parsed?.subscribed),
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return { email: "", subscribed: false, updatedAt: null };
  }
}

export function saveMailSubscription(email, subscribed) {
  const cleanEmail = String(email || "").trim().toLowerCase().slice(0, 160);
  const record = {
    email: cleanEmail,
    subscribed: Boolean(subscribed),
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SUB_STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new CustomEvent("battamiz-mail-sub-change", { detail: record }));
  } catch { }
  return record;
}

export function buildMailPreferenceLinks(email) {
  const safe = encodeURIComponent(String(email || "").trim().toLowerCase());
  return {
    subscribeUrl: `${SITE_ORIGIN}/?subscribe=${safe}#contact`,
    unsubscribeUrl: `${SITE_ORIGIN}/?unsubscribe=${safe}#contact`,
  };
}

export async function updateEmailSubscription({ email, action = "subscribe", source = "Website" }) {
  const cleanEmail = String(email || "").trim().toLowerCase().slice(0, 160);
  const isSub = action === "subscribe";
  const record = saveMailSubscription(cleanEmail, isSub);
  const links = buildMailPreferenceLinks(cleanEmail);

  const res = await sendEmailDirect({
    name: cleanEmail.split("@")[0] || "Subscriber",
    email: cleanEmail,
    subject: isSub
      ? `[BattamizDill] New Email Subscriber: ${cleanEmail}`
      : `[BattamizDill] Unsubscribe Request: ${cleanEmail}`,
    message: isSub
      ? `${cleanEmail} subscribed to email updates from ${source}.\n\nUnsubscribe link: ${links.unsubscribeUrl}`
      : `${cleanEmail} unsubscribed from email updates via ${source}.\n\nRe-subscribe link: ${links.subscribeUrl}`,
    type: isSub ? "Email Subscribe" : "Email Unsubscribe",
    subscribed: isSub,
    extra: {
      Subscription_Action: isSub ? "SUBSCRIBED" : "UNSUBSCRIBED",
      Source: source,
    },
  });

  return { ...res, record };
}

/**
 * Sends contact or collaboration messages directly to Saransh's mailbox.
 *
 * Primary method: FormSubmit.co AJAX API (direct email delivery to Gmail, no backend required)
 * Optional custom providers: Web3Forms (if VITE_WEB3FORMS_ACCESS_KEY), Formspree (if VITE_FORMSPREE_ID)
 *
 * @param {Object} data
 * @param {string} data.name - Name of sender
 * @param {string} data.email - Email of sender
 * @param {string} data.subject - Message subject
 * @param {string} data.message - Detailed body
 * @param {string} [data.type] - Category / Tab type (e.g. suggestion, job, work, collab, contact)
 * @param {Object} [data.extra] - Extra key-value pairs to include in the email
 * @returns {Promise<{ success: boolean, needsActivation?: boolean, message: string, provider: string }>}
 */
export async function sendEmailDirect({
  name,
  email,
  subject,
  message,
  type = "General Inquiry",
  subscribed,
  extra = {},
}) {
  const targetEmail =
    import.meta.env?.VITE_CONTACT_EMAIL || TARGET_EMAIL;
  const web3Key = import.meta.env?.VITE_WEB3FORMS_ACCESS_KEY;
  const formspreeId = import.meta.env?.VITE_FORMSPREE_ID;

  const storedSub = getMailSubscription();
  const isSubscribed =
    typeof subscribed === "boolean"
      ? subscribed
      : Boolean(storedSub.subscribed && (!email || storedSub.email === String(email).trim().toLowerCase()));
  const prefLinks = buildMailPreferenceLinks(email || storedSub.email || targetEmail);
  const subscriptionMeta = {
    Email_Subscription: isSubscribed ? "Subscribed" : "Unsubscribed",
    Subscribe_URL: prefLinks.subscribeUrl,
    Unsubscribe_URL: prefLinks.unsubscribeUrl,
  };
  const mergedExtra = { ...extra, ...subscriptionMeta };
  const footerBlock =
    `\n\n────────────────────────\n` +
    `Email Updates: ${isSubscribed ? "Subscribed" : "Unsubscribed"}\n` +
    `Subscribe: ${prefLinks.subscribeUrl}\n` +
    `Unsubscribe: ${prefLinks.unsubscribeUrl}`;
  const fullMessage = `${message || ""}${footerBlock}`;

  // 1. If Web3Forms Access Key is provided in .env, use Web3Forms
  if (web3Key) {
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: web3Key,
          name: name || "Website Visitor",
          email: email || targetEmail,
          subject: subject || `[Portfolio] Message from ${name || "Visitor"}`,
          message: fullMessage,
          category: type,
          from_name: "BattamizDill Portfolio",
          ...mergedExtra,
        }),
      });

      const result = await response.json();
      if (result.success) {
        return {
          success: true,
          provider: "web3forms",
          message: "Message delivered directly to your mailbox!",
        };
      }
    } catch (err) {
      console.warn("Web3Forms error, falling back to FormSubmit:", err);
    }
  }

  // 2. If Formspree ID is provided in .env, use Formspree
  if (formspreeId) {
    try {
      const response = await fetch(`https://formspree.io/f/${formspreeId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: name || "Website Visitor",
          email: email || targetEmail,
          _subject: subject,
          message: fullMessage,
          category: type,
          ...mergedExtra,
        }),
      });

      if (response.ok) {
        return {
          success: true,
          provider: "formspree",
          message: "Message delivered directly to your mailbox!",
        };
      }
    } catch (err) {
      console.warn("Formspree error, falling back to FormSubmit:", err);
    }
  }

  // 3. Default: FormSubmit.co AJAX API
  try {
    const formSubmitIdentifier =
      import.meta.env?.VITE_FORMSUBMIT_HASH ||
      "a23dbdc3876f7968e2e3db6c67120391"; // FormSubmit unique token for Saranshgupta14.sg@gmail.com

    const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(formSubmitIdentifier)}`;
    const payload = {
      name: name || "Website Visitor",
      email: email || "no-reply@battamizdill.dev",
      _replyto: email || targetEmail,
      _subject: subject || `[BattamizDill] New Message from ${name || "Visitor"}`,
      message: fullMessage,
      Submission_Type: type,
      ...mergedExtra,
      _template: "table",
      _captcha: "false",
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (data.success === "true" || data.success === true) {
      return {
        success: true,
        provider: "formsubmit",
        message: `Message sent directly to ${targetEmail}!`,
      };
    }

    if (
      typeof data.message === "string" &&
      data.message.toLowerCase().includes("activation")
    ) {
      return {
        success: false,
        needsActivation: true,
        provider: "formsubmit",
        message:
          `FormSubmit sent a one-time activation link to ${targetEmail}. Please open your Gmail and click 'Activate Form' once. All future messages will arrive automatically in your inbox!`,
      };
    }

    return {
      success: false,
      provider: "formsubmit",
      message: data.message || "Failed to deliver directly.",
    };
  } catch (netErr) {
    console.error("Direct email dispatch failed:", netErr);
    return {
      success: false,
      provider: "offline",
      message: netErr.message || "Network error while sending email.",
    };
  }
}

