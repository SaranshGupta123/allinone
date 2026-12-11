import { EXPERIENCE, ME, PROJECTS } from "../data";
import Card from "./Card";
import Collaborate from "./Collaborate";

function Home() {
  return (
    <>
      <section className="hero clean-hero">
        <div className="clean-hero-copy">
          <div className="clean-eyebrow">
            <span className="clean-dot" />
            <span>Full-Stack &amp; AI Engineer · 4+ Years</span>
          </div>

          <h1>
            Hi, I&apos;m {ME.name}
            <span className="hero-gradient-text">
              Building Clean Web Apps, AI Systems &amp; Real-Time Tools.
            </span>
          </h1>

          <p className="clean-lead">{ME.bio}</p>

          <div className="hero-cta-group clean-cta-group">
            <a className="btn btn-dual" href="#pulse">
              Open Pulse Chat
            </a>
            <a className="btn ghost" href="#projects">
              Explore Projects
            </a>
            <a className="btn ghost" href="#contact">
              Contact Me
            </a>
          </div>

          <div className="clean-quick-links">
            <a href="#hinata">Hinata Gallery</a>
            <span>·</span>
            <a href="#bots">Discord Bots</a>
            <span>·</span>
            <a href="#game">3D Game</a>
            <span>·</span>
            <a href="#gamestats">GameStats</a>
            <span>·</span>
            <a href="#resume">Resume</a>
          </div>
        </div>

        <div className="scene" aria-hidden="true">
          <div className="cube">
            {[
              "Pulse Chat",
              "AI Systems",
              "React & Node",
              "Three.js",
              "Security",
              "Battamiz",
            ].map((face) => (
              <i key={face}>{face}</i>
            ))}
          </div>
        </div>
      </section>

      <div className="stats clean-stats">
        {[
          ["4+ Yrs", "Experience", "2022 – Present"],
          ["80+", "GitHub Repos", "Full-Stack & AI"],
          ["30+", "Shipped Systems", "Web · 3D · Security"],
          ["24/7", "Live Suite", "Chat & Discord Bots"],
        ].map(([number, label, sub]) => (
          <div className="card stat-card" key={label}>
            <h3>{number}</h3>
            <p className="stat-title">{label}</p>
            <small className="stat-sub">{sub}</small>
          </div>
        ))}
      </div>

      <div className="clean-section-head">
        <h2>Featured Work</h2>
        <a href="#projects" className="clean-section-link">
          View all projects →
        </a>
      </div>
      <div className="grid">
        {PROJECTS.slice(0, 6).map((project) => (
          <Card key={project.t} {...project} />
        ))}
      </div>

      <div className="clean-section-head">
        <h2>Experience</h2>
        <a href="#resume" className="clean-section-link">
          Full resume →
        </a>
      </div>
      <div className="exp-timeline">
        {EXPERIENCE.map((item) => (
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
              {item.highlights.slice(0, 2).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="tags" style={{ marginTop: 12 }}>
              {item.stack.slice(0, 5).map((tech) => (
                <b key={tech}>{tech}</b>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div style={{ marginTop: 56 }}>
        <Collaborate isHomeSection={true} />
      </div>
    </>
  );
}

export default Home;
