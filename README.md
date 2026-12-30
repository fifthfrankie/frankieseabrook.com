# frankieseabrook.com

[![Test](https://github.com/fifthfrankie/frankieseabrook.com/actions/workflows/test.yml/badge.svg)](https://github.com/fifthfrankie/frankieseabrook.com/actions/workflows/test.yml)

My personal website: one screen that says who I am, what I work with and what I have done.

**Live at [frankieseabrook.com](https://frankieseabrook.com)**

![The home page in its dark theme: a glowing outlined name over low-poly waves, a terminal block and a row of tool icons](docs/home-dark.jpg)

## Why it exists

I build data and AI products, and I wanted a site that feels like that work without turning into a
long portfolio. Earlier versions were a blog, a set of project pages and a music dashboard. This one
cuts all of that down to a single page that fits the screen, with the detail one click away.

The visual effects are written by hand with CSS, SVG filters and two canvases. There is no UI
framework, animation library or tracking script.

## What it does

1. **One screen, no scrolling.** The layout fits screens from 320×568 phones up to desktops.
2. **An electric name.** SVG filters turn the heading into a crackling outline that charges up around
   the pointer.
3. **Low-poly waves.** A canvas draws a moving sea whose camera follows the pointer.
4. **A target cursor.** Four brackets follow the mouse and lock on to the name, tools and buttons.
   Touch screens keep their normal behaviour.
5. **Tool icons that turn into dashed vector paths** on hover.
6. **Grid pulses** that run along the background when you move or tap.
7. **A CV pop-up.** Jobs open one at a time, and the line above each one shows where it sits on a
   career timeline.
8. **Dark and light themes.** The choice is remembered on your device.
9. **A command menu.** Press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd> to jump around or pause the motion.
10. **Link previews.** Shared links show a title, description and picture.

| Light theme | CV pop-up | Phone |
|---|---|---|
| ![The same page in its light theme](docs/home-light.jpg) | ![The CV pop-up with one job open](docs/cv.jpg) | <img src="docs/phone.jpg" alt="The home page on a phone" width="220"> |

## Quick start

You need [Node.js](https://nodejs.org) 22.23.4 or newer, and Git.

```sh
git clone https://github.com/fifthfrankie/frankieseabrook.com.git
cd frankieseabrook.com
npm ci
npm run dev
```

Open <http://localhost:4321>. Changes appear as you save.

There is nothing to configure: no environment variables, API keys or database.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site locally with live reload |
| `npm run build` | Builds the finished site into `dist/` |
| `npm run preview` | Serves the built site at <http://localhost:4321> |
| `npm test` | Builds the site and runs the browser tests |

The tests need a browser. Install it once with `npx playwright install chromium`.

## Making common changes

1. **Change a job or the About text:** edit `src/components/Panels.astro`. Write job dates like
   `Mar 2023 – Dec 2023` or `Mar 2025 – present`, because the timeline is worked out from them.
2. **Add a tool:** put a 24×24 SVG in `public/logos/`, then add a line to `src/data.ts`:

   ```ts
   ['duckdb', 'DuckDB'], // reads public/logos/duckdb.svg
   ```

   Then update the expected list in `tests/landing.spec.ts`.
3. **Change the terminal text:** edit `session` at the top of `src/pages/index.astro`.
4. **Change colours:** edit the variables under `body` and `html[data-theme="light"] body` in
   `src/layouts/Shell.astro`.

## How it fits together

Astro turns the files in `src/` into one static HTML page, a stylesheet and a small script. Netlify
serves the result. Nothing runs on a server.

```text
src/
  pages/index.astro         The home page: name, role, buttons, terminal, tool icons
  layouts/Shell.astro       Page head, themes, all shared styles, effects and the command menu
  components/Panels.astro   The About and CV pop-ups, including the CV content
  data.ts                   The list of tools
public/                     Fonts, logos, tab icon and the link preview picture
tests/                      Browser tests (Playwright)
docs/                       Pictures used in this README
STYLE.md                    Colours, type and design rules
AGENTS.md                   Notes for AI coding agents, and the reasons behind decisions
netlify.toml                Build settings, the Halfspace redirect and font caching
```

## Testing

`npm test` builds the site, serves it and checks it in Chromium. The tests cover the layout at five
screen sizes, both themes, the pop-ups, the command menu, link previews, retired addresses and each
effect, including behaviour under Reduce Motion. GitHub runs them on every pull request and on every
push to `main`.

If something is already running on port 4321, the tests use that instead of building. Stop it first
if you want to test the built site.

## Deployment

Netlify watches this repository. A pull request gets its own preview address, and a push to `main`
goes live. To host a copy elsewhere, run `npm run build` and upload `dist/` to any static host. The
`/halfspace` redirect and font caching live in `netlify.toml`, so set those up again on another host.

## Troubleshooting

1. **`Node.js … is not supported by Astro`:** update Node. With [nvm](https://github.com/nvm-sh/nvm),
   run `nvm install`, which reads `.nvmrc`.
2. **`Executable doesn't exist` when running tests:** run `npx playwright install chromium`.
3. **Halfspace gives a 404 locally:** the redirect only exists on Netlify.
4. **A changed font does not show up:** browsers keep fonts for a year. Give the new file a new name
   and update `src/layouts/Shell.astro`.
5. **The motion is distracting:** open the command menu and choose "Pause or play the motion".

## Known limitations

1. The waves and the name effect run even when a device asks for reduced motion. That was a deliberate
   choice; the command menu can pause them.
2. The command menu needs a keyboard, so touch-only devices have no way to pause the motion.
3. Short phones hide the terminal block so the page still fits one screen.
4. Missing pages show Netlify's standard 404 page.
5. The automated tests run in Chromium only.
6. `npm audit` lists issues in SVGO, which Astro installs. They affect build tools given hostile
   files; none of that code reaches the published site.

## Possible next steps

1. A 404 page in the site's own style.
2. A direct link that opens the CV, such as `/#cv`.
3. A one-line summary under the role.
4. A larger tab icon and home screen icon.

## Licence and credits

The code and content are © Frankie Seabrook, all rights reserved. You are welcome to read the code and
learn from it. Please don't republish the site, the CV or the writing as your own.

1. [Geist and Geist Mono](https://github.com/vercel/geist-font) by Vercel with basement.studio, under
   the [SIL Open Font License 1.1](public/fonts/geist-OFL.txt). The copies here are cut down to Latin
   characters.
2. Most tool logos match [Simple Icons](https://simpleicons.org). The SQL, Power BI, Qlik and SAS icons
   are simple drawings, not official logos. Product names and logos belong to their owners.
3. The target cursor was inspired by [React Bits](https://reactbits.dev) and rewritten without React.
4. Built with [Astro](https://astro.build), tested with [Playwright](https://playwright.dev) and hosted
   on [Netlify](https://www.netlify.com).
