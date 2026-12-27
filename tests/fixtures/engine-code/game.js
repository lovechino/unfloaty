// Same checks as godot/main.gd. The test pastes the shipped files in front of this.
class Dummy {
  constructor(sprite) { Object.assign(this, { sprite, hp: 3, knockback: new Knockback() }); }
  update(delta) { const v = this.sprite.body.velocity; if (!this.knockback.tick(delta)) v.x -= Math.sign(v.x) * Math.min(Math.abs(v.x), 6 * delta); }
}
class Main extends Phaser.Scene {
  constructor() { super('main'); }
  create() {
    const g = this.add.graphics(); g.fillStyle(0xffffff).fillRect(0, 0, 20, 20); g.generateTexture('box', 20, 20); g.destroy();
    this.hitstop = new Hitstop(); this.attacks = []; this.n = 0;
    const c = window.CONFIG, floor = this.physics.add.staticImage(400, 520, 'box').setDisplaySize(c.floor ?? 1800, 20).refreshBody();
    this.player = this.physics.add.sprite(400, c.y ?? 500, 'box').setVelocityY(c.vy ?? 0);
    this.dummies = (c.dummies ?? []).map(x => new Dummy(this.physics.add.sprite(400 + x, 500, 'box')));
    this.physics.add.collider([this.player, ...this.dummies.map(d => d.sprite)], floor);
    const k = this.input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', jump: 'SPACE', attack: 'X' });
    this.hero = new Player(this.player, k, () => {
      this.attacks.push(this.n);
      for (const d of this.dummies) { d.hp--; d.knockback.start(d.sprite, this.player); this.hitstop.freeze([this.player, d.sprite], 80); }
    });
    if (c.anim) { this.anims.create({ key: 'a', frames: [{ key: 'box' }, { key: 'box' }], frameRate: 10, repeat: -1 }); this.player.play('a'); }
  }
  update(time, delta) {
    this.n++;
    this.hitstop.tick(delta);
    for (const c of [this.hero, ...this.dummies]) if (!this.hitstop.isFrozen(c.sprite)) c.update(delta);
  }
}
window.__game = new Phaser.Game({ type: Phaser.AUTO, width: 960, height: 600, physics: { default: 'arcade', arcade: { gravity: { y: 1000 } } }, scene: Main });
