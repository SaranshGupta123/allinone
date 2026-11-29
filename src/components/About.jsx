import Card from "./Card";

function About() {
  const items = [
    [
      "Prompt Engineer & AI Pipeline Builder",
      "Designing reliable LLM system prompts, RAG pipelines, Agentic AI workflows, and compliance evaluation tools (EU-AI Act, DPDP, TRAI, Algo-Fusion) that turn raw models into trustworthy products.",
      ["Prompt Engineering", "LLMs", "RAG", "Agentic AI"],
    ],
    [
      "4+ Years Full-Stack & Enterprise UI Engineering",
      "Shipping fast, scalable React.js, Next.js, TypeScript, Tailwind & ShadCN applications across AI governance platforms, PM GatiShakti, synthetic test data tools, and defense dashboards.",
      ["React.js", "Next.js", "TypeScript", "4+ Years"],
    ],
    [
      "3D Interfaces & Defense RBAC Systems",
      "Built the 3D Gun Inventory Management interface at Small Arms Factory using React.js, Three.js & Node.js with Admin/User/Super Admin role-based access control, plus AI 3D Configurators & multiplayer games.",
      ["Three.js", "RBAC", "Small Arms Factory"],
    ],
    [
      "Discord Bot Architect & Cloud Security",
      "Engineered the Rainfall & HinataCore 24/7 Discord ecosystem (11-shield Anti-Nuke, Discord OAuth2 Web Panel, Multi-Platform 8D Music Bot, Gemini AI Memory, Visual Photo Search) deployed on Ubuntu VPS & Cloudflare Edge.",
      ["Discord.js", "Node.js", "Cloudflare", "80+ Repos"],
    ],
  ];

  return (
    <>
      <h2>About Saransh Gupta · Full-Stack &amp; Prompt Engineer</h2>
      <p style={{ color: "var(--mute)", marginBottom: 24, fontSize: 15.5, maxWidth: 780 }}>
        B.Tech CSE engineer with <strong>4+ years</strong> of hands-on experience
        building production React/Next.js frontends, enterprise AI &amp; LLM
        compliance platforms at <strong>Testaing</strong>, 3D defense inventory
        systems at <strong>Small Arms Factory</strong>, and <strong>80+</strong>{" "}
        repositories spanning Prompt Engineering, Go, Python, Three.js, and
        Discord automation — wrapped in signature Hinata × BattamizDill midnight
        craft.
      </p>
      <div className="tl">
        {items.map(([title, description, tags]) => (
          <Card key={title} t={title} d={description} tags={tags} />
        ))}
      </div>
    </>
  );
}

export default About;
