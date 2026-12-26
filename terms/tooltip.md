# Tooltip

id: `tooltip` · category: interaction · aliases: hover hint, hover delay

## Definition

A small text label that explains an element, shown on hover or keyboard focus and hidden when the pointer or focus leaves.

## Definition (vi)

Ô chữ nhỏ giải thích một phần tử giao diện, hiện ra khi rê chuột (hoặc giữ, hoặc focus bằng bàn phím) lên phần tử đó và ẩn đi khi rời ra.

## What users say

Tiếng Việt:

- "di chuột vào icon không biết nút làm gì"
- "chú thích bật lên ngay làm rối mắt"
- "rê chuột qua mà chú thích nháy liên tục"
- "icon khong co chu thich"

English:

- "I don't know what this icon does"
- "the hint pops up instantly and gets in the way"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `show_delay_ms`: 300–700

## How to implement

General guidance, not a reference implementation.

1. Show it on focus as well as hover, and connect it with aria-describedby.
2. Let Escape close it, and keep it open while the pointer is over the tooltip itself.
3. Flip or shift it to stay inside the viewport.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<button title="Moves it out of the inbox"><svg><!-- icon --></svg></button>
```

After:

```html
<span class="tip">
  <button aria-label="Archive" aria-describedby="archive-tip"><svg><!-- icon --></svg></button>
  <span role="tooltip" id="archive-tip">Moves it out of the inbox</span>
</span>
<style>
  .tip { position: relative; }
  .tip [role="tooltip"] { position: absolute; top: 100%; left: 0; width: max-content; visibility: hidden; }
  .tip:hover [role="tooltip"], .tip:focus-within [role="tooltip"] { visibility: visible; transition: visibility 0s 0.4s; }
  /* Still needed in script: Escape hides it, and it flips when it would leave the viewport. */
</style>
```

## Common pitfalls

- Putting essential information or buttons in a tooltip: touch users may never see it.
- Using a tooltip as the only name of an icon button; give the button an accessible name.

## Related terms

- `touch-target-size` (https://lovechino.github.io/unfloaty/terms/touch-target-size.md)
- `focus-indicator` (https://lovechino.github.io/unfloaty/terms/focus-indicator.md)

## Sources

- Tooltip: https://en.wikipedia.org/wiki/Tooltip (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
