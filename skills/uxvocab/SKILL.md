---
name: uxvocab
description: "Fixes and checks web and app interfaces that already exist. Use when a user says how a UI should look or behave without naming the technique, or asks to check a page for text that is cut off, covered or hard to read: \"make it look modern\", \"it looks AI-generated\", \"font sizes are all over the place\", \"the text jumps while I read\", \"the like button takes a second to change\", \"nút nhỏ quá bấm hay trượt\", \"nhìn rối mắt\", \"làm cho sang hơn\". Maps the wording to precise terms with defaults, how-to steps and pitfalls: type scale, grid, colour scheme, contrast, line length, whitespace, design tokens, layout shift, skeleton screen, optimistic UI, debounce, toast, modal, focus indicator, touch target, reduced motion. Asks back when the request is too broad. Not for designing a new page from nothing. Covers Vietnamese and English phrasing."
license: CC-BY-SA-4.0 for the vocabulary data, Apache-2.0 for scripts/. See LICENSE.md
metadata:
  pack-version: "0.3.0"
  glossary-version: "v0"
  domain: "ui-ux"
  source: "https://github.com/lovechino/unfloaty"
---

# UI/UX design vocabulary

Users describe interfaces by feel ("the text jumps while I read", "nhìn rối mắt"). This skill turns the wording into a precise change to an interface that already exists, and checks it for faults. Scope: Web front-end (HTML/CSS/JS), framework-agnostic.

It is not a guide for designing a new page. In two blind tests, pages designed with earlier versions of this skill were never preferred over pages made without it. For a new page, follow the user's brief and your own design judgement. Come back here when they say what feels wrong, or to check for faults.

## Fixing or changing an existing interface

**Change only what was asked.** In our tests, repairs seldom failed to solve the problem. They failed by also changing things nobody had mentioned, about once in four. This rule comes before every value and tip in this skill.

1. Look up the user's phrase in [references/INDEX.md](references/INDEX.md), or run `node scripts/lookup.mjs "<the user's sentence>"` (`--json` for machine output, `--id=<id>` for one entry).
2. Open the matching `references/terms/<id>.md`.
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see [references/clarify.md](references/clarify.md).
5. Make the smallest change that solves it. Edit the few lines involved; do not rewrite or tidy the page. A term file describes a whole feature: take only the part the complaint needs, and avoid the listed pitfalls.
6. Compare the result with the original, line by line. For each difference ask: does the complaint need this? If not, put the original back. That includes wording, the way times and prices are written, fonts, text sizes and weights, colours, spacing, pictures, motion, ids and scripts, and any label, hint or message you added.
7. If you noticed something else worth improving, leave it as it is and mention it in your reply.
8. Check the result as described below.

If the user already used the correct term, skip the restating and implement it.

## Checking an interface for faults

1. Run `node scripts/check.mjs <page.html or http://localhost:port>`. It opens the page in Chrome or Edge at three widths. If it cannot run, look at the page at those widths yourself.
2. If the user asked you to check the page, fix what it lists as broken or hard to read, then run it again. After fixing one complaint, fix only what your change caused and tell the user about the rest.
3. It also lists signs of a generic look ([references/slop-signs.md](references/slop-signs.md)). These are observations, not faults, and many people like them. Change one only when the user says the page looks generic or AI-made, or complains about that very thing. Ask which one bothers them before changing several.

## Notes

- What the user asks for wins over this skill, including a purple gradient.
- Suggested values are starting points, not sourced rules; keep them in variables so they are easy to tune.
- Do not invent terms that are not in the index.
- Machine-readable data: [assets/glossary.json](assets/glossary.json). Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
