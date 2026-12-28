// Test MCP server qua stdio thật (spawn `unfloaty mcp`), với hai đời giao thức:
// legacy (2025, initialize) và modern (2026-07-28, server/discover + _meta). Không có request mạng nào.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { loadPack, DEFAULT_SKILLS_DIR } from '../src/pack.mjs';
import { suggest } from '../src/suggest.mjs';

const BIN = join(import.meta.dirname, '..', 'bin', 'unfloaty.mjs');
const EXPECTED_TOOLS = ['suggest_terms', 'lookup_term', 'list_terms', 'about', 'list_available_actions'];

async function connect({ modern, elicit = null }) {
  const options = {};
  if (modern) options.versionNegotiation = { mode: { pin: '2026-07-28' } };
  if (elicit) options.capabilities = { elicitation: { form: {} } };
  const client = new Client({ name: 'unfloaty-test', version: '0.0.0' }, options);
  const asked = [];
  if (elicit) client.setRequestHandler('elicitation/create', async req => { asked.push(req.params); return elicit(req.params); });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [BIN, 'mcp'], stderr: 'ignore' }));
  return { client, asked };
}

const call = async (client, name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  return r;
};

for (const era of ['legacy', 'modern']) {
  describe(`stdio, đời ${era}`, () => {
    let c;
    before(async () => { c = await connect({ modern: era === 'modern' }); });
    after(async () => { await c.client.close(); });

    test('đúng đời giao thức; tools/list cố định thứ tự qua nhiều lần gọi; mọi tool đọc có annotation chỉ đọc', async () => {
      assert.equal(c.client.getProtocolEra(), era);
      const a = (await c.client.listTools()).tools;
      const b = (await c.client.listTools()).tools;
      assert.deepEqual(a.map(t => t.name), EXPECTED_TOOLS);
      assert.deepEqual(b.map(t => t.name), EXPECTED_TOOLS);
      for (const t of a) assert.equal(t.annotations?.readOnlyHint, true, t.name);
    });

    test('suggest_terms: khớp đúng lookup.mjs của skill trên cùng câu', async () => {
      const pack = await loadPack();
      const game = pack.byDomain.get('game');
      for (const text of ['vừa rơi khỏi mép bấm nhảy mà không nhảy', 'hits feel weak', 'jump doesnt work at the edge']) {
        const r = await call(c.client, 'suggest_terms', { text });
        const want = game.lookup(game.glossary, text, 3).map(h => h.id);
        assert.deepEqual(r.structuredContent.candidates.map(x => x.id), want, text);
      }
      const hit = await call(c.client, 'suggest_terms', { text: 'hits feel weak' });
      assert.equal(hit.structuredContent.status, 'matched');
      assert.equal(hit.structuredContent.candidates[0].id, 'hitstop');
      assert.ok(JSON.parse(hit.content[0].text).candidates, 'có bản JSON trong khối text cho client cũ');
      const none = await call(c.client, 'suggest_terms', { text: 'xin chào' });
      assert.equal(none.structuredContent.status, 'no_match');
    });

    test('suggest_terms: từ ô dù → needs_clarification kèm câu hỏi và lựa chọn khi client không có elicitation (kể cả ask_user)', async () => {
      for (const ask_user of [false, true]) {
        const r = (await call(c.client, 'suggest_terms', { text: 'make it feel better', ask_user })).structuredContent;
        assert.equal(r.status, 'needs_clarification');
        assert.match(r.question, /make it feel better/);
        assert.ok(r.options.some(o => o.value === 'category:movement'));
        assert.equal(r.options.at(-1).value, 'none');
      }
    });

    test('lookup_term: theo id, tên, alias; không thấy → isError kèm id gần nhất', async () => {
      const byId = (await call(c.client, 'lookup_term', { id: 'coyote-time' })).structuredContent;
      assert.equal(byId.term, 'Coyote time');
      assert.ok(byId.how_to.length > 0);
      assert.equal((await call(c.client, 'lookup_term', { term: 'Hitstop' })).structuredContent.id, 'hitstop');
      assert.equal((await call(c.client, 'lookup_term', { term: 'coyote jump' })).structuredContent.id, 'coyote-time');
      const miss = await call(c.client, 'lookup_term', { id: 'coyote-tme' });
      assert.equal(miss.isError, true);
      assert.match(miss.content[0].text, /coyote-time/);
      assert.equal((await call(c.client, 'lookup_term', {})).isError, true);
    });

    test('list_terms, about, list_available_actions', async () => {
      const all = (await call(c.client, 'list_terms')).structuredContent.terms;
      const count = domain => all.filter(t => t.domain === domain && !t.clarify_only).length;
      assert.equal(count('game'), 17);
      assert.equal(count('ui-ux'), 32);
      assert.equal(count('web-motion'), 5);
      assert.equal((await call(c.client, 'suggest_terms', { text: 'I lose track of the row when the list is sorted' })).structuredContent.candidates[0].id, 'layout-animation');
      const ui = (await call(c.client, 'suggest_terms', { text: 'the text jumps while I read', domain: 'ui-ux' })).structuredContent;
      assert.equal(ui.candidates[0].id, 'layout-shift');
      assert.ok(all.some(t => t.id === 'game-feel' && t.clarify_only));
      const movement = (await call(c.client, 'list_terms', { category: 'movement' })).structuredContent.terms;
      assert.ok(movement.length >= 4 && movement.every(t => t.category === 'movement'));
      const about = (await call(c.client, 'about')).structuredContent;
      assert.equal(about.server, 'unfloaty');
      assert.ok(about.protocol_versions.includes('2026-07-28') && about.protocol_versions.includes('2025-11-25'));
      assert.deepEqual(about.domains.map(d => d.skill), ['unfloaty', 'uxmotion', 'uxvocab']);
      const actions = (await call(c.client, 'list_available_actions')).structuredContent.actions;
      assert.deepEqual(actions.map(a => a.name), EXPECTED_TOOLS);
    });

    test('resources: glossary://game và term://game/{id}; prompt clarify-feel-request', async () => {
      const { resources } = await c.client.listResources();
      assert.ok(resources.some(r => r.uri === 'glossary://game'));
      assert.ok(resources.some(r => r.uri === 'term://game/hitstop'));
      const g = JSON.parse((await c.client.readResource({ uri: 'glossary://game' })).contents[0].text);
      assert.equal(g.domain, 'game');
      const t = JSON.parse((await c.client.readResource({ uri: 'term://game/knockback' })).contents[0].text);
      assert.equal(t.id, 'knockback');
      const p = await c.client.getPrompt({ name: 'clarify-feel-request', arguments: { request: 'game nhạt quá' } });
      assert.match(p.messages[0].content.text, /game nhạt quá/);
      assert.match(p.messages[0].content.text, /suggest_terms/);
    });
  });

  describe(`elicitation, đời ${era}`, () => {
    test('ask_user + client có elicitation: server hỏi người dùng rồi trả kết quả theo lựa chọn', async () => {
      const c = await connect({ modern: era === 'modern', elicit: () => ({ action: 'accept', content: { choice: 'category:feedback' } }) });
      try {
        const r = (await call(c.client, 'suggest_terms', { text: 'make it feel better', ask_user: true })).structuredContent;
        assert.equal(c.asked.length, 1);
        assert.match(c.asked[0].message, /make it feel better/);
        assert.equal(r.status, 'matched');
        assert.deepEqual(r.candidates.map(x => x.id), ['hitstop', 'screen-shake', 'hit-particles', 'landing-dust', 'hit-flash']);
        // Không bật ask_user thì không hỏi, kể cả khi client hỗ trợ.
        const quiet = (await call(c.client, 'suggest_terms', { text: 'make it feel better' })).structuredContent;
        assert.equal(quiet.status, 'needs_clarification');
        assert.equal(c.asked.length, 1);
      } finally {
        await c.client.close();
      }
    });

    test('người dùng từ chối form: trả needs_clarification để agent tự hỏi', async () => {
      const c = await connect({ modern: era === 'modern', elicit: () => ({ action: 'decline' }) });
      try {
        const r = (await call(c.client, 'suggest_terms', { text: 'make it feel better', ask_user: true })).structuredContent;
        assert.equal(c.asked.length, 1);
        assert.equal(r.status, 'needs_clarification');
      } finally {
        await c.client.close();
      }
    });
  });
}

