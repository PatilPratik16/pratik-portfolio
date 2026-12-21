You are restyling an existing React 19 + Vite + Tailwind CSS v4 + GSAP + Framer Motion portfolio (repo root: this folder) from its current dark neon-green theme to a **playful neo-brutalist "notebook & sticker" theme**. This is a **visual-only re-skin**: every section, route, piece of content, animation and behaviour must keep working exactly as before. Read this whole brief before editing anything.

# 1. Design direction (target look)

Blend these references into one coherent system:
- **Neo-brutalism**: warm cream "paper" background, solid **black 2.5px borders**, **hard offset shadows with no blur** (`5px 5px 0 #111`), flat saturated color blocks, chunky uppercase headings, buttons that physically "press" (lift on hover, shadow collapses on click).
- **Notebook / scrapbook**: faint grid-paper and ruled-line backgrounds, sticky-note labels rotated by 2–4°, washi-tape strips on image frames, polaroid-style frames, handwritten annotations with small hand-drawn arrows, starburst "sticker" badges.
- **Color-blocked bento panels**: sections and cards use bold fills (lime, pink, violet, yellow), always with black borders and black text (white text only on violet, blue or black).
- **Mono UI labels**: small uppercase monospace text for eyebrows, tabs, tags and meta ("PROJECT 01", "MAR 2026").
- Mood: bold, friendly, confident, readable. Not chaotic: keep generous whitespace and a clear hierarchy.

# 2. Hard rules (do NOT break anything)

