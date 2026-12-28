# unfloaty

> Free, open-source vocabulary skills for coding agents. The user says what feels wrong in plain words; the skill names the technique and gives steps, starting values and common mistakes. It asks back when a request is too broad.

- **uxvocab**: fixing and checking existing web and app interfaces. 32 terms. "the text jumps while I'm reading" is layout shift.
- **uxmotion**: fixing movement on existing web pages: lists that jump, slideshows that cannot be stopped, items that trickle in, blank flashes between views, and pages that take over scrolling. 5 terms. "I lose track of the row when I sort" is layout animation.
- **unfloaty**: game feel in platformers and action games, 2D first and some 3D. 17 terms. "the jump misses at the edge" is coyote time.

No API key, no model calls, and the skills send nothing over the network. The page checker opens your page in a browser, which loads whatever that page links to. The installed skills also understand requests written in Vietnamese.

## Use it now, without installing

1. Match the user's words against `says`, `name` and `aliases` in https://lovechino.github.io/unfloaty/terms.json
2. Open that term's `url` for steps, starting values, pitfalls and when to ask.
3. If the words are broad ("make it feel better", "make it modern") or two terms fit equally well, ask the user which they mean and offer the candidates. Don't guess.

## Install

Run inside the user's project. For a game, `unfloaty` needs `unfloaty-2d` or `unfloaty-3d` next to it: they hold the engine notes and code.

| Agent | Command |
|---|---|
| npm, Node 24.2 or newer. Preview the changes first with `--dry-run` | `npx unfloaty init --target web` (uxvocab and uxmotion), or `npx unfloaty init --target game --dim 2d` (or `3d`) |
| Most coding agents | `npx skills add lovechino/unfloaty --skill uxvocab --skill uxmotion`, or `npx skills add lovechino/unfloaty --skill unfloaty --skill unfloaty-2d` |
| Claude Code plugin, every skill (the user types these) | `/plugin marketplace add lovechino/unfloaty` then `/plugin install unfloaty@unfloaty` |
| GitHub CLI (preview). Agent names: codex, cursor, gemini-cli, opencode, claude-code | `gh skill install lovechino/unfloaty uxvocab --agent codex`, and the same with `uxmotion` |

An npm install goes into the project; add `-g` for all the user's projects. Remove it with `npx unfloaty uninstall`.

## MCP server (optional)

Runs locally over stdio with Node 24.2 or newer. No key.

- Claude Code, Cursor and Codex, with the skills: `npx unfloaty init --with-mcp`
- Claude Code, server only: `claude mcp add unfloaty -- npx -y unfloaty mcp`
- Any other client: command `npx`, arguments `-y unfloaty mcp`

