// Remembers key presses for a short time (jump buffer), and keeps them while the character is frozen.
// const memory = new PressMemory({ jump: [spaceKey, 120], attack: [xKey, 100] }); // Phaser Key objects, milliseconds
export class PressMemory {
  constructor(actions) {
    this.left = {};
    this.released = {};
    for (const [name, [key, ms]] of Object.entries(actions)) {
      key.on('down', () => { this.left[name] = ms; this.released[name] = false; });
      key.on('up', () => { this.released[name] = true; });
    }
  }

  // Call once per update, but not while the character is frozen: then nothing runs out during hitstop.
  tick(delta) { for (const name in this.left) this.left[name] -= delta; }

  // True once per press. Ask only when the action can happen now, for example: if (onGround && memory.take('jump')).
  take(name) { const yes = this.left[name] > 0; if (yes) this.left[name] = 0; return yes; }

  // True once after the key was let go, for a lower jump. A new press clears it.
  takeRelease(name) { const yes = !!this.released[name]; this.released[name] = false; return yes; }
}
