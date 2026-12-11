import { EXPERIENCE, ME, PROJECTS, RESUME } from "../data";
import Card from "./Card";
import Collaborate from "./Collaborate";

function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <div className="hero-baddie-badge">
            <span className="badge-flame">🔥</span>
            <span>4+ Years Experience · Full-Stack &amp; Prompt Engineer</span>
            <span className="badge-spark">⚡</span>
          </div>

          <h1>
            Hi, I'm {ME.name}
            <span className="hero-gradient-text">
              Full-Stack Engineer &amp; Prompt Architect.
            </span>
          </h1>

          <p>{ME.bio}</p>

          <div className="hero-baddie-tags">
            <span className="b-tag neon">🧠 Prompt Engineering &amp; LLMs</span>
            <span className="b-tag blue">⚛️ React · Next.js · Three.js</span>
            <span className="b-tag purple">🤖 Agentic AI &amp; RAG Pipelines</span>
            <span className="b-tag red">🛡️ 4+ Yrs · 80+ Repos · Discord Bots</span>
          </div>

          <div className="hero-cta-group">
            <a className="btn btn-dual" href="#game">
              🎯 Play 3D FPS Game
            </a>
            <a className="btn ghost btn-cyan" href="#projects">
              Explore Projects
            </a>
            <a className="btn ghost" href="#resume">
              4+ Yrs Experience &amp; Resume
            </a>
            <a className="btn ghost btn-cyan" href="#gamestats">
              🎯 GameStats, Coach &amp; Deals
            </a>
            <a className="btn ghost" href="#bots">
              Discord Bots &amp; Panel
            </a>
            <a className="btn ghost" href="#contact">
              Hire / Contact
            </a>
          </div>
        </div>

        <div className="scene" aria-hidden="true">
          <div className="cube">
            {[
              "Prompt Eng 🧠",
              "4+ Years ⚡",
              "Agentic AI 🤖",
              "React ⚛️",
              "Three.js 🧊",
              "Battamiz 🌸",
            ].map((face) => (
              <i key={face}>{face}</i>
            ))}
          </div>
        </div>
      </section>

      <div className="stats">
        {[
          ["4+ Yrs", "Experience", "🔥 2022 – Present"],
          ["80+", "GitHub Repos", "💻 Full-Stack, AI & Go"],
          ["30+", "Projects & Systems", "🧠 AI · 3D · QA · C#"],
          ["24-Mod", "Live Bot Suite", "🛡️ 34 Channel Routes"],
        ].map(([number, label, sub]) => (
          <div className="card stat-card" key={label}>
            <h3>{number}</h3>
            <p className="stat-title">{label}</p>
            <small className="stat-sub">{sub}</small>
          </div>
        ))}
      </div>

      <h2>Featured AI, 3D, Security &amp; Full-Stack Work</h2>
      <div className="grid">
        {PROJECTS.slice(0, 8).map((project) => (
          <Card key={project.t} {...project} />
        ))}
      </div>

      <h2>Experience Snapshot</h2>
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
              {item.stack.slice(0, 6).map((tech) => (
                <b key={tech}>{tech}</b>
              ))}
            </div>
          </article>
        ))}
      </div>

      <h2>Resume &amp; Highlights</h2>
      <div className="grid">
        {RESUME.slice(0, 4).map((item) => (
          <Card key={item.t} {...item} />
        ))}
      </div>

      <div style={{ marginTop: 52 }}>
        <Collaborate isHomeSection={true} />
      </div>
    </>
  );
}

export default Home;
