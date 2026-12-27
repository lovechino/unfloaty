// Tra cứu theo ý (glossary.cues): câu dài, lộn xộn vẫn ra đúng thuật ngữ; yêu cầu không liên quan thì không ra gì.
// Các câu dưới đây tự viết cho test, không lấy từ dataset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookup } from '../lab/pack/lookup.mjs';
import { mergeAdditions, toPackGlossary, DOMAINS } from '../lab/pack/build-pack.mjs';

const read = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const g = read('skills/unfloaty/assets/glossary.json');
const ids = s => lookup(g, s).map(h => h.id);

test('lookup: câu dài không chứa câu mẫu vẫn ra đúng thuật ngữ trong 3 mục đầu', () => {
  for (const [id, s] of [
    ['coyote-time', 'so I run to the very edge of the cliff, press space to jump and he just falls into the pit'],
    ['jump-buffer', 'mình bấm nhảy hơi sớm lúc nhân vật sắp chạm đất thì nó đứng luôn đó'],
    ['variable-jump-height', 'tapping the button or holding it gives the exact same jump'],
    ['wall-jump', 'muốn nhân vật kẹt giữa hai vách thì nhảy qua nhảy lại để lên trên'],
    ['ledge-grab', 'he should hang on when his hands reach the ledge'],
    ['animation-priority', 'đang chém dở mà muốn né sang bên thì phải đợi chém xong'],
    ['cooldown', 'nguoi choi ban lien tuc khong ngung nen game de qua'],
    ['delta-time', 'on my 144hz monitor everything is twice as fast as on the laptop'],
    ['hitbox', 'the sword clearly goes through the monster but it does not count'],
    ['hitstop', 'mỗi nhát chém nhẹ tênh, chẳng thấy lực gì'],
    ['knockback', 'when I hit an enemy it should get pushed away from me'],
    ['screen-shake', 'when the bomb explodes I want the whole screen to rumble a bit'],
    ['screen-shake', 'đánh mạnh thì rung camera một chút'],
    ['hit-particles', 'chém trúng quái thì toé lửa ra cho đẹp'],
    ['hit-particles', 'I want little bits of debris when my sword hits a crate'],
    ['hit-flash', 'quái nên chớp trắng một cái lúc bị đánh'],
    ['hit-flash', 'I hit the slime but there is no feedback at all'],
    ['squash-and-stretch', 'the hero looks like cardboard when he moves'],
    ['squash-and-stretch', 'lúc nhảy lên thì kéo dài ra, lúc đáp thì nhún xuống cho mềm'],
    ['landing-dust', 'nhảy xuống đất thì có tí bụi bay lên'],
    ['landing-dust', 'a little puff of smoke under his feet as he touches down'],
    ['mercy-invincibility', 'chạm vào quái là thanh máu tụt sạch trong nháy mắt'],
  ]) assert.ok(ids(s).includes(id), `${id}: "${s}" → ${ids(s)}`);
});

test('lookup: yêu cầu không liên quan thì không ra mục nào; câu mẫu nguyên vẹn vẫn đứng đầu', () => {
  for (const s of ['xin chào', 'thêm điểm số ở góc trên màn hình', 'đổi màu nền sang xanh đậm', 'add a title screen with a start button', 'play some music in the background', 'make the coins gold']) assert.deepEqual(ids(s), [], s);
  assert.deepEqual(lookup(g, 'hits feel weak')[0], { id: 'hitstop', term: 'Hitstop', score: 1, matched: 'hits feel weak', file: 'references/terms/hitstop.md', clarify: false });
  assert.equal(lookup(g, 'make it feel better')[0].clarify, true);
});

test('lookup_cues: mọi mục đã duyệt có tổ hợp ý; tham chiếu sai thì build báo lỗi', () => {
  assert.deepEqual(Object.keys(g.cues.rules).sort(), g.terms.map(t => t.id).sort());
  const build = cues => toPackGlossary(DOMAINS[0], read('data/glossary/glossary_v0.json'), read('data/glossary/selection_v0.json'), null, null, cues);
  assert.throws(() => mergeAdditions({ notes: { hitstop: {} } }, { notes: { hitstop: {} } }, ['notes']), /đã có ở bản trước/);
  assert.deepEqual(mergeAdditions({ notes: { a: 1, b: 1 } }, { replaces: ['a'], notes: { a: 2 } }, ['notes']).notes, { a: 2, b: 1 });
  assert.throws(() => build({ concepts: {}, rules: { 'khong-co': [] } }), /không accepted/);
  assert.throws(() => build({ concepts: {}, rules: { hitstop: [['x']] } }), /chưa khai báo/);
});

// skills CLI cài bản thật vào .agents/skills rồi tạo link từ .claude/skills. Trước đây lookup chạy qua link thì
// im lặng thoát mã 0, nên agent tưởng không có kết quả.
for (const skill of ['unfloaty', 'uxvocab']) {
  test(`lookup của ${skill} chạy qua thư mục link cho kết quả như chạy trực tiếp`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookup-link-'));
    const real = fileURLToPath(new URL(`../skills/${skill}`, import.meta.url)), link = join(dir, skill);
    symlinkSync(real, link, 'junction'); // junction: Windows không cần quyền admin; hệ khác bỏ qua tham số này
    try {
      const run = (root, ...args) => { const r = spawnSync(process.execPath, [join(root, 'scripts', 'lookup.mjs'), ...args], { encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };
      const query = skill === 'unfloaty' ? 'hits feel weak' : 'the layout feels cramped';
      for (const args of [[query], [query, '--json'], ['--id=khong-co'], []]) assert.deepEqual(run(link, ...args), run(real, ...args), args.join(' '));
      assert.match(run(link, query).out, skill === 'unfloaty' ? /hitstop/ : /whitespace/);
    } finally { unlinkSync(link); rmdirSync(dir); } // chỉ gỡ link, không đụng thư mục skill thật
  });
}

test('import lookup.mjs thì không chạy CLI, kể cả khi argv[1] không phải file có thật', () => {
  const url = new URL('../lab/pack/lookup.mjs', import.meta.url).href;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(url)}); console.log('ok')`, 'khong-phai-file'], { encoding: 'utf8' });
  assert.deepEqual([r.status, r.stdout.trim(), r.stderr], [0, 'ok', '']);
});

test('skill game: bước chung không nhắc engine cụ thể, ghi chú engine nằm riêng và có trang testing', () => {
  for (const t of g.terms) {
    const names = /Phaser|Godot|Roblox|body\.velocity/;
    for (const x of [...t.how_to, ...t.pitfalls]) assert.doesNotMatch(x, names, `${t.id}: ${x}`);
    const md = readFileSync(new URL(`../skills/unfloaty/references/terms/${t.id}.md`, import.meta.url), 'utf8');
    for (const list of Object.values(t.engines ?? {})) for (const x of list) assert.ok(md.includes(`- ${x}`), `${t.id}: thiếu "${x}"`);
  }
  const testing = readFileSync(new URL('../skills/unfloaty/references/testing.md', import.meta.url), 'utf8');
  for (const [row] of testing.matchAll(/^\|.*\|$/gm)) for (const [, id] of row.matchAll(/`([^`]+)`/g)) assert.ok(g.terms.some(t => t.id === id), `testing.md nhắc id lạ "${id}"`);
});
