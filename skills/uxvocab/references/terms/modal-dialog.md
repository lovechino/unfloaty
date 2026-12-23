# Modal dialog

id: `modal-dialog` · category: interaction · aliases: modal window, modal

## Definition

A window above the page that blocks everything behind it until the user finishes or closes it; keyboard focus stays inside and returns where it was on close.

## Definition (vi)

Cửa sổ nằm trên nội dung chính và chặn mọi thao tác với phần phía sau cho tới khi người dùng xử lý xong hoặc đóng nó; focus bàn phím phải ở trong hộp thoại và trả lại chỗ cũ khi đóng.

## What users say

Tiếng Việt:

- "mở popup mà trang phía sau vẫn cuộn được"
- "popup không tắt được bằng phím Esc"
- "bấm Tab thì nhảy ra ngoài popup"
- "dong popup xong khong biet dang o dau"

English:

- "the page behind the popup still scrolls"
- "Escape doesn't close the popup"

## How to implement

General guidance, not a reference implementation.

1. Prefer the native dialog element with showModal(), which handles the backdrop, Escape and making the page behind inert.
2. Give it a visible title and connect it with aria-labelledby.
3. Return focus to the control that opened it, and scroll long content inside the dialog.

## Common pitfalls

- Tab reaching controls behind the dialog.
- Opening one modal from another.
- Discarding typed input when the user clicks the backdrop.

## When to ask the user

- The content is only a result message: a toast or inline text may be enough.

## Related terms

- `focus-indicator` (references/terms/focus-indicator.md)
- `toast` (references/terms/toast.md)

## Sources

- Modal window: https://en.wikipedia.org/wiki/Modal_window (CC BY-SA 4.0)
