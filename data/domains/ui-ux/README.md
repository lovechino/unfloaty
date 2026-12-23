# Domain pack: UI/UX + design (v0, bản nháp)

Mở rộng coyote ra ngoài game: dạy agent dịch lời mô tả mơ hồ về giao diện ("bấm thích phải chờ mới đổi màu", "đang đọc thì chữ nhảy") sang thuật ngữ và yêu cầu kỹ thuật đúng (optimistic UI, layout shift). Theo `docs/PLAN.md` §2: mở rộng làm dưới dạng domain pack (glossary + dataset + test), lõi không đổi.

## Trạng thái

| File | Nội dung | Trạng thái |
|---|---|---|
| `candidates_v0.json` | 28 ứng viên, cùng định dạng `data/glossary/candidates_v0.json` | Viết xong, **chưa duyệt** |
| `seed_sources.json` | Wiktionary (8 mục), truy vấn Wikidata, cụm viwiki, 11 URL ngoài | Chưa chạy collector |
| `seed_phrases.json` | 28 cụm tìm trên Wikipedia tiếng Anh | Chưa chạy collector |
| `selection_proposal.json` | Đề xuất 14 mục chính, 4 dự phòng, 2 chỉ dùng để hỏi lại | **Chờ người duyệt chọn** |

Cập nhật 2026-12-23: collector đã chạy (`raw/`), có `glossary_v0.json`, `selection_v0.json` (32 mục, lựa chọn tạm, **người duyệt chưa xem từng mục**) và `pack_notes_v0.json`; skill `uxvocab` sinh từ các file này. `seed_phrases_design_add.json` đã gộp vào `seed_phrases.json`. Các mục ghi "chưa chạy" bên dưới là trạng thái trước đó.

## Tiêu chí chọn

Giữ tiêu chí của M1 (`docs/PLAN.md` M1 và cách đã chọn 12 thuật ngữ game), thêm một tiêu chí cho UI:

1. **Có nguồn và giấy phép**: mỗi mục có ít nhất một nguồn; ưu tiên nguồn CC (Wikipedia, Wiktionary, Wikidata); nguồn khác chỉ lưu URL làm bằng chứng.
2. **Có cách nói mơ hồ thật**: ít nhất 3 câu tiếng Việt (có câu không dấu/viết tắt cho slice tiếng Việt ở M5) và 2 câu tiếng Anh.
3. **Kiểm được bằng test hành vi trong trình duyệt headless** (harness CDP của M2): đo được qua DOM, thời gian ảo hoặc computed style. Ví dụ: debounce (đếm số request khi gõ), toast (tự ẩn sau N ms), modal (focus không rời hộp thoại, Esc đóng), contrast (tính tỉ lệ từ màu tính toán), touch target (kích thước hộp ≥ 24 px), layout shift (vị trí phần tử trước/sau khi ảnh tải).
4. **Không trùng nhau**: cặp dễ nhầm được ghi trong `notes` (debounce/throttle, throbber/progress bar/skeleton).

Mục không kiểm được bằng test tự động (visual hierarchy, white space, gestalt) vẫn giữ làm ứng viên vì là cách nói rất hay gặp; đề xuất dùng `visual-hierarchy` làm case "cần hỏi lại" như `game-feel`. `dark-pattern` để agent nhận ra và cảnh báo, không để cài đặt.

## Nguồn đã kiểm tay (ngày 2026-12-19, qua trình duyệt web, chưa qua collector)

- **Wiktionary** (đúng nhãn đã thấy trên trang): debounce (programming), toast (graphical user interface), undo (computing), affordance (graphical user interface), dark pattern (graphical user interface), infinite scroll (web design), breadcrumb (graphical user interface), leading (typography).
- **Wikipedia** (bài tồn tại, đúng nghĩa): Throbber, Pop-up notification (có nhắc "toast", "snackbar"), Tooltip, Modal window, Autosave, Lazy loading, Infinite scrolling, Flash of unstyled content, Affordance, Progressive disclosure, Fitts's law, Visual hierarchy, White space (visual arts), Leading (có nhắc CSS line-height), Responsive web design, Breadcrumb navigation, Principles of grouping, Dark pattern, Web Content Accessibility Guidelines (có tên tiêu chí 1.4.3 Contrast và 2.5.8 Target Size).
- **URL ngoài** (đã thấy thuật ngữ trên trang): NN/g Skeleton Screens, web.dev CLS, Apollo Optimistic UI. robots.txt đã đọc: nngroup.com (cho phép, Crawl-delay 60), developer.mozilla.org, web.dev (cho phép các đường dẫn dùng ở đây).

## Chưa xác minh

- **Thứ hạng tìm kiếm**: nguồn `page` cần trang nằm trong top 5 của `list=search` cho cụm tương ứng. Cụm trùng tên bài (ví dụ "throbber") gần như chắc chắn; rủi ro cao: `white space` → "White space (visual arts)" (cụm quá phổ biến), `Web Content Accessibility Guidelines` cho mục contrast.
- **Tên bài chính xác**: "Flash of unstyled content" có thể viết hoa khác ("Flash of Unstyled Content"); build sẽ báo nếu sai.
- Bài "Progress bar" chưa mở để kiểm.
- robots.txt của apollographql.com, react.dev, w3.org chưa đọc; collector sẽ kiểm.
- Các trang Wiktionary sau không mở được nên **không dùng**: throbber, tooltip, autosave, hamburger menu, skeuomorphism, lazy loading, modal, whitespace, progress bar.

## Việc còn lại

1. **Collector cần nhận thư mục domain**: `lab/collect/run.mjs`, `run-sources.mjs`, `build-glossary.mjs` đang cứng đường dẫn `data/glossary/`. Cần thêm tham số kiểu `--dir=data/domains/ui-ux` (việc của `builder`, chưa làm trong PR này vì PR chỉ chứa dữ liệu).
2. Chạy collector cho domain → `raw/`, rồi `build:glossary` → `glossary_v0.json`; sửa các nguồn build báo không khớp.
3. Người duyệt chọn mục (sửa `selection_proposal.json` → `selection_v0.json`).
4. Chọn engine/harness cho case UI (trang HTML thuần hay framework) trước khi viết case ở M2.
