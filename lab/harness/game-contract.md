# Hợp đồng game cho test hành vi

Mọi game Phaser được chấm bằng harness (`lab/harness/`) phải theo hợp đồng này. Gồm bản tham chiếu và bản cố ý sai của dataset M2, và code do model sinh ở M3.

Hợp đồng cố ý **tối thiểu**: chỉ đòi những gì harness cần để đọc trạng thái và phát input. Mỗi yêu cầu thêm có thể làm lệch hành vi của model, mà hành vi đó chính là biến số cần đo.

## Yêu cầu

1. **Một file HTML duy nhất.** Phaser nạp bằng thẻ `<script src="phaser.min.js"></script>`, đường dẫn tương đối và cục bộ. Harness phục vụ Phaser **3.90.0** ở đúng đường dẫn đó.
   - Không dùng bundler hay ES module import của Phaser.
   - Không có file JS, ảnh hay âm thanh nào khác.
   - Asset tự sinh bằng `Graphics` + `generateTexture`, hoặc dùng data URI.
2. **Gán instance game:** `window.__game = new Phaser.Game(config)`.
   - Quên gán thì harness vẫn bắt được instance qua `Phaser.Game.prototype.boot`, nhưng ghi cảnh báo.
3. **Scene chơi chính có key `'main'`** (`super('main')` hoặc `{ key: 'main' }`).
4. **`this.player`** trong scene `'main'` là sprite Arcade Physics, tức là có `body` Arcade, ví dụ `this.physics.add.sprite(...)`. Phải có ngay sau `create()`.
5. **Arcade Physics mặc định về thời gian:** không tắt `fixedStep`, không đổi `fps` khác 60, không bật `fps.forceSetTimeOut`.
6. **Bộ phím chung:**

   | Hành động | Phím |
   |---|---|
   | Chạy trái / phải | `ArrowLeft` / `ArrowRight` |
   | Lên / xuống (leo, nhìn, thả xuống nền) | `ArrowUp` / `ArrowDown` |
   | Nhảy | `Space` |
   | Đánh | `X` |
   | Dash | `C` |

   Đọc phím qua `this.input.keyboard` của Phaser (`createCursorKeys`, `addKey`, `addKeys`, `JustDown`, `getDuration`...).
7. **Không tải gì từ mạng:** không CDN, không font web, không `fetch` hay WebSocket.
8. **Không dùng `setTimeout` / `setInterval` (hay `postMessage`, `MessageChannel`, `requestIdleCallback`) cho logic gameplay.** Dùng thời gian của game thay thế:
   - `update(time, delta)`, `this.time.now`;
   - `this.time.delayedCall`, `this.time.addEvent`;
   - tween.

## Starter: game khởi đầu của case `implement`

Quyết định ngày 2026-12-19: mỗi case `implement` kèm `starter/game.html`. Đó là game chạy được, có sẵn màn chơi, quái và đòn đánh, nhưng **chưa có** cơ chế mà case yêu cầu. Model được eval nhận prompt cùng starter và sửa starter. Test hành vi chạy trên màn chơi của starter. Lý do:
- yêu cầu thật của người dùng luôn đi kèm game của họ;
- hình học màn chơi phải cố định thì test mới ổn định.

Các điều dưới đây là **hợp đồng chung**. Mọi starter, mọi reference/mutant dựng từ starter, và mọi bản sửa của model đều phải giữ. Ví dụ đầy đủ: [`data/dataset/sample/coyote-time-ledge/v4/starter/game.html`](../../data/dataset/sample/coyote-time-ledge/v4/starter/game.html).

### S1. Theo đủ hợp đồng chung

Starter theo mọi mục 1–8 ở trên: một file HTML, `window.__game`, scene `'main'`, `this.player` Arcade, thời gian mặc định, bộ phím chung, không mạng, không timer.

### S2. Màn chơi cố định

- Bố cục (nền, bục, tường, vị trí quái) và vị trí bắt đầu của người chơi là **hằng số** trong code, tạo trong `create()`.
  - Không sinh màn ngẫu nhiên, không phụ thuộc kích thước cửa sổ.
  - Khai báo ở đầu script, ví dụ `PLATFORMS`, `ENEMIES`, `PLAYER_START`, để model và test-writer đọc được.
