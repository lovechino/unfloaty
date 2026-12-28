# Stagger

id: `stagger` · category: timing · aliases: staggered animation, staggered entrance

## Definition

Letting several items appear slightly after one another instead of all at once. The whole takes the step times the number of items, plus the time of one item, so a long list means a long wait unless there is a ceiling.

## Definition (vi)

Cho nhiều mục hiện ra lệch nhau một chút thay vì cùng lúc. Tổng thời gian bằng độ lệch nhân với số mục, cộng thời gian của một mục, nên danh sách càng dài càng phải chờ lâu nếu không đặt mức trần.

## What users say

Tiếng Việt:

- "từng món hiện ra lề mề"
- "đợi mãi danh sách mới hiện đủ"
- "mấy ô cứ lần lượt ló ra chậm quá"
- "hien tung cai mot lau qua"

English:

- "the items trickle in one at a time"
- "it takes forever until the whole list is there"
- "the cards show up too slowly one after another"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `step`: 20-50 ms
- `time_until_last_item_is_done`: at most about 500 ms

## How to implement

General guidance, not a reference implementation.

1. Work out when the last item is done: step x (number of items - 1) + the time of one item. That is the number people complain about.
2. Shorten the step until the last item is done within about half a second, or cap it, for example min(index * 30ms, 200ms).
3. If the user simply wants everything there, remove the delay and show all items at once.
4. Change only the timing. The effect of a single item stays as it is.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
li { animation: rise .35s ease both; animation-delay: calc(var(--i) * .25s); }
```

After:

```css
li { animation: rise .35s ease both; animation-delay: min(var(--i) * 30ms, 150ms); }
```

## Common pitfalls

- Making each item quicker while the step stays the same: the last one arrives as late as before.
- A step that is fine for five items and far too long for thirty.
- Making the items bigger, bolder or boxed. The complaint is about waiting.

## Related terms

- `view-transition` (references/terms/view-transition.md)

## Sources

- Different Approaches for Creating a Staggered Animation: https://css-tricks.com/different-approaches-for-creating-a-staggered-animation/ (not CC: URL used as evidence only, no content included)
- animation-delay: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-delay (not CC: URL used as evidence only, no content included)
