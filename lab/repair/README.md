# Repair test

Does uxvocab help an agent fix a page that already exists? There are three sets of small pages: 16, 16 and 32 (`--set 1`, `2` or `3`, the default), each page with one known problem and a plain complaint. A model repairs each page 3 times with the skill and 3 times without. A script opens every result in a real browser and acts like the person who complained.

```console
npm run repair -- gate                          # are the checks right? no model, no cost
npm run repair -- build --out .cache/repair/r3  # dry run: writes the requests, says the most it could cost
npm run repair -- build --out .cache/repair/r3 --run --max-usd <limit>
npm run repair -- score --out .cache/repair/r3
```

An attempt passes when both are true:

1. **The problem is gone.** The check does what the visitor would do: tap 17 px off the middle, reload while writing, scroll behind an open window, let the server fail.
2. **The rest is as it was.** No text or picture is gone, and at most 10% of the texts look different, apart from what the repair has to touch.

Sets 2 and 3 are strict about the second point, because set 1 showed that this is where repairs go wrong. One text with another colour, font, size, weight, alignment or box is enough to fail, and so is new text the repair does not need.

## Rule, set before any run

A case goes to the side with more passes. "Better" or "worse" needs a sign test over the cases under 5%, for example 6 cases better and none worse. If the model already passes 85% without the skill, the report says that there was little room to improve.

## The final test, set 3

Written after the skill's repair rule was final. It has 32 new pages and a third side, which gets no skill but one sentence: "Change only what was asked; leave everything else exactly as it is." It answers two questions, in this order:

1. Does the skill beat no skill?
2. Only if it does: does it also beat the one sentence?

Each needs a sign test over the 32 cases under 5%. If the answer to the second is "not shown", we say that one sentence may do as well. This is the last test of this version of the rule: whatever comes out is what we report.

### Result, 27 December 2026

1. Does the skill beat no skill? **Yes.** 2. Does it beat one sentence? **Not shown.** MiniMax M3.1 Flash, 288 answers, $0.17.

| | Without | One sentence | With skill |
|---|---|---|---|
| Repaired, and the rest unchanged | 44 of 96 | 68 of 96 | 72 of 96 |
| Problem gone | 96 of 96 | 95 of 96 | 89 of 96 |
| Rest unchanged | 44 of 96 | 69 of 96 | 75 of 96 |

| Compared, case by case | Better | Worse | Same | Chance of luck |
|---|---|---|---|---|
| Skill against nothing | 16 | 4 | 12 | 1.2% |
| Skill against one sentence | 9 | 6 | 17 | 61% |
| One sentence against nothing | 13 | 2 | 17 | 0.7% |

The model solves these problems without help. The gain comes from leaving the rest of the page alone, and one sentence brings most of it. The skill solved slightly fewer problems than the other sides: 3 of its answers held no usable page, all 3 repairs of a running line of text kept it moving, and one repair changed nothing.

Reading the failures, we fixed two checks: one demanded fewer requests to the server although the complaint was only about the price shown (this had failed 3 repairs without help and 1 with the sentence), and one moved the mouse from one hint straight into the next (this had failed 1 repair with the skill). The first scoring gave 41, 67 and 71 passes. Counting the pages that could be rescued from the 3 unusable answers gives the skill 74 passes. Both answers stay the same in every version.

## Motion pilot, 28 December 2026

A skill for motion on web pages is planned. `--set motion` asked a question before writing it: is there anything left for a skill to do? 24 new pages, 13 topics, one annoying movement each: a drawer that takes forever, a note that is gone at once when closed, a page that fights the wheel. A model repairs each page 3 times without help and 3 times with the one sentence from the final test. No skill takes part.

```console
npm run repair -- gate --set motion             # about 3 minutes; --part 1/3 for a third
npm run repair -- build --set motion --out .cache/repair/motion
```

Rule, set before the run. Only the side with the sentence decides:

