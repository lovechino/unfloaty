# Harness test hành vi (Phaser trong trình duyệt headless)

Harness chạy game Phaser thật trong Chrome hoặc Edge headless. Nó bơm khung theo đồng hồ ảo, phát phím theo khung và đọc trạng thái nhân vật. Dùng cho:
- cổng mutation ở M2: test pass trên bản tham chiếu, fail trên bản cố ý sai;
- chấm code do model sinh ở M3.

Game phải theo [hợp đồng](game-contract.md).

## Cài đặt

```powershell
npm run harness:fetch
```

Lệnh này tải tarball `phaser@3.90.0` từ npm registry và kiểm SHA-256 ghim trong `phaser.mjs`. Sau đó nó giải nén `dist/phaser.min.js` vào `.cache/phaser/3.90.0/`. Phaser không được commit.

- **Trình duyệt:** dùng `COYOTE_BROWSER` nếu có đặt. Nếu không:
  - Windows: tìm Chrome rồi Edge ở các đường dẫn cài đặt chuẩn;
  - Linux: tìm `google-chrome`, `chromium`… trong `PATH`.
- **Không dependency:** điều khiển bằng CDP qua `--remote-debugging-pipe` với `child_process`.

## API

```js
import { openGame, launchBrowser, runScenario } from './lab/harness/index.mjs';

const browser = await launchBrowser();               // tuỳ chọn: dùng chung cho nhiều phiên (~0,7 s mỗi lần mở)
const s = await openGame({
  html,                                              // nội dung file HTML của game
  seed: 1,                                           // seed cho Math.random / crypto.getRandomValues
  probe: (scene, player, game) => ({ combo: scene.combo }),// thuộc tính thêm vào state() mỗi khung (hàm chạy trong trang; trùng tên thì probe thắng)
  browser,                                           // bỏ trống thì phiên tự mở và tự đóng trình duyệt
  strict: true,                                      // vi phạm hợp đồng => step() ném ContractError
  deadlineMs: 60000,                                 // hạn tổng của phiên (ngoài watchdog từng lệnh)
  frameMs: 1000 / 60,                                // ms ảo mỗi khung (mặc định 60 Hz); chỉ đổi cho test delta-time, xem dưới
});
await s.press('ArrowRight');   // hoặc tên tắt: left/right/up/down/jump/attack/dash
await s.step(30);              // chạy 30 khung (1000/60 ms mỗi khung), trả trạng thái khung cuối
await s.release('ArrowRight');
await s.tap('Space', 2);       // nhấn, giữ 2 khung, nhả
await s.until(st => st.onFloor, 120, 'chạm nền'); // chạy tới khung đầu tiên điều kiện đúng, tối đa 120 khung
s.state();                     // { f, t, x, y, vx, vy, blocked: {down, up, left, right}, onFloor, hp?, enemies?, ...probe }
s.enemies();                   // quái ở khung hiện tại: [{ name, x, y, vx, vy, hp, active, onFloor }] (hợp đồng starter)
s.enemy('e1');                 // một quái theo name; null nếu đã destroy()
s.playerHp();                  // this.player.hp
// Ba hàm trên ném ContractError khi game không có this.enemies / this.player.hp.
// Quy ước thời gian (docs/case-format.md): mốc là khung tuyệt đối, đánh số 1.
await s.waitGrounded();        // X1: chờ chạm nền lần đầu (sau spawn khung 0–1 còn onFloor = false)
const L = await s.untilLeaveGround(); // khung đầu tiên onFloor = false: "khung 1" của mốc rời nền
await s.pressAtFrame('jump', 3, L);   // X2: phím có hiệu lực ở khung 3 của mốc (= L + 2); không tự nhả
const H = await s.untilHit('e1');     // mốc trúng: khung đầu tiên hp của e1 giảm (hoặc e1 bị tắt/biến mất)
await s.stepTo(H + 2);         // chạy tới khung tuyệt đối
const r = await s.stillRun('e1', { from: H, maxFrames: 12 }); // chuỗi đứng yên bắt đầu trong H…H+2 (xem dưới)
// r = { start, length, ended, end }; ended = false: đo đủ maxFrames khung mà chưa hết, tức L ≥ length. Không ném lỗi.
await s.waitDeltaSettled();    // chờ Phaser hết chặn/làm mượt delta (trước khi đo ở frameMs khác 60 Hz)
s.trace();                     // trạng thái từng khung từ khung 0 (ngay sau create())
s.inputs();                    // chuỗi input đã phát, kèm khung
await s.violations();          // [{ kind: 'contract'|'network'|'timer'|'warning', frame, detail }]
await s.crashes();             // [{ frame, text }]: lỗi JS chưa bắt của game
await s.report(dir, { error, name }); // ghi báo cáo fail (xem dưới)
await s.close();

// Trọn gói: mở, chạy, fail thì ghi báo cáo, đóng. Không ném lỗi của kịch bản ra ngoài.
const r = await runScenario({ html, browser }, async (s, { openAt }) => { /* ... */ }, { name: 'coyote', reportDir });
// openAt({ frameMs, seed, probe, strict }): mở thêm phiên của cùng game (xem "Tốc độ khung khác 60 Hz"), tự đóng khi kịch bản xong.
// r = { name, status, pass, error, errorCode, frames, traceHash, ms, openMs, report }
```

