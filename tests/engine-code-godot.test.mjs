// data/code/godot must work in the real engine. Runs when COYOTE_GODOT points to Godot 4.8 (the console exe
// on Windows), as in its own CI job: npm run test:godot. Importing the project is slow, so npm test skips it otherwise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const exe = process.env.COYOTE_GODOT;

test('Godot code: nothing is lost, frozen for good or cancelled', { skip: !exe && 'set COYOTE_GODOT to run it' }, () => {
  assert.ok(existsSync(exe), `COYOTE_GODOT: no file at ${exe}`);
  const dir = mkdtempSync(join(tmpdir(), 'engine-code-'));
  try {
    cpSync(join(root, 'tests/fixtures/engine-code/godot'), dir, { recursive: true });
    cpSync(join(root, 'data/code/godot'), join(dir, 'code'), { recursive: true });
    const run = (...args) => { const r = spawnSync(exe, ['--headless', '--path', dir, ...args], { encoding: 'utf8', timeout: 120000 }); return `${r.stdout}\n${r.stderr}`; };
    const imported = run('--import'); // registers the class_name classes
    assert.ok(existsSync(join(dir, '.godot', 'global_script_class_cache.cfg')), `Godot could not import the project:\n${imported}`);
    const log = run('--fixed-fps', '60'), line = log.match(/^RESULT (.+)$/m);
    assert.ok(line, log); assert.doesNotMatch(log, /SCRIPT ERROR|Parse Error|WARNING/, log);
    const r = JSON.parse(line[1]);
    assert.equal(r.attacks, 2, 'a press during the attack fires a second attack');
    assert.ok(r.attack_gap >= 30 && r.attack_gap <= 32, `after the 0.5 s cooldown, not before (${r.attack_gap} steps)`);
    assert.deepEqual(r.two_targets.hp, [2, 2]);
    assert.ok(r.two_targets.frozen_ticks >= 3 && r.two_targets.frozen_ticks <= 6 && r.two_targets.awake && r.two_targets.player_moves > 40, 'everyone moves again after hitting two');
    assert.ok(r.two_targets.pushed.every(x => x > 40), `friction does not cancel the push (${r.two_targets.pushed})`);
    assert.ok(r.was_frozen && r.speed_kept, 'the speed before the freeze is kept');
    assert.ok(r.jump_pressed_while_frozen > 80, 'jump pressed during hitstop happens');
    assert.ok(r.jump_pressed_while_paused > 80, 'also when hitstop pauses the whole game');
    assert.ok(r.jump_let_go_while_frozen < 40 && r.short_jump < 40 && r.full_jump > 80, 'letting go during hitstop still gives a low jump');
    assert.ok(r.airborne_before_press && r.buffered_jump > 80 && r.buffered_once, 'buffered jump, once');
    assert.deepEqual([r.ledge_3, r.ledge_15], [true, false], 'coyote time');
    assert.ok(r.overlap_ticks >= 7 && r.overlap_ticks <= 9 && r.overlap_awake, 'a second freeze extends the first');
    assert.ok(r.shake.reach > 1 && r.shake.reach <= 6 && r.shake.back && r.shake.off, 'shake stays small, ends exactly where it began, and can be off');
    assert.ok(r.shake_3d.reach > 0.02 && r.shake_3d.reach <= 0.15 && r.shake_3d.back && r.shake_3d.still && r.shake_3d.off, '3D shake: the same, and the position of the camera is left alone');
    const [right, front, high, same] = r.push_3d; // away from the attacker, in any direction along the ground
    assert.ok(right.x > 0.9 && Math.abs(right.z) < 0.01 && front.z > 0.9 && Math.abs(front.x) < 0.01, JSON.stringify(r.push_3d));
    assert.ok(high.x < -0.6 && high.z < -0.6 && Math.abs(high.flat - 6) < 0.01 && Math.abs(high.up - 2.5) < 0.01, 'an attacker standing higher pushes just as far, and not down');
    assert.ok(Math.abs(same.flat - 6) < 0.01, 'someone in exactly the same place is pushed too');
    assert.deepEqual(r.flash_3d, { white: true, longer: true, back: true, other: true }, 'every mesh of the character flashes, a second hit does not leave it white, and its own overlay comes back');
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
});
