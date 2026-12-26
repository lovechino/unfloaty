# Layout shift

id: `layout-shift` · category: performance · aliases: cumulative layout shift, CLS

## Definition

Content already on screen jumps to another position because something (image, ad, font) loaded late.

## Definition (vi)

Hiện tượng các phần tử trên trang bị đẩy sang chỗ khác sau khi đã hiện (do ảnh, quảng cáo, font tải muộn); thường xử lý bằng cách giữ sẵn kích thước cho phần sắp tải.

## What users say

Tiếng Việt:

- "đang đọc thì chữ bị đẩy xuống"
- "định bấm nút thì nó nhảy chỗ khác"
- "trang nhảy lung tung khi đang tải"
- "bam nham vi nut nhay"

English:

- "the text jumps while I'm reading"
- "the button moved right as I clicked it"

## How to implement

General guidance, not a reference implementation.

1. Set width and height, or aspect-ratio, on images, video and embeds.
2. Reserve space for banners and late content, or insert it below what the user is reading.
3. Use a fallback font with similar metrics while the web font loads.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<img src="market.jpg" alt="Stalls at the night market">
<div class="notice"></div>
```

After:

```html
<img src="market.jpg" alt="Stalls at the night market" width="1200" height="800">
<div class="notice"></div>
<style>
  img { max-width: 100%; height: auto; } /* width and height reserve the right shape */
  .notice { min-height: 48px; } /* space kept for the message that loads later */
</style>
```

## Common pitfalls

- Animating top, height or margin instead of transform.
- Inserting a notice above the text the user is reading.

## Related terms

- `skeleton-screen` (https://lovechino.github.io/unfloaty/terms/skeleton-screen.md)

## Sources

- Cumulative Layout Shift (CLS): https://web.dev/articles/cls (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
