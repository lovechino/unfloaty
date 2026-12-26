# Widows and orphans

id: `widows-orphans` · category: typography · aliases: widow, orphan, runt

## Definition

A last line holding a single stray word, or a single line separated from its paragraph at a column or page break.

## Definition (vi)

Dòng cuối của đoạn hoặc tiêu đề chỉ còn trơ một từ, hoặc một dòng lẻ bị tách sang cột/trang khác. Với tiêu đề trên web, thường xử lý bằng chia dòng cân bằng hoặc gắn hai từ cuối với nhau.

## What users say

Tiếng Việt:

- "tiêu đề xuống dòng còn trơ một chữ"
- "dòng cuối lẻ loi một từ"
- "tieu de bi rot 1 chu"

English:

- "the headline wraps with one word alone"
- "a single word on the last line"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `min_words_last_line`: 2

## How to implement

General guidance, not a reference implementation.

1. Use text-wrap: balance on headings and text-wrap: pretty on paragraphs.
2. Check headings at phone and desktop widths.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<h2>Fresh coffee, roasted<br>every morning</h2>
```

After:

```html
<h2>Fresh coffee, roasted every morning</h2>
<style>
  h1, h2, h3 { text-wrap: balance; }
  p { text-wrap: pretty; }
</style>
```

## Common pitfalls

- Manual line breaks that look right at one width and wrong at another.

## Related terms

- `typographic-alignment` (https://lovechino.github.io/unfloaty/terms/typographic-alignment.md)

## Sources

- Widows and orphans: https://en.wikipedia.org/wiki/Widows_and_orphans (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
