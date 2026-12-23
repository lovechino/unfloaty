// Hàm thuần xử lý wikitext. Không gọi mạng, để test được.

/** Lấy template cân bằng bắt đầu đúng tại vị trí `start` ('{{'). Trả về {text, end} hoặc null. */
export function readBalancedTemplate(src, start) {
  if (src.slice(start, start + 2) !== '{{') return null;
  let depth = 0;
  for (let i = start; i < src.length - 1; i++) {
    if (src[i] === '{' && src[i + 1] === '{') { depth++; i++; continue; }
    if (src[i] === '}' && src[i + 1] === '}') {
      depth--; i++;
      if (depth === 0) return { text: src.slice(start, i + 1), end: i + 1 };
    }
  }
  return null;
}

/** Tách tham số cấp 1 của một template (bỏ qua '|' nằm trong template/link lồng nhau). */
export function splitTemplateParams(tpl) {
  const inner = tpl.slice(2, -2);
  const parts = [];
  let depthT = 0, depthL = 0, cur = '';
  for (let i = 0; i < inner.length; i++) {
    const two = inner.slice(i, i + 2);
    if (two === '{{') { depthT++; cur += two; i++; continue; }
    if (two === '}}') { depthT--; cur += two; i++; continue; }
    if (two === '[[') { depthL++; cur += two; i++; continue; }
    if (two === ']]') { depthL--; cur += two; i++; continue; }
    if (inner[i] === '|' && depthT === 0 && depthL === 0) { parts.push(cur); cur = ''; continue; }
    cur += inner[i];
  }
  parts.push(cur);
  const name = parts.shift().trim().toLowerCase();
  // Như MediaWiki: tham số không tên được đánh số 1, 2, ...; "1=..." là tham số vị trí 1 viết tường minh
  // (thường dùng khi nội dung có dấu "="), nên khoá thuần số được đưa về positional.
  const positional = [];
  const named = {};
  let next = 0;
  for (const p of parts) {
    const m = p.match(/^\s*([a-zA-Z0-9_-]+)\s*=(.*)$/s);
    if (m && !p.trim().startsWith('[[')) {
      if (/^\d+$/.test(m[1]) && Number(m[1]) > 0) positional[Number(m[1]) - 1] = m[2].trim();
      else named[m[1].toLowerCase()] = m[2].trim();
    } else positional[next++] = p.trim();
  }
  for (let i = 0; i < positional.length; i++) if (positional[i] === undefined) positional[i] = '';
  return { name, positional, named };
}

const KEEP_FIRST_PARAM = new Set(['gli', 'glossary link', 'glossary link internal', 'vgy', 'nowrap', 'lang', 'em', 'i', 'ghat']);

const ENTITIES = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '–', mdash: '—', hellip: '…' };

/** Giải mã vài HTML entity hay gặp trong wikitext/snippet (&nbsp; &quot; &#039; &#x27; ...). */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return cp === 160 ? ' ' : String.fromCodePoint(cp);
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

/** Chuyển wikitext thành văn bản thuần (bỏ ref, template, link markup). */
export function wikitextToPlain(src) {
  let s = src;
  s = s.replace(/<ref[^>]*\/>/gi, '');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  // template: giữ chữ của một số template hiển thị, bỏ phần còn lại (xử lý từ trong ra ngoài)
  for (let guard = 0; guard < 50 && s.includes('{{'); guard++) {
    const i = s.lastIndexOf('{{');
    const t = readBalancedTemplate(s, i);
    if (!t) { s = s.slice(0, i) + s.slice(i + 2); continue; }
    const { name, positional } = splitTemplateParams(t.text);
    let rep = '';
    if (KEEP_FIRST_PARAM.has(name)) rep = name === 'lang' ? (positional[1] || '') : (positional[0] || '');
    s = s.slice(0, i) + rep + s.slice(t.end);
  }
  s = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  s = s.replace(/\[https?:\/\/\S+\s([^\]]+)\]/g, '$1');
  s = s.replace(/'{2,}/g, '');
  s = s.replace(/<[^>]+>/g, ' '); // thay tag (kể cả <br>) bằng khoảng trắng để chữ hai bên không dính nhau
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
}

const ALSO_RE = /^Also:?\s+(?:known as |called )?(.+?)(?:\.\s*|$)/i;
const splitAliases = text => text.split(/,\s*(?:or\s+)?|\s+or\s+/).map(a => a.trim().replace(/\.$/, '')).filter(Boolean);

/**
 * Tách nội dung một {{defn}} thành alias và định nghĩa. Dòng alias thường là hatnote đứng đầu
 * ({{ghat|Also '''x'''.}} hoặc "Also: x, y"), có khi ngăn với định nghĩa bằng <br>. Tách riêng dòng đó để
 * alias không nuốt câu định nghĩa phía sau (trước đây "Also ''guild''<br>An organized..." thành một alias).
 */
export function splitDefn(raw) {
  let rest = raw.trimStart();
  const aliases = [];
  if (/^\{\{\s*ghat\s*\|/i.test(rest)) {
    const t = readBalancedTemplate(rest, 0);
    if (t) {
      const hat = wikitextToPlain(splitTemplateParams(t.text).positional[0] || '');
      const m = hat.match(ALSO_RE);
      if (m) aliases.push(...splitAliases(m[1]));
      rest = rest.slice(t.end);
    }
  }
  const segments = rest.split(/<br\s*\/?>/i).map(wikitextToPlain).filter(Boolean);
  if (segments.length > 1 && !aliases.length) {
    const m = segments[0].match(ALSO_RE);
    if (m && m[0].length === segments[0].length) { aliases.push(...splitAliases(m[1])); segments.shift(); }
  }
  let definition = segments.join(' ');
  if (!aliases.length) {
    const m = definition.match(ALSO_RE);
    if (m) aliases.push(...splitAliases(m[1]));
  }
  return { aliases, definition };
}

/**
 * Rút cặp {{term}} / {{defn}} từ trang glossary của Wikipedia.
 * Trả về [{term, aliases, definition, section}]
 */
export function parseGlossary(wikitext) {
  const out = [];
  const re = /\{\{\s*(term|defn)\s*\|/gi;
  const headings = [...wikitext.matchAll(/^==\s*([^=].*?)\s*==\s*$/gm)].map(m => ({ at: m.index, title: m[1] }));
  const sectionAt = pos => (headings.filter(h => h.at < pos).pop() || { title: null }).title;
  let current = null;
  let m;
  while ((m = re.exec(wikitext))) {
    const t = readBalancedTemplate(wikitext, m.index);
    if (!t) continue;
    re.lastIndex = t.end;
    const { name, positional, named } = splitTemplateParams(t.text);
    if (name === 'term') {
      const term = wikitextToPlain(positional[0] || named.term || '');
      if (!term) { current = null; continue; }
      current = { term, aliases: [], definition: '', section: sectionAt(m.index) };
      out.push(current);
    } else if (name === 'defn' && current) {
      const { aliases, definition } = splitDefn(positional[0] || named.defn || '');
      current.aliases.push(...aliases);
      if (definition) current.definition = current.definition ? `${current.definition} ${definition}` : definition;
    }
  }
  return out;
}
