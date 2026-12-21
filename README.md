# Pratik Patil: Portfolio

Personal portfolio built with **React 19, Vite, Tailwind CSS v4, GSAP (ScrollTrigger) and Framer Motion**.

## Scripts
```bash
npm install
npm run dev       # local dev server
npm run build     # production build -> dist/
npm run preview   # serve the production build
npm run lint
```

## Structure
```
src/
  data/portfolio.js      <- ALL content (edit this to update the site)
  sections/              Hero, About, Experience, Work, Projects, Skills, Education, Contact
  pages/                 Home, CaseStudy (/work/:slug), NotFound
  components/layout/     Navbar, Footer, Starfield, CursorGlow, ScrollProgress
  components/ui/         Reveal, SectionHeading, Tag, TechIcon, Counter, Toast, WorkVisual
  config/emailjs.js      EmailJS IDs (override with VITE_EMAILJS_* env vars)
public/
  resume.pdf, projects/*.webp, favicon.svg, _redirects (Netlify SPA), robots.txt
```

See **[ENHANCEMENT_GUIDE.md](ENHANCEMENT_GUIDE.md)** for the audit, what's implemented, and the roadmap.