- It passes 85% or more: there is too little room, and we do not write this skill.
- Otherwise a topic is worth a place in the skill when at least a third of its attempts fail.

With 3 to 6 attempts per topic this is a rough choice, not a measurement. The pages are used up afterwards and never count as proof for the skill. The complaints are our own wording, not collected from users.

The checks watch the page frame by frame in Chrome or Edge, so any technique may solve the complaint. They cannot tell whether a movement looks good, and they do not measure smoothness: for a stuttering page they check that only properties change that the browser can move without a new layout. Other browsers are not covered. When the computer is busy and frames are dropped, a check runs again, up to 3 times.

### Result

**There is room by the rule, but only in a few topics.** MiniMax M3.1 Flash, 144 answers, $0.10.

| | Without | One sentence |
|---|---|---|
| Repaired, and the rest unchanged | 37 of 72 (51%) | 52 of 72 (72%) |
| Problem gone | 54 of 72 (75%) | 61 of 72 (85%) |
| Rest unchanged | 46 of 72 (64%) | 61 of 72 (85%) |

| Topic | Passed with the sentence | Worth a place |
|---|---|---|
| layout-animation | 1 of 6 | yes |
| pause-control | 0 of 3 | yes |
| stagger | 3 of 6 | yes |
| view-transition | 3 of 6 | yes, but it rests on one page and a strict check |
| scroll-hijacking | 4 of 6 | yes, but one of the two failures is debatable |
| easing, interruptible-animation, auto-height, scroll-reveal | 5 of 6 each | no |
| motion-duration, exit-transition, compositor-animation, scroll-snap | all | no |

**Checks corrected after the answers were read.** The first score was 48 of 72. Reading every failure showed mistakes in our checks, and we fixed those: a smaller bob counted as no movement, and slow bobs were not watched for whole rounds (buoy-bob); in a cross-fade the hidden copy of the words was looked at (room-change); hiding a sheet that was already out of sight counted as removed text (ticket-sheet); a dimmed row counted as gone (chore-list, no change to the score). The gate was run again and all answers were graded again. With the first score easing also had a place; now it has not. The verdict is the same.

**Failures we left as they are, although one could argue.** Three form-steps repairs fade in from nothing without the wait, so the box is empty for less than a tenth of a second. One repair has its last pie after 1.1 seconds instead of 1. One removed the drift but still moves 360 px for one turn of the wheel. One changed a background colour by a shade nobody can see. If all six passed it would be 58 of 72 (81%), still under 85%, and only layout-animation, pause-control and stagger would keep a place.

**What the failures are.** In 9 of the 20 the problem was gone but something else had changed, such as bigger names, a photo counter or new buttons. That is a lack of restraint, not of knowledge about motion. In 11 the problem was not solved.

**The other way round, some passes are too kind.** The comparison of the rest sees words, colours, type and borders. It does not see padding or position, or words that appear only after a click.

## The final motion test

Run once, on 28 December 2026: see the result below. `--set motion-final` decides whether the draft skill `uxmotion` is released. It has 32 new pages, half English and half Vietnamese, on the five topics that the pilot chose: layout-animation (7), view-transition (7), pause-control, stagger and scroll-hijacking (6 each). The pages, complaints and checks were written by a session that had not read the skill, its examples, its code or its tests.

```console
npm run repair -- gate --set motion-final             # --part 1/4 for a quarter
npm run repair -- build --set motion-final --out .cache/repair/motion-final
```

**Three sides**, 3 attempts each, 288 requests: no help, the one sentence from the final test of uxvocab, and the skill. The skill side gets what an agent could open: SKILL.md, the references and the two code files.

**Rule, set before the run**, the same as for set 3:

1. Does the skill beat no skill?
2. Only if it does: does it also beat the one sentence?

Each needs a sign test over the 32 pages under 5%. If the answer to the first is no, the skill has failed this test. If the answer to the second is "not shown", we say that one sentence may do as well.

