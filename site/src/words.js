// What people say, and the term for it. The build also writes this list into the HTML, so it reads without scripts.
export const WORDS = [
  ['jump doesn’t work at the edge', 'Coyote time'], ['giao diện chật chội, các thứ dính vào nhau', 'White space'], ['hits feel weak', 'Hitstop'], ['the text jumps while I’m reading', 'Layout shift'], ['game runs faster on a fast PC', 'Delta time'], ['lỡ tay xoá là mất luôn', 'Undo'],
  ['I barely missed the ledge and fell', 'Ledge grab'], ['the like button takes a second', 'Optimistic UI'], ['touching an enemy drains all my health', 'Mercy invincibility'], ['nút nhỏ quá bấm hay trượt', 'Touch target size'], ['every jump is the same height', 'Variable jump height'], ['search reloads on every keystroke', 'Debounce'],
  ['I can spam the ability', 'Cooldown'], ['the page is blank while loading', 'Skeleton screen'], ['my hit didn’t connect', 'Hitbox'], ['the animations make me dizzy', 'Reduced motion'], ['I pressed dodge and nothing happened', 'Animation priority'], ['tiêu đề xuống dòng còn trơ một chữ', 'Widows and orphans'],
];
const vi = q => /[^\u0000-\u007f’]/.test(q) ? ' lang="vi"' : '';
export const rowsHtml = () => [0, 1].map(r => { const c = WORDS.slice(r * 9, r * 9 + 9).map(([q, t]) => `<div class="chip"><span${vi(q)}>“${q}”</span><b>${t}</b></div>`).join(''); return `<div class="row"><div class="row" style="margin:0">${c}</div><div class="row" style="margin:0" aria-hidden="true">${c}</div><div class="row" style="margin:0" aria-hidden="true">${c}</div></div>`; }).join('');
