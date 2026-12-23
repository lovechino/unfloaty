# Design system

id: `design-system` · category: system · aliases: design language, component library, UI kit

## Definition

Shared rules and components (colour, type, spacing, corners, buttons, fields) that keep every screen consistent.

## Definition (vi)

Bộ quy tắc và thành phần dùng chung (màu, chữ, khoảng cách, bo góc, nút, ô nhập...) để mọi màn hình nhìn và hoạt động nhất quán. Thành phần mới được ghép từ bộ có sẵn thay vì tự chế từng chỗ.

## What users say

Tiếng Việt:

- "nút chỗ này bo tròn chỗ kia vuông"
- "mỗi trang một kiểu"
- "nhìn chắp vá"
- "moi cho mot style"

English:

- "every page looks different"
- "the buttons don't match"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



## How to implement

General guidance, not a reference implementation.

1. Look for existing tokens and components in the project first and reuse them.
2. Define each component's states: default, hover, focus, disabled, loading and error.
3. Vary corner radius and shadow by role instead of applying one value to everything.

## Common pitfalls

- Adding a second button style next to the existing one.
- Emoji used as interface icons; use one consistent icon set.
- Large corner radius and soft shadow on every element.

## Related terms

- `design-token` (references/terms/design-token.md)

## Sources

- Design system: https://en.wikipedia.org/wiki/Design_system (CC BY-SA 4.0)
