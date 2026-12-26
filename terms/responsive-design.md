# Responsive design

id: `responsive-design` · category: layout · aliases: responsive web design, mobile-friendly layout

## Definition

A layout that resizes and rearranges itself for the available width, using flexible grids and media or container queries.

## Definition (vi)

Thiết kế bố cục tự co giãn và sắp xếp lại theo bề rộng màn hình (điện thoại, máy tính bảng, máy tính) bằng lưới linh hoạt và media query, thay vì một bản cố định.

## What users say

Tiếng Việt:

- "mở trên điện thoại bị vỡ giao diện"
- "phải phóng to mới đọc được trên điện thoại"
- "trang bị tràn ngang phải kéo qua lại"
- "giao dien vo tren dt"

English:

- "the site breaks on my phone"
- "I have to zoom in to read on mobile"

## How to implement

General guidance, not a reference implementation.

1. Start with the narrow layout and add columns when the content has room, not at specific device sizes.
2. Use minmax(), clamp() and max-width instead of fixed widths.
3. Check at about 360, 768 and 1280 px: no horizontal scrolling and nothing cut off.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.products { display: grid; grid-template-columns: 380px 380px 380px; }
```

After:

```css
.products {
  display: grid;
  gap: 24px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
}
.products > * { min-width: 0; overflow-wrap: anywhere; } /* long words cannot widen the page */
```

## Common pitfalls

- Shrinking the desktop layout instead of rearranging it.
- Hiding important content on phones.
- Long words, tables or code forcing the page wider than the screen.

## Related terms

- `grid-system` (https://lovechino.github.io/unfloaty/terms/grid-system.md)
- `touch-target-size` (https://lovechino.github.io/unfloaty/terms/touch-target-size.md)

## Sources

- Responsive web design: https://en.wikipedia.org/wiki/Responsive_web_design (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
