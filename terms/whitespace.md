# White space

id: `whitespace` · category: layout · aliases: negative space, spacing

## Definition

Deliberate empty space around and between elements that separates groups and gives important content room; it need not be white.

## Definition (vi)

Khoảng trống có chủ đích giữa và quanh các phần tử (lề, khoảng cách giữa khối, giữa dòng), giúp nội dung dễ đọc và nhóm rõ ràng; không nhất thiết là màu trắng.

## What users say

Tiếng Việt:

- "giao diện chật chội, các thứ dính vào nhau"
- "nhìn bị ngợp, thiếu chỗ thở"
- "chữ sát mép màn hình"
- "giao dien chat qua"

English:

- "everything is crammed together"
- "the layout feels cramped"

## How to implement

General guidance, not a reference implementation.

1. Use less space inside a group than between groups, so the grouping is visible without boxes.
2. Take every gap from one spacing scale.
3. Give the most important element the most room.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.form * { margin-bottom: 16px; } /* the same gap everywhere */
```

After:

```css
.field { display: grid; gap: 4px; } /* label and its input */
.group { display: grid; gap: 16px; } /* fields that belong together */
.form { display: grid; gap: 40px; } /* separate groups */
```

## Common pitfalls

- The same gap everywhere, so nothing looks grouped.
- Adding cards, borders and dividers where space alone would do.
- So much space that related items look unrelated or key content drops off the first screen.

## When to ask the user

- The user says cluttered: ask whether it is spacing, too many colours, too many text sizes or misalignment.

## Related terms

- `grid-system` (https://lovechino.github.io/unfloaty/terms/grid-system.md)
- `design-token` (https://lovechino.github.io/unfloaty/terms/design-token.md)

## Sources

- White space (visual arts): https://en.wikipedia.org/wiki/White_space_(visual_arts) (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
