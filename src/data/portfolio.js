/**
 * Single source of truth for all portfolio content.
 * Update this file (not the components) whenever your resume changes.
 */

export const SITE_URL = "https://pratikpatil.netlify.app"; // TODO: replace with your real deployed domain

export const profile = {
  name: "Pratik Patil",
  firstName: "Pratik",
  role: "Frontend Developer",
  roles: [
    "Frontend Developer",
    "Next.js + Headless CMS Builder",
    "GSAP & Motion Enthusiast",
    "MERN Stack Developer",
  ],
  location: "Surat, Gujarat, India",
  email: "pratikpatil886652@gmail.com",
  resume: "/resume.pdf",
  photo: null, // optional: path to a portrait, e.g. "/me.jpg" (shown as a polaroid in the hero)
  availability: {
    open: true,
    label: "Open to new opportunities",
  },
  headline:
    "I build fast, animated and content-driven websites for international clients using Next.js, React and headless CMS.",
  summary: [
    "I'm a Software Engineer at Ciphernutz IT Services, shipping production websites for clients in the USA and Norway. My day-to-day is Next.js, React, Tailwind CSS and headless CMS platforms like Butter CMS and Sanity, turning designs into pages that content teams can actually manage.",
    "I care about the details that make an interface feel alive: scroll-driven storytelling with GSAP, micro-interactions with Framer Motion, and responsive layouts that hold up on every screen.",
    "Before frontend became my full-time focus, I built REST APIs with Node.js, Express and MongoDB, so I'm comfortable on both sides of the stack and with the conversations that happen between them.",
  ],
  socials: {
    github: "https://github.com/PatilPratik16",
    linkedin: "https://www.linkedin.com/in/pratik-patil-187413223/",
  },
};

export const stats = [
  { value: 2, suffix: "", label: "International client platforms" },
  { value: 2, suffix: "", label: "Countries served (USA, Norway)" },
  { value: 3, suffix: "", label: "Industry roles since 2024" },
  { value: 12, suffix: "+", label: "Months at Ciphernutz" },
];

/**
 * Newest first. The Experience section draws these as numbered stops on a road map, oldest on the left.
 * `art` picks the little drawing at the stop: a key of ART in src/components/experience/StopArt.jsx.
 */
export const experience = [
  {
    company: "Ciphernutz IT Services",
    role: "Software Engineer",
    period: "Dec 2025 – Present",
    location: "Surat, Gujarat",
    current: true,
    points: [
      "Developing frontend for international client projects using Next.js, React, Butter CMS and Sanity CMS.",
      "Rebuilt the UI for InShape (inshape.com), a USA-based gym platform, and implemented Butter CMS to make site content manageable and consistent.",
      "Built the frontend for Improve Job Portal, a Norway-based platform, including its performance site improveperformance.ai, implementing Sanity-driven icons, images and textual content across the site.",
      "Continuing development on the IPTS section of improveperformance.ai.",
    ],
    stack: [
      "Next.js",
      "React",
      "Tailwind CSS",
      "GSAP",
      "Butter CMS",
      "Sanity CMS",
      "Google Maps API",
      "MongoDB",
    ],
    art: "laptop",
  },
  {
    company: "Vetron IT Services",
    role: "MERN Stack Intern",
    period: "Jan 2025 – Apr 2025",
    location: "Surat, Gujarat (On-site)",
    points: [
      "Engineered scalable backend APIs using Node.js, Express.js and MongoDB as part of a MERN Stack internship.",
      "Streamlined API reliability by systematically testing, debugging and validating endpoints with Postman and Thunder Client.",
      "Collaborated on full-stack fundamentals, strengthening database design and CRUD operation workflows with MongoDB.",
    ],
    stack: ["Node.js", "Express.js", "MongoDB", "Postman", "Thunder Client"],
    art: "server",
  },
  {
    company: "InfoLabz IT Services",
    role: "ReactJS Developer Intern",
    period: "Jun 2024 – Jul 2024",
    location: "Ahmedabad, Gujarat",
    points: [
      "Built responsive, component-based web pages using React.",
      "Built an API-driven React application and strengthened ES6+ fundamentals.",
    ],
    stack: ["React", "JavaScript", "REST APIs"],
    art: "sprout",
  },
];

/**
 * Client work. Shown as large "Production sites" cards in the Work section.
 * Add real screenshots to /public/work/ and set `image`. Add measurable `results` when you have them
 * (e.g. Lighthouse scores, load time before/after, number of CMS-managed pages).
 */