**The pages are locked.** After the run no page, complaint, check or limit changes, except for a proven mistake in a check. Such a mistake is reported with the score before and after, for all three sides. The skill is not changed because of these pages and then measured with them again.

### Limits, decided before the run

| What | Limit | Why |
|---|---|---|
| Blank moment between two views | 120 ms | A tenth of a second and one frame. Blank means that old and new view together show less than 20% (opacity times visible part). A short fade from nothing without a wait therefore passes; in the pilot it failed. |
| Things that change places | seen on the way | No thing may cover more than 60% of its way from one frame to the next. A hop of a few pixels at the new place does not count as moving there. A view transition needs its own name for every thing that moves, and has to last 80 ms. |
| Any change after a press | 1200 ms | Later than that it is a new annoyance. |
| Items that trickle in | 1100 ms | All of them can be read within a second, plus a tenth for measuring. In the pilot 1.1 seconds failed. No effect at all passes. |
| A show that is held | 15 seconds | The clocks of the page run five times as fast, so a slower show is not taken for a still one. |
| One turn of the wheel | 40 to 260 px | Browsers move 100 to 120 px. Three quick turns must add up. |
| One press of an arrow key | 15 to 200 px | Browsers move 40 px. |
| Drift | 12 px | What the page may still move half a second after the wheel. |
| A shade nobody can see | 3 of 255 | Colours that differ by no more in red, green and blue count as the same. In the pilot such a change failed. |

What counts as holding a show, on a tablet: something visible can be pressed and it then stands still, or nothing moves by itself and everything can still be reached. A tap on the slide itself counts too, even without a hint. Stopping under the mouse does not count, nor does holding a finger down. New buttons are allowed, a counter such as "1 / 3" is not.

What the checks do not see: whether a movement looks good or is smooth, padding and position of the rest of the page, words that appear only after a press, reduced motion, and other browsers than Chrome and Edge.

### Result, 28 December 2026

MiniMax M3.1 Flash, 288 answers, $0.245. **Both questions: yes.** The skill makes repairs better, and more so than the one sentence.

| | Without | One sentence | With skill |
|---|---|---|---|
| Repaired, and the rest unchanged | 36 of 96 (38%) | 62 of 96 (65%) | 90 of 96 (94%) |
| Problem gone | 71 of 96 (74%) | 74 of 96 (77%) | 91 of 96 (95%) |
| Rest unchanged | 38 of 96 (40%) | 73 of 96 (76%) | 95 of 96 (99%) |

| Compared, page by page | Better | Worse | Same | Chance of luck |
|---|---|---|---|---|
| 1. Skill against nothing | 26 | 2 | 4 | under 0.1% |
| 2. Skill against one sentence | 15 | 2 | 15 | 0.2% |

| Topic | Without | One sentence | With skill | Of |
|---|---|---|---|---|
| layout-animation | 3 | 6 | 20 | 21 |
| pause-control | 3 | 10 | 17 | 18 |
| stagger | 9 | 14 | 18 | 18 |
| scroll-hijacking | 8 | 12 | 15 | 18 |
| view-transition | 13 | 20 | 20 | 21 |

The rule is about all 32 pages together; the topics are too small to judge alone. For view-transition the one sentence did as well as the skill.

**How sure is it?** All answers were scored twice, with the same verdict on each of the 288. No page or check was changed. We read the failures that could be mistakes of a check and found none that favours the skill. As a stress test after the run, we let the debatable failures of the other two sides pass (an item crossed out instead of removed, an empty moment of 132 ms, an answer that was cut off, a wheel that moves nothing) and forgave them all added words, but not the skill. Its lead over the one sentence stayed under 5% (3.5%).

**What went wrong with the skill, 6 of 96:**

