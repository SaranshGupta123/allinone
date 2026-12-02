import { useRef } from "react";

function Card({ t, d, tags, href, downloadHref, ctaLabel }) {
  const ref = useRef(null);
  const boundsRef = useRef(null);
  const rafRef = useRef(0);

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
      <h3>{t}</h3>
      <p>{d}</p>

      <div className="tags">
        {tags.map((tag) => (
          <b key={tag}>{tag}</b>
        ))}
      </div>

      {(href || downloadHref) && (
        <p style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
          {href && (
            <a
              className={downloadHref ? "btn ghost btn-cyan" : "btn"}
              href={href}
              target={downloadHref ? "_blank" : undefined}
              rel={downloadHref ? "noopener noreferrer" : undefined}
            >
              {downloadHref ? "View PDF" : ctaLabel || "Open"}
            </a>
          )}
          {downloadHref && (
            <a className="btn btn-dual" href={downloadHref} download>
              Download
            </a>
          )}
        </p>
      )}
    </article>
  );
}

export default Card;
