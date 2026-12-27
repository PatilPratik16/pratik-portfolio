# Pratik Patil: Portfolio

Personal portfolio built with **React 19, Vite, Tailwind CSS v4, GSAP (ScrollTrigger) and Framer Motion**.

## Scripts
```bash
npm install
npm run dev       # local dev server
npm run build     # production build -> dist/
npm run preview   # serve the production build
npm run lint
npm test
```

## Structure
```
src/
  data/portfolio.js      <- ALL content (edit this to update the site)
  sections/              Hero, About, Experience, Work, Projects, Skills, Education, Contact
  pages/                 Home, Inbox (/inbox, private), NotFound
  components/layout/     Navbar, Footer, Starfield, CursorGlow, ScrollProgress
  components/ui/         Reveal, SectionHeading, Tag, TechIcon, Counter, Toast, WorkVisual
  components/inbox/      Screens of the private inbox
netlify/
  functions/             /api/contact and /api/reply (thin wrappers around lib/)
  lib/                   Server code: request handlers, database, EmailJS
  devFunctions.js        Runs the functions inside `npm run dev`
supabase/schema.sql      Tables, indexes and security rules
supabase/reply-attachments.sql   Files in replies (run after schema.sql)
emails/                  EmailJS templates (paste into the EmailJS dashboard)
public/
  resume.pdf, projects/*.webp, favicon.svg, _redirects (Netlify SPA), _headers, robots.txt
```

## Contact form and private inbox
The form posts to a Netlify Function, which saves the message to Supabase and sends an email through EmailJS. The owner reads and answers messages at `/inbox`. Every key and ID for this is an environment variable, listed in `.env.example`.

**Setup and an explanation of each variable: [docs/INBOX_SETUP.md](docs/INBOX_SETUP.md)**

See **[ENHANCEMENT_GUIDE.md](ENHANCEMENT_GUIDE.md)** for the audit, what's implemented, and the roadmap.
