# unfloaty

**Say what feels wrong. Get the technique that fixes it.** Skills for coding agents that turn vague requests into precise techniques with sensible defaults, and ask when your words could mean more than one thing. English and Vietnamese.

| Skill | Use it for | Example |
|---|---|---|
| `uxvocab` | Fixing and checking web or app interfaces you already have | "the text jumps while I read" → layout shift, "buttons are too small" → touch target size |
| `uxmotion` | Fixing movement on web pages you already have: five complaints that are easy to repair wrongly | "I lose track of the row when I sort" → layout animation, "the page fights my scroll wheel" → scroll hijacking |
| `unfloaty`, with `unfloaty-2d` or `unfloaty-3d` | Game feel in platformers and action games. The second skill adds engine notes and code: Phaser and Godot for 2D, Godot and Roblox for 3D (small so far) | "the jump misses at the edge" → coyote time, "hits feel weak" → hitstop |

[![ci](https://github.com/lovechino/unfloaty/actions/workflows/ci.yml/badge.svg)](https://github.com/lovechino/unfloaty/actions/workflows/ci.yml)
![code: Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-blue)
![vocabulary: CC BY-SA 4.0](https://img.shields.io/badge/vocabulary-CC%20BY--SA%204.0-lightgrey)
![node: >=24.2](https://img.shields.io/badge/node-%3E%3D24.2-green)

## What it does

You describe how something should look or feel. The skill names the technique, with suggested values, and asks back when the request is too broad. `uxvocab` and `uxmotion` work on pages that already exist; they don't design new ones ([why](#does-it-actually-help)).

Behind each skill is a lookup script. For `unfloaty`:

```
$ node scripts/lookup.mjs "vừa rơi khỏi mép bấm nhảy mà không nhảy"
0.90  coyote-time  (Coyote time)  match: "mép + nhảy + rơi"  → references/terms/coyote-time.md
0.65  jump-buffer  (Jump buffer)  match: "nhảy + không nhảy"  → references/terms/jump-buffer.md

$ node scripts/lookup.mjs "hits feel weak"
1.00  hitstop  (Hitstop)  match: "hits feel weak"  → references/terms/hitstop.md

$ node scripts/lookup.mjs "make it feel better"
1.00  game-feel  (Game feel)  [too broad: ask back]  match: "make it feel better"  → references/clarify.md
```

The agent then opens the term's file: what the technique is, how to implement it, common mistakes, and when to ask you first. Vietnamese typed without diacritics works too.

## Install

With npm and Node 24.2 or newer. In a terminal it asks where to install and which parts you want:

```
npx unfloaty init
```

Or say it directly, which is what a coding agent should do:

```
npx unfloaty init --target game --dim 3d
npx unfloaty init --target web
```

Add `-g` to install for all your projects. `update`, `uninstall` and `list` work the same way, and it never overwrites your own files. All options: [packages/unfloaty/README.md](packages/unfloaty/README.md).

The other ways below run inside your project.

With the [skills CLI](https://github.com/vercel-labs/skills), for most coding agents:

```
npx skills add lovechino/unfloaty --skill uxvocab --skill uxmotion
npx skills add lovechino/unfloaty --skill unfloaty --skill unfloaty-2d
```

With the GitHub CLI (`gh skill` is in preview), naming your agent, for example `opencode`, `gemini-cli`, `codex`, `cursor` or `claude-code`:

```
gh skill install lovechino/unfloaty uxvocab --agent opencode
```

Install `uxmotion` the same way. For a game, install `unfloaty` and then `unfloaty-2d` or `unfloaty-3d` the same way.

As a Claude Code plugin with every skill, or with one part (`unfloaty-game-2d`, `unfloaty-game-3d` or `unfloaty-web`):

```
/plugin marketplace add lovechino/unfloaty
/plugin install unfloaty@unfloaty
```

The `/plugin` commands need Claude Code in a terminal. In the Claude desktop app, use one of the other ways, then start a new session.

<details>
<summary>By hand</summary>

Copy `skills/uxvocab/`, `skills/uxmotion/`, or `skills/unfloaty/` together with `skills/unfloaty-2d/` or `skills/unfloaty-3d/`, into your project:

- Claude Code: `.claude/skills/`
- Codex, Cursor, Gemini CLI, OpenCode and several others: `.agents/skills/`
</details>

<details>
<summary>From a local clone</summary>

```
gh skill install ./unfloaty uxvocab --from-local --agent opencode
npx skills add ./unfloaty --skill uxvocab
```
</details>

<details>
<summary>Chat models and agents without skill support</summary>

Attach [pack/glossary-ui-ux.md](pack/glossary-ui-ux.md) (or [pack/glossary-web-motion.md](pack/glossary-web-motion.md) or [pack/glossary-game.md](pack/glossary-game.md)) to the chat and ask the model to follow it. In a project, save it as `docs/uxvocab/glossary.md` (or `docs/unfloaty/glossary.md`) and paste `pack/templates/agent-snippet.md` into your `AGENTS.md` or `CLAUDE.md`.
</details>

## Try it

With `uxvocab`:

- "Use the uxvocab skill to check this page for faults."
- "This page looks AI-generated." (it should ask what looks that way to you)
- "The text jumps while I'm reading."
- "Nút nhỏ quá, bấm hay trượt."
- "Make it look modern." (with nothing else to go on, it should ask what you mean)

With `uxmotion`:

- "When I sort by price, the rows jump and I lose the one I was looking at."
- "I can't stop the slideshow on my tablet."
- "Bấm đổi tab là màn hình chớp trắng."

With `unfloaty`, in a game project:

- "I pressed jump right as I ran off the ledge and just fell."
- "Attacks feel weak, like hitting air."
- "Nhảy hụt mép oan quá."
- "Make it feel better." (it should ask what you mean)

## Terms included

<details>
<summary>unfloaty: 17 terms</summary>

| Term | What people say |
|---|---|
| Coyote time | "jump doesn't work at the edge" |
| Jump buffer | "jump feels unresponsive" |
| Variable jump height | "every jump is the same height" |
| Wall jump | "bounce off walls" |
| Ledge grab | "I barely missed the ledge and fell" |
| Animation priority | "I pressed dodge and nothing happened" |
| Delta time | "game runs faster on a fast PC" |
| Hitbox | "my hit didn't connect" |
| Hitstop | "hits feel weak" |
| Knockback | "enemies don't get pushed back" |
| Mercy invincibility | "touching an enemy drains all my health" |
| Cooldown | "I can spam the ability" |
| Screen shake | "explosions feel weak" |
| Hit particles | "nothing flies off when I hit something" |
| Hit flash | "can't tell if the enemy got hit" |
| Squash and stretch | "character looks stiff" |
| Landing dust | "landing looks empty" |

The last five are visual effects, added after the evaluation, so they have not been measured yet.

Full index with Vietnamese phrasing: [skills/unfloaty/references/INDEX.md](skills/unfloaty/references/INDEX.md).
</details>

<details>
<summary>uxvocab: 32 terms</summary>

- **Look and layout:** type scale, line length, leading, letter spacing, alignment, grid, whitespace, colour scheme, tints and shades, contrast, design tokens, design system, responsive design, widows and orphans
- **Styles:** Swiss style, flat design, neumorphism, glassmorphism
- **Content:** filler text, stock photography
- **Behaviour:** debounce, optimistic UI, skeleton screen, toast, tooltip, modal dialog, focus indicator, undo, autosave, layout shift, touch target size, reduced motion

Full index with Vietnamese phrasing: [skills/uxvocab/references/INDEX.md](skills/uxvocab/references/INDEX.md). Signs of AI-made design: [skills/uxvocab/references/slop-signs.md](skills/uxvocab/references/slop-signs.md).
</details>

<details>
<summary>uxmotion: 5 terms</summary>

| Term | What people say |
|---|---|
| Layout animation | "I lose track of the row when the list is sorted" |
| Pause control | "the banner moves on before I finish reading" |
| Stagger | "it takes forever until the whole list is there" |
| View transition | "it flashes blank when I switch tabs" |
| Scroll hijacking | "the page fights my scroll wheel" |

With two small code files, for lists that reorder and for changing views, tested in Chrome and Edge only: [skills/uxmotion/assets/code](skills/uxmotion/assets/code/README.md). Full index with Vietnamese phrasing: [skills/uxmotion/references/INDEX.md](skills/uxmotion/references/INDEX.md).
</details>

### Tested engine code

unfloaty-2d includes small Godot 4 and Phaser 3 files for the mechanics that most often break each other: queued attacks, input during hitstop, knockback, screen shake, and an example character that uses them. The tests drive that character in the real engines (Godot 4.8, Phaser 3.90). See [skills/unfloaty-2d/assets/code](skills/unfloaty-2d/assets/code/README.md).

unfloaty-3d has Godot files for camera shake, knockback and hit flash, tested in small scenes and not in a whole game. There is no tested Roblox code yet. See [skills/unfloaty-3d/assets/code](skills/unfloaty-3d/assets/code/README.md).

### Check a page

uxvocab can also check a page for text that is cut off, partly covered or hard to read. It opens the page in your installed Chrome or Edge at three widths and lists what it found and how to fix it. It also lists signs of a generic, AI-made look, out of 19 it knows, as observations and not faults. Your agent can run it, or you can run it yourself from the skill's folder:

```console
$ node scripts/check.mjs http://localhost:3000
- Pale grey text on white [low-contrast-text]
    2.3:1, needs 4.5:1: p "It is really fast and it will save you …" (#aaaaaa on #ffffff)
    Do: Reach at least 4.5:1 for normal text and 3:1 for large text. See references/terms/color-contrast.md
```

The limits, such as 7 text sizes or 90 characters per line, are starting points and not proven rules. A clean result does not mean the design is good.

## Does it actually help?

For the game skill, maybe. In a 20-case test with one model, the game glossary raised the pass rate from 65% to 82%. It missed our preset win rule, because three terms each dropped by one answer, so treat it as early evidence, not proof.

For new pages made with the UI skill, no. On 27 December 2026 one person compared 16 pairs of pages in two tests, made by one small model with and without the skill, without knowing which was which. Pages made with it won 0, lost 11 and tied 5. We changed the skill between the tests, which removed visible gaps such as "[shop name]", but its pages still looked paler and plainer. They also had fewer signs of generic design, so having fewer signs did not make a page better liked. The skill therefore no longer covers designing new pages.

For fixing a page that already exists, yes, but one sentence may do as much. On 27 December 2026 one small model repaired 32 small pages from plain complaints, 3 times each. An attempt passed when the problem was gone and nothing else had changed: 44 of 96 without help, 72 of 96 with the skill, and 68 of 96 with no skill but this sentence: "Change only what was asked; leave everything else exactly as it is." The skill beat no help (16 pages better, 4 worse, 1.2% chance of luck). It was not shown to beat the sentence (9 better, 6 worse). The model already solved the problems by itself; what it needs is to be told to leave the rest alone. Two smaller tests led up to this one: [lab/repair](lab/repair/README.md).

For fixing movement with uxmotion, yes, and more than that sentence. On 28 December 2026 the same small model repaired 32 new pages on its five topics, 3 times each, under a rule set before the run. 90 of 96 attempts passed with the skill, 62 with the sentence and 36 without help. The skill beat the sentence on 15 pages and lost on 2 (0.2% chance of luck). For view transitions the sentence did as well. The model had the whole skill in front of it, so this doesn't show whether an agent opens it when it should, and other models and real projects have not been tested. Version 0.5.0 is not exactly what was tested: advice on scroll snapping that caused 2 of the 6 failures is gone, and a line on what to do when the lookup finds nothing is new. [Details](lab/repair/README.md#the-final-motion-test).

The page checker in uxvocab finds most hidden faults, not all. On 24 new small pages with one fault each it found 20: 7 of 8 texts cut off, 8 of 8 covered by something else and 5 of 8 too pale. It raised a false alarm on 1 of 40 clean pages. The version before, 0.3.1, found 9: [lab/checker](lab/checker/README.md). Whether that helps an agent fix a page hasn't been measured yet. A blind test of 8 game prompts told us little, because most of the games crashed on both sides.

For the game skill, the lab in this repository runs each request two ways, with and without the vocabulary, plays the resulting game in a headless browser with scripted input, and checks behaviour frame by frame (for example: run off a ledge, press jump 3 frames later, did the character jump?). Each test must fail on a deliberately broken version before we trust it. What tests can't check will go to an LLM judge, used only once it agrees with human scores. The repair test is in [lab/repair](lab/repair/README.md). The UI skill's values and checklist are v0 and open to correction. Status: [CONTRIBUTING.md](CONTRIBUTING.md#status).

## FAQ

<details>
<summary>Can't the model just figure out what I mean?</summary>

Sometimes. Measuring how often, against a strong prompt without the vocabulary, is the point of the lab.
</details>

<details>
<summary>Does it only work with Phaser?</summary>

No. The terms and steps work in any engine, and most game terms also have short notes for Phaser, Godot and Roblox. Phaser 3.90 is the one our lab tests with. The Godot notes were partly checked in Godot 4.8, and the Roblox notes have not been run.
</details>

<details>
<summary>Does it send anything over the network?</summary>

The skills send nothing. They are Markdown, JSON and small Node scripts with no dependencies. The one exception to "no network" is the page checker in uxvocab: it opens your page in a browser, which loads whatever that page links to. See [SECURITY.md](SECURITY.md).
</details>

<details>
<summary>Where do the definitions come from?</summary>

Mostly Wikipedia and Wiktionary, paraphrased, with the source of every entry listed. That is why the vocabulary is CC BY-SA 4.0.
</details>

## Contributing

Lab commands, project status, documents and conventions: [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

- **Code:** Apache-2.0 ([LICENSE](LICENSE)).
- **Vocabulary** (`skills/` except `scripts/`, `pack/`, `data/glossary/`, `data/domains/`): CC BY-SA 4.0 ([LICENSE-DATA](LICENSE-DATA)), because it contains paraphrased content from Wikipedia and Wiktionary. Attribution: `ATTRIBUTION.md` in each skill.
