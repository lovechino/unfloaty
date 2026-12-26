# Typographic alignment

id: `typographic-alignment` · category: typography · aliases: text alignment, flush left, ragged right

## Definition

Which edge the lines of text line up on: left, centre, right or both. Multi-line text is easiest to read aligned to the start of the line.

## Definition (vi)

Cách xếp mép các dòng chữ: căn trái (mép phải lởm chởm), căn giữa, căn phải hoặc căn đều hai bên. Văn bản nhiều dòng đọc dễ nhất khi căn theo đầu dòng; căn giữa hợp với đoạn rất ngắn.

## What users say

Tiếng Việt:

- "chỗ nào cũng căn giữa nhìn lơ lửng"
- "đọc đoạn văn căn giữa khó theo dõi"
- "trang nhìn không có trục"
- "can giua het nhin loan"

English:

- "everything is centered and floating"
- "centered paragraphs are hard to read"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `centered_max_lines`: 2–3 lines

## How to implement

General guidance, not a reference implementation.

1. Align paragraphs, lists and form labels to the start edge.
2. Keep centring for very short text, two or three lines at most.
3. Align numbers in tables to the end edge with tabular figures.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
section { text-align: center; }
```

After:

```css
section { text-align: start; }
.short-title { text-align: center; } /* two or three lines at most */
td.amount { text-align: end; font-variant-numeric: tabular-nums; }
```

## Common pitfalls

- Centring every section, which leaves no shared edge for the eye to follow.
- Justified text with large gaps between words on narrow screens.

## Related terms

- `grid-system` (https://lovechino.github.io/unfloaty/terms/grid-system.md)
- `line-length` (https://lovechino.github.io/unfloaty/terms/line-length.md)

## Sources

- Typographic alignment: https://en.wikipedia.org/wiki/Typographic_alignment (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