- Thông số vật lý và gameplay là hằng số `UPPER_SNAKE_CASE` gom ở đầu script (khối `Tuning`): trọng lực, tốc độ chạy, lực nhảy, máu, sát thương, tầm đánh, thời lượng đòn, hồi chiêu.
- `case.json.spec.notes` mô tả màn chơi bằng lời (toạ độ bục, khe, quái, vị trí bắt đầu), để test-writer viết test mà không phải đoán.

### S3. Quái: `this.enemies`

- `this.enemies` là group Arcade động: `this.enemies = this.physics.add.group()`. Không dùng `staticGroup`.
- Mỗi phần tử là sprite có body Arcade, tạo bằng `this.enemies.create(x, y, key)` hoặc `this.physics.add.sprite` rồi `this.enemies.add(...)`.
- Mỗi quái có:
  - `hp`: số, lớn hơn 0 lúc tạo;
  - `name`: chuỗi riêng, không trùng, ví dụ `'e1'`, `'e2'`. Test tìm quái bằng `name`.
- Có ngay sau `create()`, như `this.player`.
- Quái chết khi `hp ≤ 0`:
  - cách khuyên dùng: `enemy.disableBody(true, true)`. Quái vẫn ở trong group với `active: false`, test còn đọc được `hp`;
  - `enemy.destroy()` cũng hợp lệ. Quái biến khỏi `this.enemies`, test coi là đã chết.
- Starter không có quái nào thì vẫn tạo `this.enemies` rỗng.
- Quái va chạm với nền. Va chạm giữa người chơi và quái (chặn, gây sát thương) do starter quyết định; nếu có thì thông số nằm trong khối `Tuning`.

### S4. Đòn đánh: phím `X`

- `X` đánh được **cả trên đất lẫn trên không**. Đòn kích hoạt ở khung mà lần nhấn `X` có hiệu lực (`JustDown`).
- Đòn thường đánh về **hướng đang quay mặt**:
  - lúc bắt đầu, người chơi quay sang phải;
  - `ArrowLeft` / `ArrowRight` đổi hướng; nhả phím thì giữ hướng cũ.
- **Trên không, `ArrowDown` + `X` là đòn bổ xuống**: vùng đánh nằm dưới chân người chơi.
  - Trên đất, `ArrowDown` + `X` là đòn thường.
  - Thứ tự nhấn: giữ `ArrowDown` trước hoặc cùng khung với `X`.
- Mỗi lần trúng trừ `hp` của quái `ATTACK_DAMAGE` (starter mẫu: 1). **Một cú đánh trúng mỗi quái tối đa một lần**, dù vùng đánh còn chạm quái ở các khung sau.
- Vùng đánh, thời lượng (`ATTACK_ACTIVE_FRAMES`) và hồi chiêu (`ATTACK_COOLDOWN_FRAMES`) là hằng số trong khối `Tuning`.
- Đòn đánh đếm theo khung trong `update()` hoặc dùng `this.time`, không dùng timer của trình duyệt (mục 8).

### S5. Test đọc "đánh trúng" thế nào: chỉ đọc `hp`

Hợp đồng **không** có sự kiện hay bộ đếm "đánh trúng". Test suy ra cú trúng từ `hp` của quái theo từng khung:
- khung trúng là khung đầu tiên `hp` giảm;
- quái biến khỏi `this.enemies`, hoặc `active` thành `false`, cũng tính là trúng (đòn kết liễu).

Lý do chọn cách tối giản này:
- `hp` đã bắt buộc (S3), nên không thêm gì model phải giữ. Mỗi thứ thêm vào hợp đồng là một chỗ model có thể làm hỏng, và làm lệch biến số cần đo.
- Sự kiện (ví dụ `this.events.emit('hit')`) phải được model gọi đúng chỗ. Model quên gọi thì test fail dù cơ chế đúng, nên test đo sai thứ.
- `hp` đọc được ở mọi khung qua `state()`, nên test vẫn đo được thời điểm. Ví dụ hitstop: từ khung trúng, đếm số khung mà vị trí người chơi và quái đứng yên.

Giới hạn: hai quái cùng mất `hp` trong một khung thì test vẫn phân biệt được, vì đọc theo `name`. Nhưng test không biết cú trúng đến từ đòn thường hay đòn bổ xuống. Case nào cần phân biệt thì test đặt người chơi sao cho chỉ một loại đòn chạm được quái.

### S6. Máu người chơi: `this.player.hp` (chỉ khi case cần)

