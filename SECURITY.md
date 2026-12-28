# Security

## What the skill does on your machine

Each skill in `skills/` is Markdown and JSON. `unfloaty`, `uxvocab` and `uxmotion` also have Node scripts without dependencies. `unfloaty-2d`, `unfloaty-3d` and `uxmotion` have sample code to copy. None of them collects telemetry.

- `scripts/lookup.mjs` (`unfloaty`, `uxvocab` and `uxmotion`) reads only files inside its own skill folder, plus the engine notes of `unfloaty-2d` and `unfloaty-3d` when they are installed next to it, and prints matches. It makes no network requests.
- `scripts/check.mjs` (uxvocab only) opens the one page you give it, a file or an address, in your installed Chrome or Edge and prints measurements. The browser runs headless with a temporary profile that is deleted afterwards, so your own cookies and sign-ins are not used. The page's scripts run and it loads whatever it links to, such as fonts and images, as in any browser. Results go only to the terminal. The browser's sandbox stays on unless you pass `--no-sandbox`.

## What the lab does

The lab (`lab/`) is for contributors, not for users of the skill. Its collector fetches public sources (Wikipedia, Wiktionary, Wikidata, a few external pages) at about one request per second, honours robots.txt and identifies itself with a User-Agent that links to this repository. The behaviour-test harness starts a local headless Chrome or Edge and serves pages from memory; game pages are not allowed to make network requests.

Private data (the test set, the full dataset, run results) lives in a separate private repository and never in this one. CI scans the whole git history for secrets and blocks private-data paths.

## Reporting a problem

If you find a security issue, please report it privately through GitHub's "Report a vulnerability" button on the Security tab if it is enabled for this repository. Otherwise open an issue that describes the problem without exploit details, and we will follow up.
