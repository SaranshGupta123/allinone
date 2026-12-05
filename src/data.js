import resumePdf from "./assets/Resume_Saransh-Gupta.pdf";

export const PAGES = ["home", "hinata", "bots", "game", "projects", "resume", "about", "collaborate", "contact"];

export const ME = {
  name: "Saransh Gupta",
  title: "Full-Stack Engineer, Prompt Architect & Security-Focused Builder",
  experienceYears: "4+ Years",
  location: "Noida / Kota, India (Open to Remote & Hybrid)",
  // Phone omitted from public JS bundle for anti-scraper privacy; available via verified inquiry
  phoneDisplay: "Available on verified request",
  email: "Saranshgupta14.sg@gmail.com",
  availability: "Open to Full-Stack, AI/LLM & Security Engineering Roles",
  role: "Full-Stack Engineer · Prompt Engineer & AI Pipelines · 4+ Years Experience",
  bio: "4+ years engineering production React/Next.js applications, enterprise AI & LLM compliance pipelines, Prompt Engineering & Agentic workflows, 3D Three.js RBAC interfaces, multi-WAN network software, and hardened 24/7 Discord automation suites across 80+ repositories.",

  socials: [
    ["github", "GitHub", "https://github.com/SaranshGupta123"],
    ["discord", "Discord", "https://discord.gg/rainfall"],
    ["youtube", "YouTube", "https://www.youtube.com/@HinaLure"],
    ["linkedin", "LinkedIn", "https://www.linkedin.com/in/saranshg123"],
    ["instagram", "Instagram", "https://www.instagram.com/saranshgupta425/"],
    ["email", "Email", "mailto:Saranshgupta14.sg@gmail.com"],
  ],
};

export const RESUME_METRICS = [
  { value: "4+ Yrs", label: "Engineering Experience", sub: "2022 – Present" },
  { value: "14+", label: "Enterprise AI Platforms", sub: "EU-AI Act · DPDP · TRAI" },
  { value: "80+", label: "GitHub Repositories", sub: "React · Node · Go · C# · Python" },
  { value: "11-Shield", label: "Security & RBAC Systems", sub: "Anti-Nuke · OAuth2 · Defense RBAC" },
];

export const RESUME_SUMMARY =
  "Results-driven Full-Stack & Prompt Engineer with 4+ years of hands-on experience shipping enterprise AI governance & LLM evaluation platforms (Testaing), 3D defense inventory RBAC systems (Small Arms Factory), low-level Windows networking software, and hardened cloud/Discord automation architectures. Proven focus on secure-by-default design (RBAC, OAuth 2.0 CSRF protection, CSP/HSTS hardening, adversarial AI robustness, and structured QA testing).";

