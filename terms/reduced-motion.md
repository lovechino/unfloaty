# Reduced motion

id: `reduced-motion` · category: accessibility · aliases: prefers-reduced-motion

## Definition

Respects the operating system's reduce-motion setting by removing or softening sliding, zooming, shaking and parallax effects.

## Definition (vi)

Tôn trọng cài đặt 'giảm chuyển động' của hệ điều hành: khi người dùng bật, giao diện tắt hoặc làm dịu các hiệu ứng trượt, phóng to, rung, cuộn thị sai.

## What users say

Tiếng Việt:

- "hiệu ứng chuyển trang làm chóng mặt"
- "muốn tắt bớt animation cho người dễ say"
- "trang cứ trượt qua trượt lại nhức mắt"
- "hieu ung lam chong mat"

English:

- "the animations make me dizzy"
- "too much motion on this page"

## How to implement

General guidance, not a reference implementation.

1. Put large movement inside @media (prefers-reduced-motion: no-preference), or switch it off in the reduce query.
2. Replace movement with a short fade or an instant change, keeping the information it carried.
3. Check the same setting for animations driven by JavaScript.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```css
.card { animation: slide-up 600ms ease-out; }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```

After:

```css
.card { animation: fade-in 200ms ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .card { animation: slide-up 600ms ease-out; }
}
@keyframes fade-in { from { opacity: 0; } }
@keyframes slide-up { from { opacity: 0; transform: translateY(40px); } }
```

## Common pitfalls

- Content that stays invisible because its reveal animation never runs.
- Removing feedback altogether instead of the movement.

## Related terms

- `skeleton-screen` (https://lovechino.github.io/unfloaty/terms/skeleton-screen.md)

## Sources

- prefers-reduced-motion: https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
