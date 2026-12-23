// Test hành vi của case coyote-time-ledge (mẫu minh hoạ định dạng).
// Viết chỉ từ case.json (spec) và starter/game.html (màn chơi cố định), không đọc reference/ hay mutants/.
// Chạy trên màn chơi của starter: bục trái, khe sâu bên phải. Starter chưa có cơ chế nên phải fail ở B2.
//
// Hợp đồng test.mjs (docs/case-format.md): export const scenarios = { B<n>: async (s, { spec, assert }) => ... }.
// Mỗi kịch bản chạy trên một phiên game mới; s là phiên của lab/harness (press/release/step/until/state).
// Ném lỗi (assert, until không đạt) = hành vi đó FAIL.
//
// Đếm khung: until() dừng ở khung đầu tiên không chạm nền (khung 1 sau khi rời nền). Phím nhấn giữa hai lần
// step có hiệu lực từ khung kế tiếp, nên sau step(k) thì cú bấm rơi vào khung k + 2.
// Kiểm theo khoảng của spec, không theo value: mọi cửa sổ trong [min, max] đều đúng.

const land = s => s.until(st => st.onFloor, 120, 'chạm nền lúc bắt đầu');

/** Bấm nhảy, giữ (1 + dung sai) khung, nhả; trả trạng thái khung cuối khi còn giữ. */
async function pressJump(s, spec) {
  await s.press('jump');
  const st = await s.step(1 + spec.tolerance_frames);
  await s.release('jump');
  return st;
}

/** Chạy sang phải tới khung đầu tiên không chạm nền (rơi khỏi mép, không nhảy), rồi nhả phím. */
async function fallOffLedge(s) {
  await land(s);
  await s.press('right');
  await s.until(st => !st.onFloor, 300, 'rơi khỏi mép nền');
  await s.release('right');
}

export const scenarios = {
  async B1(s, { spec, assert }) {
    await land(s);
    const st = await pressJump(s, spec);
    assert.ok(st.vy < 0, `B1: bấm nhảy trên nền mà không bật lên (vy = ${st.vy})`);
  },

  // Bấm ở khung (min − dung sai) sau khi rời nền: phải nhảy được.
  async B2(s, { spec, assert }) {
    const { min } = spec.params.coyote_frames;
    await fallOffLedge(s);
    await s.step(Math.max(0, min - spec.tolerance_frames - 2));
    const st = await pressJump(s, spec);
    assert.ok(st.vy < 0, `B2: bấm nhảy trong cửa sổ coyote mà không bật lên (vy = ${st.vy})`);
  },

  // Bấm ở khung (max + dung sai + 2) sau khi rời nền: chắc chắn hết cửa sổ, không được nhảy.
  async B3(s, { spec, assert }) {
    const { max } = spec.params.coyote_frames;
    await fallOffLedge(s);
    await s.step(max + spec.tolerance_frames);
    const before = s.state().vy;
    const st = await pressJump(s, spec);
    assert.ok(st.vy > before, `B3: hết cửa sổ coyote mà vẫn nhảy được (vy ${before} → ${st.vy})`);
  },

  // Rời nền bằng cú nhảy, bấm lần hai ở khung 2: không có cú nhảy thứ hai.
  async B4(s, { spec, assert }) {
    await land(s);
    await s.press('jump');
    await s.step(1);
    await s.release('jump');
    await s.until(st => !st.onFloor, 10, 'rời nền bằng cú nhảy');
    const before = s.state().vy;
    const st = await pressJump(s, spec);
    assert.ok(st.vy > before, `B4: bấm nhảy lần hai khi đang bay mà vận tốc bị đặt lại (vy ${before} → ${st.vy})`);
  },
};
