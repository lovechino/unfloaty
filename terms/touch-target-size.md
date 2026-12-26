# Touch target size

id: `touch-target-size` · category: accessibility · aliases: target size, tap target, hit area

## Definition

The size of the area that responds to a tap or click, which can be larger than the visible icon, plus enough distance from its neighbours.

## Definition (vi)

Kích thước vùng bấm được của một nút hay liên kết (có thể lớn hơn phần nhìn thấy), đủ rộng và đủ cách nhau để bấm trúng bằng ngón tay hay chuột.

## What users say

Tiếng Việt:

- "nút nhỏ quá bấm trên điện thoại hay trượt"
- "hay bấm nhầm sang nút bên cạnh"
- "phải phóng to mới bấm được"
- "nut be qua bam ko trung"

English:

- "the buttons are too small to tap"
- "I keep hitting the wrong button"

## How to implement

General guidance, not a reference implementation.

1. Aim for about 44 by 44 CSS px for touch controls; WCAG 2.2 AA sets a minimum of 24 by 24, with a spacing exception.
2. Enlarge the area with padding on the button itself, keeping the icon the same size.
3. Make the whole label or row clickable for checkboxes and list items.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.icon-button { width: 20px; height: 20px; padding: 0; margin: 12px; }
```

After:

```css
.icon-button { padding: 12px; margin: 0; border: 0; } /* 20 + 12 + 12 = 44px to tap */
.icon-button svg { display: block; width: 20px; height: 20px; } /* the icon looks the same */
```

## Common pitfalls

- Adding margin instead of padding: it moves neighbours away but does not enlarge the target.
- Enlarged areas that overlap, so taps trigger the wrong control.

## Related terms

- `responsive-design` (https://lovechino.github.io/unfloaty/terms/responsive-design.md)

## Sources

- Fitts's law: https://en.wikipedia.org/wiki/Fitts's_law (CC BY-SA 4.0)
- Web Content Accessibility Guidelines: https://en.wikipedia.org/wiki/Web_Content_Accessibility_Guidelines (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
