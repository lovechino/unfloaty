# Glassmorphism

id: `glassmorphism` · category: visual-style · aliases: frosted glass UI

## Definition

A frosted-glass style: a translucent panel that blurs what is behind it, with a thin light border.

## Definition (vi)

Phong cách lớp kính mờ: khung bán trong suốt, làm nhoè phần phía sau, viền sáng mảnh. Đẹp khi có nền nhiều màu phía sau và dùng ít; dùng khắp nơi thì chữ trên nền nhoè khó đọc.

## What users say

Tiếng Việt:

- "chỗ nào cũng mờ mờ trong suốt đọc không ra"
- "kiểu kính mờ của Apple"
- "nen mo mo doc khong duoc chu"

English:

- "everything is blurry and translucent"
- "frosted glass everywhere"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `blur`: 8–24 px
- `use_for`: floating layers such as menus and dialogs, not the whole page

## How to implement

General guidance, not a reference implementation.

1. Reserve it for one or two floating layers, such as a menu or player bar.
2. Combine backdrop-filter: blur() with a fairly opaque background colour, so text stays readable.
3. Provide a solid background where backdrop-filter is not supported.

## Common pitfalls

- Glass on every card: text becomes hard to read and scrolling can slow down.
- Glass over a plain background, where the effect is invisible.

## Related terms

- `color-contrast` (references/terms/color-contrast.md)

## Sources

- Glassmorphism: https://en.wikipedia.org/wiki/Glassmorphism (CC BY-SA 4.0)
