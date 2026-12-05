import { useRef } from "react";
import { getSafeHref } from "../utils/security";

function Card({ t, d, tags = [], href, downloadHref, ctaLabel, badge, impact, securityNote }) {
  const ref = useRef(null);
  const boundsRef = useRef(null);
  const rafRef = useRef(0);

  const safeHref = getSafeHref(href);
  const safeDownloadHref = getSafeHref(downloadHref);
  const isExternal = Boolean(safeHref && /^https?:\/\//i.test(safeHref));

  const enter = () => {
    if (!ref.current) return;
    boundsRef.current = ref.current.getBoundingClientRect();
  };

  const move = (event) => {
    if (!ref.current) return;
    const bounds = boundsRef.current || ref.current.getBoundingClientRect();
    boundsRef.current = bounds;
    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      if (!ref.current) return;
      const px = (clientX - bounds.left) / bounds.width;
      const py = (clientY - bounds.top) / bounds.height;

      ref.current.style.transform =
        `translate3d(0, 0, 0) perspective(900px) rotateY(${(px - 0.5) * 9}deg) ` +
        `rotateX(${(0.5 - py) * 9}deg) scale3d(1.015, 1.015, 1)`;
      ref.current.style.setProperty("--x", `${px * 100}%`);
      ref.current.style.setProperty("--y", `${py * 100}%`);
    });
  };

  const leave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    boundsRef.current = null;
    if (ref.current) {
      ref.current.style.transform = "";
    }
  };

  return (
    <article
      className="card"
      ref={ref}
      onMouseEnter={enter}
      onMouseMove={move}
      onMouseLeave={leave}
    >
      <div className="glare" />
      {(badge || impact) && (
        <div className="card-meta-row">
          {badge && <span className="card-domain-badge">{badge}</span>}
          {impact && <span className="card-impact-pill">{impact}</span>}
        </div>
      )}

      <h3>{t}</h3>
      <p>{d}</p>

      {securityNote && (
        <div className="card-security-note" title="Security & architecture highlight">
          <span>🛡️ {securityNote}</span>
        </div>
      )}

      {tags.length > 0 && (
        <div className="tags">
          {tags.map((tag) => (
            <b key={tag}>{tag}</b>
          ))}
        </div>
      )}

      {(safeHref || safeDownloadHref) && (
        <p style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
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
        </p>
      )}
    </article>
  );
}

export default Card;
