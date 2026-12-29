import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Trang Moonhop nói số thật với người chơi; test này đọc chính các hằng số trong mã để hai bên không lệch nhau.
const DIR = join(import.meta.dirname, '../site/demos/moonhop'), from = f => import(pathToFileURL(join(DIR, f)));
const src = f => readFileSync(join(DIR, f), 'utf8');
const { default: meta } = await from('meta.js'), { COYOTE, BUFFER, EASE, PHOTO, DOCK, G } = await from('rules.js');
const what = Object.fromEntries(meta.terms.map(t => [t.id, t.what])), has = (id, ...words) => { for (const w of words) assert.ok(what[id].includes(w), `${id}: thiếu "${w}"`); };
const num = (file, re) => { const m = src(file).match(re); assert.ok(m, `${file}: không thấy ${re}`); return Number(m[1]); };
const ms = f => `${f} frames (${Math.round(f * 1000 / 60)} ms)`;

test('Moonhop: khung thời gian nhảy khớp mã', () => { has('coyote-time', ms(COYOTE)); has('jump-buffer', ms(BUFFER)); });

test('Moonhop: độ cao nhảy, cắt nhảy và bám mép khớp mã', () => {
  const high = num('foot.js', /HIGH = ([\d.]+)/), fall = num('foot.js', /FAST_FALL = ([\d.]+)/), cut = num('foot.js', /CUT = ([\d.]+)/), hold = num('foot.js', /MIN_HOLD = (\d+)/), [, lo, up] = src('foot.js').match(/GRAB = \[([\d.]+), ([\d.]+)\]/);
  const v0 = Math.sqrt(2 * G * high), v = (v0 - hold * G) * cut, tap = (v0 * v0 - (v0 - hold * G) ** 2) / (2 * G) + v * v / (2 * G);
  has('variable-jump-height', `${Math.round(cut * 100)}%`, `${fall} times`, `${tap.toFixed(1)} m high`, `${high} m`); has('ledge-grab', `${+lo} to ${+up} m`, `${high} m`);
});

test('Moonhop: easing, rung, dừng hình và vùng chấp nhận khớp mã', () => {
  has('easing', `${EASE.engine * 100}%`); const n = +what.easing.match(/about (\d+) frames/)[1]; assert.ok(1 - (1 - EASE.engine) ** n >= 0.95 && 1 - (1 - EASE.engine) ** (n - 1) < 0.955);
  const keep = num('game.js', /shake \* (0\.88)/); has('screen-shake', `${Math.round((1 - keep) * 100)}%`); assert.ok(Math.log(0.004 / 0.16) / Math.log(keep) <= 30);
  has('hitstop', ms(num('orbit.js', /g\.freeze\((\d+)\)/)), `${num('finds.js', /g\.freeze\((\d+)\)/)} on a photo`, `${num('rover.js', /g\.freeze\((\d+)\)/)} when the rover`); assert.equal(num('land.js', /g\.freeze\((\d+)\)/), num('finds.js', /g\.freeze\((\d+)\)/));
  has('hitbox', `${PHOTO.far} m`, `${PHOTO.wide} degrees`, `${DOCK.wide} m`, `${PHOTO.exactFar} m, ${PHOTO.exactWide} degrees and ${DOCK.exact} m`);
});
