# View transition

id: `view-transition` · category: state-change · aliases: View Transition API, cross-fade between views

## Definition

Changing from one screen or piece of content to another without an empty moment: the old one stays visible until the new one has appeared.

## Definition (vi)

Chuyển từ màn hình hay nội dung này sang nội dung khác mà không có lúc nào trống: cái cũ còn thấy cho tới khi cái mới đã hiện lên.

## What users say

Tiếng Việt:

- "đổi tab là chớp trắng một cái"
- "chuyển trang bị nháy"
- "nội dung cũ mất rồi một lúc sau mới có cái mới"
- "chuyen trang bi trang xoa"

English:

- "it flashes blank when I switch tabs"
- "the page blinks between views"
- "the old content disappears before the new one is there"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration`: 150-300 ms

## How to implement

General guidance, not a reference implementation.

1. Find the gap: the old content is hidden first, and the new content starts invisible, waits, or is still loading.
2. Change the content at once if that is enough. No animation is better than a blank one.
3. For a soft change let both overlap: document.startViewTransition(change), or a cross-fade of two layers in the same place.
4. Where startViewTransition is missing, call the change directly, so the page works the same without the effect.
5. If the new content has to be fetched, keep the old content until it has arrived.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```js
tab.onclick = () => {
  panel.style.opacity = 0;
  setTimeout(() => { panel.textContent = nextText(); panel.style.opacity = 1; }, 300);
};
```

After:

```js
tab.onclick = () => {
  const change = () => { panel.textContent = nextText(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
};
```

## Common pitfalls

- Removing the delay but still fading in from nothing after the old content is gone: the blink is shorter, not solved.
- Changing the background behind the gap instead of closing the gap.
- A fast second click that ends on the wrong view. The last click decides.
- With startViewTransition the whole page ignores clicks during the cross-fade. To keep the page usable, all three rules are needed: `:root { view-transition-name: none; }`, a view-transition-name on the part that changes, and `::view-transition { pointer-events: none; }`.
- Two layers that both take up space, so the page jumps during the cross-fade.

## When to ask the user

- The blank moment comes from loading a whole new page: the change is then in how pages are loaded, not in one script.

## Related terms

- `layout-animation` (references/terms/layout-animation.md)

## Sources

- View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API (not CC: URL used as evidence only, no content included)
- Same-document view transitions for single-page applications: https://developer.chrome.com/docs/web-platform/view-transitions/same-document (not CC: URL used as evidence only, no content included)