export const clientWork = [
  {
    slug: "inshape",
    name: "InShape Family Fitness",
    client: "California fitness club network",
    country: "USA",
    year: "2026",
    url: "https://inshape.com",
    image: "/work/inshape.webp",
    accent: "bg-lime",
    role: "Frontend Developer: club discovery & membership platform",
    summary:
      "Launched a fitness club discovery and membership platform adopted across California, driving 100+ new member subscriptions daily through responsive, location-based user experiences.",
    challenge:
      "The existing site's content was hard-coded and inconsistent across pages, so every copy or image change needed a developer.",
    approach: [
      "Rebuilt the interface as reusable React components in Next.js.",
      "Modelled page content in Butter CMS and wired components to it, so text, images and sections come from the CMS.",
      "Kept content structure consistent across pages so the brand reads the same everywhere.",
    ],
    results: [],
    stack: ["Next.js", "Google Maps API", "Butter CMS", "MongoDB"],
  },
  {
    slug: "improve-performance",
    name: "Improve Performance",
    client: "Norway-based job & performance platform",
    country: "Norway",
    year: "2026",
    url: "https://improveperformance.ai",
    image: "/work/improve.webp",
    accent: "bg-pink",
    role: "Frontend Developer: Job Portal & performance site",
    summary:
      "Built the frontend for the Improve Job Portal and its performance site improveperformance.ai, with icons, images and copy driven entirely by Sanity CMS.",
    challenge:
      "The client needed a multi-section marketing and product site where non-technical staff could manage every icon, image and line of copy.",
    approach: [
      "Built the site frontend in Next.js and React with a component-per-section architecture.",
      "Connected all icons, images and text content to Sanity CMS schemas.",
      "Actively developing the IPTS section of the platform.",
    ],
    results: [],
    stack: ["Next.js", "React", "Sanity CMS"],
    status: "Ongoing",
  },
  {
    slug: "ciphernutz",
    name: "Ciphernutz",
    client: "Ciphernutz IT Services: company website",
    country: "India",
    year: "2026",
    url: "https://ciphernutz.com",
    image: "/work/ciphernutz.webp",
    accent: "bg-mint",
    role: "Frontend Developer: UI/UX enhancement & new modules",
    summary:
      "Enhanced the UI and UX across the whole Ciphernutz company website and integrated new modules into the site.",
    stack: ["Next.js", "React"],
  },
];

export const projectFilters = ["All", "Animation", "Hackathon", "Web App"];

export const projects = [
  {
    name: "GTA VI Teaser Webpage",
    description:
      "A fan-made, high-fidelity recreation of the GTA VI teaser page with motion graphics and scroll-based transitions. Personal learning project, not affiliated with Rockstar Games.",
    image: "/projects/gta.webp",
    live: "https://statuesque-gecko-974e85.netlify.app/",
    repo: null,
    tags: ["React", "GSAP", "Framer Motion", "Tailwind CSS"],
    category: "Animation",
    featured: true,
  },
  {
    name: "Burger King Reimagined",
    description:
      "Hackathon round 2: led frontend development on a redesign with interactive GSAP animations and an engaging offers UI.",
    image: "/projects/bgking.webp",
    live: "https://round-2-burger-king-teamsangathan.netlify.app/",
    repo: null,
    tags: ["HTML", "Tailwind CSS", "JavaScript", "GSAP"],
    category: "Hackathon",
    featured: true,
  },
  {
    name: "Parle-G Reimagined",
    description:
      "Hackathon round 1 qualifier: a modern, animated redesign of an iconic biscuit brand's website.",
    image: "/projects/parle.webp",
    live: "https://parle-reimagined-team-sangathan.netlify.app/",
    repo: null,
    tags: ["HTML", "CSS", "JavaScript", "GSAP"],
    category: "Hackathon",
    featured: true,
  },
  {
    name: "Weather Application",
    description:
      "API-driven React weather app built during my InfoLabz internship.",
    image: "/projects/weather.webp",
    live: "https://weather-app-by-pratik-internship.netlify.app/",
    repo: null,
    tags: ["React", "REST API"],
    category: "Web App",
  },
  {
    name: "Password Generator",
    description:
      "A random password generator for creating strong, hard-to-guess passwords.",
    image: "/projects/password.webp",
    live: "https://password-generator-1604.netlify.app/",
    repo: null,
    tags: ["React", "JavaScript"],
    category: "Web App",
  },
  {
    name: "Tribute Website",
    description: "A responsive, content-focused tribute page with clean typography.",
    image: "/projects/tribute.webp",
    live: "https://tribute-website-internship.netlify.app/",
    repo: null,
    tags: ["HTML", "CSS"],
    category: "Web App",
  },
  {
    name: "Todo List",
    description: "A simple task manager for adding and tracking daily to-dos.",
    image: "/projects/todo.webp",
    live: "https://todo-list-project-by-pratikpatil.netlify.app/",
    repo: null,
    tags: ["JavaScript", "DOM"],
    category: "Web App",
  },
  {
    name: "Color Flipper",
    description: "A playful background color generator, and one of my first JavaScript projects.",
    image: "/projects/back.webp",
    live: "https://color-flipper-project-by-pratikpatil.netlify.app/",
    repo: null,
    tags: ["JavaScript"],
    category: "Web App",
  },
];

