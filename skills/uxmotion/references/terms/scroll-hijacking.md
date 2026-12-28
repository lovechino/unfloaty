# Scroll hijacking

id: `scroll-hijacking` · category: scrolling · aliases: scrolljacking, scroll-jacking

## Definition

The page intercepts scrolling and decides itself how far and how fast to go, so the wheel or finger no longer controls it. Usually it should be removed, not made smoother.

## Definition (vi)

Trang chặn thao tác cuộn của người dùng rồi tự quyết định cuộn bao xa, bao nhanh, nên bánh xe chuột hay ngón tay không còn điều khiển được trang. Thường nên bỏ, chứ không phải chỉnh cho êm hơn.

## What users say

Tiếng Việt:

- "cuộn chuột mà trang không nghe lời"
- "kéo một chút mà nhảy cả màn hình"
- "cuộn cứ bị trôi quá đà"
- "cuon trang bi giut"

English:

- "the page fights my scroll wheel"
- "scrolling skips a whole screen"
- "the page keeps gliding after I stop scrolling"
- "I cannot scroll at my own speed"

## How to implement

General guidance, not a reference implementation.

1. Find what intercepts it: a wheel or touchmove listener that calls preventDefault, a loop that calls scrollTo, or a smooth-scroll library.
2. Remove that code and let the browser scroll. One turn of the wheel should move the page as far as on any other page.
3. Keep what else that code did, such as highlighting the current section, and drive it from the scroll position without changing it.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```js
addEventListener('wheel', e => {
  e.preventDefault();
  current = Math.max(0, Math.min(3, current + Math.sign(e.deltaY)));
  sections[current].scrollIntoView({ behavior: 'smooth' });
  highlight(current);
}, { passive: false });
```

After:

```js
addEventListener('scroll', () => { // the browser scrolls, this only watches
  current = Math.round(scrollY / innerHeight);
  highlight(current);
}, { passive: true });
```

## Common pitfalls

- Removing the glide but keeping a multiplied distance: one turn still jumps too far.
- Making the jump slower or softer. The user still does not control it.
- Adding CSS scroll snapping instead, proximity included: the browser then pulls the page back after a turn of the wheel, which is the same complaint again.
- Adding section buttons, dots or hints as a replacement. Nobody asked for them.

## When to ask the user

- The jump from section to section may be the idea of the page, for example a presentation: ask whether it should go completely.

## Sources

- Scrolljacking 101: https://www.nngroup.com/articles/scrolljacking-101/ (not CC: URL used as evidence only, no content included)
- Element: wheel event: https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event (not CC: URL used as evidence only, no content included)
