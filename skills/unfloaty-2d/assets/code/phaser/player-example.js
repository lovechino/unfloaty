import { PressMemory } from './press-memory.js';
import { AttackClock } from './attack-clock.js';
import { Knockback } from './knockback.js';

// How the pieces fit together in one character. Copy what you need. Every timer counts down here, with delta, so
// slow motion, pauses and hitstop hold all of them together. In the scene's update(time, delta):
//   hitstop.tick(delta);
//   if (!hitstop.isFrozen(player.sprite)) player.update(delta);
export class Player {
  runSpeed = 220;
  acceleration = 2400;
  jumpSpeed = 420;
  shortJump = 0.45; // upward speed that is left when jump is let go early
  coyoteTime = 100;

  // keys: Phaser Key objects { left, right, jump, attack }. onAttack(facing): look for targets in reach, then use
  // Knockback, Hitstop and shake.
  constructor(sprite, keys, onAttack) {
    Object.assign(this, { sprite, keys, onAttack, facing: 1, coyote: 0, jumping: false });
    this.memory = new PressMemory({ jump: [keys.jump, 120], attack: [keys.attack, 100] });
    this.attack = new AttackClock();
    this.knockback = new Knockback();
  }

  update(delta) {
    const { body } = this.sprite, { memory, attack, keys } = this;
    memory.tick(delta);
    if (memory.take('attack')) attack.press();
    const attackStarts = attack.tick(delta);
    this.coyote = body.blocked.down ? this.coyoteTime : Math.max(0, this.coyote - delta);

    if (!this.knockback.tick(delta)) {
      const direction = keys.right.isDown - keys.left.isDown;
      if (direction && !attack.isCommitted()) this.facing = direction;
      const step = (this.acceleration * delta) / 1000, gap = direction * this.runSpeed - body.velocity.x;
      body.velocity.x += Math.max(-step, Math.min(step, gap));
      if (this.coyote > 0 && memory.take('jump')) {
        body.velocity.y = -this.jumpSpeed;
        this.coyote = 0;
        this.jumping = true;
      }
    }
    if (body.velocity.y >= 0) this.jumping = false;
    else if (this.jumping && memory.takeRelease('jump')) {
      body.velocity.y *= this.shortJump;
      this.jumping = false;
    }
    if (attackStarts) this.onAttack(this.facing);
  }
}