export const EXPERIENCE = [
  {
    role: "Web Developer & Prompt Engineer",
    company: "Testaing",
    location: "Noida, India",
    period: "Nov 2024 – Present",
    badge: "Enterprise AI & Compliance",
    tracks: ["ai", "fullstack", "security"],
    highlights: [
      "Engineered 12+ enterprise AI governance, evaluation & regulatory compliance platforms including EU-AI Act, DPDP Assessment Engine, PM GatiShakti, TRAI LLM Bot, Agentic AI Frontend, Algo-Fusion LLM Pipeline, Regression Pipeline, Structure Pipeline, and AIensured Reports using React.js, Next.js, TypeScript, Tailwind CSS, and ShadCN.",
      "Designed production Prompt Engineering architectures, RAG context pipelines, and multi-agent LLM workflows for TRAI and enterprise chatbots — boosting response accuracy, structured JSON reliability, and deterministic policy guardrails.",
      "Built full-stack AI evaluation & adversarial robustness pipelines (Image Foolbox Adversarial Pipeline, Text Pipeline v2, Synthetic Test Data Generation) with real-time execution tracking, red-teaming diagnostics, and clean REST/FastAPI integration.",
    ],
    stack: ["React.js", "Next.js", "TypeScript", "Node.js", "Prompt Engineering", "LLMs", "RAG", "ShadCN", "Tailwind CSS"],
  },
  {
    role: "Frontend Developer (3D & RBAC Systems)",
    company: "Small Arms Factory",
    location: "Kanpur, India",
    period: "Aug 2024 – Oct 2024",
    badge: "Defense Manufacturing",
    tracks: ["fullstack", "security"],
    highlights: [
      "Architected an interactive 3D Gun Inventory Management interface using React.js and Three.js to visualize and track weapon availability, component variants, and live production status.",
      "Built high-clarity operational audit dashboards with multi-facet sorting, filtering, and inventory status analytics to accelerate factory audits.",
      "Implemented strict 3-tier Role-Based Access Control (Super Admin, Admin, User) across React.js and Node.js to govern secure viewing, editing, and auditable inventory updates.",
    ],
    stack: ["React.js", "Three.js", "Node.js", "RBAC", "REST APIs", "Dashboard UI"],
  },
  {
    role: "Full-Stack Developer, Systems & Bot Architect",
    company: "Independent · Open Source & Freelance",
    location: "Remote · India",
    period: "Jun 2022 – Jul 2024",
    badge: "80+ GitHub Repositories",
    tracks: ["ai", "fullstack", "security"],
    highlights: [
      "Built and shipped 80+ repositories across React, Next.js, Node.js, Go, C#/.NET, Python, Three.js, and Phaser 3 — including ML network intrusion classification (FlowMeter in Go), Universal Multi-WAN NetMerger (187+ Mbps link aggregation), and Gemini Video Flow Studio.",
      "Architected the 24/7 Rainfall & HinataCore Discord Bot Suite featuring an 11-shield Anti-Nuke engine, unified 4-Tier RBAC/Whitelist permission system, SQLite Role-Lock DND Study Bot, 24/7 Multi-Song Radio, and an OAuth 2.0 Web Control Panel deployed on Ubuntu VPS & Cloudflare.",
      "Delivered end-to-end QA test suites, automated browser verification scripts, security header hardening (CSP/HSTS/Turnstile), and custom AI agentic workflows.",
    ],
    stack: ["JavaScript", "Node.js", "Discord.js", "Go", "C# / .NET", "Python", "SQLite", "Cloudflare", "Linux VPS"],
  },
];

export const SECURITY_AND_QA_PILLARS = [
  {
    t: "Web App & API Security Hardening",
    badge: "OWASP & Edge",
    impact: "Fail-Closed Auth",
    d: "Implementing fail-closed OAuth 2.0 CSRF nonces with TTL & constant-time checks, strict Content-Security-Policy (CSP), HSTS preload, Turnstile bot verification, PII-scrubbed API responses, and payload validation across Cloudflare Pages, Netlify & Nginx.",
    tags: ["OAuth 2.0", "CSP / HSTS", "Turnstile", "OWASP"],
    tracks: ["security", "fullstack"],
  },
  {
    t: "Multi-Tier RBAC & Anti-Abuse Architecture",
    badge: "Access Control",
    impact: "3-Tier & 4-Tier",
    d: "Designed 3-tier defense inventory RBAC at Small Arms Factory and a unified 4-tier atomic permission engine (Member / Mod / Admin / Whitelist) + 11-shield Anti-Nuke defense system protecting live communities 24/7.",
    tags: ["RBAC", "Anti-Nuke", "Audit Logs", "Zero Trust"],
    tracks: ["security"],
  },
  {
    t: "Adversarial AI Evaluation & Compliance",
    badge: "AI Safety",
    impact: "EU-AI Act · DPDP",
    d: "Built enterprise red-teaming, Foolbox image adversarial testing, LLM hallucination/bias benchmarks (Algo-Fusion), and regulatory compliance tooling for EU-AI Act, India DPDP, and TRAI.",
    tags: ["AI Safety", "Red-Teaming", "EU-AI Act", "DPDP"],
    tracks: ["ai", "security"],
  },
  {
    t: "End-to-End QA & Automated Verification",
    badge: "Quality Assurance",
    impact: "Playwright & E2E",
    d: "Structured QA test planning, regression test suites, cross-browser Playwright/Chrome DevTools verification, and executive defect reporting (SauceDemo QA Suite & AI regression pipelines).",
    tags: ["QA Engineering", "Playwright", "Regression", "Test Plans"],
    tracks: ["security", "fullstack"],
  },
];

