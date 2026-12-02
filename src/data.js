import resumePdf from "./assets/Resume_Saransh-Gupta.pdf";

export const PAGES = ["home", "hinata", "bots", "game", "projects", "resume", "about", "collaborate", "contact"];

export const ME = {
  name: "Saransh Gupta",
  title: "Full-Stack Developer & Prompt Engineer",
  experienceYears: "4+ Years",
  location: "Noida / Kota, India",
  phone: "+91-9145871563",
  email: "Saranshgupta14.sg@gmail.com",
  role: "Full-Stack Engineer · Prompt Engineer & AI Pipelines · 4+ Years Experience",
  bio: "4+ years engineering production React/Next.js applications, enterprise AI & LLM pipelines, Prompt Engineering & Agentic workflows, 3D Three.js interfaces, and high-concurrency Discord automation suites across 80+ repositories.",

  socials: [
    ["github", "GitHub", "https://github.com/SaranshGupta123"],
    ["discord", "Discord", "https://discord.gg/rainfall"],
    ["youtube", "YouTube", "https://www.youtube.com/@HinaLure"],
    ["linkedin", "LinkedIn", "https://www.linkedin.com/in/saranshg123"],
    ["instagram", "Instagram", "https://www.instagram.com/saranshgupta425/"],
    ["email", "Email", "mailto:Saranshgupta14.sg@gmail.com"],
  ],
};

export const EXPERIENCE = [
  {
    role: "Web Developer & Prompt Engineer",
    company: "Testaing",
    location: "Noida, India",
    period: "Nov 2024 – Present",
    badge: "Enterprise AI & Compliance",
    highlights: [
      "Engineered 12+ enterprise AI governance, evaluation & compliance web platforms including EU-AI Act, DPDP Assessment Engine, PM GatiShakti, TRAI LLM Bot, Agentic AI Frontend, Algo-Fusion LLM Pipeline, Regression Pipeline, Structure Pipeline, and AIensured Reports using React.js, Next.js, TypeScript, Tailwind CSS, and ShadCN.",
      "Designed production Prompt Engineering architectures, RAG context pipelines, and multi-agent LLM workflows for TRAI and chatbot products — boosting response accuracy, structured JSON reliability, and safety guardrails.",
      "Built full-stack AI pipeline frontends and Node.js backend data pipelines (Image Foolbox Adversarial Pipeline, Text Pipeline v2, Synthetic Test Data Generation) ensuring real-time execution tracking and clean API integration.",
    ],
    stack: ["React.js", "Next.js", "TypeScript", "Node.js", "Prompt Engineering", "LLMs", "RAG", "ShadCN", "Tailwind CSS"],
  },
  {
    role: "Frontend Developer (3D & RBAC Systems)",
    company: "Small Arms Factory",
    location: "Kanpur, India",
    period: "Aug 2024 – Oct 2024",
    badge: "Defense Manufacturing",
    highlights: [
      "Architected an interactive 3D Gun Inventory Management interface using React.js and Three.js to visualize and track weapon availability, variants, and live production status.",
      "Built high-clarity operational dashboards with multi-facet sorting, filtering, and status analytics to streamline factory inventory audits.",
      "Implemented 3-tier Role-Based Access Control (Admin, User, Super Admin) across React.js and Node.js to govern secure viewing, editing, and inventory updates.",
    ],
    stack: ["React.js", "Three.js", "Node.js", "RBAC", "REST APIs", "Dashboard UI"],
  },
  {
    role: "Full-Stack Developer, Bot Architect & Prompt Engineer",
    company: "Independent · Open Source & Freelance",
    location: "Remote · India",
    period: "Jun 2022 – Jul 2024",
    badge: "80+ GitHub Repositories",
    highlights: [
      "Built and shipped 80+ repositories spanning React, Next.js, Node.js, Go, Python, PHP, Three.js, and Phaser 3 — from ML network intrusion classifiers (FlowMeter in Go) and Go e-commerce engines to multiplayer battle-royale games.",
      "Architected the Rainfall & HinataCore Discord Bot ecosystem (11-shield Anti-Nuke, Discord OAuth2 Web Panel, multi-platform 8D Music Bot, Gemini AI Memory, visual photo search, giveaways, and invite tracking) running 24/7 on Ubuntu VPS & Cloudflare.",
      "Developed custom LLM prompt templates, AI-powered agentic UI workflows, automated job/form assistants, and full-stack web apps for clients and communities.",
    ],
    stack: ["JavaScript", "Node.js", "Discord.js", "Go", "Python", "Prompt Engineering", "Cloudflare", "Linux VPS"],
  },
];

