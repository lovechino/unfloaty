# Type scale

id: `type-scale` · category: typography · aliases: typographic scale, modular scale

## Definition

A fixed set of text sizes for the whole interface, each step related to the next by a similar ratio; every heading, paragraph and caption uses one of them.

## Definition (vi)

Một bộ cỡ chữ cố định cho cả trang, các cỡ cách nhau theo cùng một tỉ lệ (ví dụ mỗi bậc lớn hơn bậc dưới 1,25 lần). Mọi tiêu đề, đoạn văn, chú thích chỉ được dùng cỡ trong bộ này.

## What users say

Tiếng Việt:

- "chữ chỗ to chỗ nhỏ lung tung"
- "tiêu đề với chữ thường nhìn không ăn nhập"
- "co chu lon nho lon xon"
- "nhìn rối mắt vì chữ nhiều cỡ quá"

English:

- "font sizes are all over the place"
- "the headings don't feel related to the text"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `ratio`: 1.2–1.333
- `steps`: 5–7 sizes

## How to implement

General guidance, not a reference implementation.

1. Pick a base size (usually 16 px) and a ratio, then define 5 to 7 sizes as variables.
2. Assign each size a role (caption, body, subheading, heading, display) and use only those.
3. Use weight and colour to separate levels before adding another size.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
h1 { font-size: 26px; }
h2 { font-size: 23px; }
p { font-size: 17px; }
.caption { font-size: 15px; }
```

After:

```css
:root { /* 16px base, ratio 1.25 */
  --text-sm: 0.8rem;
  --text-base: 1rem;
  --text-lg: 1.5625rem;
  --text-xl: clamp(1.953rem, 1.4rem + 2.5vw, 3.052rem);
}
h1 { font-size: var(--text-xl); }
h2 { font-size: var(--text-lg); }
p { font-size: var(--text-base); }
.caption { font-size: var(--text-sm); }
```

## Common pitfalls

- One-off sizes such as 15 px or 17 px next to 16 px.
- Neighbouring levels so close that the difference looks accidental.
- A display size that overflows on phones; reduce it with clamp().

## Related terms

- `leading` (https://lovechino.github.io/unfloaty/terms/leading.md)
- `design-token` (https://lovechino.github.io/unfloaty/terms/design-token.md)

## Sources

- Type Scale (Spec): https://spec.fm/specifics/type-scale (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
