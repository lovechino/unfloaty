# Stock photography

id: `stock-photography` · category: content · aliases: stock photo, stock image

## Definition

Generic library images used instead of pictures of the actual product, people or place.

## Definition (vi)

Ảnh mua sẵn hoặc lấy từ kho chung, không phải ảnh của chính sản phẩm, con người hay địa điểm. Dùng thay cho ảnh thật làm trang trông chung chung và có thể khiến người xem hiểu sai.

## What users say

Tiếng Việt:

- "ảnh nhìn chung chung như ảnh mạng"
- "người trong ảnh không phải nhân viên mình"
- "anh minh hoa nhin gia tran"

English:

- "the photos look generic"
- "those people don't work here"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.



## How to implement

General guidance, not a reference implementation.

1. Use the user's own images when they exist.
2. Without images, draw the subject (SVG, CSS or canvas), or let type, colour or a real interface screenshot carry the page. Ask for photos in your reply, not on the page.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<img src="https://images.example.com/smiling-team.jpg" alt="Team">
```

After:

```html
<svg viewBox="0 0 300 200" role="img" aria-label="The shop front: a striped awning over a door">
  <rect x="40" y="60" width="220" height="140" fill="#f4c95d"/>
  <path d="M30 60h240l-16 34H46z" fill="#b5342b"/>
  <rect x="180" y="110" width="50" height="90" fill="#3b2a20"/>
  <rect x="66" y="112" width="88" height="54" fill="#cfe8ef"/>
</svg>
```

## Common pitfalls

- Abstract 3D shapes or blobs standing in for a real product.
- An empty box that says a photo goes here.
- Images of people or places that suggest something untrue.

## When to ask the user

- The page sells a physical product or place: ask for real photos.

## Related terms

- `filler-text` (references/terms/filler-text.md)

## Sources

- Stock photography: https://en.wikipedia.org/wiki/Stock_photography (CC BY-SA 4.0)
