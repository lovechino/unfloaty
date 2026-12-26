# Skeleton screen

id: `skeleton-screen` · category: feedback · aliases: skeleton loader, content placeholder

## Definition

Pale placeholder shapes that match the layout of content still loading, so the page structure is visible at once.

## Definition (vi)

Khung giữ chỗ màu nhạt có hình dạng gần giống nội dung sắp hiện (khối ảnh, dòng chữ), hiện trong lúc tải để người dùng thấy bố cục ngay thay vì một trang trống.

## What users say

Tiếng Việt:

- "lúc tải trang trắng xoá"
- "nội dung hiện ra cái bụp, giật mắt"
- "mở app phải nhìn màn hình trống"
- "trang load trang tron"

English:

- "the page is blank while loading"
- "content pops in all at once"

## How to implement

General guidance, not a reference implementation.

1. Give the placeholder the same dimensions as the real content, so nothing moves when it arrives.
2. Mark the loading region with aria-busy and hide the placeholder shapes from screen readers.
3. Replace the placeholder with an error or empty state when loading fails or returns nothing.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<section class="order">Loading...</section>
```

After:

```html
<section class="order" aria-busy="true" aria-label="Your order">
  <div class="skeleton" aria-hidden="true"></div>
</section>
<style>
  .skeleton { height: 88px; border-radius: 8px; background: #e3e5e8; } /* same height as the loaded order */
  @media (prefers-reduced-motion: no-preference) {
    .skeleton { animation: pulse 1.2s ease-in-out infinite alternate; }
  }
  @keyframes pulse { to { opacity: 0.5; } }
</style>
```

## Common pitfalls

- A skeleton that does not match the final layout causes a layout shift.
- Showing it for very fast loads adds a flash; wait briefly before showing it.
- Shimmer that ignores the reduced-motion setting.

## Related terms

- `layout-shift` (https://lovechino.github.io/unfloaty/terms/layout-shift.md)
- `reduced-motion` (https://lovechino.github.io/unfloaty/terms/reduced-motion.md)

## Sources

- Skeleton Screens 101: https://www.nngroup.com/articles/skeleton-screens/ (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
