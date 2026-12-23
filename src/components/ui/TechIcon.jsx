import {
  SiNextdotjs,
  SiReact,
  SiTailwindcss,
  SiGreensock,
  SiFramer,
  SiSanity,
  SiNodedotjs,
  SiExpress,
  SiMongodb,
  SiGooglemaps,
  SiJavascript,
  SiTypescript,
  SiPython,
  SiOpenjdk,
  SiC,
  SiGit,
  SiGithub,
  SiPostman,
  SiAnthropic,
  SiClaude,
  SiWebstorm,
  SiHtml5,
  SiCss3,
} from "react-icons/si";
import { VscVscode } from "react-icons/vsc";
import { TbApi, TbBolt, TbCursorText, TbLayoutGrid } from "react-icons/tb";

const MAP = {
  "Next.js": SiNextdotjs,
  React: SiReact,
  "Tailwind CSS": SiTailwindcss,
  GSAP: SiGreensock,
  "Framer Motion": SiFramer,
  "Sanity CMS": SiSanity,
  "Butter CMS": TbLayoutGrid,
  "Node.js": SiNodedotjs,
  "Express.js": SiExpress,
  MongoDB: SiMongodb,
  "Google Maps API": SiGooglemaps,
  JavaScript: SiJavascript,
  TypeScript: SiTypescript,
  Python: SiPython,
  Java: SiOpenjdk,
  C: SiC,
  Git: SiGit,
  GitHub: SiGithub,
  Postman: SiPostman,
  "Thunder Client": TbBolt,
  "Anthropic Claude": SiAnthropic,
  "Claude Code": SiClaude,
  Cursor: TbCursorText,
  "VS Code": VscVscode,
  WebStorm: SiWebstorm,
  HTML: SiHtml5,
  CSS: SiCss3,
  "REST API": TbApi,
  "REST APIs": TbApi,
};

export default function TechIcon({ name, className = "" }) {
  const Icon = MAP[name];
  if (!Icon) return null;
  return <Icon aria-hidden="true" className={className} />;
}