test('suggest: hai ứng viên điểm gần nhau và khác category → needs_clarification với các ứng viên đó', async () => {
  const all = await loadPack();
  const pack = { ...all, domains: all.domains.filter(d => d.domain === 'game') }; // id giả bên dưới thuộc domain game
  const fake = { ...pack, domains: pack.domains.map(d => ({ ...d, lookup: () => [
    { id: 'hitstop', term: 'Hitstop', score: 0.8, matched: 'x', clarify: false },
    { id: 'coyote-time', term: 'Coyote time', score: 0.7, matched: 'y', clarify: false },
  ] })) };
  const r = suggest(fake, { text: 'abc' });
  assert.equal(r.status, 'needs_clarification');
  assert.deepEqual(r.options.map(o => o.value), ['hitstop', 'coyote-time', 'none']);
  const sameCat = { ...pack, domains: pack.domains.map(d => ({ ...d, lookup: () => [
    { id: 'knockback', term: 'Knockback', score: 0.8, matched: 'x', clarify: false },
    { id: 'hitbox', term: 'Hitbox', score: 0.75, matched: 'y', clarify: false },
  ] })) };
  assert.equal(suggest(sameCat, { text: 'abc' }).status, 'matched', 'cùng category thì không hỏi lại');
});

test('lookup_term có đủ ghi chú engine 2D và 3D, dù skill game đã tách', async () => {
  const pack = await loadPack(), t = pack.byDomain.get('game').glossary.terms.find(x => x.id === 'screen-shake');
  assert.deepEqual(Object.keys(t.engines).sort(), ['godot', 'phaser', 'roblox']);
  assert.ok(t.engines.godot.some(l => l.includes('Camera2D')) && t.engines.godot.some(l => l.includes('Camera3D')));
});

test('không gọi mạng: mã server và pack không dùng fetch, http, net hay dns', () => {
  const dirs = [join(import.meta.dirname, '..', 'src'), join(import.meta.dirname, '..', 'bin')];
  const files = dirs.flatMap(d => readdirSync(d).map(f => join(d, f)));
  files.push(...readdirSync(DEFAULT_SKILLS_DIR).map(s => join(DEFAULT_SKILLS_DIR, s, 'scripts', 'lookup.mjs')).filter(f => existsSync(f)));
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /\bfetch\(|node:(https?|net|dns|tls|http2)|from ['"](https?|net|dns)['"]/, f);
  }
});
