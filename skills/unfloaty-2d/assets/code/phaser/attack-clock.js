// Commitment, cooldown and one queued press, all in game time (milliseconds).
// A queued attack waits until BOTH the commitment and the cooldown are over, so it is never refused and lost.
export class AttackClock {
  // A press more than maxWait ahead is ignored, so a long cooldown does not fire an old press.
  constructor({ commitment = 350, cooldown = 500, maxWait = 500 } = {}) {
    Object.assign(this, { commitment, cooldown, maxWait, committed: 0, cooling: 0, queued: false });
  }

  press() { if (Math.max(this.committed, this.cooling) <= this.maxWait) this.queued = true; }

  isCommitted() { return this.committed > 0; }

  // Call once per update with its delta. Returns true on the frame an attack starts.
  tick(delta) {
    this.committed = Math.max(0, this.committed - delta);
    this.cooling = Math.max(0, this.cooling - delta);
    if (!this.queued || this.committed > 0 || this.cooling > 0) return false;
    this.queued = false;
    this.committed = this.commitment;
    this.cooling = this.cooldown;
    return true;
  }
}