### Trạng thái kết quả (`status`, hàm `classifyError`)

| status | Khi nào | Lỗi tương ứng |
|---|---|---|
| `passed` | Chạy hết, mọi assert đúng | – |
| `failed` | Sai hành vi: assert hoặc `until` không đạt | `AssertionError`, `Error` |
| `crashed` | Game ném lỗi JS chưa bắt: `error`, `unhandledrejection`, lỗi trong callback rAF, kể cả lúc khởi động. Bơm khung dừng ngay ở khung crash. Áp dụng cả khi `strict: false` | `GameCrashError` (`code: 'crashed'`) |
| `contract` | Vi phạm hợp đồng, kể cả không khởi động được. Thiếu Phaser hoặc có request bị chặn thì tính là `contract` dù kèm lỗi JS | `ContractError` |
| `timeout` | Watchdog cắt: treo, hoặc vượt hạn tổng `deadlineMs` | `HarnessError` `code: 'timeout'` |
| `error` | Lỗi của harness hoặc trình duyệt | `HarnessError` khác |

**Cổng mutation:** mutant chỉ tính là "bị giết" khi kịch bản ra `failed`. Các trạng thái `crashed`, `contract`, `timeout` cho biết bản mutant hỏng, chứ không phải test bắt được hành vi sai.

**`until(pred)`:** `pred` được chạy ngay trong trang, nhiều khung trong một lượt CDP, và dừng ở khung đầu tiên thoả. Muốn vậy thì `pred` phải là hàm thuần trên `state`. Nếu `pred` dùng biến ngoài (closure), harness tự lùi về chạy từng khung ở Node; kết quả như nhau, chỉ chậm hơn. Đo trên ví dụ: số lượt CDP mỗi kịch bản giảm từ 13–61 xuống còn 3–4, hash trace không đổi.

`unhandledrejection` được trình duyệt phát ở một task sau, theo thời gian thật, nên harness thấy nó ở lần `step` kế tiếp chứ không phải trong cùng lượt.

