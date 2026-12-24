import { useCallback, useEffect, useState } from "react";
import {
  FiMail,
  FiSearch,
  FiSend,
  FiLock,
  FiRefreshCw,
  FiCheckCircle,
  FiFileText,
  FiExternalLink,
  FiDownload,
  FiAward,
  FiImage,
  FiClipboard,
  FiX,
} from "react-icons/fi";
import { siteApi } from "../utils/siteAuthApi";

export default function OwnerJobMailPage({ user, onNotify }) {
  const isOwner = user?.role === "owner";

  const [meta, setMeta] = useState(null);
  const [urlsText, setUrlsText] = useState("");
  const [roleHint, setRoleHint] = useState("Full-Stack / Frontend Engineer");
  const [scanning, setScanning] = useState(false);
  const [sendingIdx, setSendingIdx] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [error, setError] = useState("");
  const [showLogs, setShowLogs] = useState(false);

  // Role-Based ATS Resume & Image-to-Job-Pack Builder state
  const [resumeRole, setResumeRole] = useState("Full-Stack Engineer");
  const [resumeCompany, setResumeCompany] = useState("");
  const [resumeJd, setResumeJd] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [tailoredPack, setTailoredPack] = useState(null);
  const [packToEmail, setPackToEmail] = useState("");
  const [packSubject, setPackSubject] = useState("");
  const [packBody, setPackBody] = useState("");
  const [sendingPackMail, setSendingPackMail] = useState(false);

  const loadMeta = async () => {
    if (!isOwner) return;
    try {
      const res = await siteApi("job-outreach/profile");
      setMeta(res);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (isOwner) loadMeta();
  }, [isOwner]);

  const handleScan = async (e) => {
    e.preventDefault();
    const urls = urlsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!urls.length) {
      setError("Paste at least 1 company website URL (e.g. https://company.com).");
      return;
    }
    setScanning(true);
    setError("");
    try {
      const res = await siteApi("job-outreach/scan", {
        method: "POST",
        body: { urls, roleHint: roleHint.trim() },
      });
      const mapped = (res.results || []).map((r) => ({
        ...r,
        selectedEmail: r.recommendedEmail || r.emails?.[0]?.email || "",
        subject: r.draft?.subject || "",
        text: r.draft?.text || "",
        sendResult: null,
      }));
      setDrafts(mapped);
      onNotify?.(`Scanned ${mapped.length} company site(s)!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  const updateDraft = (idx, patch) => {
    setDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const handleSendOne = async (idx) => {
    const d = drafts[idx];
    if (!d?.selectedEmail || !d.subject.trim() || !d.text.trim()) return;
    setSendingIdx(idx);
    setError("");
    try {
      const res = await siteApi("job-outreach/send", {
        method: "POST",
        body: {
          items: [
            {
              toEmail: d.selectedEmail,
              subject: d.subject,
              text: d.text,
              companyInfo: { companyName: d.companyName, website: d.website },
            },
          ],
        },
      });
      const r = res.results?.[0];
      updateDraft(idx, { sendResult: r });
      if (r?.ok) {
        onNotify?.(`Sent application + Resume PDF to ${d.selectedEmail}!`);
        loadMeta();
      } else {
        setError(r?.reason || r?.error || "Could not send email.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingIdx(null);
    }
  };

  const handleSendAllReady = async () => {
    const ready = drafts
      .map((d, idx) => ({ d, idx }))
      .filter(({ d }) => d.ok && d.selectedEmail && !d.alreadySent && !d.sendResult?.ok);
    if (!ready.length) {
      setError("No unsent company drafts ready to send.");
      return;
    }
    setSendingAll(true);
    setError("");
    try {
      const res = await siteApi("job-outreach/send", {
        method: "POST",
        body: {
          items: ready.map(({ d }) => ({
            toEmail: d.selectedEmail,
            subject: d.subject,
            text: d.text,
            companyInfo: { companyName: d.companyName, website: d.website },
          })),
        },
      });
      const out = res.results || [];
      setDrafts((prev) =>
        prev.map((d, idx) => {
          const matchPos = ready.findIndex((r) => r.idx === idx);
          if (matchPos === -1) return d;
          return { ...d, sendResult: out[matchPos] || null };
        }),
      );
      const okCount = out.filter((x) => x.ok).length;
      onNotify?.(`Sent ${okCount} tailored job application(s) with Resume PDF!`);
      loadMeta();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingAll(false);
    }
  };

  const compressImageDataUrl = (rawUrl) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1800;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && rawUrl.length < 1_600_000) {
          resolve(rawUrl);
          return;
        }
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });

  const handleImageFile = useCallback((file) => {
    if (!file || !file.type?.startsWith("image/")) {
      setError("Please select or paste a valid PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Raw image must be under 15MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const compressed = await compressImageDataUrl(String(reader.result || ""));
      if (compressed.length > 7 * 1024 * 1024) {
        setError("Compressed image is still too large. Please crop the screenshot slightly.");
        return;
      }
      setImageDataUrl(compressed);
      setError("");
      onNotify?.("Screenshot attached! Ready to build ATS Resume & Mail.");
    };
    reader.readAsDataURL(file);
  }, [onNotify]);

  useEffect(() => {
    if (!isOwner) return undefined;
    const onGlobalPaste = (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find((it) => it.type?.startsWith("image/"));
      if (imgItem) {
        e.preventDefault();
        const file = imgItem.getAsFile();
        if (file) handleImageFile(file);
      }
    };
    window.addEventListener("paste", onGlobalPaste);
    return () => window.removeEventListener("paste", onGlobalPaste);
  }, [isOwner, handleImageFile]);

  const handleReadClipboard = async () => {
    setError("");
    if (!navigator.clipboard?.read) {
      setError("Direct clipboard button is not supported in this browser — just press Ctrl+V anywhere on this page.");
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith("image/"));
        if (imgType) {
          const blob = await item.getType(imgType);
          handleImageFile(new File([blob], "screenshot.png", { type: imgType }));
          return;
        }
      }
      setError("No screenshot found in clipboard. Take one with Win+Shift+S or copy an image first.");
    } catch {
      setError("Clipboard permission denied — press Ctrl+V anywhere on this page to paste your screenshot.");
    }
  };

  const handleDropImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleImageFile(file);
  };

  const handleTailorResume = async (e) => {
    e.preventDefault();
    setTailoring(true);
    setError("");
    try {
      const res = await siteApi("job-outreach/job-pack", {
        method: "POST",
        body: {
          role: resumeRole.trim(),
          companyOrUrl: resumeCompany.trim(),
          jdText: resumeJd.trim(),
          imageDataUrl,
        },
      });
      setTailoredPack(res);
      if (res.extractedFromImage?.role && !resumeRole.trim()) setResumeRole(res.extractedFromImage.role);
      if (res.extractedFromImage?.companyName && !resumeCompany.trim()) setResumeCompany(res.extractedFromImage.companyName);
      setPackToEmail(res.toEmail || "");
      setPackSubject(res.emailDraft?.subject || "");
      setPackBody(res.emailDraft?.text || "");
      onNotify?.(`Built Resume PDF + Job Mail (${res.tailored?.ats?.score || 90}% ATS match)!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setTailoring(false);
    }
  };

  const handleDownloadTailoredPdf = () => {
    if (!tailoredPack?.pdfBase64) return;
    const bin = atob(tailoredPack.pdfBase64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = tailoredPack.pdfFilename || "Saransh-Gupta-ATS.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify?.(`Downloaded ${a.download}!`);
  };

  const handleSendPackEmail = async () => {
    if (!packToEmail.trim() || !packSubject.trim() || !packBody.trim()) {
      setError("Enter recipient company email, subject, and body first.");
      return;
    }
    setSendingPackMail(true);
    setError("");
    try {
      const res = await siteApi("job-outreach/send", {
        method: "POST",
        body: {
          items: [
            {
              toEmail: packToEmail.trim(),
              subject: packSubject.trim(),
              text: packBody.trim(),
              companyInfo: { companyName: tailoredPack?.tailored?.companyName || resumeCompany },
              pdfBase64: tailoredPack?.pdfBase64 || "",
              pdfFilename: tailoredPack?.pdfFilename || "Saransh-Gupta-ATS.pdf",
            },
          ],
        },
      });
      const r = res.results?.[0];
      if (!r?.ok) throw new Error(r?.reason || r?.error || "Failed to send email.");
      onNotify?.(`Sent tailored email + ${tailoredPack?.pdfFilename || "ATS PDF"} to ${packToEmail}!`);
      loadMeta();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingPackMail(false);
    }
  };

  if (!isOwner) {
    return (
      <section className="manage-page">
        <div className="card manage-gate-card">
          <div style={{ fontSize: "2.2rem", color: "#fbbf24" }}>
            <FiLock />
          </div>
          <h1>Owner-Only Job Mailer</h1>
          <p>
            This automated company email fetcher &amp; job mailer sends directly from{" "}
            <code>saranshgupta14.sg@gmail.com</code> and is strictly restricted to the Website Owner.
          </p>
          <div className="manage-gate-actions">
            <a href="#auth" className="btn btn-dual">
              Sign In as Owner →
            </a>
            <a href="#home" className="btn ghost">
              Back to Home
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="jobmail-page">
      <div className="card vault-header">
        <div>
          <span className="role-pill role-owner">👑 OWNER EXCLUSIVE · AUTO JOB OUTREACH</span>
          <h1>Company Email Fetcher &amp; Job Mailer</h1>
          <p>
            Fetches hiring/contact emails from company websites, drafts a tailored application from{" "}
            <strong>saranshgupta14.sg@gmail.com</strong> with your GitHub, LinkedIn &amp; Portfolio, and
            attaches <strong>Resume_Saransh-Gupta.pdf</strong>.
          </p>
        </div>
        <div className="vault-header-actions">
          <button type="button" className="btn ghost" onClick={() => setShowLogs((v) => !v)}>
            <FiFileText />
            <span>{showLogs ? "Hide Sent Log" : `Sent History (${meta?.sentCount || 0})`}</span>
          </button>
          <button type="button" className="btn ghost" onClick={loadMeta}>
            <FiRefreshCw />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {meta && (
        <div className="card jobmail-profile-strip">
          <span>
            <FiMail /> Sender: <strong>{meta.profile?.email}</strong>
          </span>
          <span>
            <FiCheckCircle /> Resume:{" "}
            <strong>{meta.resumeExists ? meta.resumeName : "Missing PDF"}</strong>
          </span>
          <span>
            <FiExternalLink /> Links included: GitHub · LinkedIn · battamizdill.com
          </span>
        </div>
      )}

      {error && (
        <div className="site-auth-alert err" role="alert">
          <span>{error}</span>
        </div>
      )}

      {showLogs && (
        <div className="card jobmail-logs-card">
          <h2>📨 Sent Job Applications ({meta?.logs?.length || 0})</h2>
          {!meta?.logs?.length ? (
            <p style={{ color: "#94a3b8", margin: 0 }}>No emails sent yet.</p>
          ) : (
            <div className="jobmail-logs-list">
              {meta.logs.map((l, idx) => (
                <div key={`${l.toEmail}_${idx}`} className="jobmail-log-row">
                  <div>
                    <strong>{l.company || l.website}</strong> → <code>{l.toEmail}</code>
                    <div className="jobmail-log-subj">{l.subject}</div>
                  </div>
                  <span>{new Date(l.sentAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Role-Based ATS Resume & Image-to-Job-Pack Builder */}
      <form className="card jobmail-scan-card" onSubmit={handleTailorResume}>
        <div className="jobmail-draft-head">
          <div>
            <h2>📄 ATS Resume, Mail &amp; Image-to-Job-Pack Builder</h2>
            <span className="jobmail-sub">
              Enter Role/Company/JD or <strong>upload / paste (Ctrl+V) a Job Post Screenshot</strong> — creates a 1-page ATS PDF, humanized mail, and LinkedIn DM
            </span>
          </div>
          {tailoredPack?.pdfBase64 && (
            <button type="button" className="btn btn-dual" onClick={handleDownloadTailoredPdf}>
              <FiDownload />
              <span>Download 1-Page ATS PDF</span>
            </button>
          )}
        </div>

        <div className="jobmail-draft-fields">
          <input
            type="text"
            value={resumeRole}
            onChange={(e) => setResumeRole(e.target.value)}
            placeholder="Target Role (optional if uploading a job screenshot)"
          />
          <input
            type="text"
            value={resumeCompany}
            onChange={(e) => setResumeCompany(e.target.value)}
            placeholder="Company Name or Website URL (e.g. Vercel or https://company.com)"
          />
        </div>

        <div
          className={`jobmail-dropzone ${dragActive ? "active" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDropImage}
        >
          <div className="jobmail-scan-bar">
            <button type="button" className="btn btn-dual" onClick={handleReadClipboard}>
              <FiClipboard />
              <span>Paste Screenshot (Clipboard)</span>
            </button>
            <label className="btn ghost" style={{ cursor: "pointer" }}>
              <FiImage />
              <span>{imageDataUrl ? "Change Image" : "Browse Image"}</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageFile(f);
                }}
              />
            </label>
            {imageDataUrl && (
              <button type="button" className="btn ghost danger-outline" onClick={() => setImageDataUrl("")}>
                <FiX />
                <span>Remove Image</span>
              </button>
            )}
          </div>
          <span className="jobmail-sub">
            Press <strong>Ctrl+V</strong> anywhere on this page after taking a screenshot (<code>Win+Shift+S</code>), click <strong>Paste Screenshot</strong>, or drag &amp; drop an image here — no need to save!
          </span>
        </div>

        {imageDataUrl && (
          <div className="vault-preview-strip">
            <img src={imageDataUrl} alt="Job screenshot" />
            <span>Image attached — will auto-extract Role, Company, Email &amp; Skills</span>
          </div>
        )}

        <textarea
          rows={3}
          value={resumeJd}
          onChange={(e) => setResumeJd(e.target.value)}
          placeholder="Optional: paste Job Description or required skills (React, Next.js, TypeScript, FastAPI, RAG...)"
        />
        <div className="jobmail-scan-bar">
          <button type="submit" className="btn btn-dual" disabled={tailoring}>
            <FiAward />
            <span>{tailoring ? "Building Resume & Mail..." : "Generate ATS Resume + Mail + DM"}</span>
          </button>
        </div>

        {tailoredPack?.tailored && (
          <div className="jobmail-log-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <span className="role-pill role-owner">ATS Score: {tailoredPack.tailored.ats?.score}%</span>
              <span className="role-pill">Track: {tailoredPack.tailored.track?.toUpperCase()}</span>
              {tailoredPack.tailored.companyName && <span className="role-pill">Company: {tailoredPack.tailored.companyName}</span>}
              {tailoredPack.extractedFromImage && <span className="role-pill">🖼️ Extracted from Image</span>}
            </div>
            <div>
              <strong>Matched Keywords:</strong>{" "}
              <span style={{ color: "#7dd3fc" }}>
                {(tailoredPack.tailored.ats?.matched || []).join(", ") || "Core Full-Stack"}
              </span>
            </div>
            {tailoredPack.tailored.ats?.missing?.length > 0 && (
              <div>
                <strong>Missing JD Keywords:</strong>{" "}
                <span style={{ color: "#fda4af" }}>{tailoredPack.tailored.ats.missing.join(", ")}</span>
              </div>
            )}
            <div>
              <strong>Tailored Summary:</strong> {tailoredPack.tailored.summary}
            </div>
            <div>
              <strong>Humanized LinkedIn / HR DM:</strong> {tailoredPack.linkedinDm}
            </div>

            <div className="jobmail-draft-fields" style={{ marginTop: 6 }}>
              <input
                type="email"
                value={packToEmail}
                onChange={(e) => setPackToEmail(e.target.value)}
                placeholder="Company Email (e.g. careers@company.com)"
              />
              <input
                type="text"
                value={packSubject}
                onChange={(e) => setPackSubject(e.target.value)}
                placeholder="Email Subject"
              />
            </div>
            <textarea rows={9} value={packBody} onChange={(e) => setPackBody(e.target.value)} />
            <div className="jobmail-scan-bar">
              <button type="button" className="btn btn-dual" onClick={handleSendPackEmail} disabled={sendingPackMail}>
                <FiSend />
                <span>
                  {sendingPackMail ? "Sending..." : `Send Mail + ${tailoredPack.pdfFilename || "ATS PDF"}`}
                </span>
              </button>
              <button type="button" className="btn ghost" onClick={handleDownloadTailoredPdf}>
                <FiDownload />
                <span>Download Tailored PDF</span>
              </button>
            </div>
          </div>
        )}
      </form>

      <form className="card jobmail-scan-card" onSubmit={handleScan}>
        <h2>1. Paste Company Website URLs (1 per line)</h2>
        <textarea
          rows={4}
          placeholder={"https://company1.com\nhttps://company2.io"}
          value={urlsText}
          onChange={(e) => setUrlsText(e.target.value)}
          required
        />
        <div className="jobmail-scan-bar">
          <input
            type="text"
            value={roleHint}
            onChange={(e) => setRoleHint(e.target.value)}
            placeholder="Target Role (e.g. Full-Stack / Frontend Engineer)"
            maxLength={100}
          />
          <button type="submit" className="btn btn-dual" disabled={scanning}>
            <FiSearch />
            <span>{scanning ? "Scanning Websites..." : "Fetch Emails & Draft Mails"}</span>
          </button>
          {drafts.some((d) => d.ok && d.selectedEmail && !d.alreadySent && !d.sendResult?.ok) && (
            <button
              type="button"
              className="btn ghost"
              onClick={handleSendAllReady}
              disabled={sendingAll}
            >
              <FiSend />
              <span>{sendingAll ? "Sending All..." : "Send All Ready"}</span>
            </button>
          )}
        </div>
      </form>

      {drafts.map((d, idx) => (
        <article key={`${d.website}_${idx}`} className="card jobmail-draft-card">
          {!d.ok || !d.emails?.length ? (
            <div>
              <strong>{d.website}</strong>
              <p className="err" style={{ color: "#fda4af", margin: "6px 0 0" }}>
                {d.error || "No company email found on homepage, /careers, /jobs, or /contact."}
              </p>
            </div>
          ) : (
            <>
              <div className="jobmail-draft-head">
                <div>
                  <h3>{d.companyName}</h3>
                  <span className="jobmail-sub">
                    {d.domain} · {d.pagesChecked} pages scanned
                    {d.detectedTopics?.length ? ` · Stack: ${d.detectedTopics.slice(0, 5).join(", ")}` : ""}
                  </span>
                </div>
                <div className="jobmail-head-actions">
                  {d.alreadySent && <span className="role-pill">Already Sent</span>}
                  {d.sendResult?.ok && <span className="role-pill role-owner">✅ Sent!</span>}
                  <button
                    type="button"
                    className="btn btn-dual"
                    onClick={() => handleSendOne(idx)}
                    disabled={sendingIdx === idx || sendingAll || d.sendResult?.ok}
                  >
                    <FiSend />
                    <span>{sendingIdx === idx ? "Sending..." : d.sendResult?.ok ? "Sent" : "Send Mail + Resume"}</span>
                  </button>
                </div>
              </div>

              <div className="jobmail-draft-fields">
                <select
                  value={d.selectedEmail}
                  onChange={(e) => updateDraft(idx, { selectedEmail: e.target.value })}
                  aria-label="Company recipient email"
                >
                  {d.emails.map((em) => (
                    <option key={em.email} value={em.email}>
                      {em.email} ({em.tag})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={d.subject}
                  onChange={(e) => updateDraft(idx, { subject: e.target.value })}
                  placeholder="Email Subject"
                />
              </div>

              <textarea
                rows={11}
                value={d.text}
                onChange={(e) => updateDraft(idx, { text: e.target.value })}
              />

              {d.sendResult && !d.sendResult.ok && (
                <div className="site-auth-alert err">
                  <span>{d.sendResult.reason || d.sendResult.error}</span>
                </div>
              )}
            </>
          )}
        </article>
      ))}
    </section>
  );
}
