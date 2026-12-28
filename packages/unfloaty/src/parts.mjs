// Phần cài được → thư mục skill, đọc từ parts.json. dims[x] = null nghĩa là phần đó chưa có skill riêng ("coming soon"),
// khi đó chỉ cài skill lõi của mảng. alone = các skill của mảng không cần nhau: cài hay gỡ một cái không kéo theo cái kia.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const TARGETS = JSON.parse(readFileSync(join(import.meta.dirname, 'parts.json'), 'utf8'));
export const DIMS = ['2d', '3d'];
export const PARTS = Object.keys(TARGETS).flatMap(t => DIMS.map(d => `${t}-${d}`));
export const SKILLS = Object.values(TARGETS).flatMap(t => [t.core, ...DIMS.map(d => t.dims[d]).filter(Boolean)]);

const split = part => { const i = part.lastIndexOf('-'); return [part.slice(0, i), part.slice(i + 1)]; };
export const targetOf = skill => Object.keys(TARGETS).find(t => TARGETS[t].core === skill || Object.values(TARGETS[t].dims).includes(skill));
export const isCore = skill => TARGETS[targetOf(skill)].core === skill;
export const isAlone = skill => !!TARGETS[targetOf(skill)].alone;
/** Các skill theo chiều của mảng chứa skill lõi này. */
export const dimSkills = core => Object.values(TARGETS[targetOf(core)].dims).filter(Boolean);

/** Tên phần ghi trong manifest: skill lõi thuộc cả mảng ("game"), skill theo chiều thuộc một phần ("game-3d"). */
export function partOf(skill) {
  const t = targetOf(skill);
  return isCore(skill) ? t : `${t}-${DIMS.find(d => TARGETS[t].dims[d] === skill)}`;
}

/** Skill của các phần đã chọn; lõi luôn đi kèm. */
export function skillsOf(parts) {
  const want = new Set(parts.flatMap(p => { const [t, d] = split(p); return [TARGETS[t].core, TARGETS[t].dims[d]].filter(Boolean); }));
  return SKILLS.filter(s => want.has(s));
}
/** Chọn theo tên skill: skill theo chiều cần skill lõi, trừ mảng `alone`. */
export const withCore = skills => SKILLS.filter(s => skills.includes(s) || (isCore(s) && !isAlone(s) && dimSkills(s).some(d => skills.includes(d))));
export const comingSoon = parts => parts.filter(p => { const [t, d] = split(p); return !TARGETS[t].dims[d]; }).map(p => { const [t, d] = split(p); return TARGETS[t].soon[d]; });
