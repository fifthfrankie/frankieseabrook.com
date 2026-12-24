# frankieseabrook.com

Astro on Netlify. Build new pages, features and functions in the style below.
Shared styles and scripts live in `src/layouts/Shell.astro`.

## Look

- Palette: paper `#0e2128`, ink `#eef4f1`, muted `#9fb5b6`, amber accent `#f2b84b`.
  Teal only for effects: waves `rgb(125 195 195)`, name outline `#c9fbf6`.
- Type: Geist for headings and prose, Geist Mono for tags, figures and code.
  Lowercase everywhere except code.
- Left aligned, `min(70rem, 100% - 2.5rem)` wide, 28px background grid.
  Square corners, 1px hairlines used sparingly.
- Effects: low-poly waves whose camera follows the pointer; electric outline on the
  name; tool icons that become dashed vector paths on hover and focus; amber dots
  round the cursor; grid pulses; decoding mono slug; typed whoami block.

## Preferences

- No section divider lines, no boxed grid round logos, no per-tool descriptions.
  Icons sit close together.
- The home page fits one screen without scrolling.
- No navbar, search button or motion button. The ⌘K menu can pause motion.
- Halfspace sits beside About and View my CV as a plain link, and in the ⌘K menu. It is
  its own site on Cloudflare Pages; `netlify.toml` redirects `/halfspace` to it.
- The waves and name effect run even with Reduce Motion on. This was a deliberate choice.

## Code

- Write effects natively (CSS, SVG filters, canvas). Add no packages, even when the
  reference is a React component.
- Watch rendering cost: the animated SVG filter is the main GPU load.
- Run `npm run build` and the Playwright tests before pushing. `playwright.config.ts`
  starts the server with `bun`.

## Releasing

- Work on a branch and check the Netlify preview. Publish to `main` only when asked.
- After a live deploy, and not after a preview, save any new style or design
  decision here and in Claude's memory.
