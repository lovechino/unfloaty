// Dựng prompt sinh code cho các biến thể một lượt gọi (T, A, C, D) theo docs/drafts/eval-prompts-rubric.md §2–§4.
// Biến thể nhiều bước (B, B′, E) chưa làm: cần thêm một lượt gọi trước khi sinh code.
//
// Quy tắc (rubric §1): model chỉ thấy prompt_vague (hoặc prompt_termed ở T) và starter. Không đưa spec, test,
// reference hay mutant vào prompt. Glossary lấy từ pack/, không lấy từ dataset.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..', '..');

export const SYSTEM_PROMPT = `You are helping a user change their small browser game, written with Phaser 3.
The user describes what they want in their own words, often in Vietnamese and often informally.
Work out what they mean, then change the game so it does that.`;

export const OUTPUT_RULES = `Return the complete updated game as one HTML file inside a single \`\`\`html code block.
Put nothing else inside that block. Outside it, you may write at most three short sentences
saying what you changed.`;

/** Tham số gọi model sinh code (rubric §4). Không gửi temperature/top_p/top_k: API 2026-10-21 trả 400. */
export const GEN_PARAMS = { effort: 'medium', max_tokens: 32000 };

/**
 * Đọc nguyên văn hai khối tiếng Anh trong lab/harness/game-contract.md mục "Bản đưa vào prompt": khối hợp đồng và
 * khối luật starter. Một nguồn duy nhất, để mọi biến thể có cùng hợp đồng.
 */
export function loadContractBlocks(file = join(ROOT, 'lab', 'harness', 'game-contract.md')) {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const blocks = [...text.matchAll(/```\n([\s\S]*?)```/g)].map(m => m[1].trimEnd());
  const contract = blocks.find(b => b.startsWith('Technical contract'));
  const starterRules = blocks.find(b => b.startsWith("You are given the user's current game"));
  if (!contract || !starterRules) throw new Error('lab/harness/game-contract.md: không tìm thấy khối "Technical contract" hoặc luật starter');
  return { contract, starterRules };
}

const sha12 = s => createHash('sha256').update(s).digest('hex').slice(0, 12);

