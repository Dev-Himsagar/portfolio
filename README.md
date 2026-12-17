# Himsagar Bhandari — Portfolio

A personal portfolio site built with plain HTML, CSS and JavaScript. There is no framework and no build step. GSAP, ScrollTrigger, Flip and Lenis are included in `js/vendor/`, so the site needs no CDN.

## Run it locally

Fonts and scripts load more reliably over a local server than from `file://`:

```bash
cd portfolio
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

The folder is a static site. On **Vercel**, import the folder or repo and leave the framework preset at "Other" with no build command. On **Cloudflare Pages**, use no build command and set the output directory to `/`.

After deploying, replace `https://example.com/` in `index.html` (the canonical URL and the `og:` / `twitter:` image URLs) with your real domain.

---

## What to edit first

| What | Where |
|---|---|
| Email, GitHub URL, portrait photo | `CONFIG` at the top of `js/main.js` |
| Projects | `PROJECTS` in `js/projects.js` |
| Skill levels (in practice / developing) | `data-level` on each skill in `index.html` |
| Institution logos | `data-logo` on each `.edu-logo` in `index.html` |
| Social preview image | `assets/images/og-image.png` (1200×630) |
| Favicon | `assets/icons/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` |

### Email and GitHub
```js
const CONFIG = {
  email: 'you@yourdomain.com',
  linkedin: 'https://www.linkedin.com/in/h1msagar/',
  github: 'https://github.com/your-real-username',
  portrait: 'assets/images/portrait.jpg'
};
```
Every email, LinkedIn and GitHub link on the page updates from these values. The red "Placeholder" tags disappear once the email no longer ends in `example.com` and the GitHub URL no longer contains `your-username`. Until the email is set, the contact form sends visitors to LinkedIn instead.

### Portrait
Add a photo as `assets/images/portrait.jpg` (a 4:5 crop of about 800×1000 works best) and set `CONFIG.portrait`. The illustrated placeholder hides automatically. If the image fails to load, the placeholder stays.

### Projects
Copy an object in `PROJECTS` (`js/projects.js`), give it a unique `id`, add a cover to `assets/images/projects/` (16:10, about 1600×1000) and set `placeholder: false`. Cards, filter counts and the case-study panel are all generated from this array. All text is inserted as plain text, so HTML in it won't render.

### Institution logos
Official logos weren't included because they couldn't be downloaded from this workspace. Put each logo in `assets/logos/education/` and set its path:
```html
<div class="edu-logo" data-logo="assets/logos/education/purbanchal-university.png" data-initials="PU" …>PU</div>
```
Logos display at a consistent 64×64 (52×52 on phones) on a white tile. If a file is missing, the initials stay.

### Tools marquee
Logos live in an inline SVG sprite near the top of `index.html` (`<symbol id="logo-…">`). Standalone copies are also in `assets/logos/`. To add a tool:
1. Paste its SVG path into a new `<symbol id="logo-name" viewBox="…">` in the sprite.
2. Add an `<li class="tool" …>` to one of the two marquee rows, with `data-name`, `data-cat` and `style="--brand:#hex"`.
3. Add the tool's name to the category list (`.tool-index`) underneath.

The loop, its speed and the tooltips are handled by `js/main.js`.

> **Note on Dev-C++:** Dev-C++ has no official vector logo, so its tile uses the standard C++ mark with the tooltip "Dev-C++". Replace `#logo-devcpp` if you have a better asset.

---

## Design system

**Colour**
| Token | Hex | Use |
|---|---|---|
| Sea | `#0D5C91` | Dominant colour: hero, tools band, buttons, marks |
| Deep sea | `#083D63` | Footer |
| White | `#FFFFFF` | Page ground |
| Ink | `#0A2233` | Text |
| Muted | `#4C6475` | Secondary text |
| Laligurans red | `#E0234E` | The single accent: live markers, hover fills, focus rings, the cursor badge |

