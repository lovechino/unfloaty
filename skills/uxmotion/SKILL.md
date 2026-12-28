---
name: uxmotion
description: "Fixes movement on web pages that already exist, for five complaints that are easy to repair wrongly: items that jump when a list is sorted, filtered or shortened (\"I lose track of the row\"), slideshows and tickers that cannot be stopped (\"I cannot finish reading\"), items that trickle in one by one (\"mãi mới hiện đủ\"), a blank flash between two views (\"đổi tab là chớp trắng\"), and pages that take over scrolling (\"the page fights my scroll wheel\", \"cuộn bị trôi\"). Maps the wording to layout animation, pause control, stagger, view transition or scroll hijacking, with steps, starting values and pitfalls. Asks back when the request is too broad. Not for designing new animations, for game feel (unfloaty), or for layout, colour and text (uxvocab). Covers Vietnamese and English phrasing."
license: CC-BY-SA-4.0 for the vocabulary data, Apache-2.0 for scripts/ and assets/code/. See LICENSE.md
metadata:
  pack-version: "0.5.0"
  glossary-version: "v0"
  domain: "web-motion"
  source: "https://github.com/lovechino/unfloaty"
---

# Web motion vocabulary

Users describe movement by feel ("I lose track of the row when the list is sorted", "đổi tab là chớp trắng"). This skill turns the wording into a precise change to a page that already exists. Scope: Web front-end (HTML/CSS/JS), without a framework or animation library.

It covers 5 topics: `layout-animation`, `pause-control`, `stagger`, `view-transition`, `scroll-hijacking`. In a small test these were the ones that one small model often repaired wrongly. For other motion requests, such as speed or easing, use your own judgement and keep the first rule below.

**Change only what was asked.** Almost half of the failed repairs in that test had solved the problem and then changed something else: bigger names, a photo counter, extra buttons. This rule comes before every value and tip in this skill.

## Workflow

1. Look up the user's phrase in [references/INDEX.md](references/INDEX.md), or run `node scripts/lookup.mjs "<the user's sentence>"` (`--json` for machine output, `--id=<id>` for one entry). The script misses many free wordings: when it finds nothing, choose from the 5 topics yourself.
2. Open the matching `references/terms/<id>.md`. For lists that reorder and for changing views there is also tested code in [assets/code/](assets/code/README.md).
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see [references/clarify.md](references/clarify.md).
5. Say to yourself what the control did before: which item goes where, what is shown at the end. The repair must end in the same state. Only the way there changes.
6. Make the smallest change that solves it. Edit the few lines involved; do not rewrite or tidy the page.
7. Compare with the original, line by line. For each difference ask: does the complaint need this? If not, put the original back. That includes wording, sizes, colours, borders, spacing, and any label, counter, hint or button you added.
8. Try it as a visitor would: press twice quickly, press again halfway, use a phone width, and turn on reduced motion. With reduced motion the page must still end in the right state.

If you noticed something else worth improving, leave it as it is and mention it in your reply.

## Notes

- Suggested values are starting points, not sourced rules; keep them easy to tune.
- "The animations make me dizzy" and text that jumps while a page loads belong to the `uxvocab` skill (reduced motion, layout shift).
- Do not invent terms that are not in the index.
- Machine-readable data: [assets/glossary.json](assets/glossary.json). Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
