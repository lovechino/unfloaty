# International Typographic Style

id: `swiss-style` · category: visual-style · aliases: Swiss style, Swiss design

## Definition

A graphic style built on a strict grid, sans-serif type, left-aligned text and generous space, with little decoration.

## Definition (vi)

Phong cách thiết kế đồ hoạ lấy lưới chặt chẽ, chữ không chân, căn trái mép phải lởm chởm và khoảng trống làm nền tảng; trang trí rất ít, chữ và bố cục tự tạo nhịp.

## What users say

Tiếng Việt:

- "muốn kiểu hiện đại mà nghiêm túc, nhiều chữ"
- "kiểu tối giản như poster châu Âu"
- "hien dai nhung khong phai kieu kinh mo"

English:

- "modern but serious, typography-led"
- "a clean European poster look"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



## How to implement

General guidance, not a reference implementation.

1. Set a clear grid and align everything to it, including large type.
2. Create contrast with size and position rather than boxes, shadows or gradients.
3. Use black, white and one strong accent.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.poster { text-align: center; border-radius: 24px; box-shadow: 0 20px 40px #00000033; }
.poster h1 { font-size: 32px; }
```

After:

```css
.poster {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 24px;
  font-family: Helvetica, Arial, sans-serif;
  text-align: left;
}
.poster h1 { grid-column: 1 / -1; font-size: clamp(3rem, 12vw, 9rem); line-height: 1.05; }
.poster p { grid-column: 3 / -1; } /* offset, still on the grid */
.poster .key { color: #d6001c; } /* the only accent */
```

## Common pitfalls

- Removing decoration without adding structure, which only looks empty.
- Weak size contrast between heading and body.

## Related terms

- `grid-system` (https://lovechino.github.io/unfloaty/terms/grid-system.md)
- `type-scale` (https://lovechino.github.io/unfloaty/terms/type-scale.md)
- `typographic-alignment` (https://lovechino.github.io/unfloaty/terms/typographic-alignment.md)

## Sources

- International Typographic Style: https://en.wikipedia.org/wiki/International_Typographic_Style (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
