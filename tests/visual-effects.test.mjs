// Các câu về Phaser trong pack_notes_v1.json (hiệu ứng hình ảnh) phải đúng trên Phaser 3.90.0 thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, harnessAvailability } from '../lab/harness/index.mjs';

const avail = harnessAvailability();
if (!avail.ok && process.env.CI) throw new Error(`CI phải chạy được harness: ${avail.reason}`);

const html = `<!DOCTYPE html><html><body><script src="phaser.min.js"></script><script>
class Main extends Phaser.Scene {
  constructor() { super('main'); }
  create() {
    const g = this.add.graphics();
    for (const [k, w, h] of [['player', 32, 32], ['dot', 4, 4], ['ledge', 900, 40]]) { g.clear().fillStyle(0xffffff).fillRect(0, 0, w, h); g.generateTexture(k, w, h); }
    g.destroy();
    this.platforms = this.physics.add.staticGroup();
    this.platforms.create(480, 520, 'ledge');
    this.player = this.physics.add.sprite(300, 200, 'player');
    this.physics.add.collider(this.player, this.platforms);
    this.look = this.add.image(0, 0, 'player').setOrigin(0.5, 1);
    this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 180 }, lifespan: 250, scale: { start: 1, end: 0 }, emitting: false });
    this.r = { shakeMax: 0, lifted: { look: false, sprite: false } };
    this.n = 0;
  }
  update() {
    const p = this.player, b = p.body, r = this.r, n = ++this.n;
    if (b.blocked.down && r.landingVy === undefined) {
      Object.assign(r, { landingVy: b.velocity.y, frameBeforeVy: this.lastVy });
      this.dust.explode(6, p.x, b.bottom);
      r.burst = this.dust.getAliveParticleCount();
    }
    this.lastVy = b.velocity.y;
    if (n === 90) { r.afterBurst = this.dust.getAliveParticleCount(); this.cameras.main.shake(120, 0.01); }
    if (n > 90 && n < 100) { const e = this.cameras.main.shakeEffect; r.shakeMax = Math.max(r.shakeMax, Math.abs(e._offsetX)); }
    if (n === 110) this.look.setScale(1.2, 0.8);
    if (n > 110 && n < 120 && !b.blocked.down) r.lifted.look = true;
    if (n === 119) r.bodyWithLook = b.height;
    if (n === 120) p.setScale(1.2, 0.8);
    if (n > 120 && n < 130 && !b.blocked.down) r.lifted.sprite = true;
    if (n === 129) { r.bodyWithSprite = b.height; p.setTint(0xffffff); r.tint = p.tintFill; p.setTintFill(0xffffff); r.tintFill = p.tintFill; p.clearTint(); r.cleared = p.tintFill; }
    this.look.setPosition(p.x, b.bottom);
  }
}
window.__game = new Phaser.Game({ type: Phaser.AUTO, width: 960, height: 600, physics: { default: 'arcade', arcade: { gravity: { y: 1000 } } }, scene: Main });
</script></body></html>`;

test('gợi ý Phaser của các mục hiệu ứng hình ảnh đúng trên Phaser thật', { skip: !avail.ok && avail.reason }, async () => {
  const s = await openGame({ html, strict: false, probe: scene => ({ r: JSON.stringify(scene.r) }) });
  try {
    const r = JSON.parse((await s.step(140)).r);
    assert.deepEqual(await s.crashes(), []);
    assert.equal(r.landingVy, 0, 'khung chạm đất: vận tốc đã về 0');
    assert.ok(r.frameBeforeVy > 100, 'khung trước đó còn vận tốc rơi');
    assert.deepEqual([r.burst, r.afterBurst], [6, 0], 'explode bắn đúng một chùm rồi hết');
    assert.ok(r.shakeMax > 2 && r.shakeMax <= 10, `shake 0.01 lệch ${r.shakeMax} px trên game rộng 960`);
    assert.deepEqual([r.bodyWithLook, r.lifted.look], [32, false], 'co giãn hình riêng không đụng tới va chạm');
    assert.ok(r.bodyWithSprite < 32 && r.lifted.sprite, 'co giãn chính sprite vật lý làm nhân vật rời nền');
    assert.deepEqual([r.tint, r.tintFill, r.cleared], [false, true, false]);
  } finally { await s.close(); }
});
