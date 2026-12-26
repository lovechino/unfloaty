# Grid system

id: `grid-system` · category: layout · aliases: layout grid, typographic grid, column grid

## Definition

A set of columns and gaps that every block lines up with, so edges align and spacing repeats predictably.

## Definition (vi)

Khung cột và khoảng cách cố định mà mọi khối nội dung bám vào. Nhờ lưới, mép các khối thẳng hàng với nhau và khoảng trống lặp lại có quy luật thay vì đặt theo cảm tính.

## What users say

Tiếng Việt:

- "các khối lệch nhau một chút nhìn khó chịu"
- "bố cục lộn xộn không thẳng hàng"
- "moi khoi mot kieu le"
- "nhìn không có trật tự"

English:

- "things don't line up"
- "the layout feels random"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `columns`: 12 (desktop), 4–6 (mobile)
- `gutter`: 16–32 px

## How to implement

General guidance, not a reference implementation.

1. Define one container width and side margin, and reuse them in every section.
2. Use CSS grid with a consistent gap; let blocks span different numbers of columns to match their importance.
3. Check that the left edges of headings, text and images line up.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.intro { width: 1100px; margin: 0 auto; }
.features { width: 1180px; margin: 0 auto; }
```

After:

```css
.container {
  width: min(100% - 2 * 24px, 1120px); /* every section uses this */
  margin-inline: auto;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
}
.container > * { grid-column: span 12; }
@media (min-width: 800px) {
  .main { grid-column: span 8; }
  .aside { grid-column: span 4; }
}
```

## Common pitfalls

- Three identical cards in a row as the default answer to every section.
- Sections with slightly different container widths.
- Nested padding that pushes content off the grid.

## Related terms

- `whitespace` (https://lovechino.github.io/unfloaty/terms/whitespace.md)
- `responsive-design` (https://lovechino.github.io/unfloaty/terms/responsive-design.md)
- `swiss-style` (https://lovechino.github.io/unfloaty/terms/swiss-style.md)

## Sources

- Grid (graphic design): https://en.wikipedia.org/wiki/Grid_(graphic_design) (CC BY-SA 4.0)
- International Typographic Style: https://en.wikipedia.org/wiki/International_Typographic_Style (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
