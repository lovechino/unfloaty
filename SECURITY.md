# Security

## What the skill does on your machine

Each skill (`skills/unfloaty/`, `skills/uxvocab/`) is Markdown, JSON and one Node script, `scripts/lookup.mjs`. The script reads only files inside the skill folder and prints matches. It has no dependencies, makes no network requests and collects no telemetry.

## What the lab does

The lab (`lab/`) is for contributors, not for users of the skill. Its collector fetches public sources (Wikipedia, Wiktionary, Wikidata, a few external pages) at about one request per second, honours robots.txt and identifies itself with a User-Agent that links to this repository. The behaviour-test harness starts a local headless Chrome or Edge and serves pages from memory; game pages are not allowed to make network requests.

Private data (the test set, the full dataset, run results) lives in a separate private repository and never in this one. CI scans the whole git history for secrets and blocks private-data paths.

## Reporting a problem

If you find a security issue, please report it privately through GitHub's "Report a vulnerability" button on the Security tab if it is enabled for this repository. Otherwise open an issue that describes the problem without exploit details, and we will follow up.
