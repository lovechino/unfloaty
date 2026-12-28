// From a complaint in plain words to a term. Pure functions: the page uses them live, and the build uses them for the first example.
const STOP = new Set('nothing happens happened work works working a an the i im me my mine we our you your it its itself is are was were be been am do does did dont doesnt didnt isnt arent cant cannot cant wont not to of on in into at by for from with and or but if so as than then that this these those there theres their they them he she his her when while where what which who how why have has had can could will would should just too very really quite bit some any every all out up get gets got feel feels feeling felt look looks looking looked seem seems like make makes made want need please thing things something always never sometimes still kind lot even right way go goes going keep keeps kept because after again off over about more much'.split(' '));
// Everyday words that mean the same as a word in the glossary. Each group counts as one idea, a little weaker than the exact word.
const SAME = [
  'jump hop leap', 'edge ledge cliff platform', 'enemy foe monster opponent beetle boss', 'hit punch strike attack slash sword kick', 'weak soft wimpy powerless flat',
  'text word paragraph copy writing', 'small tiny little', 'tap click press touch', 'slow lag laggy delay late sluggish respond', 'connect through miss', 'phone mobile iphone android', 'popup modal dialog overlay window',
  'blank empty white', 'photo image picture', 'dizzy sick nauseous nausea', 'cramped crammed tight crowded squeezed dense busy', 'lost lose losing', 'delete remove erase', 'color colour colours', 'faint pale grey gray light', 'contrast unreadable illegible',
  'spam mash', 'health life hp', 'save saved saving', 'jump shift move jerk', 'show appear reveal', 'list row item card', 'tab tabbing keyboard', 'hint explain label', 'wide stretch', 'slideshow carousel banner slider', 'blink flash flicker', 'push knock', 'stuck lock locked', 'input control controls', 'inconsistent mismatched match different', 'fake generic stock', 'line row', 'stiff rigid lifeless', 'close dismiss', 'message notification confirmation alert', 'pc computer framerate fps', 'mistake accident accidentally', 'fall fell drop slip', 'ground floor land landing', 'scroll scrolling wheel', 'hover hovering',
  'hurt damage', 'animation motion', 'size sizes', 'hard difficult', 'together adjacent',
];
const stem = w => {
  if (w.length > 5) w = w.replace(/(ings?|edly|ed|ly)$/, m => m[0] === 'l' ? '' : '');
  if (w.length > 3) w = w.replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^s])s$/, '$1');
  return w.length > 3 ? w.replace(/e$/, '').replace(/(.)\1$/, '$1') : w;
};
export const words = s => (s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) ?? []);
const useful = s => words(s).filter(w => !STOP.has(w)).map(stem);
const groups = new Map();
SAME.forEach((g, i) => g.split(' ').forEach(w => { const s = stem(w); groups.set(s, [...(groups.get(s) ?? []), i]); }));

function near(a, b) { // one typing slip: a letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
/** How well two stemmed words agree, 0 to 1. */
function agree(q, t) {
  if (q === t) return 1;
  const short = Math.min(q.length, t.length);
  if (short >= 4 && (q.startsWith(t) || t.startsWith(q))) return 0.85;
  if (groups.get(q)?.some(g => groups.get(t)?.includes(g))) return 0.72;
  return short >= 5 && q[0] === t[0] && near(q, t) ? 0.7 : 0;
}

// Words that say which of the two worlds the visitor is talking about.
const PLACE = ['page site website app browser tab text button form menu headline paragraph font popup photo card banner', 'game enemy character player jump weapon sword level boss fight combat punch attack wall ledge hero'].map(l => new Set(l.split(' ').map(stem)));

export function makeIndex(terms) {
  const docs = terms.map(t => ({ id: t.id, name: useful(t.name), names: [t.name, ...t.aliases].map(useful).filter(n => n.length), raw: [t.name, ...t.aliases].map(n => words(n).join(' ')), says: t.says.map(useful), def: [...new Set(useful(t.definition))], game: t.game }));
  const seen = new Map();
  for (const d of docs) for (const w of new Set([...d.names.flat(), ...d.says.flat(), ...d.def])) seen.set(w, (seen.get(w) ?? 0) + 1);
  return { docs, idf: w => Math.log(1 + docs.length / (seen.get(w) ?? 0.8)) };
}

/** Best terms first: [{ id, score, hits }]. `hits` are the words of the text that led there. */
export function search({ docs, idf }, text, top = 3) {
  const typed = words(text), q = [...new Set(useful(text))], plain = typed.join(' ');
  if (!q.length && plain.length < 3) return [];
  const qw = q.map(idf), total = qw.reduce((a, b) => a + b, 0) || 1;
  const side = (list, used) => { // both how much of the question is covered, and how much of the phrase
    let got = 0; const max = list.map(() => 0);
    q.forEach((w, i) => { let best = 0; list.forEach((t, j) => { const a = agree(w, t); if (a > best) best = a; if (a > max[j]) max[j] = a; }); if (best) used.add(w); got += best * qw[i]; });
    const tw = list.map(idf), whole = tw.reduce((a, b) => a + b, 0) || 1;
    return Math.sqrt((got / total) * (max.reduce((a, m, j) => a + m * tw[j], 0) / whole));
  };
  const [web, play] = PLACE.map(p => q.filter(w => p.has(w)).length);
  return docs.map(d => {
    const used = new Set(), said = Math.max(0, ...d.says.map(s => side(s, used))), named = Math.max(0, ...d.names.map(n => side(n, used)));
    let def = 0; q.forEach((w, i) => { const a = Math.max(0, ...d.def.map(t => agree(w, t))); if (a) used.add(w); def += a * qw[i]; });
    const exact = d.raw.some(n => n === plain) ? 2 : d.raw.some(n => plain.length > 2 && (n.startsWith(plain) || (n.length > 4 && ` ${plain} `.includes(` ${n} `)))) ? 1 : 0;
    const best = Math.max(said, named * 0.95), score = best + Math.min(said, named) * 0.3 + (def / total) * 0.42 + exact, away = web !== play && d.game === web > play ? 0.8 : 1;
    return { id: d.id, score: score * away, hits: typed.filter(w => !STOP.has(w) && used.has(stem(w))) };
  }).filter(r => r.score > 0.27).sort((a, b) => b.score - a.score).filter((r, i, all) => r.score > all[0].score * 0.68).slice(0, top);
}

/** The words that are too broad to name one thing ("make it feel better"). */
export function isBroad(phrases, text) {
  const t = words(text).join(' '), key = useful(text).join(' ');
  return phrases.some(p => { if (key && key === useful(p).join(' ')) return true; const b = words(p).join(' '); return b === t || (t.length > 6 && (b.startsWith(t) || ` ${t} `.includes(` ${b} `))); });
}
