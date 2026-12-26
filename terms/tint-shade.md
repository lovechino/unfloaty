# Tint and shade

id: `tint-shade` · category: color · aliases: tint, shade, tone, tonal scale

## Definition

Variations of one colour mixed with white (tint), black (shade) or grey (tone), used for backgrounds, borders and states instead of new colours.

## Definition (vi)

Biến thể của một màu: pha với trắng (tint), với đen (shade) hoặc với xám (tone). Dùng các biến thể của chính màu nhấn cho nền, viền, trạng thái hover thay vì thêm màu mới.

## What users say

Tiếng Việt:

- "muốn có nền nhạt hơn mà thêm màu khác vào nhìn lạc tông"
- "hover đổi sang màu khác hẳn"
- "mau nen voi mau nut khong ton nhau"

English:

- "the hover color doesn't match"
- "the light background clashes with the button"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `steps`: 9–11 from light to dark

## How to implement

General guidance, not a reference implementation.

1. Build a light-to-dark ramp for the accent and for the neutrals; oklch() keeps the lightness steps even.
2. Use pale steps for backgrounds, middle ones for borders, dark ones for text.
3. Move one or two steps for hover and pressed states.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.button { background: #b4532a; }
.button:hover { opacity: 0.8; }
.badge { background: #f2b38f; }
```

After:

```css
:root {
  --clay-100: oklch(95% 0.03 40);
  --clay-300: oklch(82% 0.07 40);
  --clay-600: oklch(52% 0.13 40);
  --clay-700: oklch(44% 0.12 40);
}
.button { background: var(--clay-600); color: #ffffff; }
.button:hover { background: var(--clay-700); }
.badge { background: var(--clay-100); border: 1px solid var(--clay-300); color: var(--clay-700); }
```

## Common pitfalls

- Middle steps used for text without checking contrast.
- Changing only opacity, so the colour depends on whatever is behind it.

## Related terms

- `color-scheme` (https://lovechino.github.io/unfloaty/terms/color-scheme.md)
- `design-token` (https://lovechino.github.io/unfloaty/terms/design-token.md)

## Sources

- Tint, shade and tone: https://en.wikipedia.org/wiki/Tint%2C_shade_and_tone (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
