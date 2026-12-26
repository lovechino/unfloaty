# Line length

id: `line-length` · category: typography · aliases: measure, characters per line

## Definition

The number of characters per line in a block of text; very long lines make the next line hard to find, very short ones break the rhythm.

## Definition (vi)

Số ký tự trên một dòng của khối văn bản. Dòng quá dài khiến mắt khó tìm đầu dòng kế tiếp, dòng quá ngắn làm nhịp đọc bị ngắt liên tục; văn bản đọc liền thường giữ khoảng vài chục ký tự mỗi dòng.

## What users say

Tiếng Việt:

- "đọc bài dài mỏi mắt quá"
- "chữ chạy tràn hết màn hình"
- "dong chu dai qua doc bi lac dong"
- "màn to là chữ kéo dài một mạch"

English:

- "reading long text is tiring"
- "the text stretches across the whole screen"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `chars_per_line`: 45–75 for paragraphs, about 90 at most

## How to implement

General guidance, not a reference implementation.

1. Limit reading text with max-width of about 60 to 70ch.
2. Limit the text block, not the whole section, so images and tables can stay wide.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.article { width: 100%; }
```

After:

```css
.article { width: 100%; }
.article :is(p, ul, ol) { max-width: 65ch; } /* images and tables can stay wide */
```

## Common pitfalls

- Paragraphs stretching across a wide desktop screen.
- Setting the limit in px, so it stops working when the font size changes.

## Related terms

- `leading` (https://lovechino.github.io/unfloaty/terms/leading.md)
- `typographic-alignment` (https://lovechino.github.io/unfloaty/terms/typographic-alignment.md)

## Sources

- Line length: https://en.wikipedia.org/wiki/Line_length (CC BY-SA 4.0)
- Characters per line: https://en.wikipedia.org/wiki/Characters_per_line (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
