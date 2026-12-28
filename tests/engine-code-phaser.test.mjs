// data/code/phaser must work in real Phaser 3.90. Same checks as the Godot test.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { harnessAvailability, launchBrowser, openGame } from '../lab/harness/index.mjs';

const avail = harnessAvailability(), skip = !avail.ok && avail.reason;
if (skip && process.env.CI) throw new Error(`CI must run this: ${skip}`);
const dir = join(import.meta.dirname, '..', 'data', 'code', 'phaser');
const files = readdirSync(dir).sort((a, b) => a.includes('example') - b.includes('example'));
// The way the README says to use the files on a page without modules.
const code = files.map(f => readFileSync(join(dir, f), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
const scene = readFileSync(join(import.meta.dirname, 'fixtures', 'engine-code', 'game.js'), 'utf8');

let browser; before(async () => { if (!skip) browser = await launchBrowser(); }); after(() => browser?.close());
const play = async (config, fn) => {
  const s = await openGame({ browser, strict: false, html: `<!doctype html><body><script src="phaser.min.js"></script><script>window.CONFIG=${JSON.stringify(config)};${code}\n${scene}</script>`,
    probe: sc => ({ n: sc.n, attacks: sc.attacks.slice(), frozen: sc.hitstop.isFrozen(sc.player), dummies: sc.dummies.map(d => ({ hp: d.hp, x: d.sprite.x, frozen: sc.hitstop.isFrozen(d.sprite) })), playing: !!sc.player.anims.isPlaying && !sc.player.anims.isPaused, scroll: sc.cameras.main.shakeEffect._offsetX }) });
  try { await s.step(20); await fn(s); assert.deepEqual(await s.crashes(), []); } finally { await s.close(); }
};
const rise = async (s, n = 60) => { const y0 = s.state().y; let top = y0; for (let i = 0; i < n; i++) top = Math.min(top, (await s.step(1)).y); return y0 - top; };

test('a press during the attack fires a second attack, after the cooldown', { skip }, () => play({}, async s => {
  await s.press('x'); await s.step(14); await s.release('x'); await s.press('x'); await s.step(70);
  const a = s.state().attacks; assert.equal(a.length, 2); assert.ok(a[1] - a[0] >= 30 && a[1] - a[0] <= 32, `${a}`);
}));

test('one swing on two targets: both hurt and pushed, everyone moves again, animation too', { skip }, () => play({ dummies: [30, 45], anim: true }, async s => {
  const x = s.state().dummies.map(d => d.x); await s.press('x'); let frozen = 0, stopped = true;
  for (let i = 0; i < 14; i++) { const st = await s.step(1); if (st.frozen) { frozen++; stopped &&= !st.playing; } }
  await s.step(40); const st = s.state();
  assert.ok(frozen >= 3 && frozen <= 6, `${frozen}`); assert.ok(stopped && st.playing, 'animation stops and resumes');
  assert.ok(st.dummies.every((d, i) => d.hp === 2 && !d.frozen && d.x - x[i] > 40), JSON.stringify(st.dummies));
  await s.press('right'); assert.ok((await s.step(20)).x - st.x > 40);
}));

test('jump and release during hitstop still count, and speed is kept', { skip }, async () => {
  let full, short;
  await play({}, async s => { await s.press('Space'); full = await rise(s); });
  await play({}, async s => { await s.press('Space'); await s.step(3); await s.release('Space'); short = await rise(s); });
  assert.ok(full > 80 && short < 40, `${full} ${short}`);
  await play({ dummies: [30] }, async s => { await s.press('x'); await s.step(3); assert.ok(s.state().frozen); await s.press('Space'); assert.ok(await rise(s) > 80); });
  await play({ dummies: [30] }, async s => {
    await s.press('Space'); await s.press('x'); await s.step(3); const a = s.state(); assert.ok(a.frozen && a.vy < -300);
    await s.release('Space'); const b = await s.step(1); assert.ok(b.frozen && b.vy === a.vy && b.y === a.y); assert.ok(await rise(s) < 40);
  });
});

test('jump buffer and coyote time', { skip }, async () => {
  await play({ y: 430 }, async s => { assert.ok(!s.state().onFloor); await s.press('Space'); assert.ok(await rise(s, 40) > 60, 'jumps on landing'); await s.step(40); assert.ok(s.state().onFloor, 'once'); });
  for (const [late, jumps] of [[3, true], [15, false]]) await play({ floor: 100 }, async s => { await s.press('right'); const l = await s.untilLeaveGround(); await s.pressAtFrame('Space', late, l); await s.step(3); assert.equal(s.state().vy < 0, jumps, `${late}`); });
});

test('a second freeze extends the first; a target destroyed while frozen is no problem', { skip }, () => play({ dummies: [300] }, async s => {
  const go = js => s.evaluate(`(()=>{const c=__game.scene.getScene('main');${js}})()`);
  await go('c.hitstop.freeze([c.player,c.dummies[0].sprite],80)'); await s.step(3); await go('c.hitstop.freeze([c.player],80);c.dummies.pop().sprite.destroy()');
  let n = 3; while ((await s.step(1)).frozen && n < 60) n++;
  assert.ok(n >= 6 && n <= 9, `${n}`); await s.press('right'); const x = s.state().x; assert.ok((await s.step(20)).x - x > 40);
}));

test('shake: in pixels, a weaker one does not take over, 0 turns it off', { skip }, () => play({}, async s => {
  const go = js => s.evaluate(`(()=>{const c=__game.scene.getScene('main').cameras.main;${js}})()`);
  await go('shake(c,6,200,0)'); let max = 0; for (let i = 0; i < 5; i++) max = Math.max(max, Math.abs((await s.step(1)).scroll)); assert.equal(max, 0);
  await go('shake(c,6,200);shake(c,2,5000)'); for (let i = 0; i < 20; i++) max = Math.max(max, Math.abs((await s.step(1)).scroll));
  assert.ok(max > 2 && max <= 6, `${max}`); assert.equal(s.state().scroll, 0, 'over after 200 ms');
}));

test('the 2D and 3D skills together ship exactly the tested files, and each README names every file next to it', () => {
  const src = join(import.meta.dirname, '..', 'data', 'code'), text = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const list = d => readdirSync(d, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(d.length + 1).replaceAll('\\', '/')).sort();
  const shipped = new Set();
  for (const dim of ['2d', '3d']) {
    const out = join(import.meta.dirname, '..', 'skills', `unfloaty-${dim}`, 'assets', 'code'), readme = text(join(out, 'README.md'));
    const files = list(out).filter(f => f !== 'README.md');
    for (const f of files) { shipped.add(f); assert.equal(text(join(out, f)), text(join(src, f))); assert.ok(readme.includes(`\`${f.split('/')[1]}\``), f); }
    for (const [, name] of readme.matchAll(/`([\w-]+\.(?:gd|js))`/g)) assert.ok(files.some(f => f.endsWith(`/${name}`)), `${dim} README names ${name}`);
  }
  assert.deepEqual([...shipped].sort(), list(src).filter(f => !f.endsWith('.md')));
});