export const EDUCATION = [
  {
    degree: "B.Tech — Computer Science & Engineering",
    school: "Jaypee University of Engineering and Technology (JUET)",
    period: "2020 – May 2024",
    meta: "B.Tech CSE · Software Engineering, Computer Networks, DBMS, AI & Web Systems",
  },
  {
    degree: "Senior Secondary (12th Grade)",
    school: "Arcadia Academy",
    period: "March 2020",
    meta: "Science & Mathematics · Score: 75%",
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
    badge: "Prompt Eng",
    d: "Designing deterministic system prompts, few-shot rubrics, chain-of-thought reasoning templates, and strict policy guardrails for enterprise compliance chatbots (TRAI, EU-AI Act, DPDP).",
    tags: ["Prompt Engineering", "Guardrails", "Few-Shot"],
    tracks: ["ai"],
  },
  {
    t: "RAG & Context Optimization Pipelines",
    badge: "RAG Systems",
    d: "Integrating Retrieval-Augmented Generation (RAG) workflows, chunking strategies, citation grounding, and hallucination reduction across text, structured, and document pipelines.",
    tags: ["RAG", "LLMs", "AI Pipelines"],
    tracks: ["ai"],
  },
  {
    t: "Agentic AI & Tool-Calling Workflows",
    badge: "Multi-Agent",
    d: "Building interactive Agentic AI frontends and multi-step tool-using agents that orchestrate APIs, evaluate models, generate synthetic test data, and automate real-world user workflows.",
    tags: ["Agentic AI", "Tool Calling", "TypeScript"],
    tracks: ["ai", "fullstack"],
  },
  {
    t: "LLM Evaluation, Red-Teaming & Regression",
    badge: "Evaluation",
    d: "Shipping production evaluation suites (Algo-Fusion LLM Pipeline, Adversarial Foolbox Image Pipeline, Regression Pipeline, AIensured Reports) to benchmark model robustness and safety.",
    tags: ["AI Evaluation", "Red-Teaming", "QA & Testing"],
    tracks: ["ai", "security"],
  },
];

