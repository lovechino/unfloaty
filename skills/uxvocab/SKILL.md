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
   - colour: the background is a choice too. Take it from the subject, and do not fall back on cream, off-white or near-black because they feel safe. Then neutrals and one accent (`color-scheme`, `tint-shade`), readable on that background (`color-contrast`)
   - type: 5 to 7 sizes (`type-scale`), line height (`leading`), text width (`line-length`)
   - space and layout: one spacing scale (`design-token`, `whitespace`), one container and grid (`grid-system`)
   Open `references/terms/<id>.md` for the ones you are unsure about.
5. Give people something to look at. Removing the usual signs is not enough: a page with nothing wrong and nothing to see is worse than a lively one. Make at least one large visual for this subject and put it on the first screen: a drawing, a map, a diagram, live data, something to try. Give the other sections their own visuals where they help, and give controls hover, focus and pressed states. For an app screen, the visual is the state of the work: what is waiting, what is done, what is late.
6. Write it as if it goes live today, in the language of the user's request (or the one they ask for), whatever languages this skill quotes. No brackets, "placeholder" labels, empty image slots or notes to the owner on the page. For ordinary details you were not given (a name, a menu, prices, hours), write believable sample ones and keep them together in the code so they are easy to change. Never make up what could mislead: reviews, awards, years in business, customer numbers, qualifications, or a phone number or address. Leave those out (`filler-text`). Do not put a small subtitle under each heading: make the heading say it, and put instructions next to the control they explain. Make it work on a phone (`responsive-design`) and with a keyboard (`focus-indicator`, `touch-target-size`).
7. Before finishing, run `node scripts/check.mjs <page.html or http://localhost:port>`. It opens the page in Chrome or Edge and measures it against [references/slop-signs.md](references/slop-signs.md). It also finds text that is cut off or covered. Fix what it lists unless the user asked for it, run it again, and check by eye what it says a script cannot tell. If it cannot run, go through that list by hand.
8. Tell the user the main choices in two or three lines, using plain words, including the default you moved away from and why. Then list every sample detail you wrote and everything you left out, so they can replace or supply it before the page goes live.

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
