import {
  EDUCATION,
  EXPERIENCE,
  ME,
  PROMPT_ENGINEERING_EXPERTISE,
  RESUME,
  SKILL_GROUPS,
} from "../data";
import Card from "./Card";

function Resume() {
  const pdfCard = RESUME[0];

  return (
    <>
      <div className="resume-hero-bar card">
        <div>
          <span className="exp-badge">4+ Years Full-Stack &amp; Prompt Engineering</span>
          <h2 style={{ margin: "10px 0 6px" }}>{ME.name}</h2>
          <p style={{ color: "var(--mute)", margin: 0 }}>
            {ME.title} · {ME.location} · {ME.email}
          </p>
        </div>
        <div className="resume-hero-actions">
          <a
            className="btn btn-dual"
            href={pdfCard.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            View Resume PDF
          </a>
          <a
            className="btn ghost btn-cyan"
            href={pdfCard.downloadHref}
            download="Resume_Saransh-Gupta.pdf"
          >
            Download PDF
          </a>
          <a
            className="btn ghost"
            href="https://github.com/SaranshGupta123?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
          >
            80+ GitHub Repos ↗
          </a>
        </div>
      </div>

      <h2>Work Experience (4+ Years)</h2>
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

      <h2>Prompt Engineering &amp; AI Systems Craft</h2>
      <div className="grid">
        {PROMPT_ENGINEERING_EXPERTISE.map((pillar) => (
          <Card key={pillar.t} {...pillar} />
        ))}
      </div>

      <h2>Technical Skills Matrix</h2>
      <div className="skill-groups-grid">
        {SKILL_GROUPS.map((group) => (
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
    </>
  );
}

export default Resume;
