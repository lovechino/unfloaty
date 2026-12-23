# Giấy phép dữ liệu domain UI/UX

Nội dung thư mục `data/domains/ui-ux/` phát hành theo **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**: https://creativecommons.org/licenses/by-sa/4.0/, giống `data/glossary/`.

- Định nghĩa trong `candidates_v0.json` viết lại bằng tiếng Việt, không chép nguyên văn nguồn.
- Nguồn không phải CC (MDN, web.dev, W3C, NN/g, Apollo, React) chỉ được dùng làm bằng chứng URL; khi collector chạy, chỉ lưu URL, hash và thuật ngữ tìm thấy, không lưu nội dung. Bản quyền nội dung thuộc tác giả.
- Ghi chú: phần chữ của MDN theo CC BY-SA 2.5 và nội dung web.dev theo CC BY 4.0, nhưng collector hiện coi mọi nguồn ngoài Wikipedia/Wiktionary/Wikidata là `external` (URL-only); muốn tính chúng là nguồn CC thì phải sửa `CC_SOURCES` trong `lab/collect/build-glossary.mjs` (chưa làm).
