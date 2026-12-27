---
name: uxvocab
description: "Designs and fixes web and app interfaces so they look intentional instead of generic or AI-made. Use when creating a page, screen, component or landing page, or when a user says how a UI should look or behave without naming the technique: \"make it look modern\", \"it looks AI-generated\", \"font sizes are all over the place\", \"the text jumps while I read\", \"the like button takes a second to change\", \"nút nhỏ quá bấm hay trượt\", \"nhìn rối mắt\", \"làm cho sang hơn\". Maps the wording to precise terms with defaults, how-to steps and pitfalls: type scale, grid, colour scheme, contrast, line length, whitespace, design tokens, layout shift, skeleton screen, optimistic UI, debounce, toast, modal, focus indicator, touch target, reduced motion. Includes a checklist of common AI-design signs to avoid. Asks back when the request is too broad. Covers Vietnamese and English phrasing."
license: CC-BY-SA-4.0 for the vocabulary data, Apache-2.0 for scripts/. See LICENSE.md
metadata:
  pack-version: "0.2.0"
  glossary-version: "v0"
  domain: "ui-ux"
  source: "https://github.com/lovechino/unfloaty"
---

# UI/UX design vocabulary

Users describe interfaces by feel ("make it look modern", "nhìn rối mắt"). Left alone, a model fills the gaps with the average template: violet gradient, default font, three identical cards, invented testimonials. This skill turns the wording into precise design decisions. Scope: Web front-end (HTML/CSS/JS), framework-agnostic.

## Creating a new page, screen or component

1. Work out the subject, the audience and the one main action. If the project already has tokens or components, reuse them and skip steps 3 and 4.
2. If a missing answer would change the whole design (no idea what the product is, or only "make it modern"), ask one short question from [references/clarify.md](references/clarify.md). Otherwise choose, and say what you chose.
3. Name the default before you design. Say in one line what most pages for this kind of subject look like: first screen, layout, colour, type. Then build something else, starting from a fact about this subject: what people come to do, the material, the place, the hour it is used. Give the reason in one sentence; if the page would suit another business after changing the name, choose again. The opposite of the default (dark instead of light, empty instead of busy) is a default too. This is about the look and the structure of the page: keep forms, links, labels and controls where people expect them. If the user described the look, follow that instead.
4. Write the design decisions before the code, as CSS variables, each with a reason tied to the subject:
   - colour: neutrals plus one accent (`color-scheme`, `tint-shade`), readable on its background (`color-contrast`)
   - type: 5 to 7 sizes (`type-scale`), line height (`leading`), text width (`line-length`)
   - space and layout: one spacing scale (`design-token`, `whitespace`), one container and grid (`grid-system`)
   Open `references/terms/<id>.md` for the ones you are unsure about.
5. Build it with real content about the subject. Do not put a small subtitle under each heading: make the heading say it, and put instructions next to the control they explain. Mark missing facts clearly instead of inventing them (`filler-text`). Make it work on a phone (`responsive-design`) and with a keyboard (`focus-indicator`, `touch-target-size`).
6. Before finishing, run `node scripts/check.mjs <page.html or http://localhost:port>`. It opens the page in Chrome or Edge and measures it against [references/slop-signs.md](references/slop-signs.md). It also finds text that is cut off or covered. Fix what it lists unless the user asked for it, run it again, and check by eye what it says a script cannot tell. If it cannot run, go through that list by hand.
7. Tell the user the main choices in two or three lines, using plain words, including the default you moved away from and why, and list any content they still need to supply.

## Fixing or changing an existing interface

1. Look up the user's phrase in [references/INDEX.md](references/INDEX.md), or run `node scripts/lookup.mjs "<the user's sentence>"` (`--json` for machine output, `--id=<id>` for one entry).
2. Open the matching `references/terms/<id>.md`.
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see [references/clarify.md](references/clarify.md).
5. Change only what the request covers, follow "How to implement" and avoid the listed pitfalls.

If the user already used the correct term, skip the restating and implement it.

## Notes

- What the user asks for wins over this skill, including a purple gradient.
- Suggested values are starting points, not sourced rules; keep them in variables so they are easy to tune.
- Do not invent terms that are not in the index.
- Machine-readable data: [assets/glossary.json](assets/glossary.json). Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
