import { useMemo, useState } from "react";
import {
  FiCheck,
  FiCopy,
  FiDownload,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiPrinter,
  FiShield,
} from "react-icons/fi";
import {
  EDUCATION,
  EXPERIENCE,
  ME,
  PROJECTS,
  PROMPT_ENGINEERING_EXPERTISE,
  RESUME,
  RESUME_METRICS,
  RESUME_SUMMARY,
  SECURITY_AND_QA_PILLARS,
  SKILL_GROUPS,
} from "../data";
import { getSafeHref } from "../utils/security";
import Card from "./Card";

const TRACKS = [
  { id: "all", label: "Full Resume" },
  { id: "ai", label: "AI & Prompt Engineering" },
  { id: "fullstack", label: "Full-Stack & 3D" },
  { id: "security", label: "Security, RBAC & QA" },
];

function Resume() {
  const pdfCard = RESUME[0];
  const safePdfHref = getSafeHref(pdfCard?.href);
  const safeDownloadHref = getSafeHref(pdfCard?.downloadHref);

  const [track, setTrack] = useState("all");
  const [copied, setCopied] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const filteredExperience = useMemo(
    () =>
      track === "all"
        ? EXPERIENCE
        : EXPERIENCE.filter((item) => !item.tracks || item.tracks.includes(track)),
    [track],
  );

  const filteredProjects = useMemo(() => {
    const base =
      track === "all"
        ? PROJECTS.filter((p) => p.tags?.includes("Featured"))
        : PROJECTS.filter((p) => p.tracks?.includes(track));
    return base.slice(0, 6);
  }, [track]);

  const filteredSecurity = useMemo(
    () =>
      track === "all"
        ? SECURITY_AND_QA_PILLARS
        : SECURITY_AND_QA_PILLARS.filter((p) => !p.tracks || p.tracks.includes(track)),
    [track],
  );

  const filteredPrompt = useMemo(
    () =>
      track === "all"
        ? PROMPT_ENGINEERING_EXPERTISE
        : PROMPT_ENGINEERING_EXPERTISE.filter((p) => !p.tracks || p.tracks.includes(track)),
    [track],
  );

  const filteredSkills = useMemo(
    () =>
      track === "all"
        ? SKILL_GROUPS
        : SKILL_GROUPS.filter((g) => !g.tracks || g.tracks.includes(track)),
    [track],
  );

  const handleCopyEmail = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(ME.email).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handlePrintAts = () => {
    window.print();
  };

  return (
    <div className="resume-page-root">
      {/* Privacy-Safe Recruiter Hero Header */}
      <div className="resume-hero-bar card">
        <div className="resume-hero-info">
          <div className="resume-badge-row">
            <span className="exp-badge">4+ Years Full-Stack · Prompt Eng · Security</span>
            <span className="resume-availability-pill">● {ME.availability}</span>
          </div>
          <h2 style={{ margin: "10px 0 6px" }}>{ME.name}</h2>
          <p className="resume-contact-line">
            <span>{ME.title}</span>
            <span> · {ME.location}</span>
          </p>
          <div className="resume-quick-links">
            <a href={`mailto:${ME.email}`}>{ME.email}</a>
            <button
              type="button"
              className="resume-inline-copy no-print"
              onClick={handleCopyEmail}
              title="Copy email address"
            >
              {copied ? <FiCheck /> : <FiCopy />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.linkedin.com/in/saranshg123"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn ↗
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/SaranshGupta123"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub (80+ Repos) ↗
            </a>
            <span className="resume-privacy-note no-print" title="Phone kept private against scrapers">
              <FiShield aria-hidden="true" /> Phone on verified inquiry
            </span>
          </div>
        </div>

        <div className="resume-hero-actions no-print">
          {safePdfHref && (
            <a
              className="btn btn-dual"
              href={safePdfHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FiExternalLink aria-hidden="true" /> View PDF
            </a>
          )}
          {safeDownloadHref && (
            <a
              className="btn ghost btn-cyan"
              href={safeDownloadHref}
              download="Resume_Saransh-Gupta.pdf"
            >
              <FiDownload aria-hidden="true" /> Download PDF
            </a>
          )}
          <button
            type="button"
            className="btn ghost"
            onClick={handlePrintAts}
            title="Opens clean black-on-white ATS-friendly Print / Save as PDF layout"
          >
            <FiPrinter aria-hidden="true" /> Print / Save ATS PDF
          </button>
          {safePdfHref && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShowPdfPreview((prev) => !prev)}
            >
              {showPdfPreview ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
              {showPdfPreview ? " Hide Preview" : " Inline Preview"}
            </button>
          )}
        </div>
      </div>

      {/* Optional Inline PDF Preview Drawer */}
      {showPdfPreview && safePdfHref && (
        <div className="card resume-pdf-drawer no-print">
          <div className="resume-pdf-drawer-top">
            <strong>📄 Interactive Resume PDF Preview</strong>
            <a
              className="btn ghost btn-cyan"
              href={safeDownloadHref || safePdfHref}
              download="Resume_Saransh-Gupta.pdf"
              style={{ padding: "6px 14px", fontSize: 13 }}
            >
              <FiDownload aria-hidden="true" /> Download Copy
            </a>
          </div>
          <iframe
            src={`${safePdfHref}#view=FitH`}
            title="Saransh Gupta Resume PDF Preview"
            className="resume-pdf-frame"
          />
        </div>
      )}

      {/* Executive Summary + Metrics */}
      <section className="card resume-summary-card">
        <h3 style={{ margin: "0 0 8px" }}>Executive Summary</h3>
        <p style={{ margin: 0, color: "#e5d9e2", lineHeight: 1.65, fontSize: 14.8 }}>
          {RESUME_SUMMARY}
        </p>
        <div className="resume-metrics-row">
          {RESUME_METRICS.map((m) => (
            <div className="resume-metric-box" key={m.label}>
              <strong>{m.value}</strong>
              <span>{m.label}</span>
              <small>{m.sub}</small>
            </div>
          ))}
        </div>
      </section>

      {/* Recruiter Role Focus Switcher */}
      <div className="resume-track-bar no-print">
        <span className="resume-track-label">Tailor view for role:</span>
        <div className="chips" style={{ margin: 0 }}>
          {TRACKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip${track === item.id ? " on" : ""}`}
              onClick={() => setTrack(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Work Experience */}
      <h2>Work Experience (4+ Years)</h2>
      <div className="exp-timeline">
        {filteredExperience.map((item) => (
          <article className="card exp-card" key={`${item.company}-${item.period}`}>
            <div className="exp-card-top">
              <div>
                <span className="exp-badge">{item.badge}</span>
                <h3>{item.role}</h3>
                <p className="exp-meta">
                  <strong>{item.company}</strong> · {item.location}
                </p>
              </div>
              <span className="exp-period">{item.period}</span>
            </div>

            <ul className="exp-bullets">
              {item.highlights.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <div className="tags" style={{ marginTop: 14 }}>
              {item.stack.map((tech) => (
                <b key={tech}>{tech}</b>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Flagship Selected Projects inside Resume */}
      <h2>Selected Flagship Projects</h2>
      <div className="grid">
        {filteredProjects.map((project) => (
          <Card key={project.t} {...project} />
        ))}
      </div>

      {/* Security, Compliance & QA Architecture */}
      {filteredSecurity.length > 0 && (
        <>
          <h2>Security, RBAC &amp; QA Engineering</h2>
          <div className="grid">
            {filteredSecurity.map((pillar) => (
              <Card key={pillar.t} {...pillar} />
            ))}
          </div>
        </>
      )}

      {/* Prompt Engineering & AI Systems */}
      {filteredPrompt.length > 0 && (
        <>
          <h2>Prompt Engineering &amp; AI Systems Craft</h2>
          <div className="grid">
            {filteredPrompt.map((pillar) => (
              <Card key={pillar.t} {...pillar} />
            ))}
          </div>
        </>
      )}

      {/* Technical Skills Matrix */}
      <h2>Technical Skills Matrix</h2>
      <div className="skill-groups-grid">
        {filteredSkills.map((group) => (
          <div className="card skill-group-card" key={group.title}>
            <h3 className="skill-group-title">{group.title}</h3>
            <div className="tags">
              {group.items.map((skill) => (
                <b key={skill} style={{ fontSize: 13.5, padding: "5px 12px" }}>
                  {skill}
                </b>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Education */}
      <h2>Education</h2>
      <div className="grid">
        {EDUCATION.map((edu) => (
          <div className="card" key={edu.degree}>
            <span className="exp-period" style={{ display: "inline-block", marginBottom: 10 }}>
              {edu.period}
            </span>
            <h3 style={{ marginBottom: 6 }}>{edu.degree}</h3>
            <p style={{ color: "var(--text)", fontWeight: 600, marginBottom: 6 }}>
              {edu.school}
            </p>
            <p style={{ color: "var(--mute)", fontSize: 14 }}>{edu.meta}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Resume;
