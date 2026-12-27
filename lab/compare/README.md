# Before/after comparison

Does a skill make the result better for the person who asked? The behaviour tests in `lab/eval` answer that for game mechanics. This folder covers what those tests cannot see: how a game or page looks, plays and reads. It also checks whether an agent picks the right skill in the first place.

## How it works

1. **Build.** Every request in `prompts.json` is sent twice to the same model. The two requests are identical, except that one includes the skill and its term files (all of them for a game; for a page, those the skill names or its lookup finds).
2. **Pick, without knowing.** `sheet` makes a page that shows each pair side by side, in random order, with the skill on the left in half of them. You choose left, right or the same. Don't open `key.json` before you finish.
3. **Score.** Your picks decide. What a script can measure (signs of generic design, whether the game runs) is listed below them to explain the result, never to overrule it. A side that produced no usable page loses that pair.

The rule is fixed before the run: "better" needs a split that would happen by chance less than 5% of the time, and neither games nor pages may do worse. With 16 pairs and no ties that means 13 wins. With 8 pairs it means at least 6 wins and no loss. Anything less is reported as "not shown".

## Commands

```
npm run compare -- build --out .cache/compare/r1          # dry run: writes the requests, sends nothing
npm run compare -- build --out .cache/compare/r1 --run    # sends them through OpenRouter; needs OPENROUTER_API_KEY
npm run compare -- sheet --out .cache/compare/r1          # then open .cache/compare/r1/sheet/index.html
npm run compare -- score --out .cache/compare/r1 --answers answers.json
npm run compare -- routing --out .cache/compare/r1 [--run]
```

`--run` costs money. It refuses to start when the run could cost more than `--max-usd` (default 1). Results are saved one by one, so the same command continues an interrupted run. `--only g-mole,p-pho` uses a few prompts. `--set 2` uses `prompts-2.json`: 8 new pages, written after the first set had been used to change the skill. Give the same `--set` to `build`, `sheet` and `score`.

`sheet` and the game checks need `npm run harness:fetch` first.

To compare results from another agent, skip `build` and put your own files in `<run>/outputs/`: `<prompt id>.without.html` and `<prompt id>.with.html`.

## Limits

- `build` pastes the skill into one request. The model cannot run the skill's scripts, ask a question or look at its own result, so an agent with tools may do better or worse.
- `routing` asks a model to choose from short descriptions. Real apps may present skills differently.
- uxvocab no longer covers new pages, so the page prompts here do not test what it is for. Repairs, starting from a page and a complaint, have their own test: [lab/repair](../repair/README.md).
- One person's picks are one person's taste.
- `used_to_tune` in a prompt file is false while its prompts are fresh (neither set is fresh any more). Set it to true as soon as a skill is changed because of what they showed. After that they only guard against getting worse; a new claim needs new prompts.
- Result pages are model output. The sheet runs them in a sandbox without network access.
