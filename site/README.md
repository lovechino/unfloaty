# unfloaty landing page

Source of https://lovechino.github.io/unfloaty/. Vite, GSAP (ScrollTrigger, SplitText, Flip) and Lenis. No framework.

- From this folder: `npm ci`, then `npm run dev` and open http://localhost:5199
- `npm run build` writes the static site to `dist/`

| File | What it holds |
|---|---|
| `src/engine.js` | the platformer physics; `TUNE` has every number |
| `src/draw.js` | the coyote, beetle, rocks and scenery, all drawn in code |
| `src/moon.js`, `src/home.css` | the game at the top: a still picture first, then Moonhop from `demos/moonhop/` over it. On phones, with data saver or reduced motion it loads only when Play is pressed |
| `src/compare.js` | the recorded side-by-side replays |
| `src/leap.js` | the big moment: scrolling moves game time through one late jump |
| `src/agent.js` | three looping windows: find the word, ask back, test by playing |
| `src/stomp.js` | tap a beetle, the coyote stomps the vague word |
| `src/night.js` | the moon and howl at the end |
| `src/motion.js` | runs loops only in view; the nav pause button stops them all |
| `src/main.js` | scroll scenes, interface fixer, install tabs |

Facts on the page come from the main README; change both together. GSAP is a dependency under its own free licence, not MIT.

## Live site

https://lovechino.github.io/unfloaty/ is served by GitHub Pages from the `gh-pages` branch of `lovechino/unfloaty`. That branch holds only the contents of `dist/`. To update it, build, replace the branch's files with `dist/`, commit and push.

- `vite.config.js` adds the structured data, font preloads, word list and sitemap at build time.
- `agent-files.js` writes `index.md`, `llms.txt`, `llms-full.txt`, `terms.json` and `terms/*.md` from the skills in this repository (`../skills`). Rebuild after the glossary changes.
- `public/moon.webp` and `public/moon-phone.webp` are the first frame of the game at the top. Capture them again if that view changes: 1920 x 820, and 400 x 800 at 1.75 pixel ratio.
- `og.html` draws the share image; capture it at 1200 x 630 into `public/og.png`.
- Update `softwareVersion` in `vite.config.js` when a new npm version ships.