export const PROJECTS = [
  {
    t: "Rainfall & HinataCore — Hardened Multi-Bot & Study Suite",
    badge: "Flagship Production",
    impact: "24/7 · 11 Shields",
    securityNote: "Unified 4-Tier RBAC (%perms), Fail-Closed OAuth2 Panel & Crash-Safe SQLite Role-Lock",
    d: "Production Discord ecosystem running 24/7: 11-shield Anti-Nuke + OAuth2 Web Panel, Study & Focus Bot (Pomodoro, Leaderboards, Role-Lock DND Mode with SQLite backup & DM unlock), 24/7 Multi-Song Radio, Auto-Role, Embed Router & Everything Logger.",
    tags: ["Discord Bots", "Security & Systems", "AI & LLMs", "Featured"],
    href: "#bots",
    ctaLabel: "Open Bot Suite & Panel",
    tracks: ["security", "fullstack", "ai"],
  },
  {
    t: "Universal Multi-WAN NetMerger & Chrome Download Bridge",
    badge: "Systems & Networking",
    impact: "187+ Mbps Live",
    securityNote: "Localhost-only loopback binding (127.0.0.1) & per-interface socket isolation",
    d: "System-wide Windows multi-link bonding engine written in C#/.NET using Win32 IP_UNICAST_IF socket binding + SOCKS5/HTTP proxy and a Manifest V3 Chrome Extension that splits downloads across Wi-Fi & Ethernet links simultaneously.",
    tags: ["Security & Systems", "Backend & Go", "Featured"],
    tracks: ["security", "fullstack"],
  },
  {
    t: "Gemini Video Flow Studio (Interactions API)",
    badge: "Generative AI",
    impact: "Multimodal Studio",
    securityNote: "Server-side API proxy architecture & sanitized prompt pipeline",
    d: "End-to-end generative video creation studio built on Google's modern Gemini Interactions API (gemini-4 / gemini-omni-1.2-flash) supporting multi-scene storyboards, prompt refinement, and media pipeline orchestration.",
    tags: ["AI & LLMs", "Prompt Engineering", "React / Next.js", "Featured"],
    tracks: ["ai", "fullstack"],
  },
  {
    t: "EU-AI Act Governance & Compliance Platform",
    badge: "Enterprise AI",
    impact: "Regulatory UI",
    securityNote: "Risk-tier audit workflow & deterministic compliance validation",
    d: "Enterprise AI regulatory compliance interface built at Testaing with risk classification workflows, audit checklists, and live reporting in React.js, Next.js, Tailwind & ShadCN.",
    tags: ["AI & LLMs", "Enterprise UI", "React / Next.js", "Featured"],
    tracks: ["ai", "fullstack", "security"],
  },
  {
    t: "DPDP Assessment Engine (DPDPUI)",
    badge: "Data Privacy",
    impact: "India DPDP Act",
    securityNote: "Privacy compliance gap scoring & consent governance",
    d: "India Digital Personal Data Protection (DPDP) compliance assessment platform featuring dynamic questionnaires, gap scoring dashboards, and automated compliance tracking.",
    tags: ["Enterprise UI", "React / Next.js", "Security & Systems", "Featured"],
    tracks: ["security", "fullstack"],
  },
  {
    t: "SHADOW PROTOCOL — Realistic 3D Tactical FPS",
    badge: "3D WebGL Engine",
    impact: "60 FPS Browser 3D",
    securityNote: "Sandboxed SAMEORIGIN iframe + HMAC/OTP cloud save backend",
    d: "Playable browser-native Three.js first-person shooter featuring procedural bump-mapped PBR textures, dusk sky dome, gloved weapon mechanics (M4A1-S, M870, AWP, Glock-19), 4 articulated AI enemy classes, muzzle smoke, bullet craters, explosive barrels, and spatial WebAudio.",
    tags: ["3D & Games", "Three.js", "Featured"],
    href: "#game",
    ctaLabel: "Play 3D FPS",
    tracks: ["fullstack"],
  },
  {
    t: "Agentic AI Platform & Multi-Agent UI",
    badge: "Agentic AI",
    impact: "Tool Orchestration",
    securityNote: "Scoped tool-calling logs & guardrailed agent execution",
    d: "Interactive Agentic AI web application engineered with TypeScript & React — dynamic multi-step agent execution graphs, prompt controls, tool-calling logs, and live API orchestration.",
    tags: ["AI & LLMs", "Prompt Engineering", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/AgenticAi",
    tracks: ["ai", "fullstack"],
  },
  {
    t: "Algo-Fusion — LLM Evaluation & Prompt Pipeline",
    badge: "LLM Benchmarks",
    impact: "Prompt A/B Suite",
    securityNote: "Hallucination, bias & safety guardrail regression scoring",
    d: "End-to-end LLM evaluation and prompt-testing pipeline UI for comparing prompt variants, benchmarking hallucination/bias metrics, and tuning model outputs at scale.",
    tags: ["Prompt Engineering", "AI & LLMs", "Enterprise UI", "QA & Testing"],
    tracks: ["ai", "security"],
  },
  {
    t: "3D Gun Inventory Management & RBAC (Small Arms Factory)",
    badge: "Defense RBAC",
    impact: "3-Tier Access",
    securityNote: "Strict Super Admin / Admin / User RBAC & audit visibility",
    d: "Interactive 3D weapon inventory system built with React.js, Three.js & Node.js featuring live production status tracking, advanced filtering, and Admin/User/Super Admin RBAC.",
    tags: ["3D & Games", "Enterprise UI", "Security & Systems", "React / Next.js"],
    tracks: ["security", "fullstack"],
  },
  {
    t: "FlowMeter — ML Network Intrusion Classifier",
    badge: "Cybersecurity ML",
    impact: "Real-Time IDS",
    securityNote: "Live packet-flow anomaly & malicious traffic detection in Go",
    d: "Machine-learning network flow analyzer written in Go that inspects live packet flows and classifies traffic as benign or malicious in real time.",
    tags: ["Security & Systems", "Backend & Go", "AI & LLMs"],
    href: "https://github.com/SaranshGupta123/FlowMeter",
    tracks: ["security", "ai"],
  },
  {
    t: "Adversarial Image AI & Foolbox Pipeline Suite",
    badge: "AI Red-Teaming",
    impact: "Vision Robustness",
    securityNote: "Adversarial perturbation testing & model vulnerability diagnostics",
    d: "Full-stack computer vision testing platform (Frontend + Foolbox Toolbox + Backend API) running adversarial robustness attacks, model diagnostics, and visual diff analysis.",
    tags: ["AI & LLMs", "Security & Systems", "QA & Testing", "Enterprise UI"],
    tracks: ["ai", "security"],
  },
  {
    t: "TRAI Compliance & LLM Chatbot Workflow",
    badge: "Telecom Compliance",
    impact: "SMS Classifier",
    d: "Telecom Regulatory Authority of India (TRAI) intelligent compliance UI & SMS classifier integrated with tuned LLM prompts, FastAPI/Node.js pipelines, and real-time classification.",
    tags: ["Prompt Engineering", "AI & LLMs", "Backend & Go"],
    tracks: ["ai", "fullstack"],
  },
  {
    t: "SauceDemo End-to-End QA Automation & Defect Suite",
    badge: "QA Engineering",
    impact: "Full E2E Matrix",
    securityNote: "Auth boundary, negative checkout & role-behavior defect validation",
    d: "Comprehensive multi-day QA test plan, browser-verified E2E test execution workbook, and executive defect report covering authentication edge cases, cart integrity, checkout validation, and regression checks.",
    tags: ["QA & Testing", "Security & Systems"],
    tracks: ["security"],
  },
  {
    t: "Text Pipeline v2, Structure & Regression Pipelines",
    badge: "MLOps & QA",
    impact: "5+ Enterprise UIs",
    d: "Suite of enterprise ML/NLP pipeline dashboards (Text Pipeline v2, Tabular Structure Pipeline, Regression Pipeline, Test Data Generation & AIensured Reports) with live dataset runs.",
    tags: ["AI & LLMs", "Enterprise UI", "QA & Testing", "React / Next.js"],
    tracks: ["ai", "fullstack"],
  },
  {
    t: "PM GatiShakti Portal UI",
    badge: "GovTech UI",
    impact: "Multi-Layer GIS",
    d: "Responsive infrastructure planning and analytics frontend crafted in React.js & JavaScript for clear multi-layer operational visibility and fast workflow navigation.",
    tags: ["Enterprise UI", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/Gatishakti",
    tracks: ["fullstack"],
  },
  {
    t: "AI 3D Configurator",
    badge: "3D + AI",
    d: "TypeScript interactive 3D model configurator combining AI-driven customization controls with real-time browser rendering.",
    tags: ["3D & Games", "AI & LLMs", "React / Next.js"],
    href: "https://github.com/SaranshGupta123/ai-3d-config",
    tracks: ["fullstack", "ai"],
  },
  {
    t: "GolangMart — High-Speed Go E-Commerce Engine",
    badge: "Backend Go",
    d: "Scalable e-commerce backend and storefront built with Go for fast concurrent checkout, authentication, and catalog management.",
    tags: ["Backend & Go", "Enterprise UI"],
    href: "https://github.com/SaranshGupta123/Golang-Ecommerce-Website",
    tracks: ["fullstack"],
  },
  {
    t: "Battle Arena — Multiplayer Battle Royale",
    badge: "Multiplayer",
    d: "Real-time survival battle royale web game built with Phaser 3 and Colyseus multiplayer server featuring live rooms, combat mechanics, and map shrinking.",
    tags: ["3D & Games"],
    href: "https://github.com/SaranshGupta123/Battle-arena",
    tracks: ["fullstack"],
  },
  {
    t: "UltimateDrawPro & TraceIt Studio",
    badge: "Canvas Studio",
    d: "Browser-based professional canvas illustration & image-overlay tracing apps with brush dynamics, opacity/scale transform controls, undo/redo, and gallery export.",
    tags: ["React / Next.js", "3D & Games"],
    href: "https://github.com/SaranshGupta123/UltimateDrawPro",
    tracks: ["fullstack"],
  },
  {
    t: "Cutemusicbot & Lucy Radio 24/7",
    badge: "Discord Audio",
    d: "Advanced Lavalink-powered Discord music bot with Discord.js v2 display components plus 24/7 340+ track lofi radio streaming.",
    tags: ["Discord Bots"],
    href: "https://github.com/SaranshGupta123/Cutemusicbot",
    tracks: ["fullstack"],
  },
  {
    t: "Notes.io & Full-Stack E-Commerce Suite",
    badge: "Full-Stack",
    d: "Cloud notes platform live on Vercel alongside full-stack clothing e-commerce, Zomato & Spotify UI clones, and SQL Music Store business analytics.",
    tags: ["React / Next.js", "Backend & Go"],
    href: "https://github.com/SaranshGupta123/notes.io",
    tracks: ["fullstack"],
  },
];

export const RESUME = [
  {
    t: "Resume (PDF)",
    d: "View, download, or print Saransh Gupta's ATS-ready resume — Full-Stack Developer, Prompt Engineer & Security-Focused Builder (4+ Years).",
    tags: ["PDF", "ATS-Ready", "Download"],
    href: resumePdf,
    downloadHref: resumePdf,
  },
  {
    t: "Experience · 4+ Years (2022–Present)",
    d: "Web Developer & Prompt Engineer at Testaing (12+ AI/LLM platforms) · Frontend 3D RBAC Developer at Small Arms Factory · 80+ Full-Stack, Security & Bot repos.",
    tags: ["Testaing", "Small Arms Factory", "4+ Yrs"],
    href: "#resume",
  },
  {
    t: "Security, RBAC & AI Compliance",
    d: "Hardened OAuth2/CSP web architectures, 3-Tier & 4-Tier RBAC, EU-AI Act / DPDP compliance UIs, adversarial AI red-teaming & Playwright QA.",
    tags: ["Security", "RBAC", "OWASP"],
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
    tracks: ["ai"],
    items: [
      "Prompt Engineering",
      "LLMs (Gemini / GPT / Claude)",
      "RAG Pipelines",
      "Agentic AI Workflows",
      "AI Evaluation & Red-Teaming",
      "Adversarial AI (Foolbox)",
      "Synthetic Test Data",
    ],
  },
  {
    title: "Frontend & 3D Engineering",
    tracks: ["fullstack"],
    items: [
      "React.js",
      "Next.js",
      "TypeScript",
      "JavaScript (ES6+)",
      "Tailwind CSS",
      "ShadCN UI",
      "Three.js & WebGL",
      "Vite",
      "HTML5 & CSS3",
    ],
  },
  {
    title: "Backend, Networking & Databases",
    tracks: ["fullstack", "security"],
    items: [
      "Node.js & Express",
      "Python & FastAPI",
      "Go (Golang)",
      "C# / .NET Networking",
      "REST APIs & WebSockets",
      "SQLite (WAL) & PostgreSQL",
      "SQL & DBMS",
      "Chrome Extensions (MV3)",
    ],
  },
  {
    title: "Security, Cloud, QA & Bot Systems",
    tracks: ["security", "fullstack"],
    items: [
      "OAuth 2.0 & CSRF Defense",
      "RBAC & Zero-Trust Design",
      "CSP / HSTS / OWASP Hardening",
      "Cloudflare Pages / Workers / Turnstile",
      "QA Automation & Regression Testing",
      "Discord.js & Anti-Nuke Architecture",
      "Linux / Ubuntu VPS, PM2 & Nginx",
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
  "Go (Golang)",
  "C# / .NET",
  "RBAC & OAuth 2.0",
  "CSP & OWASP Security",
  "Tailwind CSS",
  "ShadCN UI",
  "Discord.js",
  "Cloudflare",
  "QA & Regression Testing",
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
