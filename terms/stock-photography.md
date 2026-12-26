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
2. Without images, let type, colour or a real interface screenshot carry the page, or leave a labelled image slot with the right aspect ratio.

## Example

Shows the change only. Adapt names and values to the project.

Before:

```html
<img src="https://images.example.com/smiling-team.jpg" alt="Team">
```

After:

```html
<div class="image-slot">Photo needed: the shop front, 3:2</div>
<style>
  .image-slot {
    aspect-ratio: 3 / 2;
    display: grid;
    place-items: center;
    border: 1px dashed #767676;
    color: #595959;
  }
</style>
```

## Common pitfalls

- Abstract 3D shapes or blobs standing in for a real product.
- Images of people or places that suggest something untrue.

## When to ask the user

- The page sells a physical product or place: ask for real photos.

## Related terms

- `filler-text` (https://lovechino.github.io/unfloaty/terms/filler-text.md)

## Sources

- Stock photography: https://en.wikipedia.org/wiki/Stock_photography (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `uxvocab`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
