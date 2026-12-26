# Flat design

id: `flat-design` · category: visual-style

## Definition

An interface style without shadows, gradients or fake depth, using flat colour areas, simple shapes and clear type.

## Definition (vi)

Phong cách giao diện bỏ bóng đổ, chuyển sắc và hiệu ứng nổi khối; dùng mảng màu phẳng, hình đơn giản và chữ rõ. Cần dấu hiệu khác (màu, viền) để người dùng vẫn nhận ra cái gì bấm được.

## What users say

Tiếng Việt:

- "bỏ hết bóng đổ cho phẳng"
- "nhìn sạch kiểu app điện thoại mới"
- "phang phang thoi, dung noi khoi"

English:

- "make it flat"
- "no shadows, simple shapes"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



## How to implement

General guidance, not a reference implementation.

1. Separate surfaces with colour or a thin border.
2. Keep clickable things recognisable through fill, underline or border, plus clear hover and focus states.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.button { background: linear-gradient(#5b8fd6, #1f5fa8); box-shadow: 0 4px 8px #00000055; }
.link-button { background: none; border: 0; }
```

After:

```css
.button { background: var(--accent); color: #ffffff; border: 0; }
.button:hover { background: var(--accent-strong); }
.link-button { background: none; border: 0; color: var(--accent); text-decoration: underline; } /* still looks clickable */
.card { border: 1px solid var(--border); } /* a border instead of a shadow */
```

## Common pitfalls

- Buttons that look like plain labels.
- Mixing flat elements with a few leftover shadows.

## Related terms

- `color-scheme` (https://lovechino.github.io/unfloaty/terms/color-scheme.md)
- `neumorphism` (https://lovechino.github.io/unfloaty/terms/neumorphism.md)

## Sources

- Flat design: https://en.wikipedia.org/wiki/Flat_design (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
