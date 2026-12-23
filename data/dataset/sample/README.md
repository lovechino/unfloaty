# Case mẫu (minh hoạ định dạng)

Hai case do `builder` tự viết để minh hoạ `docs/case-format.md`. **Không** lấy từ test set, không dùng để đánh giá.

| Case | Loại | Ghi chú |
|---|---|---|
| `coyote-time-ledge/v1` | `implement` | `rejected`: niêm phong trước khi test chạy thật; B3 kiểm theo `value` thay vì `max` nên đánh trượt bản cài đúng. Giữ lại làm ví dụ cách sửa bằng phiên bản mới (chỉ `status` và `review.json` đổi). |
| `coyote-time-ledge/v2` | `implement` | `rejected`: `test.mjs` viết theo hợp đồng tạm, không chạy được với harness thật (reference 0/3); reference đếm cửa sổ 5 khung thay vì 6. |
| `coyote-time-ledge/v3` | `implement` | `rejected`: không có starter (từ 2026-12-19 case `implement` bắt buộc `starter/game.html`). Khi còn hiện hành, **cổng mutation thật pass:** reference 3/3, `no-coyote` bị giết ở B2, `coyote-never-expires` ở B3, `coyote-after-jump` ở B4. Thử thêm: bản cài đúng với cửa sổ 4 và 9 khung pass; cửa sổ 2 khung fail B2, 12 khung fail B3. |
| `coyote-time-ledge/v4` | `implement` | Bản hiện hành (`parent_version = 3`). Có `starter/game.html` theo [hợp đồng starter](../../../lab/harness/game-contract.md#starter-game-khởi-đầu-của-case-implement): hai bục, khe sâu, quái `e1`, đòn `X` trên đất/trên không, đòn bổ xuống; reference = starter + coyote time. B1, B3, B4 đánh dấu `boundary`. **Cổng mutation thật pass:** reference 3/3, ba mutant bị giết ở đúng B2/B3/B4, starter fail ở B2 (`starter_fails = true`). |
| `game-feel-bland/v1` | `clarify` | Không có test, reference hay mutant; điểm model phải hỏi lại nằm trong `expected_questions`. |

Kiểm tra: `npm run dataset:check -- --split sample`; cổng mutation: `npm run dataset:mutation -- --split sample`. Mọi phiên bản đã niêm phong bằng `MANIFEST` (`npm run dataset:seal -- --split sample`).
