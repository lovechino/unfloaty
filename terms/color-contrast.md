# Contrast ratio

id: `color-contrast` · category: accessibility · aliases: color contrast, text contrast

## Definition

The luminance ratio between text or icons and the background behind them; a low ratio makes text hard to read.

## Definition (vi)

Tỉ lệ độ sáng giữa chữ (hoặc biểu tượng) và nền phía sau; tỉ lệ thấp làm chữ khó đọc, nhất là với người thị lực kém hay khi nhìn ngoài nắng.

## What users say

Tiếng Việt:

- "chữ xám nhạt trên nền trắng khó đọc"
- "ra ngoài nắng không đọc được"
- "chữ trắng trên nền vàng nhìn không rõ"
- "chu mo qua kho doc"

English:

- "the grey text is hard to read"
- "I can't read it in sunlight"

## How to implement

General guidance, not a reference implementation.

1. Meet WCAG AA: at least 4.5:1 for normal text, 3:1 for large text and for the parts that identify a control.
2. Compute the ratio for each text and background pair, including hover, disabled-looking and placeholder text.
3. Fix it by changing lightness within the same hue, so the palette stays consistent.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.meta { color: #a3a3a3; background: #ffffff; } /* 2.5:1 */
```

After:

```css
.meta { color: #595959; background: #ffffff; } /* 7:1, AA needs 4.5:1 */
```

## Common pitfalls

- Light grey secondary text on white.
- Text over photos or gradients: check the lightest and darkest area behind the text.
- Checking only the light theme.

## Related terms

- `color-scheme` (https://lovechino.github.io/unfloaty/terms/color-scheme.md)
- `tint-shade` (https://lovechino.github.io/unfloaty/terms/tint-shade.md)

## Sources

- Web Content Accessibility Guidelines: https://en.wikipedia.org/wiki/Web_Content_Accessibility_Guidelines (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
