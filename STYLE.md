# frankieseabrook.com

Astro on Netlify. Build new pages, features and functions in the style below.
Shared styles and scripts live in `src/layouts/Shell.astro`; the pop-ups are in
`src/components/Panels.astro`.

## Look

- Dark (default): paper `#0e2128`, ink `#eef4f1`, muted `#9fb5b6`, amber accent `#f2b84b`.
- Light: paper `#e6eeed`, ink `#0e2128`, muted `#4a666b`, bronze accent `#8a5300`.
- Teal only for effects. Dark: waves `rgb(125 195 195)`, name outline `#c9fbf6`.
  Light: waves `rgb(14 96 106)`, name outline `#08545a`.
- Type: Geist for headings and prose, Geist Mono for labels, buttons and code.
  Normal capitals, British spelling. Only the name is lowercase.
- Left aligned, `min(70rem, 100% - 2.5rem)` wide, 28px background grid.
  Square corners, 1px hairlines used sparingly.
- Effects: low-poly waves whose camera follows the pointer; electric outline on the
  name; tool icons that become dashed vector paths on hover; a target cursor (mouse
  only) whose brackets follow the pointer without spinning and snap round the name,
  tools and buttons; grid pulses; decoding mono slug; typed whoami block.

## Preferences

- No section divider lines on the home page (the CV pop-up has hairlines between jobs),
  no boxed grid round logos, no per-tool descriptions.
  Icons sit close together and are not links.
- Extra content goes in pop-ups (native `<dialog>`), as with About and the CV.
- "fs" home mark top left, light/dark switch top right, labelled with the current theme.
- The home page fits one screen without scrolling.
- No navbar, search button or motion button. The ⌘K menu can pause the waves and
  the name effect.
- Halfspace sits beside About and View my CV as a plain link, and in the ⌘K menu. It is
  its own site on Cloudflare Pages; `netlify.toml` redirects `/halfspace` to it.
- The waves and name effect run even with Reduce Motion on. This was a deliberate choice.
  Grid pulses, slug decoding and CSS animations stop.

## Code

- Write effects natively (CSS, SVG filters, canvas). Add no packages, even when the
  reference is a React component.
- Watch rendering cost: the animated SVG filter on the name is the main GPU load, so it
  runs in short bursts and on hover, and rests in between.
- Run `npm run build` and the Playwright tests before pushing. `playwright.config.ts`
  starts the server with `bun`.

## Releasing

- Work on a branch and check the Netlify preview. Publish to `main` only when asked.
- After a live deploy, and not after a preview, save any new style or design
  decision here and in Claude's memory.
