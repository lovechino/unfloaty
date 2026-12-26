# Focus indicator

id: `focus-indicator` · category: accessibility · aliases: focus ring, focus outline, focus-visible

## Definition

A visible mark (outline, background change) showing which element will receive key presses.

## Definition (vi)

Dấu hiệu nhìn thấy được (viền, đổi nền) cho biết phần tử nào đang nhận phím bấm, để người dùng bàn phím biết mình đang ở đâu khi nhấn Tab.

## What users say

Tiếng Việt:

- "bấm Tab không biết đang ở nút nào"
- "bỏ cái viền xanh khi bấm nút đi"
- "dùng bàn phím không thấy mình đang chọn gì"
- "bam tab bi lac"

English:

- "I can't see where I am when tabbing"
- "remove the ugly blue outline on buttons"

## How to implement

General guidance, not a reference implementation.

1. Style :focus-visible with a clear outline and a small offset, so it appears for keyboard use but not on every mouse click.
2. Give the outline at least 3:1 contrast against the colours around it.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
button:focus { outline: none; }
```

After:

```css
:focus-visible {
  outline: 3px solid #1d4ed8; /* at least 3:1 against the colours around it */
  outline-offset: 2px;
}
```

## Common pitfalls

- outline: none with no replacement leaves keyboard users lost.
- overflow: hidden on a parent clipping the outline.
- Signalling focus only with a slight colour change.

## Related terms

- `color-contrast` (https://lovechino.github.io/unfloaty/terms/color-contrast.md)
- `modal-dialog` (https://lovechino.github.io/unfloaty/terms/modal-dialog.md)

## Sources

- :focus-visible: https://developer.mozilla.org/docs/Web/CSS/:focus-visible (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
