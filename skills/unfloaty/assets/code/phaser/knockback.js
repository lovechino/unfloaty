// Pushes the character that was hit away from the attacker, and tells its code to keep hands off meanwhile.
export class Knockback {
  constructor() { this.left = 0; }

  // `attacker` is the character, not its weapon or hitbox.
  start(sprite, attacker, { speed = 260, lift = 120, ms = 180 } = {}) {
    sprite.body.setVelocity((Math.sign(sprite.x - attacker.x) || 1) * speed, -lift);
    this.left = ms;
  }

  // Call once per update. While it returns true, skip movement keys, friction and AI for this sprite. Gravity stays on.
  // Do not use body.drag or acceleration for friction on the same sprite: the engine applies those by itself.
  tick(delta) { if (this.left <= 0) return false; this.left -= delta; return true; }
}
