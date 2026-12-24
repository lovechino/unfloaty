// Tra cứu theo ý (glossary.cues): câu dài, lộn xộn vẫn ra đúng thuật ngữ; yêu cầu không liên quan thì không ra gì.
// Các câu dưới đây tự viết cho test, không lấy từ dataset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lookup } from '../lab/pack/lookup.mjs';
import { toPackGlossary, DOMAINS } from '../lab/pack/build-pack.mjs';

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
  assert.throws(() => build({ concepts: {}, rules: { 'khong-co': [] } }), /không accepted/);
  assert.throws(() => build({ concepts: {}, rules: { hitstop: [['x']] } }), /chưa khai báo/);
});
