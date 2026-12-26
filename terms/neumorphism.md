# Neumorphism

id: `neumorphism` · category: visual-style · aliases: soft UI, neomorphism

## Definition

A style where controls look raised from or pressed into a background of the same colour, using a pair of soft light and dark shadows.

## Definition (vi)

Phong cách nút và thẻ trông như nổi lên hoặc lõm vào cùng mặt nền, nhờ cặp bóng sáng và tối nhẹ, gần như không có viền hay màu tương phản. Dễ có độ tương phản thấp.

## What users say

Tiếng Việt:

- "kiểu nút nổi mềm mềm cùng màu nền"
- "nhìn như nặn từ đất sét"
- "noi mem cung mau nen"

English:

- "soft extruded buttons"
- "everything the same color but raised"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



## How to implement

General guidance, not a reference implementation.

1. Use it on a few large controls, not on text or dense forms.
2. Add a border, icon or colour change so the pressed and focused states are clear.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.toggle { background: #e6e9ee; box-shadow: 6px 6px 12px #c3c6ca, -6px -6px 12px #ffffff; }
.toggle[aria-pressed="true"] { box-shadow: 5px 5px 11px #c3c6ca, -5px -5px 11px #ffffff; }
```

After:

```css
.toggle {
  background: #e6e9ee;
  color: #2b3038;
  border: 1px solid #7d8590; /* the edge is visible without the shadow */
  box-shadow: 6px 6px 12px #c3c6ca, -6px -6px 12px #ffffff;
}
.toggle[aria-pressed="true"] {
  color: #1d4ed8;
  border-color: #1d4ed8;
  box-shadow: inset 4px 4px 8px #c3c6ca, inset -4px -4px 8px #ffffff;
}
```

## Common pitfalls

- Contrast between control and background is often too low.
- On and off states that look almost the same.

## When to ask the user

- Accessibility matters or the screen has many controls: warn the user and suggest a flatter style.

## Related terms

- `color-contrast` (https://lovechino.github.io/unfloaty/terms/color-contrast.md)
- `flat-design` (https://lovechino.github.io/unfloaty/terms/flat-design.md)

## Sources

- Neumorphism: https://en.wikipedia.org/wiki/Neumorphism (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