export const EDUCATION = [
  {
    degree: "B.Tech — Computer Science & Engineering",
    school: "Jaypee University of Engineering and Technology",
    period: "2020 – May 2024",
    meta: "B.Tech CSE · Software Engineering, DBMS, AI & Web Systems",
  },
  {
    degree: "Senior Secondary (12th Grade)",
    school: "Arcadia Academy",
    period: "March 2020",
    meta: "Score: 75%",
  },
  {
    degree: "Secondary School (10th Grade)",
    school: "D.A.V Public School",
    period: "March 2018",
    meta: "Score: 72%",
  },
];

export const PROMPT_ENGINEERING_EXPERTISE = [
  {
    t: "System Prompt Architecture & Guardrails",
    d: "Designing deterministic system prompts, few-shot rubrics, chain-of-thought reasoning templates, and strict policy guardrails for enterprise compliance chatbots (TRAI, EU-AI Act, DPDP).",
    tags: ["Prompt Engineering", "Guardrails", "Few-Shot"],
  },
  {
    t: "RAG & Context Optimization Pipelines",
    d: "Integrating Retrieval-Augmented Generation (RAG) workflows, chunking strategies, citation grounding, and hallucination reduction across text, structured, and document pipelines.",
    tags: ["RAG", "LLMs", "AI Pipelines"],
  },
  {
    t: "Agentic AI & Tool-Calling Workflows",
    d: "Building interactive Agentic AI frontends and multi-step tool-using agents that orchestrate APIs, evaluate models, generate synthetic test data, and automate real-world user workflows.",
    tags: ["Agentic AI", "Tool Calling", "TypeScript"],
  },
  {
    t: "LLM Evaluation, Red-Teaming & Regression",
    d: "Shipping production evaluation suites (Algo-Fusion LLM Pipeline, Adversarial Foolbox Image Pipeline, Regression Pipeline, AIensured Reports) to benchmark model robustness and safety.",
    tags: ["AI Evaluation", "Red-Teaming", "QA"],
  },
];

