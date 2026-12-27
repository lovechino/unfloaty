# Checker test

How good is uxvocab's page checker (`skills/uxvocab/scripts/check.mjs`)? It opens a page and lists faults that nobody complained about. This test has two parts.

```console
npm run checker -- gate                            # are the test's own checks right? (--part 1/3 for a third)
npm run checker -- measure                         # part 1: what the checker finds. No model, no cost, a few minutes
npm run checker -- build --out .cache/checker/c1   # part 2, dry run: writes the requests, says the most it could cost
npm run checker -- build --out .cache/checker/c1 --run --max-usd <limit>
npm run checker -- score --out .cache/checker/c1
```

## The pages

- 24 small pages with one hidden fault each: 8 with text cut off, 8 with text covered, 8 with text too pale to read.
- The same 24 pages without the fault. The text is identical; only the style differs.
- 12 clean pages that look suspicious but are fine: dots at the end of a long title, a table that scrolls sideways, a closed menu, a pale button that is switched off.

They were written from what a visitor would notice, without looking up how the checker works. The author had worked on the checker before, so this is not fully independent.

`see.mjs` decides whether a text can be read, and shares no method with the checker. It takes one picture of the screen as it is and one with the letters made invisible. The difference is the ink that really shows. A text passes when enough ink of every word shows with enough contrast, on a phone and on a large screen, somewhere while scrolling.

## Part 1: what the checker finds

27 December 2026, version 0.3.1. A fault counts as found when the checker raises the right alarm and does not raise it on the same page without the fault.

| Fault | Found |
|---|---|
| Cut off | 5 of 8 |
| Covered | 0 of 8 |
| Too pale | 6 of 8 |
| **All** | **11 of 24** |

False alarms: none on the 36 clean pages. On 24 of them it did make a remark about style, such as uneven spacing; those are not counted as faults.

What it misses, and why:

- **Covered text.** It looks at five points on the first line, needs at least two of them covered, and leaves text alone that is covered from end to end, because that is usually a hidden slide. A badge over the last word, or a block over a whole line, gets through.
- **Text that is cut away completely,** such as the last steps in a panel that is too short or a table column outside its box, and cuts made with a slanted edge.
- **Pale text on a picture or a colour gradient.** It counts these as "could not measure" and raises no alarm.

These pages are now known. If the checker is improved with them, a new set of pages has to show whether it really got better.

## Part 2: does it help a model? Not run yet

A model gets each of the 24 pages and is asked to check it and fix what is wrong, 3 times for each side:

1. the page only;
2. the page and one sentence: "Look for text that is cut off, covered by something else or hard to read, on a phone as well as on a large screen.";
3. the page and what the checker printed.

An attempt passes when every text can be read and nothing else has changed, judged as in the [repair test](../repair/README.md). All sides are told to change only what is wrong.

Rule, set before any run: a page goes to the side with more passes. 1. Does the report beat the page alone? 2. Only if so: does it also beat the sentence? Each needs a sign test over the 24 pages under 5%.
