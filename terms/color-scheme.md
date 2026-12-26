# Color scheme

id: `color-scheme` · category: color · aliases: colour scheme, color palette, palette

## Definition

A deliberately chosen set of colours for the whole interface: neutrals for background and text, usually one accent, and variations of these.

## Definition (vi)

Bộ màu được chọn có chủ đích cho cả giao diện: thường một màu nền trung tính, một màu chữ, một màu nhấn và vài sắc độ của chúng. Mọi màu xuất hiện trên trang đều thuộc bộ này.

## What users say

Tiếng Việt:

- "màu mè quá"
- "nhìn như cầu vồng"
- "mau sac lung tung"
- "trông như mẫu AI, tím tím xanh xanh"

English:

- "too many colors"
- "it looks like every AI template, purple everywhere"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `accent_hues`: 1 (2 at most)
- `neutrals`: 3–6 steps

## How to implement

General guidance, not a reference implementation.

1. Start from the brand or the subject (product photos, place, material) and choose the accent from it.
2. Assign roles: background, surface, text, muted text, border, accent, and success, warning and error.
3. Keep the accent for the main action and key highlights, so it still stands out.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.hero { background: linear-gradient(135deg, #6366f1, #a855f7); color: #ffffff; }
```

After:

```css
:root { /* example only: a tea shop; take the colours from the real brand */
  --background: #faf8f3;
  --surface: #ffffff;
  --text: #22251f;
  --text-muted: #5b6155;
  --border: #dcd8cc;
  --accent: #2f6b45;
}
.hero { background: var(--background); color: var(--text); }
.hero .buy { background: var(--accent); color: #ffffff; }
```

## Common pitfalls

- Falling back to a violet or indigo gradient because no colour was specified.
- Several accents competing on one screen.
- Using colour alone to show state.

## When to ask the user

- No brand colour is given: propose one or two palettes with a reason, or ask.

## Related terms

- `tint-shade` (https://lovechino.github.io/unfloaty/terms/tint-shade.md)
- `color-contrast` (https://lovechino.github.io/unfloaty/terms/color-contrast.md)

## Sources

- Color scheme: https://en.wikipedia.org/wiki/Color_scheme (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
