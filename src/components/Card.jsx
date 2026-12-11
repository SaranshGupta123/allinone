import { getSafeHref } from "../utils/security";

function Card({ t, d, tags = [], href, downloadHref, ctaLabel, badge, impact, securityNote }) {
  const safeHref = getSafeHref(href);
  const safeDownloadHref = getSafeHref(downloadHref);
  const isExternal = Boolean(safeHref && /^https?:\/\//i.test(safeHref));

  return (
    <article className="card clean-project-card">
      {(badge || impact) && (
        <div className="card-meta-row">
          {badge && <span className="card-domain-badge">{badge}</span>}
          {impact && <span className="card-impact-pill">{impact}</span>}
        </div>
      )}

      <h3>{t}</h3>
      <p className="card-desc">{d}</p>

      {securityNote && (
        <div className="card-security-note" title={securityNote}>
          <span>🛡️ {securityNote}</span>
        </div>
      )}

      <div className="card-footer-stack">
        {tags.length > 0 && (
          <div className="tags">
            {tags.slice(0, 4).map((tag) => (
              <b key={tag}>{tag}</b>
            ))}
          </div>
        )}

        {(safeHref || safeDownloadHref) && (
          <div className="card-cta-row">
            {safeHref && (
              <a
                className={safeDownloadHref ? "btn ghost btn-cyan" : "btn"}
                href={safeHref}
                target={isExternal || safeDownloadHref ? "_blank" : undefined}
                rel={isExternal || safeDownloadHref ? "noopener noreferrer" : undefined}
              >
                {safeDownloadHref ? "View PDF" : ctaLabel || (isExternal ? "View Repo ↗" : "Open")}
              </a>
            )}
            {safeDownloadHref && (
              <a
                className="btn btn-dual"
                href={safeDownloadHref}
                download="Resume_Saransh-Gupta.pdf"
              >
                Download PDF
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default Card;
