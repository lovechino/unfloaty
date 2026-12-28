# Layout animation

id: `layout-animation` · category: state-change · aliases: FLIP, FLIP animation, reorder animation

## Definition

When items in a list or grid change places, each one slides from its old place to its new one instead of jumping, so the eye can follow what went where. FLIP is one way to do it: measure the old places, change the order, measure the new places, then animate the difference.

## Definition (vi)

Khi các mục trong danh sách hoặc lưới đổi chỗ, mỗi mục trượt từ chỗ cũ sang chỗ mới thay vì nhảy ngay, để mắt theo được món nào đi đâu. FLIP là một cách làm: đo chỗ cũ, đổi thứ tự, đo chỗ mới, rồi cho chạy phần chênh lệch.

## What users say

Tiếng Việt:

- "lọc xong các thẻ nhảy loạn lên"
- "sắp xếp lại là không biết món nào đi đâu"
- "xoá một dòng là mấy dòng dưới giật lên"
- "danh sách đổi chỗ đột ngột quá"
- "sap xep lai la roi mat"

English:

- "the cards jump around when I filter"
- "I lose track of the row when the list is sorted"
- "items teleport when the order changes"
- "the rest of the list snaps up when I delete one"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration`: 200-400 ms

## How to implement

General guidance, not a reference implementation.

1. Keep what the click does. The final order, and which item moves where, must be the same as before; only the way there changes.
2. Measure every item, not only the one that was clicked: the others move too.
3. Change the order in the page at once, then measure again and animate each moved item from its old place to its new one with transform.
4. Start from where an item is on screen at that moment, so a second click during the movement does not make it jump.
5. With reduced motion, skip the animation and keep the new order.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```js
sortButton.onclick = () => list.append(...sorted(list.children));
```

After:

```js
sortButton.onclick = () => {
  const rows = [...list.children], old = rows.map(r => r.getBoundingClientRect().top);
  list.append(...sorted(rows));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  rows.forEach((r, i) => {
    r.slide?.cancel(); // a second click may come halfway
    const y = old[i] - r.getBoundingClientRect().top;
    if (y) r.slide = r.animate({ translate: [`0 ${y}px`, '0 0'] }, { duration: 300, easing: 'ease' });
  });
};
```

## Common pitfalls

- Replacing the reordering with something else, such as crossing an item out where it stands, because the jump was the complaint.
- A CSS transition alone does nothing here: a new place in the page is not a property that can be animated.
- Fading the whole list out and in, which hides the movement the user wanted to follow.
- Marking, tinting or rounding the rows as well. The complaint is about movement.

## When to ask the user

- The user may not want the items to move at all: "stop reordering my list" is a different request.

## Related terms

- `view-transition` (references/terms/view-transition.md)

## Sources

- FLIP Your Animations: https://aerotwist.com/blog/flip-your-animations/ (not CC: URL used as evidence only, no content included)
- Using the Web Animations API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API/Using_the_Web_Animations_API (not CC: URL used as evidence only, no content included)