/** `icon` keys map to icons in src/components/ui/TechIcon.jsx */
export const skills = [
  {
    group: "Frontend",
    items: ["Next.js", "React", "Tailwind CSS", "GSAP", "Framer Motion"],
  },
  { group: "Languages", items: ["JavaScript", "TypeScript", "Python", "Java", "C"] },
  { group: "CMS & Content", items: ["Butter CMS", "Sanity CMS"] },
  { group: "Backend & Data", items: ["Node.js", "Express.js", "MongoDB"] },
  {
    group: "AI-Assisted Dev",
    items: ["Claude Code", "Cursor", "Anthropic Claude", "VS Code", "WebStorm"],
  },
  { group: "Tooling", items: ["Git", "GitHub", "Postman", "Thunder Client"] },
];

export const education = {
  school: "SN Patel Institute of Technology and Research Center",
  degree: "Bachelor of Engineering, Computer Science Engineering",
  period: "2021 – 2025",
  score: "CGPA 7.84",
};

export const certifications = [
  { name: "ChatGPT for Coders", issuer: "Great Learning" },
  { name: "Introduction to Generative AI", issuer: "Google Cloud" },
  { name: "MongoDB Skills: CRUD Operations", issuer: "MongoDB" },
  { name: "Applied Cloud Computing", issuer: "Edunet Foundation" },
];

export const navLinks = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "work", label: "Work" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

/**
 * GitHub activity section. Everything is fetched live from GitHub's public API in the visitor's
 * browser (no token, no server). Set `enabled: false` to remove the section entirely.
 */
export const github = {
  enabled: true,
  username: "PatilPratik16",
  /** Repos never shown in the repo list or commit feed (e.g. the profile README repo). */
  excludeRepos: ["PatilPratik16"],
  /**
   * Max "Recently pushed" cards. The commits feed decides which repos appear: same repos and order as its tabs.
   * Keep this equal to `commitSourceRepos` so every tab has a card.
   */
  repoCount: 4,
  /**
   * Repos to read commits from. Leave empty to use your `commitSourceRepos` most recently pushed repos.
   * Fill it to always show specific repos, in this order: "repo-name" for yours, "owner/repo" for any
   * public repo (e.g. an org project you contribute to). Example: ["pratik-portfolio", "DSA-Sher"]
   */
  commitRepos: [],
  commitSourceRepos: 4,
  /** Commits fetched per repo (shown in that repo's tab), and how many the "All" tab shows. */
  commitsPerRepo: 5,
  commitCount: 6,
  heatmap: {
    enabled: true,
    /** The heatmap stays hidden until your last-year total reaches this. A near-empty grid hurts more than it helps. */
    minContributions: 40,
  },
  /**
   * Data older than this is re-checked in the background (also when the tab regains focus).
   * Unchanged data costs nothing: GitHub answers with 304, which doesn't count against the 60/hour limit.
   */
  refreshMinutes: 3,
};

/**
 * Intro documentary. Paste a YouTube or Vimeo link, or a path to a self-hosted MP4 in /public (e.g. "/video/intro.mp4").
 * The section only renders when `url` is a valid video link; leave it empty (or set `enabled: false`) to hide it completely.
 * YouTube: the video can be Public or Unlisted, but "Allow embedding" must be ON in YouTube Studio.
 */
export const introVideo = {
  enabled: true,
  url: "", // e.g. "https://www.youtube.com/watch?v=XXXXXXXXXXX" or "https://youtu.be/XXXXXXXXXXX" or "https://vimeo.com/123456789"
  title: "Beyond the Code",
  subtitle: "A short documentary about how I got here, what I build, and what drives me.",
  duration: "", // display only, e.g. "2:45"
  poster: "", // optional custom thumbnail in /public, 1280×720 (e.g. "/video/poster.jpg"); YouTube falls back to the video's own thumbnail
  captions: "", // optional WebVTT for self-hosted MP4 (e.g. "/video/intro.en.vtt"); YouTube/Vimeo use their own captions
  chapters: [
    // optional; each opens the player at that timestamp
    // { time: "0:00", label: "Where it started" },
    // { time: "0:40", label: "First lines of code" },
    // { time: "1:30", label: "Shipping for the USA & Norway" },
    // { time: "2:15", label: "What's next" },
  ],
};
