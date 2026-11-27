import resumePdf from "./assets/Resume_Saransh-Gupta.pdf";

export const PAGES = ["home", "bots", "projects", "resume", "about", "collaborate", "contact"];

export const ME = {
  name: "Saransh Gupta",
  role: "Full-stack developer · Discord bots & React · Hinata x BattamizDill",
  bio: "Sweet face, lethal code. Building high-performance React web apps and Discord bot suites under midnight red & blue neon skies for Hinata and beyond.",

  socials: [
    ["github", "GitHub", "https://github.com/SaranshGupta123"],
    ["discord", "Discord", "https://discord.gg/rainfall"],
    ["youtube", "YouTube", "https://www.youtube.com/@HinaLure"],
    ["linkedin", "LinkedIn", "https://www.linkedin.com/in/saranshg123"],
    ["instagram", "Instagram", "https://www.instagram.com/saranshgupta425/"],
    ["email", "Email", "mailto:Saranshgupta14.sg@gmail.com"],
  ],
};

export const PROJECTS = [
  {
    t: "Rainfall Bot Suite",
    d: "Giveaways, invite tracker, Gemini AI memory, tag rewards, quiz panels, Minecraft status, anti-nuke and 24/7 music bots.",
    tags: ["Discord", "Node.js"],
    href: "#bots",
  },
  {
    t: "HinataCore",
    d: "Feature-rich Discord bot with moderation, automation, utility commands, and server management.",
    tags: ["Discord.js", "Node.js", "Bot"],
    href: "#bots",
  },
  {
    t: "FORGE — House of Strength",
    d: "Bold React gym website with classes, plans and trainer sections.",
    tags: ["React", "Website"],
  },
  {
    t: "TRAI SMS Classifier",
    d: "FastAPI SMS classification backend with React auth and docs UIs.",
    tags: ["FastAPI", "React"],
  },
  {
    t: "TDM Pipeline",
    d: "Test data management tool: dataset upload, pipeline runs and results in React + FastAPI.",
    tags: ["React", "FastAPI"],
  },
  {
    t: "Birthday Website",
    d: "A single-file React birthday gift with animations and heartfelt sections.",
    tags: ["React", "Creative"],
  },
  {
    t: "Server Tag Bot",
    d: "Grants roles and pings members who adopt a server tag, with persistent tracking.",
    tags: ["Discord", "Node.js"],
    href: "#bots",
  },
];

export const RESUME = [
  {
    t: "Resume (PDF)",
    d: "Download or view my latest resume.",
    tags: ["PDF"],
    href: resumePdf,
    downloadHref: resumePdf,
  },
  {
    t: "Experience",
    d: "Add your role, company and dates here.",
    tags: ["Work"],
  },
  {
    t: "Education",
    d: "Add your degree, college and year here.",
    tags: ["School"],
  },
  {
    t: "Certificates",
    d: "List courses and certifications here.",
    tags: ["Learning"],
  },
];

export const SKILLS = [
  "React",
  "JavaScript",
  "Node.js",
  "discord.js",
  "FastAPI",
  "Vite",
  "CSS & 3D",
  "Git",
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