- Case về nhận sát thương (bất tử tạm thời, knockback...) thì starter đặt `this.player.hp` là số trong `create()`.
- Case không cần thì starter không đặt. Nếu có thì phải là số: harness báo vi phạm `contract` khi `this.player.hp` tồn tại mà không phải số.

### S7. Starter không chứa cơ chế, không gợi ý

- Starter **chưa có** cơ chế mà case yêu cầu. Test phải fail trên starter (xem `case-format.md`, cổng mutation, `starter_fails`).
- Starter không chứa thuật ngữ hay alias của `term_ids`, kể cả trong tên biến, comment hay `<title>` (cổng lộ đáp án quét `starter/`). Ví dụ: case coyote thì `<title>` không được là `coyote-time-ledge`.
- Không có comment chỉ chỗ cần sửa (`// TODO: thêm ... ở đây`).
- Không thêm cơ chế ngoài phạm vi làm che hành vi cần test. Ví dụ: case coyote thì quái không được đứng trên đường người chơi chạy tới mép.
- Starter, reference và mutant cùng một màn chơi:
  - reference = starter + cơ chế, sửa ít nhất có thể;
  - mutant = reference + một lỗi ngữ nghĩa.

### S8. Model sửa starter: không đổi những gì test dựa vào

Trừ khi yêu cầu của người dùng nói rõ, bản sửa **không được đổi**:
- bố cục màn chơi: nền, bục, khe, tường, vị trí và số lượng quái;
- vị trí bắt đầu của người chơi;
- thông số vật lý và gameplay trong khối `Tuning`: trọng lực, tốc độ chạy, lực nhảy, kích thước body, máu, sát thương, tầm và thời lượng đòn, hồi chiêu;
- tên `this.player`, `this.enemies`, `name` của từng quái, key scene `'main'`, bộ phím.

Được làm: thêm biến, hằng số, hàm, trạng thái mới; thêm code vào `create()` / `update()`; thêm hiệu ứng hình ảnh.

Đổi đơn vị không tính là đổi giá trị: được viết lại một hằng số tính theo khung sang tính theo thời gian (giây, ms, hoặc nhân với `delta`), kể cả hằng số trong `Tuning`, **miễn hành vi ở 60 Hz giữ nguyên**. Ví dụ: `RUN_SPEED = 3` (px mỗi khung) thành `RUN_SPEED = 180` (px/s) dùng với `delta / 1000`. Case `delta-time` bắt buộc phải đổi kiểu này. Đổi giá trị thật (nhảy cao hơn, chạy nhanh hơn ở 60 Hz) thì vẫn là vi phạm.

Lý do: test đặt người chơi theo toạ độ của starter. Đổi màn chơi hay vật lý thì test có thể fail vì lý do khác với cơ chế đang đo, hoặc pass nhờ may mắn.

Khi bản sửa vi phạm điều này, test thường ra `failed` chứ harness không bắt được. Chấm rubric ở M3 nên kiểm thêm bằng diff khối `Tuning` và `PLATFORMS` / `ENEMIES` / `PLAYER_START` với starter. Dòng `Tuning` đổi đơn vị theo đoạn trên (ví dụ px/khung × 60 = px/s) không phải vi phạm: đối chiếu giá trị quy về 60 Hz, không đối chiếu chuỗi.

### Harness đọc trạng thái starter

`state()` có thêm hai trường, chỉ khi game có:
- `hp`: `this.player.hp`;
- `enemies`: `[{ name, x, y, vx, vy, hp, active, onFloor }]` theo thứ tự trong `this.enemies`.

Phiên có các hàm đọc nhanh:
- `s.enemies()`: mảng trên ở khung hiện tại;
- `s.enemy(name)`: một quái, `null` nếu đã `destroy()`;
- `s.playerHp()`: máu người chơi.

Game thiếu `this.enemies` hoặc `this.player.hp` mà kịch bản gọi các hàm này thì harness ném `ContractError`, kịch bản ra `contract` chứ không phải `failed`. Lúc sẵn sàng, harness kiểm S3 và S6 (group Arcade, body, `hp`, `name` riêng) và ghi vi phạm `contract`. Chi tiết API: [`lab/harness/README.md`](README.md).

## Harness kiểm và báo gì

