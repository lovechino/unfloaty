// Test hành vi của case coyote-time-ledge (MẪU minh hoạ định dạng).
// Viết chỉ từ case.json (spec), không đọc reference/ hay mutants/.
//
// Hợp đồng tạm của test.mjs: export default async function ({ open, spec, assert }).
// - open(): mở game cần kiểm (reference hoặc mutant, do harness chọn), trả về phiên có press/release/step/until/state/close
//   theo lab/harness/ (session.mjs). Tên hàm có thể đổi khi nối với harness thật; mẫu này sẽ được sửa theo.
// - spec: case.json.spec; assert: node:assert/strict.
// Ném lỗi (assert) = test FAIL. Mỗi thông điệp assertion bắt đầu bằng id hành vi ("B3: ...") để cổng mutation
// biết mutant bị bắt ở hành vi nào (docs/case-format.md).

export default async function run({ open, spec, assert }) {
  // Kiểm theo khoảng của spec, không theo value: mọi cửa sổ trong [min, max] đều đúng.
  const { min, max } = spec.params.coyote_frames;
  const tol = spec.tolerance_frames;
  // Nền có thể là static body (blocked) hoặc body động immovable (chỉ đặt touching).
  const probe = (scene, player) => ({ vy: player.body.velocity.y, onGround: player.body.blocked.down || player.body.touching.down });

  // Chạy sang phải tới khi rơi khỏi mép; trả về phiên ở khung đầu tiên không chạm nền.
  async function fallOffLedge() {
    const g = await open({ probe });
    await g.until(s => s.onGround, 120, 'chạm nền lúc bắt đầu');
    await g.press('right');
    await g.until(s => !s.onGround, 300, 'rơi khỏi mép');
    return g;
  }

  // B1: đứng trên nền bấm nhảy thì bật lên.
  {
    const g = await open({ probe });
    await g.until(s => s.onGround, 120, 'chạm nền');
    await g.tap('jump', 1 + tol);
    assert.ok(g.state().vy < 0, 'B1: bấm nhảy trên nền mà không bật lên');
    await g.close();
  }

  // B2: bấm nhảy ở khung thứ (min − tol) sau khi rời nền vẫn nhảy được.
  {
    const g = await fallOffLedge();
    await g.step(Math.max(0, min - tol - 1));
    await g.tap('jump', 1 + tol);
    assert.ok(g.state().vy < 0, 'B2: bấm nhảy trong cửa sổ coyote mà không bật lên');
    await g.close();
  }

  // B3: bấm nhảy ở khung thứ (max + tol + 2), chắc chắn đã hết cửa sổ, thì không nhảy.
  {
    const g = await fallOffLedge();
    await g.step(max + tol + 1);
    const before = g.state().vy;
    await g.tap('jump', 1 + tol);
    assert.ok(g.state().vy >= before, 'B3: hết cửa sổ coyote mà vẫn nhảy được');
    await g.close();
  }

  // B4: rời nền bằng cú nhảy thì không có cú nhảy thứ hai.
  {
    const g = await open({ probe });
    await g.until(s => s.onGround, 120, 'chạm nền');
    await g.tap('jump', 1);
    await g.until(s => !s.onGround, 10, 'rời nền bằng cú nhảy');
    await g.step(1);
    const before = g.state().vy;
    await g.tap('jump', 1 + tol);
    assert.ok(g.state().vy > before, 'B4: bấm nhảy lần hai khi đang bay mà vận tốc bị đặt lại (nhảy đôi)');
    await g.close();
  }
}
