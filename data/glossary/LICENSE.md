# Giấy phép dữ liệu glossary

Toàn bộ nội dung trong thư mục `data/glossary/` được phát hành theo **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**: https://creativecommons.org/licenses/by-sa/4.0/

- `raw/` chứa dữ liệu thô kèm `provenance` (URL, revid nếu có, giấy phép, ngày lấy) cho từng mục:
  - `wikipedia_glossary.json`, `phrase_evidence.json`: Wikipedia tiếng Anh, CC BY-SA 4.0.
  - `viwiki_evidence.json`: Wikipedia tiếng Việt, CC BY-SA 4.0.
  - `wiktionary.json`: Wiktionary tiếng Anh, CC BY-SA 4.0.
  - `wikidata.json`: Wikidata, CC0 1.0 (public domain).
  - `external_refs.json`: nguồn **không phải CC** (blog dev, bài báo). File này **không chứa nội dung** các trang đó, chỉ có URL, ngày lấy, HTTP status, SHA-256 của nội dung lúc lấy và các thuật ngữ đã xác nhận có xuất hiện. Bản quyền nội dung thuộc tác giả.
- `glossary_v0.json`: định nghĩa được diễn đạt lại bằng tiếng Việt dựa trên nguồn CC BY-SA (có chỗ dịch sát), nên cũng phát hành theo CC BY-SA 4.0. Danh sách nguồn của từng mục nằm trong `provenance`.
- `selection_v0.json`: lựa chọn của người duyệt (mục nào dùng trong thí nghiệm, mục nào dự phòng).
- `candidates_v0.json`, `seed_sources.json`, `seed_phrases.json`: danh sách ứng viên và hạt giống tìm nguồn, kèm tham chiếu tới dữ liệu thô ở trên.
- `pack_notes_v0.json`: nội dung chỉ dùng cho pack (định nghĩa tiếng Anh, cách cài đặt, lỗi hay gặp, khi nào hỏi lại), viết từ glossary và kiến thức chung. Vì dựa trên glossary nên cũng phát hành theo CC BY-SA 4.0.

Phần code của repo dùng giấy phép Apache-2.0 (xem `LICENSE` ở thư mục gốc).