| Vi phạm | Cách harness phát hiện | Kết quả |
|---|---|---|
| Thiếu Phaser, nạp Phaser từ CDN | `window.Phaser` không có; request ra ngoài bị chặn | `ContractError` lúc `openGame`: "không có window.Phaser…" |
| Không tạo `Phaser.Game` | không bắt được instance | `ContractError`: "không tạo Phaser.Game nào…" |
| Không có scene `'main'` | `game.scene.getScene('main')` rỗng | `ContractError`, kèm danh sách key scene hiện có |
| Không có `this.player` / không có body / body không phải Arcade | đọc thẳng trong trang | `ContractError` nêu đúng phần thiếu |
| Preload kẹt (tải asset từ mạng) | scene đứng ở trạng thái LOADING | `ContractError`, kèm lỗi trong trang |
| `fixedStep` tắt, `fps` ≠ 60, `forceSetTimeOut` | kiểm lúc sẵn sàng | vi phạm `contract` |
| `this.enemies` không phải group Arcade; quái thiếu body Arcade, `hp` hay `name`, hoặc trùng `name`; `this.player.hp` không phải số | kiểm lúc sẵn sàng | vi phạm `contract` |
| Kịch bản đọc quái hoặc máu (`s.enemies()`, `s.enemy()`, `s.playerHp()`) mà game không có | đọc `state()` | `ContractError`, kịch bản ra `contract` |
| Phaser khác 3.90.0 | `Phaser.VERSION` | vi phạm `contract` |
| Request ra ngoài, file cục bộ không tồn tại | Fetch domain, CSP | vi phạm `network` |
| `setTimeout` / `setInterval` / `postMessage` (kể cả `MessageChannel`) / `requestIdleCallback` từ code game | shim bọc các hàm này và đọc stack; lệnh gọi từ `phaser.min.js` không tính | vi phạm `timer`, kèm vị trí gọi |
| Lỗi JS chưa bắt (`error`, `unhandledrejection`, lỗi trong `update`) | shim bắt, dừng bơm khung | `GameCrashError`, trạng thái `crashed` (không phải vi phạm hợp đồng; luôn kết thúc kịch bản) |
| Quên `window.__game` | instance bắt qua `boot` | chỉ `warning`, không làm fail |
| Treo (vòng lặp vô hạn) | watchdog cho mỗi lệnh CDP | `HarnessError` code `timeout`; harness huỷ context, cần thì kill trình duyệt |

Ở chế độ `strict` (mặc định), vi phạm mới thuộc loại `contract`, `network` hoặc `timer` làm lệnh `step()` kế tiếp ném `ContractError`. Lỗi này liệt kê từng vi phạm kèm số khung. `strict: false` chỉ ghi lại; đọc bằng `s.violations()`.

## Bản đưa vào prompt (tiếng Anh)

Đoạn này dùng nguyên văn trong prompt sinh code ở M3, để mọi biến thể prompt A/B có cùng hợp đồng:

```
Technical contract (required so the game can be tested automatically):
- Deliver ONE self-contained HTML file. Load Phaser 3.90 with <script src="phaser.min.js"></script> (local, relative path).
  No other files, no CDN, no network requests. Create textures with Graphics/generateTexture or data URIs.
- Assign the game instance: window.__game = new Phaser.Game(config).
- The gameplay scene has key 'main'. The player is this.player, an Arcade Physics sprite (this.physics.add.sprite).
- Use Arcade Physics with default timing (fixedStep on, 60 fps).
- Controls: ArrowLeft/ArrowRight run, ArrowUp/ArrowDown up/down, Space jump, X attack, C dash. Read them via this.input.keyboard.
- Do not use setTimeout/setInterval for gameplay logic; use update(time, delta), this.time.delayedCall/addEvent or tweens.
```

Case `implement` có starter (từ 2026-12-19, mọi case `implement`) thì nối thêm đoạn này, rồi đến nội dung `starter/game.html`:

```
You are given the user's current game (starter) below. Modify it to fulfil the request and return the full updated HTML file.
- Keep the level exactly as it is: platform layout, gaps, enemy positions and count, and the player start position.
- Keep every constant in the Tuning block (gravity, run speed, jump speed, body sizes, hp, damage, attack reach/duration/cooldown) unless the request explicitly asks to change it.
- Keep the names this.player, this.enemies (an Arcade group; each enemy has hp and a unique name), the scene key 'main' and the controls.
- X attacks on the ground and in the air; in the air, ArrowDown + X is the downward strike.
- You may add new variables, constants, functions and visual effects.
```