Tools: `suggest_terms` (user's words to terms, or a question to ask), `lookup_term`, `list_terms`, `about`, `list_available_actions`.

## Does it help?

Fixing movement yes, games maybe, new pages no. In a test of 32 small movement repairs with one small model, 90 of 96 attempts passed with uxmotion, 36 without help, and 62 with only this sentence: "Change only what was asked; leave everything else exactly as it is." Other models and real projects have not been tested, and a little of the skill's advice changed after the test.

In a 20-case test with one model, the game glossary raised the pass rate from 65% to 82%. It missed the preset win rule, because three terms each dropped by one answer. In two blind tests, one person compared 16 pairs of new pages. Pages made with uxvocab won 0, lost 11 and tied 5, so it no longer designs new pages. It fixes and checks existing ones. In its final test of 32 other small repairs, 72 of 96 attempts passed with it, 44 without, and 68 with only that sentence. uxvocab beat no help, but was not shown to beat the sentence.

## Links

- Source: https://github.com/lovechino/unfloaty
- npm: https://www.npmjs.com/package/unfloaty
- Code: Apache-2.0. Vocabulary: CC BY-SA 4.0, with sources in every term file.

## Terms for interfaces (uxvocab)

- [Autosave](https://lovechino.github.io/unfloaty/terms/autosave.md): Saves work in progress regularly or after each change, so nothing is lost if the browser closes or the network drops.
- [Contrast ratio](https://lovechino.github.io/unfloaty/terms/color-contrast.md): The luminance ratio between text or icons and the background behind them; a low ratio makes text hard to read.
- [Color scheme](https://lovechino.github.io/unfloaty/terms/color-scheme.md): A deliberately chosen set of colours for the whole interface: neutrals for background and text, usually one accent, and variations of these.
- [Debounce](https://lovechino.github.io/unfloaty/terms/debounce.md): Collapses a burst of events (typing, resizing, repeated clicks) into one action that runs only after the burst has paused for a short time.
- [Design system](https://lovechino.github.io/unfloaty/terms/design-system.md): Shared rules and components (colour, type, spacing, corners, buttons, fields) that keep every screen consistent.
- [Design token](https://lovechino.github.io/unfloaty/terms/design-token.md): A name for a design value (accent colour, heading size, medium gap) that code uses instead of the raw number, so one edit changes it everywhere.
- [Filler text](https://lovechino.github.io/unfloaty/terms/filler-text.md): Temporary content used before the real content exists: lorem ipsum, made-up names, numbers and testimonials.
- [Flat design](https://lovechino.github.io/unfloaty/terms/flat-design.md): An interface style without shadows, gradients or fake depth, using flat colour areas, simple shapes and clear type.
- [Focus indicator](https://lovechino.github.io/unfloaty/terms/focus-indicator.md): A visible mark (outline, background change) showing which element will receive key presses.
- [Glassmorphism](https://lovechino.github.io/unfloaty/terms/glassmorphism.md): A frosted-glass style: a translucent panel that blurs what is behind it, with a thin light border.
- [Grid system](https://lovechino.github.io/unfloaty/terms/grid-system.md): A set of columns and gaps that every block lines up with, so edges align and spacing repeats predictably.
- [Layout shift](https://lovechino.github.io/unfloaty/terms/layout-shift.md): Content already on screen jumps to another position because something (image, ad, font) loaded late.
- [Line height](https://lovechino.github.io/unfloaty/terms/leading.md): The vertical distance between lines of text; too tight and the eye slips to the wrong line, too loose and the paragraph falls apart.
- [Letter spacing](https://lovechino.github.io/unfloaty/terms/letter-spacing.md): Uniform space between the characters of a piece of text, as opposed to kerning, which adjusts individual pairs.
- [Line length](https://lovechino.github.io/unfloaty/terms/line-length.md): The number of characters per line in a block of text; very long lines make the next line hard to find, very short ones break the rhythm.
- [Modal dialog](https://lovechino.github.io/unfloaty/terms/modal-dialog.md): A window above the page that blocks everything behind it until the user finishes or closes it; keyboard focus stays inside and returns where it was on close.
- [Neumorphism](https://lovechino.github.io/unfloaty/terms/neumorphism.md): A style where controls look raised from or pressed into a background of the same colour, using a pair of soft light and dark shadows.
- [Optimistic UI](https://lovechino.github.io/unfloaty/terms/optimistic-ui.md): Updates the interface right after the user acts, assuming the server will accept the change, and rolls back with a message if it fails.
- [Reduced motion](https://lovechino.github.io/unfloaty/terms/reduced-motion.md): Respects the operating system's reduce-motion setting by removing or softening sliding, zooming, shaking and parallax effects.
- [Responsive design](https://lovechino.github.io/unfloaty/terms/responsive-design.md): A layout that resizes and rearranges itself for the available width, using flexible grids and media or container queries.
- [Skeleton screen](https://lovechino.github.io/unfloaty/terms/skeleton-screen.md): Pale placeholder shapes that match the layout of content still loading, so the page structure is visible at once.
- [Stock photography](https://lovechino.github.io/unfloaty/terms/stock-photography.md): Generic library images used instead of pictures of the actual product, people or place.
- [International Typographic Style](https://lovechino.github.io/unfloaty/terms/swiss-style.md): A graphic style built on a strict grid, sans-serif type, left-aligned text and generous space, with little decoration.
- [Tint and shade](https://lovechino.github.io/unfloaty/terms/tint-shade.md): Variations of one colour mixed with white (tint), black (shade) or grey (tone), used for backgrounds, borders and states instead of new colours.
- [Toast notification](https://lovechino.github.io/unfloaty/terms/toast.md): A small temporary message at the edge of the screen that reports a result without blocking the user, then disappears by itself.
- [Tooltip](https://lovechino.github.io/unfloaty/terms/tooltip.md): A small text label that explains an element, shown on hover or keyboard focus and hidden when the pointer or focus leaves.
- [Touch target size](https://lovechino.github.io/unfloaty/terms/touch-target-size.md): The size of the area that responds to a tap or click, which can be larger than the visible icon, plus enough distance from its neighbours.
- [Type scale](https://lovechino.github.io/unfloaty/terms/type-scale.md): A fixed set of text sizes for the whole interface, each step related to the next by a similar ratio; every heading, paragraph and caption uses one of them.
- [Typographic alignment](https://lovechino.github.io/unfloaty/terms/typographic-alignment.md): Which edge the lines of text line up on: left, centre, right or both. Multi-line text is easiest to read aligned to the start of the line.
- [Undo](https://lovechino.github.io/unfloaty/terms/undo.md): Reverses the last change and restores the previous state, usually offered right after an action that is easy to do by mistake.
- [White space](https://lovechino.github.io/unfloaty/terms/whitespace.md): Deliberate empty space around and between elements that separates groups and gives important content room; it need not be white.
- [Widows and orphans](https://lovechino.github.io/unfloaty/terms/widows-orphans.md): A last line holding a single stray word, or a single line separated from its paragraph at a column or page break.

## Terms for movement on web pages (uxmotion)

- [Layout animation](https://lovechino.github.io/unfloaty/terms/layout-animation.md): When items in a list or grid change places, each one slides from its old place to its new one instead of jumping, so the eye can follow what went where. FLIP is one way to do it: measure the old places, change the order, measure the new places, then animate the difference.
- [Pause control](https://lovechino.github.io/unfloaty/terms/pause-control.md): A way for the viewer to stop things that move or change by themselves, such as a slideshow or a ticker. It works with mouse, keyboard and touch, and what is stopped stays still until it is started again.
- [Scroll hijacking](https://lovechino.github.io/unfloaty/terms/scroll-hijacking.md): The page intercepts scrolling and decides itself how far and how fast to go, so the wheel or finger no longer controls it. Usually it should be removed, not made smoother.
- [Stagger](https://lovechino.github.io/unfloaty/terms/stagger.md): Letting several items appear slightly after one another instead of all at once. The whole takes the step times the number of items, plus the time of one item, so a long list means a long wait unless there is a ceiling.
- [View transition](https://lovechino.github.io/unfloaty/terms/view-transition.md): Changing from one screen or piece of content to another without an empty moment: the old one stays visible until the new one has appeared.

## Terms for games (unfloaty)

- [Animation priority](https://lovechino.github.io/unfloaty/terms/animation-priority.md): An action's animation takes priority over new input: once an attack starts, the character must finish it before doing anything else, even dodging.
- [Cooldown](https://lovechino.github.io/unfloaty/terms/cooldown.md): The minimum time a player must wait after using an ability before it can be used again.
- [Coyote time](https://lovechino.github.io/unfloaty/terms/coyote-time.md): A short grace period after the character walks or falls off a ledge during which a jump still counts as a grounded jump, compensating for human reaction time.
- [Delta time](https://lovechino.github.io/unfloaty/terms/delta-time.md): The time elapsed between two frames, used to scale movement so the game runs at the same speed regardless of frame rate.
- [Hit flash](https://lovechino.github.io/unfloaty/terms/hit-flash.md): The target's whole shape turns one solid colour (usually white) for a few frames when it is hit, so the player sees at once who took the hit.
- [Hit particles](https://lovechino.github.io/unfloaty/terms/hit-particles.md): A burst of small pieces (sparks, debris, drops) thrown from the point of impact that quickly disappears, showing where a hit landed and how strong it was.
- [Hitbox](https://lovechino.github.io/unfloaty/terms/hitbox.md): The area of an attack that can damage or affect other objects; it is checked against the target's hurtbox.
- [Hitstop](https://lovechino.github.io/unfloaty/terms/hitstop.md): When a hit lands, the attacker and the target (or the whole game) freeze for a few frames, giving the hit weight and impact.
- [Jump buffer](https://lovechino.github.io/unfloaty/terms/jump-buffer.md): Remembers a jump press made slightly too early, while still airborne just before landing, and performs the jump as soon as the character touches the ground.
- [Knockback](https://lovechino.github.io/unfloaty/terms/knockback.md): The character is pushed back by the force of a hit, usually losing control briefly while being pushed.
- [Landing dust](https://lovechino.github.io/unfloaty/terms/landing-dust.md): A small puff of dust at the character's feet when they land, take off or turn sharply, which makes them look heavy and truly on the ground.
- [Ledge grab](https://lovechino.github.io/unfloaty/terms/ledge-grab.md): When a jump falls slightly short, the character catches the edge of the platform and can climb up instead of sliding down.
- [Mercy invincibility](https://lovechino.github.io/unfloaty/terms/mercy-invincibility.md): After taking a hit, the character flashes and ignores further damage for a short time, so one source cannot drain health repeatedly.
- [Screen shake](https://lovechino.github.io/unfloaty/terms/screen-shake.md): A brief shake of the camera on a heavy impact, explosion or strong attack, to stress its force. Offer a way to turn it off.
- [Squash and stretch](https://lovechino.github.io/unfloaty/terms/squash-and-stretch.md): An animation principle: a shape flattens on impact and lengthens when it moves fast, which gives a feeling of weight and elasticity.
- [Variable jump height](https://lovechino.github.io/unfloaty/terms/variable-jump-height.md): Jump height depends on how long the jump button is held: a quick tap gives a short hop, holding gives a full jump.
- [Wall jump](https://lovechino.github.io/unfloaty/terms/wall-jump.md): Jumping off a vertical surface, which pushes the character up and away from the wall; repeated between two close walls, it lets the player climb.
