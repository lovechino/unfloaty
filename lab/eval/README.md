# Eval runner (M3, khung)

Một vòng A/B: hai biến thể prompt × mọi case `implement` đã `accepted` × N lần thử, gửi chung **một Message Batch**, lưu kết quả vào SQLite ngay khi batch xong, chấm tầng 1 (code chạy được) và tầng 2 (test hành vi) bằng harness trình duyệt, rồi in báo cáo markdown.

Prompt, tham số và lý do: `docs/drafts/eval-prompts-rubric.md`. Bảng `runs`/`results`: `docs/schema.md`.

## Chạy

```
npm run eval -- --a A --b D --split dev                      # cần COYOTE_LAB_DATA, ANTHROPIC_API_KEY, trình duyệt + npm run harness:fetch
npm run eval -- --a A --b D --split dev --resume msgbatch_…  # tiếp tục batch đã gửi; dòng đã lưu không ghi lại
npm run eval -- --a A --b T --split sample --include-pending --dry-run req.jsonl   # chỉ ghi request, không gọi API
```

### Dùng OpenRouter thay cho API của Anthropic

Điền `OPENROUTER_API_KEY` trong `.env` (model mặc định: `minimax/minimax-m3.1-flash`, đổi bằng `OPENROUTER_MODEL`), rồi thêm `--provider openrouter` (hoặc đặt `COYOTE_EVAL_PROVIDER=openrouter`):

```
npm run eval -- --a A --b D --split sample --include-pending --attempts 1 --provider openrouter   # thử nhanh trên case mẫu
npm run eval -- --a A --b D --split dev --provider openrouter
npm run eval -- --a A --b D --split dev --provider openrouter --resume openrouter_…   # chỉ gọi phần chưa có kết quả
```

- **Không phải batch:** gọi từng request, tối đa `--concurrency` cùng lúc (mặc định 3), lưu từng kết quả ngay khi xong.
- **Model miễn phí (`:free`):** OpenRouter giới hạn 20 request/phút, và 50 request/ngày nếu tài khoản đã mua dưới 10 credit. Số request = số case × 2 biến thể × `--attempts`. Hết hạn mức thì runner dừng và in lệnh `--resume` để chạy tiếp hôm sau.
- **Dữ liệu private:** dev set nằm trong repo private, nên mặc định `OPENROUTER_DATA_COLLECTION=deny` (chỉ provider không thu thập dữ liệu). Model nào chỉ chạy được với `allow` thì provider có thể lưu prompt và dùng để huấn luyện.
- **So sánh:** điểm giữa các model không so được với nhau; hai biến thể trong một vòng luôn dùng cùng model. OpenRouter có thể chuyển request giữa các provider; provider thật được ghi trong `results.meta`.
- **Model mặc định:** hai vòng dev ngày 2026-12-24 (36 case × 2 biến thể × 3 lần = 216 request) tốn thật $0,55 và $0,65. Giá niêm yết gấp đôi trong khoảng 01:00–15:00 UTC, nên trần `--max-usd` có thể chặn vào giờ đó. Một số model khác trả 403 "not available in your region" tuỳ nơi gọi.
- **Chi phí:** lấy từ `usage.cost`; trần `--max-usd` tính theo giá công khai của model trước khi gửi.

**Lần đánh giá cuối:** `--final-test` mở test set (thay cho `--split`), chỉ khi người duyệt cho phép và chỉ một lần: đã có batch trên test set thì runner từ chối, trừ `--resume` đúng batch đó. Báo cáo không in nội dung yêu cầu.

Tuỳ chọn: `--attempts` (mặc định 3), `--max-usd` (mặc định 50: chặn trước khi gửi nếu cận trên ước tính vượt), `--out <file>` (ghi báo cáo), `--db <file>` (DB khác `$COYOTE_LAB_DATA/db/lab.sqlite`), `--dir <thư mục dataset>`.

## Có gì

| File | Việc |
|---|---|
| `prompts.mjs` | khung prompt chung; hợp đồng đọc nguyên văn từ `lab/harness/game-contract.md`; biến thể T, A, C, D; system có `cache_control` TTL 1 giờ; `effort: medium`, `max_tokens: 32000`, không gửi nhiệt độ |
| `dataset.mjs` | nạp phiên bản `accepted` mới nhất của mỗi case; bỏ case `clarify` (cần judge); từ chối test set, trừ `--final-test` |
| `batch.mjs` | client Message Batches bằng HTTP thuần (lab không dependency), `anthropic-version: 2026-10-21` |
| `openrouter.mjs` | client OpenRouter (chat completions, stream), cùng giao diện với `batch.mjs`; thử lại khi bị giới hạn tốc độ |
| `extract.mjs` | kiểm `stop_reason` trước; lấy khối ```html đầu tiên; tách refusal / không có khối / bị cắt / lỗi API |
| `grade.mjs` | chạy test của case trên output qua `lab/dataset/case-harness.mjs` |
| `stats.mjs` | điểm theo case (trung bình N lần), bootstrap cặp có seed, theo thuật ngữ, điều kiện dừng tạm (PLAN §7 mục 4) |
| `cost.mjs` | chi phí theo `usage` (giá batch); ước tính cận trên trước khi gửi |
| `report.mjs` | báo cáo: kết luận, bảng, CI, tốt lên/tệ đi, theo nhóm, 2–3 case minh hoạ mỗi chiều; không in output thô |
| `run.mjs`, `cli.mjs` | ghép các bước |

Refusal, lỗi API, batch hết hạn: lưu với `tests_pass = NULL`, không tính vào mẫu số và đếm riêng trong báo cáo. Không có khối html hoặc bị cắt vì hết `max_tokens`: tính là fail.

## Chưa có

- Biến thể nhiều lượt B, B′, E (cần một lượt gọi trước khi sinh code).
- Tầng 3 (judge theo rubric) và case `clarify`: M4.
- Đo độ trễ (`latency_ms` để trống: batch không cho độ trễ từng request có ý nghĩa).
- Ảnh chụp và báo cáo lỗi chi tiết khi case fail: harness đã có `reportDir`, runner chưa nối.
- Kiểm S8 (model đổi màn chơi/`Tuning`) bằng diff.

Test (`tests/eval.test.mjs`) chỉ dùng dữ liệu giả: client giả, grader giả, không gọi API, không mở trình duyệt. Chạy thật trên dataset cần `coyote-lab` và API key.