1. **Do not change logic.** Keep all hooks, state, effects, event handlers, props, imports of logic, routes (`App.jsx`), `useActiveSection`, `useDocumentTitle`, `CommandPalette` actions and keyboard handling, `Toast`, `copyEmail`, EmailJS submission/validation/honeypot/cooldown in `Contact.jsx`, and lazy loading.
2. **Do not change content.** `src/data/portfolio.js` stays as is. The **only** exceptions: (a) you may change the `accent` string of each `clientWork` item (it's a presentation-only Tailwind class string; keep it a complete literal like `"bg-lime"` so Tailwind can detect it); (b) you may add an optional `photo: null` field to `profile` (see §6, Hero).
3. **Keep these class names untouched. GSAP selects them:** `hero-badge`, `hero-char`, `hero-fade`, `hero-stat`, `xp-list`, `xp-item`, `xp-rail-fill`. Also keep every `group` class (used by `group-hover:`), all `id`s (`top`, `about`, `experience`, `work`, `projects`, `skills`, `education`, `contact`, `main`, `mobile-menu`, form field ids), and Framer `layoutId`s (`nav-pill`, `filter-pill`).
4. **Never put a rotate/translate class directly on an element that GSAP or Framer Motion animates** (`.hero-*`, `.xp-*`, any `motion.*`). Wrap it in a plain `<div>` or `<span>` and rotate the wrapper instead.
5. **Keep accessibility.** Keep all `aria-*`, `role`, `sr-only`, labels, the skip link and `prefers-reduced-motion` handling. Text must meet **WCAG AA contrast** (≥ 4.5:1 for body text). Every purely decorative element you add must have `aria-hidden="true"` and `pointer-events-none`.
6. **No new npm dependencies.** Fonts come from Google Fonts in `index.html`. Decorations are Tailwind, CSS or inline SVG.
7. **No horizontal scrolling** at any width from 320px to 1920px. Rotated or overhanging decorations must sit inside an `overflow-hidden` parent or be hidden below `md`.
8. Keep the existing responsive layout and section order. You may adjust spacing, borders, radius, backgrounds, typography and add decorative wrappers. Don't restructure the component tree or remove elements.

# 3. Design tokens: replace the `@theme` block and utilities in `src/index.css`

Keep the token **names** that the components already use (`ink`, `surface`, `surface-2`, `line`, `muted`, `accent`, `accent-2`, `accent-3`, `font-display`, `font-sans`, `font-mono`) so most classes re-skin automatically, and add the new ones. Use exactly this:

```css
@import "tailwindcss";

@theme {
  /* base */
  --color-paper: #f6f1e7;      /* page background (cream) */
  --color-paper-2: #fffdf8;    /* raised paper */
  --color-ink: #111111;        /* text, borders, shadows (stays dark, so existing text-ink on buttons keeps working) */
  --color-ink-soft: #3a3a3a;   /* body copy */
  --color-surface: #fffdf8;    /* cards (was dark) */
  --color-surface-2: #ffffff;  /* inputs, chips (was dark) */
  --color-line: #111111;       /* every border-line / divide-line becomes a black brutalist border */
  --color-muted: #5a5a5a;      /* secondary text, AA on paper */

  /* brand fills */
  --color-lime: #c5f82a;
  --color-pink: #ff8fb1;
  --color-violet: #6c4cff;
  --color-yellow: #ffd23f;
  --color-orange: #ff7a3d;
  --color-blue: #2f5bff;
  --color-mint: #9be7c4;

  /* semantic accents (were neon green/cyan) */
  --color-accent: #6c4cff;     /* readable accent for text/icons on paper */
  --color-accent-2: #ff8fb1;
  --color-accent-3: #c5f82a;

  --font-display: "Archivo", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Space Mono", ui-monospace, SFMono-Regular, monospace;
  --font-hand: "Caveat", "Comic Sans MS", cursive;
  --font-pixel: "Silkscreen", ui-monospace, monospace;

  --shadow-brutal-sm: 3px 3px 0 0 #111111;
  --shadow-brutal: 5px 5px 0 0 #111111;
  --shadow-brutal-lg: 8px 8px 0 0 #111111;

  --animate-marquee: marquee 40s linear infinite;
  --animate-pulse-dot: pulse-dot 2s ease-in-out infinite;
  --animate-wiggle: wiggle 3s ease-in-out infinite;

  @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  @keyframes pulse-dot {
    0%, 100% { box-shadow: 0 0 0 0 rgb(17 17 17 / 0.5); }
    50% { box-shadow: 0 0 0 5px rgb(17 17 17 / 0); }
  }
  @keyframes wiggle { 0%, 100% { rotate: -3deg; } 50% { rotate: 3deg; } }
}
```

Then:
- In `@layer base`: `body` becomes `@apply bg-paper text-ink font-sans antialiased;`. `::selection` becomes yellow background with ink text. `:focus-visible` becomes `outline: 3px solid var(--color-violet); outline-offset: 3px;`. **Keep the `prefers-reduced-motion` block and add `.animate-wiggle` to what it neutralises.**
- **Redefine** (same names, so usages update automatically):
  - `text-gradient` becomes a **highlighter-marker** effect: `color: var(--color-ink); background-image: linear-gradient(transparent 58%, var(--color-yellow) 58%, var(--color-yellow) 92%, transparent 92%); background-clip: border-box; -webkit-background-clip: border-box; padding-inline: 0.1em; box-decoration-break: clone; -webkit-box-decoration-break: clone;`
  - `card`: `background: var(--color-paper-2); border: 2.5px solid var(--color-ink); border-radius: 0.75rem; box-shadow: var(--shadow-brutal);`
  - `grid-bg`: same structure but with black lines at `rgb(17 17 17 / 0.07)`, cell size 32px, keeping the radial mask.
  - `container-x`: unchanged.
- **Add** utilities:
  - `paper-lines`: horizontal ruled lines, `repeating-linear-gradient(to bottom, transparent 0 31px, rgb(17 17 17 / 0.08) 31px 32px)`.
  - `brutal`: border 2.5px ink + `box-shadow: var(--shadow-brutal)`.
  - `brutal-sm`: border 2px ink + `var(--shadow-brutal-sm)`.
  - `press`: `transition: translate .15s, box-shadow .15s;` with nested `&:hover { translate: -2px -2px; box-shadow: var(--shadow-brutal-lg); }` and `&:active { translate: 3px 3px; box-shadow: 0 0 0 0 #111; }`. Add `@media (prefers-reduced-motion: reduce) { &:hover, &:active { translate: none; } }`.
  - `sticker`: inline-flex, mono uppercase 11px, px 10px, py 4px, border 2px ink, `box-shadow: var(--shadow-brutal-sm)`, radius 6px.
  - `tape`: a translucent washi strip (`width: 84px; height: 22px; background: rgb(255 210 63 / 0.75); border-inline: 1px dashed rgb(17 17 17 / 0.15); position: absolute;`). The usage site sets position and rotation.

# 4. Fonts: `index.html`

- Replace the Google Fonts `<link>` with one loading: **Archivo** (wght 600;700;800;900), **Inter** (400;500;600), **Space Mono** (400;700), **Caveat** (500;700), **Silkscreen** (400;700), with `display=swap`.
- Change `<meta name="theme-color">` to `#f6f1e7`.
- Don't touch the title, meta description, OG tags or JSON-LD.
- Display headings (`font-display`) should use `font-extrabold`/`font-black` and `uppercase` with `tracking-tight`. Replace `font-semibold` on display headings so the browser never fakes bold.
- Use `font-hand` **only** for short annotations (≤ 6 words), never for paragraphs or anything a user must read to navigate.

# 5. Global class conversion rules (apply in every file under `src/`)

| Current pattern | Replace with |
|---|---|
| `text-white` on paper/white/lime/pink/yellow backgrounds | `text-ink` |
| `text-white` inside panels you made `bg-ink`, `bg-violet` or `bg-blue` | keep `text-white` (or `text-paper`) |
| `text-zinc-200`, `text-zinc-300`, `text-zinc-400` | `text-ink-soft` |
| `bg-ink` used as a background (header, badge, timeline dot, domain chip) | `bg-paper` / `bg-paper-2` (keep `text-ink` on buttons as is) |
| `bg-ink/75 backdrop-blur-xl` (scrolled header) | `bg-paper/90 backdrop-blur-sm border-b-[2.5px] border-ink` |
| Primary button `bg-accent … text-ink` | `bg-lime text-ink border-[2.5px] border-ink rounded-lg shadow-brutal press uppercase font-mono font-bold tracking-wide` |
| Secondary button (`border border-line bg-surface…`) | `bg-paper-2 text-ink border-[2.5px] border-ink rounded-lg shadow-brutal press uppercase font-mono font-bold` |
| White button (`bg-white … text-ink`) | `bg-yellow text-ink border-[2.5px] border-ink shadow-brutal press` |
| Any glow, e.g. `hover:shadow-[0_10px_40px_…rgba(0,245,160…)]`, `shadow-lg shadow-black/40` | remove; use `press` / `shadow-brutal` |
| `blur-[120px]` glow blobs and the `bg-accent/10` blurred ellipse in Hero | delete the element (decorative only) |
| `hover:border-accent/40`, `hover:border-accent/50`, `hover:border-accent/60` on cards/links | `press` (cards already get black border + shadow from `card`) |
| `border border-line` | `border-2 border-ink` (or `border-[2.5px]` on cards/buttons) |
| `bg-accent/10 … text-accent` icon chips | `bg-yellow border-2 border-ink text-ink rounded-md` (cycle through lime/pink/yellow/mint by index where it's a list) |
| `bg-accent/15 … text-accent` badges ("Now", "Ongoing") | `sticker bg-lime text-ink` |
| `text-accent` eyebrows/labels | `sticker bg-[color]` chip or `text-violet font-bold`. Never lime/yellow/pink **text** on paper (fails contrast) |
| `ring-1 ring-line` | `border-2 border-ink` |
| `rounded-full` on buttons and cards | `rounded-lg`. Keep `rounded-full` only for tags/pills, avatars and dots |
| `rgba(0,245,160,…)` / `#00F5A0` / `#00D9F5` / `#00A8F5` anywhere | ink, violet or a brand fill (see per-file notes) |

**Color rotation helper:** where a list renders many chips/cards (tags, skills groups, stats, project cards, certifications), assign fills deterministically by index: `const FILLS = ["bg-lime","bg-pink","bg-yellow","bg-mint","bg-violet text-white","bg-orange"]` with `FILLS[i % FILLS.length]`. Write these as **full literal strings** in an array so Tailwind detects them; never build class names with string concatenation. Never use `Math.random()` for styling.

# 6. Per-file instructions

**`src/components/layout/Starfield.jsx`**: keep all logic. Change the fill to dark ink: `rgba(17, 17, 17, ${alpha * 0.35})` and scale `r` by 0.8, so it reads as faint pencil specks on paper. Leave the count formula, resize, visibility and reduced-motion logic unchanged.

**`src/components/layout/CursorGlow.jsx`**: keep logic. Spotlight gradient becomes `rgba(108,76,255,0.06)`. Ring: remove `mix-blend-difference`, use `border-2 border-ink`, and when `hovering` give it a `bg-lime/60` fill (via a className toggle or a Framer `backgroundColor` in `animate`).

**`src/components/layout/ScrollProgress.jsx`**: bar becomes `h-[5px] bg-violet border-b-2 border-ink`. Remove the gradient.

**`src/components/layout/Navbar.jsx`**:
- Header gets a paper background with a black bottom border when scrolled or open.
- Logo: wrap in a `sticker bg-lime` box using `font-pixel` (like a `</> PRATIK` badge), e.g. `<span>&lt;/&gt;</span> PRATIK`. Keep the `Link` and `aria-label`.
- Nav links: `font-mono uppercase text-xs font-bold text-ink`. The `nav-pill` `motion.span` becomes `bg-yellow border-2 border-ink rounded-md` (keep `layoutId` and the transition).
- ⌘K button, GitHub and LinkedIn become square 36px icon buttons with `brutal-sm press bg-paper-2 rounded-md`.
- "Hire me" uses the primary button style, but `bg-violet text-white` with an arrow → (like the "CONTACT ME" block in the references).
- Mobile menu panel: `bg-paper paper-lines`. Big links are `font-display font-black uppercase text-ink`. The `0{i+1}` index becomes a small `sticker` in a rotating fill.

**`src/components/layout/Footer.jsx`**: footer becomes a bordered strip, `border-t-[2.5px] border-ink bg-lime`, with copyright in `font-mono text-ink`. Social icons become square `brutal-sm press bg-paper-2` buttons. The back-to-top button follows the same style.

**`src/components/layout/CommandPalette.jsx`**: overlay `bg-ink/40` with no blur. Dialog: `card shadow-brutal-lg rounded-xl bg-paper-2`. Input row gets a black bottom border and `font-mono`. Group labels are `sticker bg-yellow`. Active option is `bg-lime text-ink border-2 border-ink rounded-md`; the active icon is `text-ink`. Inactive options are `text-ink-soft`. The ESC `kbd` becomes `brutal-sm`.

**`src/components/ui/Toast.jsx`**: toast becomes `bg-yellow text-ink border-[2.5px] border-ink shadow-brutal rounded-lg font-mono font-bold` (keep the motion props).

**`src/components/ui/SectionHeading.jsx`**:
- The index + eyebrow line becomes a **rotated sticky label**. Wrap it in a span with `inline-block -rotate-2`, inner `sticker bg-pink` showing `{index} / {eyebrow}`.
- Title: `font-display font-black uppercase text-ink text-4xl sm:text-6xl leading-[0.95]`.
- Description: `text-ink-soft`.
- Add a small decorative hand-drawn squiggle SVG underline under the title (`aria-hidden`, stroke ink, 3px, ~120px wide).

**`src/components/ui/Tag.jsx`**: `rounded-full border-2 border-ink bg-paper-2 text-ink font-mono text-[11px] font-bold uppercase`. Icon `text-ink`. Accept an optional `index` prop for rotating fills, defaulting to `bg-paper-2` if absent, so existing call sites keep working.

**`src/components/ui/WorkVisual.jsx`**:
- Outer frame: `card overflow-visible relative`. Browser bar gets a black bottom border; the three dots become ink-bordered circles filled pink/yellow/lime; the domain chip is `bg-paper border-2 border-ink font-mono text-ink`.
- Add two `tape` strips (top-left rotated -8°, top-right rotated 6°, partly overhanging) as `aria-hidden` spans, **only at `md:` and up**.
- Placeholder (no image): background uses `work.accent` (now a solid fill such as `bg-lime` / `bg-pink`) plus the `grid-bg` overlay. Name: `font-display font-black uppercase text-ink`. Country/year line: `sticker bg-paper-2`.
- In `src/data/portfolio.js`, change only `clientWork[].accent` to `"bg-lime"` (InShape) and `"bg-pink"` (Improve Performance).

**`src/sections/Hero.jsx`** (inspired by the "my name is ROBIN" boxed name plus the Joshua grid hero):
- Section background: `bg-paper` with the `grid-bg` layer kept. Delete the blurred glow div.
- Availability badge (`.hero-badge`): `sticker bg-paper-2`. Status dot `bg-lime border-2 border-ink`.
- Above the name, add a small `font-hand text-xl text-ink-soft` annotation "my name is" (`aria-hidden`; the real name stays in the `sr-only` span).
- Name `<h1>`: `font-display font-black uppercase text-ink`. Keep the `.hero-char` spans exactly as they are. Wrap the visible name in a box with a **2.5px orange outline and slight -1° rotation on a wrapper div** (not on `.hero-char`). The trailing dot becomes `text-violet`.
- Around the name box, at `md:` and up only, add 3–4 absolutely positioned **rotated sticky notes** (`sticker` with fills lime/yellow/mint/pink, rotations between -6° and 6°) drawn from existing data: `profile.role`, `profile.location.split(",")[0]`, `"Clients: USA · Norway"`, `"Sweats the details"`. Connect two of them to the box with small hand-drawn arrow SVGs. All `aria-hidden`.
- Role rotator line: the `text-gradient` (now a highlighter) does the work; set the line to `font-display font-extrabold uppercase text-ink`.
- Headline paragraph: `text-ink-soft`.
- CTAs: primary "View my work" lime, secondary "Resume" paper-2, both with `press`. The email copy button becomes `font-mono text-ink underline decoration-2 decoration-violet underline-offset-4`.
- Stats `<dl>`: turn each `.hero-stat` cell into a mini card. Put a wrapper `div` **inside** `.hero-stat` with `brutal-sm rounded-lg p-4` and a rotating fill (lime/pink/yellow/mint). Numbers `font-display font-black text-ink`, labels `font-mono text-[11px] uppercase text-ink`.
- Optional photo: if `profile.photo` is truthy, render a **polaroid** (white frame `p-3 pb-10 brutal bg-white rotate-3` on a wrapper, `tape` on top, caption in `font-hand`) to the right on `lg:`. If it's falsy, render a polaroid with a big `PP` monogram on a `bg-violet` square instead. Decorative fallback only (`aria-hidden`); hide below `lg`.
- Scroll cue: `font-mono text-ink`.

**`src/sections/TechMarquee.jsx`**: band becomes `bg-ink border-y-[2.5px] border-ink`, items `font-display font-extrabold uppercase text-lime`, icons `text-lime`. Add `✦` separators in `text-pink`. You may wrap the band in an `overflow-hidden` div and tilt an inner wrapper `-rotate-1` (make sure nothing overflows horizontally).

**`src/sections/About.jsx`** ("what's up" notebook look):
- Section background `bg-paper-2 paper-lines` with `border-y-[2.5px] border-ink`.
- The first summary paragraph may get a `font-hand text-2xl` lead-in phrase (first ~5 words, as a separate span). The rest stays `font-sans text-ink-soft text-lg`.
- Facts card becomes **four sticky notes** in a 2×2 grid: each `brutal-sm rounded-md p-4` with a rotating fill, a slight alternating rotation (`rotate-1` / `-rotate-1`) on wrapper divs, and a `tape` strip on top. Icon chip `bg-paper-2 border-2 border-ink`. Keep the same `<ul>/<li>` semantics.

**`src/sections/Experience.jsx`**:
- Keep `.xp-list`, `.xp-item` and `.xp-rail-fill` classes and structure.
- Static rail: `w-[3px] bg-ink/15`. Fill rail: `w-[3px] bg-ink` (remove the gradient).
- Timeline dot: `h-4 w-4 border-[2.5px] border-ink rounded-full`, `bg-lime` for current and `bg-paper-2` otherwise. Adjust `-left-[…]` so it stays centred on the 3px rail.
- Card: `card press`. The role heading is `font-display font-extrabold uppercase text-ink`; `@ company` is `text-violet`. Period is `sticker bg-yellow`. "Now" is `sticker bg-lime`. Bullets become small ink squares (`h-1.5 w-1.5 bg-ink rotate-45`). Points are `text-ink-soft`.
- Tags pass `index` for rotating fills.

**`src/sections/Work.jsx`** (inspired by the "PROJECT 01 / PROJECT 02" folder-tab panels):
- Each `article` becomes a **color-blocked panel**: even index `bg-ink text-white`, odd index `bg-yellow text-ink`. Both get `border-[2.5px] border-ink rounded-xl shadow-brutal-lg`.
- Above each panel, add a **folder tab** (`aria-hidden`): `sticker` styled like a tab, reading `✦ PROJECT 0{i+1}`, `bg-blue text-white` on the first and `bg-pink text-ink` on the second, positioned `-top-4 left-6`.
- Inside dark panels, text uses `text-white` / `text-white/80` and tags are `bg-paper-2 text-ink`.
- Client label and status become stickers. The "Read case study" button is `bg-lime`. "Visit live site" is `bg-paper-2`. Both `press`.

**`src/sections/Projects.jsx`**:
- Filter tabs: inactive `brutal-sm bg-paper-2 text-ink font-mono uppercase text-xs font-bold rounded-md`. The active `filter-pill` `motion.span` becomes `bg-ink rounded-md`, and the active button text is `text-white` (currently `text-ink`, so swap it). Keep the `role`s, `aria-selected` and counts.
- Cards: `card press overflow-hidden`. Image area gets a black bottom border. Replace the green spotlight gradient with `rgba(255,210,63,0.18)` (keep the `--mx`/`--my` logic).
- "★ Featured" becomes a **starburst sticker**: an inline SVG 12-point star in `fill-yellow stroke-ink` with "HOT" or "★" text, rotated 12°, `absolute right-3 top-3`.
- Category label is `sticker` with a rotating fill. Tags (`#tag`) are `font-mono text-[11px] text-violet font-bold`. "Live demo" is `font-mono uppercase font-bold underline decoration-2 underline-offset-4`.

**`src/sections/Skills.jsx`**: each group card gets a rotating fill (`bg-lime`, `bg-pink`, `bg-violet text-white`, `bg-yellow`, `bg-mint`, `bg-orange`) with `card press`. The group title is `sticker bg-paper-2`. Skill chips are `bg-paper-2 border-2 border-ink rounded-md text-ink font-medium`, icons `text-ink`. Inside the violet card, chips stay paper-2 with ink text for contrast.

**`src/sections/Education.jsx`**: education card `bg-mint card`. Certifications card `bg-lime card`. Each certification row becomes a white mini-card (`bg-paper-2 brutal-sm rounded-md px-4 py-3`, like the "Cert 1/2/3" tiles) with the issuer as a `sticker`. Keep `<ul>/<li>`.

**`src/sections/Contact.jsx`** (inspired by the violet "LET'S BUILD SOMETHING AMAZING TOGETHER" block):
- Wrap the section content area in a panel `bg-violet grid-bg-on-violet` (create a variant of `grid-bg` with white lines at 0.12, or apply an inline style) with `border-[2.5px] border-ink rounded-2xl shadow-brutal-lg`. Heading and description inside are `text-white`. The `text-gradient` "memorable." becomes a highlighter in `bg-lime`-colored marker (override via an extra class that sets the highlight color to lime) with `text-ink`.
- Add a decorative **starburst SVG** (`fill-pink stroke-ink`, `animate-wiggle`) in the bottom-right corner, `md:` and up, `aria-hidden`.
- The contact cards on the left become white `card press`, icon chips with rotating fills, labels `font-mono uppercase text-muted`, values `text-ink`.
- Form card `card bg-paper-2`. Inputs: `bg-white border-[2.5px] border-ink rounded-lg text-ink placeholder:text-muted focus:shadow-brutal-sm focus:outline-none`. Keep the `inputCls` variable name and just change its value. Error state: `border-red-600`, error text `text-red-700 font-medium` (AA on white).
- Subject radio pills: inactive `border-2 border-ink bg-paper-2`, active `bg-lime border-2 border-ink shadow-brutal-sm`.
- Submit button: full-width primary lime with `press`. Keep the disabled, loading and spinner logic.
- Error alert `bg-red-100 border-2 border-red-700 text-red-800`. Success state check badge `bg-lime border-[2.5px] border-ink`, texts `text-ink`.

**`src/pages/CaseStudy.jsx`**:
- Back link becomes a `sticker bg-paper-2 press`.
- Eyebrow is a `sticker bg-pink`. Title `font-display font-black uppercase text-ink`.
- CTA is the primary lime button. The meta `<dl>` becomes 4 small rotating-fill `brutal-sm` cards.
- Section headings use `font-display font-extrabold uppercase`. Numbered steps `0{i+1}` become `sticker bg-yellow`.
- Results cards `card press`. The "Next case study" card is a `bg-violet text-white card press` panel with an arrow in a lime circle.

**`src/pages/NotFound.jsx`**: big "404" uses `font-display font-black text-ink` with the highlighter `text-gradient` (lime highlight). Add a rotated sticky note "page not found :(" in `font-hand`. The button is primary lime.

# 7. Verification (must pass before you finish)

1. `npm run lint` passes with 0 errors and `npm run build` passes with no errors.
2. Run `grep -rnE "text-zinc-|rgba\(0, ?245|#00F5A0|#00D9F5|#00A8F5|blur-\[|shadow-\[0_|mix-blend" src`. It must return nothing. Every remaining `text-white` must sit on a `bg-ink`, `bg-violet` or `bg-blue` surface.
3. Run `npm run dev` and check at **390px, 768px, 1280px and 1920px**: no horizontal scrollbar; stickers and tape hidden on small screens where they would clutter; the mobile menu opens and closes and locks scroll.
4. Behaviour unchanged: hero intro and role rotator animate; the experience rail fills on scroll; project filters animate with the pill; ⌘K/Ctrl+K opens the palette and arrow keys and Enter work; copy email shows the toast; the contact form shows validation errors, the sending state and the success state; `/work/inshape`, `/work/improve-performance`, `/about` (redirect) and an unknown URL (404) all render.
5. With OS "reduce motion" enabled: no wiggle, no press translate, and the GSAP intro is skipped (content still visible).
6. Contrast: body text, labels on every fill, white text on violet/ink, and form errors all reach ≥ 4.5:1. Fix any that don't by switching text to ink or darkening the fill.

When done, give a short summary listing each file changed and any place you deviated from this brief, with the reason.
