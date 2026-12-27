# Checker test

How good is uxvocab's page checker (`skills/uxvocab/scripts/check.mjs`)? It opens a page and lists faults that nobody complained about. This test has two parts.

```console
npm run checker -- gate                            # are the test's own checks right? (--part 1/3 for a third)
npm run checker -- measure                         # part 1: what the checker finds. No model, no cost, about 5 minutes
npm run checker -- build --out .cache/checker/c1   # part 2, dry run: writes the requests, says the most it could cost
npm run checker -- build --out .cache/checker/c1 --run --max-usd <limit>
npm run checker -- score --out .cache/checker/c1
```

## The pages

There are two sets (`--set 1` or `2`, the default). Each has:

- 24 small pages with one hidden fault each: 8 with text cut off, 8 with text covered, 8 with text too pale to read.
- The same 24 pages without the fault. The text is identical; only the style differs.
- 12 clean pages (16 in set 2) that look suspicious but are fine: dots at the end of a long title, a table that scrolls sideways, a closed menu, a pale button that is switched off.

They were written from what a visitor would notice, before looking up how the checker works.

`see.mjs` decides whether a text can be read, and shares no method with the checker. It takes one picture of the screen as it is and one with the letters made invisible. The difference is the ink that really shows. A text passes when enough ink of every word shows with enough contrast, on a phone and on a large screen, somewhere while scrolling.

## Part 1: what the checker finds

A fault counts as found when the checker raises the right alarm and does not raise it on the same page without the fault. All measured on 27 December 2026.

| | Version 0.3.1 | Improved | Improved |
|---|---|---|---|
| Pages | set 1 | set 1 (known) | **set 2 (new)** |
| Cut off | 5 of 8 | 8 of 8 | 7 of 8 |
| Covered | 0 of 8 | 8 of 8 | 8 of 8 |
| Too pale | 6 of 8 | 8 of 8 | 5 of 8 |
| **Found** | **11 of 24** | 24 of 24 | **20 of 24** |
| False alarms | 0 of 36 | 0 of 36 | 1 of 40 |

On set 2, version 0.3.1 finds 9 of 24 with 2 false alarms.

The number that counts is the one for set 2. Set 1 showed what to improve, so a good score there proves little. Set 2 was written and committed before the checker's code was touched, and the improved checker ran on it once. The same author wrote both sets and the checker, so this is not a fully independent test.

What it still missed on set 2:

- a line moved off the screen with `transform`, because carousels do that on purpose;
- text made pale by `filter: opacity()` or by a half transparent layer on top;
- a pale table heading. It did not see the background colour of table rows, which also caused the one false alarm. This was fixed after the measurement; the table above keeps the score as measured.

Small pages do not show everything. On our own website the improved checker first raised 11 false alarms, about letters in the middle of an animation and a see-through canvas. Those are fixed. Among pages that a model had made for an earlier test, it found a real fault nobody had noticed: a time label lying over a word.

CI runs both sets and fails when the checker finds fewer faults than measured here or raises a false alarm.

## Part 2: does it help a model? Not run yet

A model gets each of the 24 pages of set 2 and is asked to check it and fix what is wrong, 3 times for each side:

1. the page only;
2. the page and one sentence: "Look for text that is cut off, covered by something else or hard to read, on a phone as well as on a large screen.";
3. the page and what the checker printed.

An attempt passes when every text can be read and nothing else has changed, judged as in the [repair test](../repair/README.md). All sides are told to change only what is wrong.

Rule, set before any run: a page goes to the side with more passes. 1. Does the report beat the page alone? 2. Only if so: does it also beat the sentence? Each needs a sign test over the 24 pages under 5%.