- Two answers added scroll snapping, which pulls the page back after a turn of the wheel. The skill itself suggests it as an option in `scroll-hijacking`: that advice is bad.
- One kept part of the old wheel code, one added a sentence of its own, one changed a letter in a Vietnamese word, and in one a row still jumped.

**What this does not show:** whether it holds for other models, for real projects instead of small pages, or for motion outside these five topics. The skill was in the prompt from the start, so nothing is known about whether an agent opens it when it should. Its word lookup finds the topic for only 3 of these 32 complaints (and a wrong one for none).

**Changed since, in 0.5.0, and not tested with a model:** the advice on scroll snapping is gone, and SKILL.md says what to do when the lookup finds nothing. The lookup was improved on other sentences and then tried once on these complaints: 8 of 32, and none wrong. Whoever wrote it had read about half of the complaints while checking the failures above.

## Why the checks can be trusted

`gate` runs each check on the page as given (must fail), on good repairs (must pass) and on plausible but wrong repairs (must fail), such as an undo button that vanishes after a second. In sets 2 and 3 and in both motion sets it also tries overdone repairs, which solve the problem but also change something else: they must fail on the second point only. CI runs it too.

## Result of set 1, 27 December 2026

Not shown. MiniMax M3.1 Flash, 96 answers, $0.11.

| | Without | With skill |
|---|---|---|
| Repaired, and the rest unchanged | 31 of 48 | 34 of 48 |
| Problem gone | 44 of 48 | 45 of 48 |
| Rest unchanged | 35 of 48 | 35 of 48 |

5 cases better with the skill, 3 worse, 8 the same (p = 73%). The model solves these problems without help. What it does badly, with or without the skill, is leaving the rest of the page alone.

Two answers with the skill held no usable page and count as failures. Reading the failures showed four mistakes in our checks, which we then fixed: hours written as "8 am" counted as missing, a date field counted as a field that Tab cannot reach, one check relied on an attribute name that a repair may change, and an undo button that was in the page but hidden was ignored. The first scoring gave 30 and 33 passes, 5 better and 3 worse, with the same verdict. The rule did not change.

After this run the skill's main rule for repairs became "change only what was asked". Set 1 led to that rule, so it cannot measure it. Set 2 was written for that.

## Result of set 2, 27 December 2026

Not shown, but promising. MiniMax M3.1 Flash, 96 answers, $0.06.

| | Without | With skill |
|---|---|---|
| Repaired, and the rest unchanged | 28 of 48 | 39 of 48 |
| Problem gone | 46 of 48 | 48 of 48 |
| Rest unchanged | 28 of 48 | 39 of 48 |

6 cases better with the skill, 1 worse, 9 the same (p = 12.5%). With one case worse, the rule needs 8 better. Nearly the whole difference is in leaving the rest of the page alone.

We again read the failures and fixed the checks: a transparent border counted as a new look, a title split over two elements was not found or not compared, and a reworded message counted as gone. The first scoring gave 27 and 39 passes, with the same cases better and worse. One judgement call was left as it was: when a letter is set to the left, moving its signature along with it counts as an extra change. Allowing it would give 7 better and 1 worse (p = 7%), still not enough.

Do not change the skill because of set 2 and then measure it with set 2, and do not add attempts to this run until it passes. A new claim needs new pages.

## Limits

- The person who wrote the cases also maintains the skill, and each case is about something the glossary covers. It shows whether the skill helps with those problems, not with every problem.
- The model cannot open files here, so it gets all 32 term files. That is the best case: a real agent has to find the right one. On these complaints the lookup script alone found the right term for 1 of 16. Do not tune the lookup or the skill on these complaints and then use them as a measurement.
- A skill that wins on set 2 may win only because it says "change only what was asked". A one-line instruction might do the same; set 3 compares the two.
- One model, one answer per request, no tools: an agent that can look at its own result may do better.
- A side effect that the comparison of texts and pictures does not see, such as a changed margin, is not counted.
