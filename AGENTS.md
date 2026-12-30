# Notes for coding agents

Start here, then read `STYLE.md` before changing anything visible. `README.md` covers setup and use.

## What this is

Frankie Seabrook's personal website, live at https://frankieseabrook.com. One static page that says who
Frankie is, with a CV and an About section in pop-ups.

The goal is a distinctive first impression that fits one screen. A blog, a CMS, analytics, accounts and
server code are out of scope.

**Status: v0.1.0, complete and live.** Nothing is half built.

## Pick up from here

```sh
npm ci
npx playwright install chromium   # once per machine
npm test                          # builds, serves and tests the site
npm run dev                       # http://localhost:4321
```

If `npm test` passes, you have a working copy. There are no secrets, environment variables, databases or
background services.

## Files that matter

| File | Responsibility |
|---|---|
| `src/pages/index.astro` | Home page content, and the SVG filters behind the name |
| `src/layouts/Shell.astro` | Page head, theme colours, global CSS, every effect, the command menu |
| `src/components/Panels.astro` | About and CV pop-ups; CV jobs are the `jobs` array |
| `src/data.ts` | Tool list as `[logo file, name]` |
| `public/preview.png` | 1200×630 link preview picture, taken from the site itself |
| `netlify.toml` | Build command, `/halfspace` redirect, one-year font cache |
| `tests/` | Playwright tests; they also record intended behaviour |
| `STYLE.md` | Colours, type, layout and design preferences |

## How it works

1. Astro builds one HTML page. Logos are read from `public/logos/` at build time and inlined, so CSS can
   trace their outlines.
2. All behaviour is one plain script in `Shell.astro`, plus a few lines in `Panels.astro` for the pop-ups.
3. There are two canvases: the first draws the grid pulses, `.waves` draws the sea.
4. Theme colours are CSS variables on `body`. The canvases and SVG filters cannot read CSS variables
   directly, so `paint()` copies them across when the theme changes.
5. The theme is kept in `localStorage`; the paused state is kept in `sessionStorage`.

## Conventions

1. British spelling, normal capitals. Only the name is lowercase.
2. Tabs for indentation, single quotes in scripts.
3. Write effects with CSS, SVG or canvas. Do not add packages, even when copying an idea from a React
   component.
4. Put extra content in a native `<dialog>`, not a new page.
5. Comments explain why, not what.
6. Any change in behaviour comes with a change to the tests.

## Decisions and reasons

| Decision | Reason |
|---|---|
| One page instead of a blog and project pages | Earlier versions had more pages than content |
| The home page never scrolls | It keeps the first impression whole; tests check five screen sizes |
| Waves and the name effect ignore Reduce Motion | Frankie's deliberate choice; the command menu pauses them. Do not "fix" it without asking |
| The name crackles in short bursts | The animated SVG filter was most of the page's graphics load |
| Pulses are timed by the clock, not by frames | On slow screens they used to run for too long |
| Contact opens LinkedIn | No other contact details are published. Keep it that way |
| Fonts are cut down to Latin characters | Download fell from 141 KB to 43 KB |
| Tests run against the built site | They check what visitors get |
| The top 500 artists dashboard was removed | Its page went in December 2026 and its background functions in v0.1.0. Both are in Git history before the `v0.1.0` tag |

## Gotchas

1. **Astro and AI agents:** when Astro detects an AI agent, `astro dev` and `astro preview` move to the
   background. Stop them with `npx astro dev stop` or `npx astro preview stop`. The test config passes
   `--ignore-lock` to avoid this.
2. **Port 4321:** the tests reuse any server already on that port, so stop old ones first.
3. **Fonts:** a changed font needs a new file name, because browsers cache fonts for a year. Characters
   outside Latin fall back to a system font.
4. **The role line** is repeated in `index.astro`, the description in `Shell.astro`, `preview.png` and
   `tests/preview.spec.ts`. Change them together. Never guess career facts; ask Frankie.
5. **Terminal results** must also be true in the CV.
6. **CV dates** must look like `Mar 2023 – Dec 2023`, with an en dash and spaces, or the timeline breaks.
   "Now" is the day of the last build.
7. **Link preview picture:** remake it by taking a 1200×630 screenshot of the home page with the buttons,
   terminal and icons hidden.
8. **Halfspace** is a separate project on its own address. This repository only links and redirects to it.
9. **Playwright browser mismatch:** if a sandbox has its own Chromium, use a temporary config that sets
   `launchOptions.executablePath`. Do not commit it.

## Known issues and accepted debt

1. `Shell.astro` is long. It is one page's worth of script and style, so splitting it would only add files.
2. `readFileSync` in `index.astro` needs `@types/node` for a clean `astro check`. Neither is installed;
   with both added, v0.1.0 has no type errors.
3. `npm audit` reports SVGO's dependencies, which come with Astro. They only run at build time. Update
   Astro when a fix is out; do not use `npm audit fix --force`, which downgrades it.
4. Touch-only devices cannot open the command menu, so they cannot pause the motion.

## Ideas for v0.2.0

In suggested order, none started:

1. A styled 404 page.
2. A `/#cv` link that opens the CV pop-up, so it can be shared.
3. A one-line summary under the role. Frankie should write or approve the words.
4. A larger tab icon and a home screen icon; the current one is tiny.
5. A way to pause motion on touch screens that respects the "no motion button" preference in `STYLE.md`.

## Releasing

1. Work on a branch and open a pull request. Check the tests and the Netlify preview.
2. Merging to `main` publishes the live site, so do it only when Frankie asks.
3. For a version: run `npm version <x.y.z> --no-git-tag-version`, merge, tag that commit `v<x.y.z>`, push
   the tag and create a GitHub Release.
4. Record new design choices in `STYLE.md` and other decisions here.