export const PROJECTS = [
  {
    t: "SHADOW PROTOCOL — Realistic 3D Tactical FPS",
    d: "Playable browser-native Three.js first-person shooter featuring procedural bump-mapped PBR textures, dusk sky dome, gloved weapon mechanics (M4A1-S, M870, AWP, Glock-19), 4 articulated AI enemy classes, muzzle smoke, bullet craters, explosive barrels, and spatial WebAudio.",
    tags: ["3D & Games", "Three.js", "WebGL"],
    href: "#game",
    ctaLabel: "Play 3D FPS",
  },
  {
    t: "EU-AI Act Governance & Compliance Platform",
    d: "Enterprise AI regulatory compliance interface built at Testaing with risk classification workflows, audit checklists, and live reporting in React.js, Next.js, Tailwind & ShadCN.",
    tags: ["AI & LLMs", "Enterprise UI", "React / Next.js"],
  },
  {
    t: "DPDP Assessment Engine (DPDPUI)",
    d: "India Digital Personal Data Protection (DPDP) compliance assessment platform featuring dynamic questionnaires, gap scoring dashboards, and automated compliance tracking.",
    tags: ["Enterprise UI", "React / Next.js", "AI & LLMs"],
  },
  {
    t: "Agentic AI Platform & Multi-Agent UI",
    d: "Interactive Agentic AI web application engineered with TypeScript & React — dynamic multi-step agent execution graphs, prompt controls, tool-calling logs, and live API orchestration.",
    tags: ["AI & LLMs", "Prompt Engineering", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/AgenticAi",
  },
  {
    t: "Algo-Fusion — LLM Evaluation & Prompt Pipeline",
    d: "End-to-end LLM evaluation and prompt-testing pipeline UI for comparing prompt variants, benchmarking hallucination/bias metrics, and tuning model outputs at scale.",
    tags: ["Prompt Engineering", "AI & LLMs", "Enterprise UI"],
  },
  {
    t: "TRAI Compliance & LLM Chatbot Workflow",
    d: "Telecom Regulatory Authority of India (TRAI) intelligent compliance UI & SMS classifier integrated with tuned LLM prompts, FastAPI/Node.js pipelines, and real-time classification.",
    tags: ["Prompt Engineering", "AI & LLMs", "Backend & Go"],
  },
  {
    t: "Adversarial Image AI & Foolbox Pipeline Suite",
    d: "Full-stack computer vision testing platform (Frontend + Foolbox Toolbox + Backend API) running adversarial robustness attacks, model diagnostics, and visual diff analysis.",
    tags: ["AI & LLMs", "Enterprise UI", "Backend & Go"],
  },
  {
    t: "Text Pipeline v2, Structure & Regression Pipelines",
    d: "Suite of enterprise ML/NLP pipeline dashboards (Text Pipeline v2, Tabular Structure Pipeline, Regression Pipeline, Test Data Generation & AIensured Reports) with live dataset runs.",
    tags: ["AI & LLMs", "Enterprise UI", "React / Next.js"],
  },
  {
    t: "PM GatiShakti Portal UI",
    d: "Responsive infrastructure planning and analytics frontend crafted in React.js & JavaScript for clear multi-layer operational visibility and fast workflow navigation.",
    tags: ["Enterprise UI", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/Gatishakti",
  },
  {
    t: "3D Gun Inventory Management & RBAC (Small Arms Factory)",
    d: "Interactive 3D weapon inventory system built with React.js, Three.js & Node.js featuring live production status tracking, advanced filtering, and Admin/User/Super Admin RBAC.",
    tags: ["3D & Gaming", "Enterprise UI", "React / Next.js"],
  },
  {
    t: "Rainfall & HinataCore Discord Bot Suite",
    d: "Production multi-bot ecosystem: 11-shield Anti-Nuke + OAuth2 Web Control Panel, Multi-Platform 8D Music Bot (YT/Spotify/Apple/SoundCloud), Gemini AI Memory, Visual Photo Search & Giveaways.",
    tags: ["Discord Bots", "AI & LLMs", "Backend & Go"],
    href: "#bots",
  },
  {
    t: "FlowMeter — ML Network Intrusion Classifier",
    d: "Machine-learning network flow analyzer written in Go that inspects live packet flows and classifies traffic as benign or malicious in real time.",
    tags: ["Backend & Go", "AI & LLMs"],
    href: "https://github.com/SaranshGupta123/FlowMeter",
  },
  {
    t: "AI 3D Configurator",
    d: "TypeScript interactive 3D model configurator combining AI-driven customization controls with real-time browser rendering.",
    tags: ["3D & Gaming", "AI & LLMs", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/ai-3d-config",
  },
  {
    t: "GolangMart — High-Speed Go E-Commerce Engine",
    d: "Scalable e-commerce backend and storefront built with Go for fast concurrent checkout, authentication, and catalog management.",
    tags: ["Backend & Go", "Enterprise UI"],
    href: "https://github.com/SaranshGupta123/Golang-Ecommerce-Website",
  },
  {
    t: "Battle Arena — Multiplayer Battle Royale",
    d: "Real-time survival battle royale web game built with Phaser 3 and Colyseus multiplayer server featuring live rooms, combat mechanics, and map shrinking.",
    tags: ["3D & Gaming"],
    href: "https://github.com/SaranshGupta123/Battle-arena",
  },
  {
    t: "UltimateDrawPro & TraceIt Studio",
    d: "Browser-based professional canvas illustration & image-overlay tracing apps with brush dynamics, opacity/scale transform controls, undo/redo, and gallery export.",
    tags: ["React / Next.js", "3D & Gaming"],
    href: "https://github.com/SaranshGupta123/UltimateDrawPro",
  },
  {
    t: "Browser Video Editor",
    d: "JavaScript web-based video editing studio built for timeline adjustments, quick visual edits, and creator workflows right in the browser.",
    tags: ["React / Next.js", "3D & Gaming"],
    href: "https://github.com/SaranshGupta123/Video-editor",
  },
  {
    t: "Cutemusicbot & Lucy Radio 24/7",
    d: "Advanced Lavalink-powered Discord music bot with Discord.js v2 display components plus 24/7 340+ track lofi radio streaming.",
    tags: ["Discord Bots"],
    href: "https://github.com/SaranshGupta123/Cutemusicbot",
  },
  {
    t: "Notes.io & Full-Stack E-Commerce Suite",
    d: "Cloud notes platform live on Vercel alongside full-stack clothing e-commerce, Zomato & Spotify UI clones, and SQL Music Store business analytics.",
    tags: ["React / Next.js", "Backend & Go"],
    href: "https://github.com/SaranshGupta123/notes.io",
  },
];

export const RESUME = [
  {
    t: "Resume (PDF)",
    d: "View or download Saransh Gupta's latest resume — Full-Stack Developer & Prompt Engineer (4+ Years Experience).",
    tags: ["PDF", "Download"],
    href: resumePdf,
    downloadHref: resumePdf,
  },
  {
    t: "Experience · 4+ Years (2022–Present)",
    d: "Web Developer & Prompt Engineer at Testaing (12+ AI/LLM platforms) · Frontend 3D Developer at Small Arms Factory · 80+ Full-Stack & Bot repos.",
    tags: ["Testaing", "Small Arms Factory", "4+ Yrs"],
    href: "#resume",
  },
  {
    t: "Prompt Engineering & AI Pipelines",
    d: "Specialized in LLM System Prompts, RAG, Agentic AI workflows, EU-AI Act / DPDP compliance UIs, and adversarial AI evaluation pipelines.",
    tags: ["Prompt Engineering", "LLMs", "RAG"],
    href: "#resume",
  },
  {
    t: "B.Tech CSE · JUET (2024)",
    d: "Bachelor of Technology in Computer Science & Engineering — Jaypee University of Engineering and Technology.",
    tags: ["Education", "CSE"],
    href: "#resume",
  },
];

export const SKILL_GROUPS = [
  {
    title: "AI & Prompt Engineering",
    items: [
      "Prompt Engineering",
      "LLMs (Gemini / GPT / Claude)",
      "RAG Pipelines",
      "Agentic AI Workflows",
      "AI Evaluation & Red-Teaming",
      "AI Tools & Automation",
      "Synthetic Test Data",
    ],
  },
  {
    title: "Frontend & 3D Engineering",
    items: [
      "React.js",
      "Next.js",
      "TypeScript",
      "JavaScript (ES6+)",
      "Tailwind CSS",
      "ShadCN UI",
      "Three.js & 3D Web",
      "Vite",
      "HTML5 & CSS3",
    ],
  },
  {
    title: "Backend, APIs & Databases",
    items: [
      "Node.js",
      "Express.js",
      "Python",
      "FastAPI",
      "Go (Golang)",
      "PHP",
      "REST APIs",
      "SQL & DBMS",
      "SQLite / PostgreSQL",
    ],
  },
  {
    title: "Cloud, Security & Bot Systems",
    items: [
      "Discord.js",
      "Cloudflare Pages / Workers / Tunnel",
      "Linux & Ubuntu VPS",
      "PM2 & Nginx",
      "QA & Regression Testing",
      "Git & GitLab / GitHub",
      "RBAC & OAuth 2.0",
    ],
  },
];

export const SKILLS = [
  "Prompt Engineering",
  "LLMs & RAG",
  "Agentic AI",
  "React.js",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Three.js",
  "Python",
  "Tailwind CSS",
  "ShadCN UI",
  "Discord.js",
  "Go (Golang)",
  "REST APIs",
  "Cloudflare",
  "Linux VPS",
  "DBMS & SQL",
  "QA Testing",
];

export const SONGS = [
  {
    n: "Akhiyaan Gulaab",
    src: "/audio/track-1.mp3",
  },
  {
    n: "Phool by AUR",
    src: "/audio/track-2.mp3",
  },
  {
    n: "Saudebaazi",
    src: "/audio/track-3.mp3",
  },
];

export const VIDEO_SRC = "/video/background.mp4";
export const DEFAULT_VOL = 0.35;
