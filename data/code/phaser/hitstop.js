// Freezes only the characters in a hit: hitstop.freeze([attacker, target], 80). One per scene.
// Freezing someone who is already frozen makes it last longer; it never saves the frozen state by mistake.
export class Hitstop {
  constructor() { this.frozen = new Map(); }

  // Skip a character's own update code while this is true, including its timers.
  isFrozen(sprite) { return this.frozen.has(sprite); }

  freeze(sprites, ms) {
    for (const s of sprites) {
      let f = this.frozen.get(s);
      if (!f) {
        f = { left: 0, moves: s.body.moves, playing: !!s.anims?.isPlaying && !s.anims.isPaused };
        this.frozen.set(s, f);
        s.body.moves = false; // the engine keeps the velocity and adds no gravity
        if (f.playing) s.anims.pause();
      }
      f.left = Math.max(f.left, ms);
    }
  }

  // Call once at the start of the scene's update().
  tick(delta) {
    for (const [s, f] of this.frozen) {
      f.left -= delta;
      if (f.left > 0) continue;
      this.frozen.delete(s);
      if (!s.body) continue; // destroyed while frozen
      s.body.moves = f.moves;
      if (f.playing) s.anims.resume();
    }
  }
}
