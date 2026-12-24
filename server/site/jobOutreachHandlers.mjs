// ============================================================================
// OWNER-ONLY JOB EMAIL OUTREACH HANDLERS (/api/site/job-outreach/*)
// Reuses /root/Bot/job-email-outreach/{crawler,mailer}.js cleanly
// ============================================================================

import fs from "fs";
import { createRequire } from "module";
import { cleanStr, jsonRes } from "./cryptoSession.mjs";

const require = createRequire(import.meta.url);
const { crawlCompanyEmails } = require("/root/Bot/job-email-outreach/crawler.js");
const {
  CANDIDATE_PROFILE,
  DEFAULT_RESUME_PATH,
  generateTailoredJobEmail,
  sendJobApplicationEmail,
  loadSentLog,
  wasAlreadySent,
} = require("/root/Bot/job-email-outreach/mailer.js");
const { tailorResumeForRole, renderAtsResumePdf, buildJobPack } = require("/root/Bot/modules/resumeEngine.js");

export async function handleJobOutreachRequest({ req, res, pathname, body, actor, resolveUserRole }) {
  if (!actor) return jsonRes(res, 401, { ok: false, error: "Sign in as Owner first." });
  if (resolveUserRole(actor) !== "owner") {
    return jsonRes(res, 403, { ok: false, error: "Owner-only access required." });
  }

  if (pathname === "/api/site/job-outreach/profile" && req.method === "GET") {
    return jsonRes(res, 200, {
      ok: true,
      profile: CANDIDATE_PROFILE,
      resumeExists: fs.existsSync(DEFAULT_RESUME_PATH),
      resumeName: "Resume_Saransh-Gupta.pdf",
      sentCount: loadSentLog().length,
      logs: loadSentLog().slice(0, 50),
    });
  }

  if (pathname === "/api/site/job-outreach/scan" && req.method === "POST") {
    const rawUrls = Array.isArray(body.urls) ? body.urls.slice(0, 25) : [];
    const roleHint = cleanStr(body.roleHint || "Full-Stack / Frontend Engineer", 100) || "Full-Stack / Frontend Engineer";
    if (!rawUrls.length) {
      return jsonRes(res, 400, { ok: false, error: "Enter at least 1 company website URL." });
    }

    const results = [];
    for (const rawUrl of rawUrls) {
      const target = cleanStr(rawUrl, 300);
      if (!target) continue;
      try {
        const info = await crawlCompanyEmails(target);
        const draft = info.emails.length ? await generateTailoredJobEmail(info, roleHint) : null;
        results.push({
          ok: true,
          ...info,
          recommendedEmail: info.emails[0]?.email || "",
          alreadySent: info.emails[0]?.email ? wasAlreadySent(info.emails[0].email) : false,
          draft,
        });
      } catch (err) {
        results.push({
          ok: false,
          website: target,
          error: err.message || "Could not scan website.",
          emails: [],
        });
      }
    }
    return jsonRes(res, 200, { ok: true, results });
  }

  if (pathname === "/api/site/job-outreach/tailor-resume" && req.method === "POST") {
    const role = cleanStr(body.role || "Full-Stack Engineer", 100) || "Full-Stack Engineer";
    const companyOrUrl = cleanStr(body.companyOrUrl || "", 260);
    const jdText = String(body.jdText || "").trim().slice(0, 4000);
    const tailored = await tailorResumeForRole({ role, companyOrUrl, jdText });
    return jsonRes(res, 200, { ok: true, tailored });
  }

  if (pathname === "/api/site/job-outreach/tailor-resume-pdf" && req.method === "POST") {
    const role = cleanStr(body.role || "Full-Stack Engineer", 100) || "Full-Stack Engineer";
    const companyOrUrl = cleanStr(body.companyOrUrl || "", 260);
    const jdText = String(body.jdText || "").trim().slice(0, 4000);
    const tailored = await tailorResumeForRole({ role, companyOrUrl, jdText });
    const pdfBuf = await renderAtsResumePdf(tailored);
    const safeRole = role.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "Tailored";
    const fileName = `Saransh-Gupta-${safeRole}-ATS.pdf`;
    res.writeHead(200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": pdfBuf.length,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    return res.end(pdfBuf);
  }

  if (pathname === "/api/site/job-outreach/job-pack" && req.method === "POST") {
    const role = cleanStr(body.role || "", 100);
    const companyOrUrl = cleanStr(body.companyOrUrl || "", 260);
    const jdText = String(body.jdText || "").trim().slice(0, 5000);
    const imageDataUrl = String(body.imageDataUrl || "").trim();
    if (!role && !companyOrUrl && !jdText && !imageDataUrl) {
      return jsonRes(res, 400, { ok: false, error: "Provide a role, company/JD, or upload a job screenshot image." });
    }
    try {
      const pack = await buildJobPack({ role, companyOrUrl, jdText, imageDataUrl });
      const safeRole =
        pack.tailored.roleTitle.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "Tailored";
      return jsonRes(res, 200, {
        ok: true,
        extractedFromImage: pack.extractedFromImage,
        tailored: pack.tailored,
        toEmail: pack.toEmail,
        emailDraft: pack.emailDraft,
        linkedinDm: pack.linkedinDm,
        pdfBase64: pack.pdfBuffer.toString("base64"),
        pdfFilename: `Saransh-Gupta-${safeRole}-ATS.pdf`,
      });
    } catch (err) {
      return jsonRes(res, 400, { ok: false, error: err.message || "Could not build job pack." });
    }
  }

  if (pathname === "/api/site/job-outreach/send" && req.method === "POST") {
    const items = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
    if (!items.length) {
      return jsonRes(res, 400, { ok: false, error: "Provide at least 1 email draft to send." });
    }

    const results = [];
    for (const item of items) {
      const toEmail = cleanStr(item?.toEmail || "", 120);
      const subject = cleanStr(item?.subject || "", 180);
      const text = String(item?.text || "").trim().slice(0, 8000);
      if (!toEmail || !subject || !text) {
        results.push({ toEmail: toEmail || "unknown", ok: false, error: "Missing recipient, subject, or body." });
        continue;
      }
      try {
        let customResumeBuffer = null;
        let customResumeFilename = "Resume_Saransh-Gupta.pdf";
        if (item.pdfBase64) {
          customResumeBuffer = Buffer.from(String(item.pdfBase64), "base64");
          customResumeFilename = cleanStr(item.pdfFilename || "Saransh-Gupta-ATS.pdf", 80) || "Saransh-Gupta-ATS.pdf";
        }
        const r = await sendJobApplicationEmail({
          toEmail,
          subject,
          text,
          companyInfo: item.companyInfo || {},
          customResumeBuffer,
          customResumeFilename,
          force: Boolean(item.force),
        });
        results.push({ toEmail, ...r });
        if (r.ok && items.length > 1) {
          await new Promise((done) => setTimeout(done, 3000));
        }
      } catch (err) {
        results.push({ toEmail, ok: false, error: err.message || "SMTP send failed." });
      }
    }
    return jsonRes(res, 200, { ok: true, results });
  }

  return jsonRes(res, 404, { ok: false, error: "Job outreach endpoint not found." });
}
