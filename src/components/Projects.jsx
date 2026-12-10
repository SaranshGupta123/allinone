import { useMemo, useState } from "react";
import { FiSearch, FiShield, FiStar, FiX } from "react-icons/fi";
import { PROJECTS } from "../data";
import Card from "./Card";

function Projects({ q = "" }) {
  const [tag, setTag] = useState("All");
  const [localQuery, setLocalQuery] = useState("");
  const [securityOnly, setSecurityOnly] = useState(false);

  const effectiveQuery = (localQuery || q || "").trim().toLowerCase();

  const tagCounts = useMemo(() => {
    const counts = new Map([["All", PROJECTS.length]]);
    for (const p of PROJECTS) {
      for (const t of p.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return counts;
  }, []);

  const tags = useMemo(() => Array.from(tagCounts.keys()), [tagCounts]);
  const securityCount = useMemo(
    () => PROJECTS.filter((p) => Boolean(p.securityNote)).length,
    [],
  );

  const list = useMemo(
    () =>
      PROJECTS.filter((project) => {
        const matchesTag = tag === "All" || (project.tags || []).includes(tag);
        const matchesSec = !securityOnly || Boolean(project.securityNote);
        const haystack = [
          project.t,
          project.d,
          project.badge || "",
          project.impact || "",
          project.securityNote || "",
          ...(project.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        const matchesQuery = !effectiveQuery || haystack.includes(effectiveQuery);
        return matchesTag && matchesSec && matchesQuery;
      }),
    [effectiveQuery, tag, securityOnly],
  );

  const resetFilters = () => {
    setTag("All");
    setLocalQuery("");
    setSecurityOnly(false);
  };

  return (
    <>
      <div className="projects-header-row">
        <div>
          <h2>
            Projects ({list.length}/{PROJECTS.length})
          </h2>
          <p style={{ color: "var(--mute)", marginTop: 6, fontSize: 14.5, maxWidth: 760 }}>
            Complete showcase of my codebase: 24-Module Discord Bot Suite, Rainfall Music Monorepo,
            NEON VICE 3D &amp; Shadow Protocol FPS, Playwright Audit Suite, Enterprise AI/LLM &amp;
            Compliance UIs, Multi-WAN NetMerger, Native C# Desktop Utilities, Chrome Extensions &amp;
            80+ GitHub repositories.
          </p>
        </div>
        <div className="projects-header-actions">
          <a className="btn ghost" href="#resume">
            View ATS Resume
          </a>
          <a
            className="btn ghost btn-cyan"
            href="https://github.com/SaranshGupta123?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
          >
            All 80+ GitHub Repos ↗
          </a>
        </div>
      </div>

      {/* Quick Filter Toolbar */}
      <div className="projects-toolbar card">
        <label className="projects-inline-search">
          <FiSearch aria-hidden="true" />
          <input
            type="search"
            placeholder="Filter by tech, domain, or security feature (e.g. RBAC, Gemini, Go, Three.js)..."
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            aria-label="Filter projects"
          />
          {localQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setLocalQuery("")}
              aria-label="Clear filter"
            >
              <FiX aria-hidden="true" />
            </button>
          )}
        </label>

        <div className="projects-toolbar-toggles">
          <button
            type="button"
            className={`chip${securityOnly ? " on" : ""}`}
            onClick={() => setSecurityOnly((prev) => !prev)}
            title="Show projects with highlighted security, RBAC, or compliance architecture"
          >
            <FiShield aria-hidden="true" style={{ marginRight: 5 }} />
            Security-Hardened ({securityCount})
          </button>
          <button
            type="button"
            className={`chip${tag === "Featured" ? " on" : ""}`}
            onClick={() => setTag((prev) => (prev === "Featured" ? "All" : "Featured"))}
          >
            <FiStar aria-hidden="true" style={{ marginRight: 5 }} />
            Featured ({tagCounts.get("Featured") || 0})
          </button>
        </div>
      </div>

      <div className="chips">
        {tags.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip${item === tag ? " on" : ""}`}
            onClick={() => setTag(item)}
          >
            {item} <span className="chip-count">{tagCounts.get(item)}</span>
          </button>
        ))}
      </div>

      {list.length ? (
        <div className="grid">
          {list.map((project) => (
            <Card key={project.t} {...project} />
          ))}
        </div>
      ) : (
        <div className="empty">
          No projects match your current filter{effectiveQuery ? ` ("${effectiveQuery}")` : ""}.
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn ghost btn-cyan" onClick={resetFilters}>
              Reset All Filters
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Projects;
