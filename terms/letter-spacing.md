# Letter spacing

id: `letter-spacing` · category: typography · aliases: tracking, letterspacing

## Definition

Uniform space between the characters of a piece of text, as opposed to kerning, which adjusts individual pairs.

## Definition (vi)

Khoảng cách đều giữa các ký tự trong cả một đoạn chữ (khác kerning là chỉnh từng cặp). Chữ in hoa và chữ rất nhỏ thường cần nới thêm; chữ tiêu đề rất lớn thường cần siết lại.

## What users say

Tiếng Việt:

- "chữ in hoa ở menu dính vào nhau"
- "tiêu đề to mà chữ thưa thớt"
- "chu in hoa nhin chat choi"
- "nhãn nhỏ đọc không ra"

English:

- "the all-caps labels look cramped"
- "the big headline looks loose"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `small_uppercase`: +0.05em to +0.12em
- `large_display`: -0.01em to -0.03em

## How to implement

General guidance, not a reference implementation.

1. Leave body text at the font's default.
2. Open up small uppercase labels a little; tighten very large headings slightly.
3. Use em units so the spacing follows the font size.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.label { font-size: 12px; text-transform: uppercase; }
.display { font-size: 64px; }
```

After:

```css
.label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
.display { font-size: 64px; letter-spacing: -0.02em; }
```

## Common pitfalls

- Small uppercase text with no extra spacing.
- Tightening so much that Vietnamese accents or letters touch.
- Wide spacing on lowercase paragraphs.

## Related terms

- `type-scale` (https://lovechino.github.io/unfloaty/terms/type-scale.md)

## Sources

- Letter spacing: https://en.wikipedia.org/wiki/Letter_spacing (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
