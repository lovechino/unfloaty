# Line height

id: `leading` · category: typography · aliases: leading, line spacing

## Definition

The vertical distance between lines of text; too tight and the eye slips to the wrong line, too loose and the paragraph falls apart.

## What users say

English:

- "the text is hard to read"
- "lines are too close together"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `line_height_body`: 1.4–1.6
- `line_height_heading`: 1.05–1.25

## How to implement

General guidance, not a reference implementation.

1. Set line-height without a unit: about 1.5 for body text and 1.05 to 1.25 for large headings.
2. Increase it slightly for longer lines.
3. Vietnamese stacks accents above and below letters, so check headings with accented capitals before tightening.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
body { line-height: 24px; }
```

After:

```css
body { line-height: 1.5; }
```

## Common pitfalls

- One line-height for everything: headings look loose or body text looks cramped.
- Fixed px line-height that breaks when the font size changes.

## Related terms

- `line-length` (https://lovechino.github.io/unfloaty/terms/line-length.md)
- `type-scale` (https://lovechino.github.io/unfloaty/terms/type-scale.md)

## Sources

- leading: https://en.wiktionary.org/w/index.php?title=leading&oldid=92985294 (CC BY-SA 4.0)
- Leading: https://en.wikipedia.org/wiki/Leading (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