A dark theme follows the visitor's system setting (`prefers-color-scheme`). It keeps the same idea, with a night ground of `#061824` and lifted marks.

**Type**: Mona Sans (variable: width 75–125, weight 200–900), one family throughout.
- Display (name, section titles): wide (116–125%), weight 720–800, tight tracking.
- Reading text: normal width, weight 420, 17px, line-height 1.6, lines under about 70 characters.
- Small details (labels, dates): condensed (88–92%), weight 560–580, sentence case.

**Layout**: left-aligned editorial grid, content up to 1240px wide, gutters `max(5vw, 16px)`. Section headers pair a title on the left with a short lede on the right. White and sea bands alternate for rhythm.

**Motion**
- A single page-load sequence: a blue curtain lifts, the name settles from condensed and light to wide and heavy, and the portrait clears like a chessboard (dark squares first, then light). It only plays at full length on the first visit of a session.
- Scroll motion only where it explains something: headings reveal word by word, the About statement lights up as you read it, the timeline line draws with your progress, education bars grow along the year axis, and project images unveil when they come into view.
- Pointer motion: the hero name reacts to the cursor (nearby letters widen and thicken) and condenses as you scroll away. The portrait layers drift in parallax, primary buttons are magnetic, and an "Open" badge follows the pointer over project cards.
- Easing is `expo.out` for arrivals and `power4.inOut` for the curtain.
- **Reduced motion:** with `prefers-reduced-motion`, the loader, scroll animations, smooth scrolling, parallax and the marquee all switch off. The logos wrap into a static grid and every piece of content stays visible.

**Responsive**: the layout steps down at 1100, 900 (mobile menu, single-column hero) and 640px (one column throughout; education bars move under the text). Touch devices get tap-to-show tool names, and the hover-only effects are turned off.

---

## File structure

```
portfolio/
├── index.html                # All sections, SEO + Open Graph, inline icon/logo sprite
├── css/
│   ├── style.css             # Tokens, base, components (with comments per section)
│   └── responsive.css        # Breakpoints, touch, reduced motion
├── js/
│   ├── main.js               # CONFIG, navigation, menu, marquee, filters, contact, dates
│   ├── animations.js         # All GSAP/ScrollTrigger motion
│   ├── projects.js           # Project data, grid, filters, case-study dialog
│   └── vendor/               # gsap 3.15.1, ScrollTrigger, Flip, lenis 1.3.31
├── assets/
│   ├── fonts/                # Mona Sans variable (woff2)
│   ├── images/               # og-image.png, projects/ placeholder covers
│   ├── logos/                # Tool logos (SVG), education/ for school logos
│   └── icons/                # Favicons + UI icons (SVG)
└── README.md
```

## Quality checks done

These were tested in headless Chrome at 1440, 1280, 820, 390 and 360px wide, in light and dark mode and with reduced motion on:
- No console errors, failed requests, missing assets, broken anchors or broken sprite references.
- No horizontal overflow at any width.
- Zero axe-core violations in light or dark mode, including colour contrast.
- Interactions checked: the kinetic name, marquee pause and tooltips (hover and tap), project filtering, the case-study dialog (open, next and previous, Esc, focus return), skills filter, mobile menu, contact composer, copy email, nav state and active section.

## Credits and licences

- [Mona Sans](https://github.com/github/mona-sans) by GitHub: SIL Open Font License
- [GSAP](https://gsap.com) (with ScrollTrigger and Flip): free under the GSAP Standard License
- [Lenis](https://github.com/darkroomengineering/lenis): MIT
- UI icons: [Lucide](https://lucide.dev), ISC
- Brand marks: [Simple Icons](https://simpleicons.org) (CC0), [Material Design Icons](https://pictogrammers.com) (Apache 2.0), [Devicon](https://devicon.dev) (MIT), [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT). All brand names and logos are trademarks of their owners and are used only to name the tools.