/** Nạp dữ liệu pack cho C (toàn bộ glossary) và D (lookup + file từng thuật ngữ). */
export async function loadPack({ packDir = join(ROOT, 'pack'), skillsDir = join(ROOT, 'skills'), skill = 'unfloaty' } = {}) {
  const glossaryMd = join(packDir, 'glossary-game.md');
  const skillDir = join(skillsDir, skill);
  const glossaryJson = join(skillDir, 'assets', 'glossary.json');
  const lookupFile = join(skillDir, 'scripts', 'lookup.mjs');
  for (const f of [glossaryMd, glossaryJson, lookupFile]) if (!existsSync(f)) throw new Error(`Thiếu file pack: ${f} (chạy npm run build:pack)`);
  const { lookup } = await import(pathToFileURL(lookupFile).href);
  const glossary = JSON.parse(readFileSync(glossaryJson, 'utf8'));
  const md = readFileSync(glossaryMd, 'utf8');
  return {
    glossaryMd: md,
    hashes: { 'glossary-game.md': sha12(md), 'glossary.json': sha12(JSON.stringify(glossary)), 'lookup.mjs': sha12(readFileSync(lookupFile, 'utf8')) },
    retrieve(text, top = 3) {
      const hits = lookup(glossary, text, top);
      // Game trong eval là 2D: kèm ghi chú 2D của đúng thuật ngữ đó, như agent đã cài phần game-2d sẽ đọc.
      const notesFile = join(skillsDir, `${skill}-2d`, 'references', 'engine-notes.md'), notes = existsSync(notesFile) ? readFileSync(notesFile, 'utf8').split(/^## /m) : [];
      return hits.map(h => ({ id: h.id, score: h.score, clarify: h.clarify, md: [readFileSync(join(skillDir, h.file), 'utf8').trim(), ...notes.filter(n => n.startsWith(`${h.id}\n`)).map(n => `## 2D engine notes: ${n.trim()}`)].join('\n\n') + '\n' }));
    },
  };
}

/**
 * Các biến thể một lượt. Mỗi biến thể: request (trường case.json dùng làm yêu cầu), staticBlock (trong system,
 * trước điểm cache), perCase (đầu khối user). Trả thêm meta để ghi vào results (ví dụ retrieval_hits của D).
 */
export const VARIANTS = {
  T: { request: 'prompt_termed', describe: 'đối chứng trần: yêu cầu đã có thuật ngữ đúng' },
  A: { request: 'prompt_vague', describe: 'baseline 1: prompt mơ hồ gốc' },
  C: {
    request: 'prompt_vague', needsPack: true, describe: 'toàn bộ glossary',
    staticBlock: pack => `<glossary>\nThe following game-feel glossary may help you interpret the request. Use a term only if\nthe request actually refers to it.\n${pack.glossaryMd.trim()}\n</glossary>`,
  },
  D: {
    request: 'prompt_vague', needsPack: true, describe: 'chỉ thuật ngữ truy xuất được (lookup, top 3)',
    perCase: (c, pack) => {
      const hits = pack.retrieve(c.prompt_vague, 3);
      const meta = { retrieval_hits: hits.length, retrieved: hits.map(h => h.id) };
      if (!hits.length) return { text: '', meta };
      return { text: `<relevant_terms>\nThese terms may be what the user means. Use one only if it fits the request.\n${hits.map(h => h.md.trim()).join('\n\n')}\n</relevant_terms>`, meta };
    },
  },
};

export const MULTI_STEP_VARIANTS = ['B', "B'", 'E'];

export function assertVariant(name) {
  if (VARIANTS[name]) return VARIANTS[name];
  if (MULTI_STEP_VARIANTS.includes(name)) throw new Error(`Biến thể ${name} cần nhiều lượt gọi, khung runner chưa hỗ trợ (chỉ T, A, C, D)`);
  throw new Error(`Biến thể không có: ${name} (có: ${Object.keys(VARIANTS).join(', ')})`);
}

/** Phần system giống nhau mọi case của một biến thể; version của prompt = hash phần này + mẫu khối user. */
export function systemText(variantName, { contract, starterRules }, pack) {
  const v = assertVariant(variantName);
  const parts = [SYSTEM_PROMPT, contract, starterRules, OUTPUT_RULES];
  if (v.staticBlock) parts.push(v.staticBlock(pack));
  return parts.join('\n\n');
}

export function promptVersion(variantName, blocks, pack) {
  const v = assertVariant(variantName);
  return sha12(JSON.stringify({ system: systemText(variantName, blocks, pack), request: v.request, perCase: v.perCase?.toString() ?? null }));
}

/**
 * Dựng `params` cho một request Messages (dùng trong batch). Khối system có cache_control TTL 1 giờ
 * (rubric §2: request trong batch chạy không theo thứ tự, TTL 5 phút dễ trượt).
 */
export function buildParams(variantName, c, { blocks, pack, model, genParams = GEN_PARAMS }) {
  const v = assertVariant(variantName);
  const request = c[v.request];
  if (!request) throw new Error(`Case ${c.id} v${c.version}: thiếu ${v.request}`);
  if (!c.starterHtml) throw new Error(`Case ${c.id} v${c.version}: thiếu starter/game.html`);
  const per = v.perCase ? v.perCase(c, pack) : { text: '', meta: {} };
  const user = [per.text, `<request>${request}</request>`, `<starter>\n${c.starterHtml}\n</starter>`].filter(Boolean).join('\n\n');
  const params = {
    model,
    max_tokens: genParams.max_tokens,
    output_config: { effort: genParams.effort },
    system: [{ type: 'text', text: systemText(variantName, blocks, pack), cache_control: { type: 'ephemeral', ttl: '1h' } }],
    messages: [{ role: 'user', content: user }],
  };
  return { params, meta: per.meta };
}