Ghi chú về khung:
- Khung 0 là trạng thái ngay sau `create()`.
- Phím nhấn giữa hai lần `step` có hiệu lực từ khung kế tiếp.
- Các trường của `state()`:
  - `t` là `scene.time.now`;
  - `onFloor` là `body.blocked.down || body.touching.down` (đứng trên hộp động đẩy được chỉ đặt `touching.down`; lý do ở `docs/case-format.md`);
  - `hp` (chỉ khi `this.player.hp` là số) và `enemies` (chỉ khi có `this.enemies`): theo [hợp đồng starter](game-contract.md#starter-game-khởi-đầu-của-case-implement). Game không có hai thứ này thì `state()` giữ nguyên như trước, hash trace không đổi;
  - `enemies[i].vx`, `vy`, `onFloor` là `null` khi quái không có body Arcade (đồng thời là vi phạm `contract` lúc sẵn sàng);
  - số được làm tròn 3 chữ số thập phân.

Ví dụ đầy đủ: `examples/coyote.scenarios.mjs`, dùng hai game `examples/coyote-ok.html` (bản đúng) và `examples/coyote-mut.html` (`COYOTE_MS = 0`). Chạy thử:

```powershell
node lab/harness/examples/coyote.scenarios.mjs
```

### Chuỗi đứng yên: `stillRun`

`await s.stillRun(target, { from, window = 3, maxFrames = 120, eps = 0.5 })` đo chuỗi đứng yên (hitstop, khựng) theo quy ước mốc H của `docs/case-format.md`.

- `target`: `'player'`, tên quái trong `this.enemies` (`'e1'`), hoặc hàm `state => ({ x, y })` (trả `null` nếu đối tượng không còn).
- Đứng yên ở khung f: |x(f) − x(f−1)| ≤ `eps` và |y(f) − y(f−1)| ≤ `eps`. Quái đã biến mất ở f − 1 hoặc f thì không đứng yên.
- Chuỗi bắt đầu ở khung đứng yên đầu tiên trong `from` … `from + window − 1` (mặc định H…H+2), đếm tới trước khung đầu tiên không đứng yên.
- Kết quả `{ start, length, ended, end }`:
  - `ended: true`: chuỗi đã kết thúc, `length` = L chính xác, `end` = khung đứng yên cuối;
  - `ended: false`: đã đo đủ `maxFrames` khung mà chưa thấy khung không đứng yên, tức **L ≥ `length`**. Helper **không ném lỗi** trong trường hợp này;
  - không khung nào trong cửa sổ đứng yên: `{ start: null, length: 0, ended: true, end: null }`.
- Helper tự step tới khung cần đọc và dừng ở khung đầu tiên không đứng yên (hoặc khung `start + maxFrames − 1`). Khung đã chạy qua thì đọc lại từ `trace()`, nên gọi lần hai cho đối tượng khác không step thêm.
- Cách assert:
  - "khựng đủ dài" (L ≥ `min` − dung sai): chỉ assert `length`; pass cả khi `ended: false`;
  - "khựng phải kết thúc" / "L ≤ `max` + dung sai": đặt `maxFrames` ≥ `max` + `tolerance_frames` + 1, assert `ended === true` và `length ≤ max + tolerance_frames`.
- `measureStillRun(posAt, opts)` (export từ `index.mjs`) là cùng thuật toán trên một hàm `posAt(f)` bất kỳ, ví dụ đọc từ trace đã có.

### Tốc độ khung khác 60 Hz (`frameMs`, test delta-time)

`openGame({ html, frameMs: 1000 / 30 })` cho rAF ảo bước `frameMs` ms mỗi khung: `performance.now`, `Date`, `Event.timeStamp` và `state().t` theo đó. Mặc định `1000 / 60`, nên game và case cũ không đổi gì. Arcade Physics vẫn ở `fps` 60 với `fixedStep` (hợp đồng), nên ở 30 Hz mỗi khung có 2 bước vật lý, ở 144 Hz có khung không có bước nào.

Phaser 3.90 không đưa thẳng thời gian thật cho `update(time, delta)`. Đã đọc mã `TimeStep` của bản ghim và đo bằng harness:

- **Cooldown sau khi vòng lặp start:** `panicMax` khung đầu (mặc định 120), delta bị chặn ở `1000 / fps.target` (16,67 ms). Ở 30 Hz, trong khoảng này game chạy chậm một nửa: cả code dùng `delta` lẫn vật lý Arcade (vật lý cũng nhận delta này). Ở 144 Hz (6,94 ms) không bị chặn.
- **Làm mượt (`fps.smoothStep`, mặc định bật):** delta là trung bình `fps.deltaHistory` khung gần nhất (mặc định 10). Sau cooldown cần thêm 10 khung để delta bằng đúng `frameMs`.
- Delta lớn hơn `1000 / fps.min` (200 ms) bị thay bằng giá trị cũ: `frameMs` > 200 không có nghĩa.
- Mất focus hoặc focus lại cũng đặt lại cooldown. Harness bật focus emulation nên không xảy ra trong phiên.

Việc test-writer cần làm: gọi `await s.waitDeltaSettled()` trước khi đo. Hàm đọc `_coolDown` và `deltaSmoothingMax` của chính game đang chạy rồi step đủ số khung (130 với cấu hình mặc định), nên vẫn đúng khi game đổi `fps.panicMax` hay `deltaHistory`. Sau đó so quãng đường trong **cùng một khoảng thời gian ảo**, ví dụ `step(hz)` = 1 giây ở mỗi tốc độ, chứ không so cùng số khung. Mốc thời gian của phiên khác nhau giữa các tốc độ, nên khi cần mốc chung thì dùng `state().t`.

Trong `test.mjs`, kịch bản không biết html của game đang được test (reference, starter, mutant hay output của model). Vì vậy dùng **`openAt`** trong context của kịch bản thay cho `openGame`:

```js
// test.mjs: async B1(s, { spec, assert, openAt }) { ... }
const run = async hz => {
  const p = await openAt({ frameMs: 1000 / hz }); // cùng game với s, cùng trình duyệt
  await p.waitDeltaSettled();                     // bắt buộc: gọi trên chính phiên phụ
  await p.waitGrounded();
  const a = p.state(); await p.press('right');
  const b = await p.step(hz);                     // 1 giây ảo
  return b.x - a.x;                               // không cần close: harness tự đóng
};
const [d30, d144] = [await run(30), await run(144)];  // game dùng delta: d30 ≈ d144
```

`openAt` (do `runScenario` cấp, cổng mutation và runner M3 dùng nguyên như vậy):
- mở phiên mới của **cùng** game, cùng html, trình duyệt, seed và probe như phiên chính. Chỉ đổi được `frameMs`, `seed`, `probe`, `strict`; truyền khoá khác là lỗi `usage`, kịch bản ra `error`;
- phiên phụ chỉ có phần còn lại của `deadlineMs` của phiên chính, nên cả kịch bản vẫn nằm trong một hạn tổng. Mỗi phiên phụ mất khoảng 0,7 s để mở, cộng 130 khung chờ delta;
- mọi phiên phụ được đóng khi kịch bản kết thúc, kể cả khi lỗi;
- crash, vi phạm hợp đồng hay timeout ở phiên phụ phân loại như ở phiên chính (`crashed`, `contract`, `timeout`). Báo cáo fail vẫn chỉ ghi phiên chính `s`.

Test của harness (`tests/harness.test.mjs`) kiểm: game cộng `60 * delta / 1000` mỗi khung đi 60 px trong 1 giây ảo ở cả 30 Hz lẫn 144 Hz; game cộng 1 px mỗi khung đi 30 px và 144 px; trước `waitDeltaSettled`, 1 giây ảo ở 30 Hz chỉ đi 30 px.

## Báo cáo khi fail

`s.report(dir)` hoặc `runScenario(..., { reportDir })` ghi vào thư mục do người gọi chọn. Harness **từ chối ghi vào repo**, trừ `.cache/`. Các file:

| File | Nội dung |
|---|---|
| `report.json` | Lỗi (đã lọc đường dẫn người dùng và chuỗi giống token), seed, phiên bản Phaser và trình duyệt, chuỗi input kèm khung, 30 khung trạng thái cuối, console log gắn số khung, vi phạm, request bị chặn, thời gian |
| `report.md` | Bản đọc nhanh cho người và agent, có bước tái hiện |
| `screenshot.png` | Ảnh chụp lúc fail |
| `game.html` | Đúng bản game đã chạy |
| `repro.mjs` | Script phát lại đúng chuỗi input (`node repro.mjs`), in bảng khung cuối |

## Tất định và cô lập

- **Thời gian:**
  - `requestAnimationFrame` ảo: harness bơm từng khung với `now = khung × frameMs` (mặc định 1000/60).
  - `performance.now`, `Date`, `Event.timeStamp` đều theo đồng hồ ảo. Riêng `Event.timeStamp` là vì Phaser dùng nó cho `Key.getDuration`.
  - `Math.random` và `crypto.getRandomValues` theo seed.
- **Khởi động:** harness chờ bằng thời gian thật và không bơm khung cho tới khi `game.isRunning`, và trong lúc scene đang preload. Nhờ vậy số khung trước `create()` không phụ thuộc tốc độ máy.
- **Cô lập:** mỗi phiên dùng một BrowserContext mới. Mỗi lần `launchBrowser` dùng một profile tạm, xoá khi đóng.
- **Chặn mạng:** gồm 5 lớp, mỗi lớp đã kiểm riêng.
  1. Fetch domain: chỉ origin ảo `http://game.coyote.test` được phục vụ từ bộ nhớ, mọi request khác bị `failRequest`.
  2. Header CSP trên trang game.
  3. `--host-resolver-rules=MAP * ~NOTFOUND`.
  4. Proxy không tồn tại cho mọi kết nối, kể cả loopback. Lớp này chặn WebSocket, thứ không đi qua Fetch domain.
  5. Local Network Access sẵn có của Chrome.
- **Watchdog:** lệnh CDP quá hạn thì harness huỷ context đang treo; nếu vẫn không được thì kill trình duyệt. Ngoài ra mỗi phiên có hạn tổng `deadlineMs`, mặc định 60 s. Hạn này chặn trường hợp game chậm mà chưa treo: từng lệnh dưới ngưỡng watchdog, nhưng cộng lại không có trần.

## Cờ trình duyệt đáng chú ý

- `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader`: WebGL chạy trên SwiftShader ở mọi máy, có hay không có GPU.
- `--disable-gpu-compositing`: compositing bằng phần mềm. Đo trên máy dev, mở game giảm từ 4–7 s xuống khoảng 0,6 s; đổi lại mỗi khung tốn khoảng 5 ms. WebGL vẫn là SwiftShader.
- `--edge-skip-compat-layer-relaunch`, và xoá biến `__COMPAT_LAYER` khỏi env: khi thấy biến này, Edge tự khởi động lại thành process tách rời rồi thoát mã 0, làm mất pipe.

## Giới hạn còn lại

- `setTimeout`, `setInterval`, `postMessage` (kể cả `MessageChannel`) và `requestIdleCallback` của code game vẫn chạy theo đồng hồ thật. Harness chỉ báo vi phạm `timer` chứ không ảo hoá chúng. Microtask (`Promise`, `queueMicrotask`) chạy trong khung hiện tại nên vẫn tất định.
- Mỗi kịch bản mở một BrowserContext mới, mất khoảng 260 ms trên khoảng 730 ms mở game. Không dùng lại tab bằng reload, vì `localStorage`, IndexedDB và cache sẽ mang trạng thái sang kịch bản sau. Gửi song song các lệnh thiết lập context cũng đã thử: không nhanh hơn.
- Máy ngủ (Modern Standby) trong lúc chạy làm kịch bản đang chạy fail sau khi máy thức, vì timer watchdog bắn ngay khi thức dậy. Chạy lô dài thì giữ máy thức.
- Chỉ hỗ trợ Phaser nạp bằng thẻ `<script>` (UMD). Bản ESM đã bundle không bắt được `Phaser.Game`.
- Phím không tự lặp (autorepeat) như bàn phím thật khi giữ lâu.
- Chưa đo việc chạy song song nhiều context trên một trình duyệt.
