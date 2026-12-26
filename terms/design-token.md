# Design token

id: `design-token` · category: system · aliases: design tokens, CSS custom properties for design

## Definition

A name for a design value (accent colour, heading size, medium gap) that code uses instead of the raw number, so one edit changes it everywhere.

## Definition (vi)

Tên đặt cho một giá trị thiết kế (màu nhấn, cỡ chữ bậc 3, khoảng cách 16 px, bo góc nhỏ) để code dùng tên thay vì gõ số. Đổi một token là đổi đồng loạt mọi chỗ dùng nó.

## What users say

Tiếng Việt:

- "muốn đổi màu chủ đạo mà phải sửa cả trăm chỗ"
- "khoảng cách mỗi chỗ một số lẻ"
- "so le 13px 17px khap noi"

English:

- "changing the brand color means editing everything"
- "spacing values are all different"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `spacing_scale`: multiples of 4 or 8 px

## How to implement

General guidance, not a reference implementation.

1. Declare tokens as CSS custom properties on :root, named by purpose.
2. Base spacing on multiples of 4 or 8 px.
3. Switch themes by changing token values, not component rules.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.card { padding: 17px; color: #1f2328; background: #ffffff; }
.panel { padding: 15px; color: #20242a; background: #fefefe; }
```

After:

```css
:root {
  --space-md: 16px;
  --text: #1f2328;
  --surface: #ffffff;
}
[data-theme="dark"] {
  --text: #e6e8eb;
  --surface: #16181b;
}
.card, .panel { padding: var(--space-md); color: var(--text); background: var(--surface); }
```

## Common pitfalls

- Raw hex colours and odd px values scattered through components.
- Naming tokens after their look (blue-button), which becomes wrong when the colour changes.

## Related terms

- `design-system` (https://lovechino.github.io/unfloaty/terms/design-system.md)
- `type-scale` (https://lovechino.github.io/unfloaty/terms/type-scale.md)

## Sources

- Design Tokens Format Module 2025.10: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/ (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
