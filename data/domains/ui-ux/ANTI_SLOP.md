# UI design chống "AI slop" (v0, bản nháp)

Mục tiêu: khi người dùng nói "làm cho hiện đại / sạch / sang / chuyên nghiệp / đỡ giống AI", agent không đoán ra giao diện mẫu trung bình (gradient tím, chữ mặc định, ba thẻ giống nhau, nội dung giả) mà chuyển lời đó thành thuật ngữ cụ thể, rồi kết quả được **đo** trên trang đã render.

Khác các skill chống slop hiện có (ví dụ Taste Skill, MIT): họ đưa quy tắc và hướng phong cách cho agent; coyote đưa **thuật ngữ đo được** và **case có điều kiện qua/trượt**, để so có skill và không có skill bằng số.

## File

| File | Nội dung | Trạng thái |
|---|---|---|
| `candidates_design_v0.json` | 17 thuật ngữ (chữ, lưới, màu, design system, phong cách, nội dung), cùng định dạng `candidates_v0.json` của PR #9, không trùng 28 mục của #9 | Chưa duyệt, chưa qua collector |
| `vague_asks_v0.json` | 5 từ ô dù (hiện đại, sạch, sang, chuyên nghiệp, đỡ giống AI): vì sao mơ hồ, các hướng cụ thể, câu hỏi lại, mặc định an toàn | Chưa duyệt |
| `slop_signs_v1.json` | Bản đang dùng: thêm `subtitle-under-heading` (19 dấu hiệu, 15 `scored`) | Ngưỡng là mặc định tạm |
| `slop_signs_v0.json` | 18 dấu hiệu slop, mỗi dấu hiệu nối với thuật ngữ sửa nó và một phép đo trên DOM/computed style. 14 dấu hiệu `scored`, 4 dấu hiệu `signal_only` (chỉ báo, không tính điểm) | Ngưỡng là mặc định tạm |
| `case_candidates_v0.json` | 10 case ứng viên (8 `implement`, 2 `clarify`) chỉ ở dạng đặc tả | Chưa có test, starter, reference, mutant |
| `ui-case.schema.json` | Schema riêng cho case UI (đo theo độ rộng viewport); `case_candidates_v0.json` qua schema này | Nháp |
| `seed_phrases_design_add.json` | Cụm tìm Wikipedia cần thêm vào `seed_phrases.json` của #9 khi gộp | Tách file để không đụng #9 |

## Nguồn

- 17 bài Wikipedia tiếng Anh đã thấy tồn tại qua tìm kiếm ngày 2026-12-20 (Line length, Characters per line, Letter spacing, Typographic alignment, Grid (graphic design), International Typographic Style, Color scheme, "Tint, shade and tone", Design system, Flat design, Skeuomorph, Neumorphism, Glassmorphism, Lorem ipsum, Filler text, Stock photography, Widows and orphans). Chưa qua collector: build sẽ báo nếu thứ hạng tìm kiếm hay tên bài không khớp.
- `type-scale` và `design-token` không có nguồn CC: chỉ lưu URL (Spec.fm, bài về modular scale; W3C Design Tokens Format Module 2025.10), không chép nội dung. robots.txt của hai trang chưa đọc được từ máy này; collector sẽ kiểm.
- Danh mục dấu hiệu slop viết lại bằng lời mình; `refs` chỉ là URL tham khảo (bài blog, repo Taste Skill), không chép nội dung.

## Đã quyết (20/12/2026)

1. **Schema case UI riêng** (`ui-case.schema.json`), không sửa `lab/dataset/case.schema.json` của game.
2. **Harness đo trang HTML:** làm sau khi game xong M2–M4. Chưa có code.
3. **Starter, test, reference, mutant** cho 10 case: làm sau.
4. **Ngưỡng trong `slop_signs_v0.json`** là mặc định tạm, chờ kênh đo slop chốt.
5. **Dấu hiệu `signal_only`** chỉ được báo ra cho judge/người chấm, không tính vào điểm.
6. **Giữ file riêng**, không gộp vào `candidates_v0.json` của #9. Khi build: `--candidates=candidates_v0.json,candidates_design_v0.json`; nhập `seed_phrases_design_add.json` vào `seed_phrases.json` của #9 trước khi chạy collector.
7. **Mục không có nguồn CC** chỉ lưu URL, không chép nội dung.

## Giấy phép

Các file trên phát hành theo CC BY-SA 4.0 như `data/glossary/`, vì định nghĩa sẽ dựa trên nguồn Wikipedia. File `LICENSE.md` của thư mục này đi kèm PR #9; PR này không tạo file đó để tránh xung đột khi gộp.
