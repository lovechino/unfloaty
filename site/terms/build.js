// The whole page as HTML, made at build time, so it reads without JavaScript.
import { foot, head, nav } from '../demos/_kit/template.js';
import { termData } from './data.js';
import { makeIndex, search } from './match.js';

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const text = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const GROUPS = { unfloaty: ['games', 'Games', 'for games'], uxvocab: ['pages', 'Pages and apps', 'for pages and apps'], uxmotion: ['movement', 'Page movement', 'for things that move on a page'] };
const FIRST = 'coyote-time';

const values = t => t.values.length ? `<dl class="t-values">${t.values.map(v => `<div><dt>${esc(v.name)}</dt><dd>${text(v.value)}</dd></div>`).join('')}</dl>` : '';
const links = t => `${t.demos.map(d => `<a class="t-feel" href="../demos/${d.slug}/">Feel it in ${esc(d.title)}</a>`).join('')}<a href="${t.page}">Full page<span class="sr"> for ${esc(t.name)}</span></a>`;

const row = t => `<article class="term-row${t.game ? ' is-game' : ''}" id="${t.id}" data-aliases="${esc(t.aliases.join('|'))}"><div class="wrap t-grid">
<h3><a href="#${t.id}">${esc(t.name)}</a></h3>
<div class="t-main"><p class="t-def">${text(t.definition)}</p>
<ul class="t-says" aria-label="What people say">${t.says.map(s => `<li>“${esc(s)}”</li>`).join('')}</ul>
${values(t)}
<p class="t-links">${links(t)}</p></div>
</div>${t.steps.length ? `<details><summary><span>How to do it<span class="sr">: ${esc(t.name)}</span></span></summary><div class="wrap t-dig"><div><ol>${t.steps.map(s => `<li>${text(s)}</li>`).join('')}</ol>${t.aliases.length ? `<p>Also called ${esc(t.aliases.join(', '))}.</p>` : ''}</div></div></details>` : ''}</article>`;

/** What the three signs at the top say for one term. page.js builds the same thing for whatever the visitor types. */
function example(terms) {
  const t = terms.find(t => t.id === FIRST) ?? terms[0], said = t.says[0], hit = search(makeIndex(terms), said), hits = new Set(hit[0].hits);
  const marked = said.split(/(\s+)/).map(w => hits.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')) ? `<mark>${esc(w)}</mark>` : esc(w)).join('');
  return { t, said, marked, others: hit.slice(1).map(h => terms.find(t => t.id === h.id)) };
}

export function termsPage(demos) {
  const { terms, ask } = termData(demos), groups = Object.entries(Object.groupBy(terms, t => t.skill)).sort(([a], [b]) => (Object.keys(GROUPS).indexOf(a) + 99) % 99 - (Object.keys(GROUPS).indexOf(b) + 99) % 99);
  const e = example(terms), label = s => GROUPS[s] ?? [s, s, `from ${s}`];
  const samples = [...groups].flatMap(([, list]) => list.filter(t => t.id !== e.t.id && t.says.length).filter((t, i, l) => i % Math.ceil(l.length / 2) === 1).slice(0, 2)).map(t => t.says[0]).filter(s => s.length < 40).slice(0, 4);
  const sorted = list => { const order = Object.entries(Object.groupBy(list, t => t.category ?? '')).sort(([, a], [, b]) => b.some(t => t.id === FIRST) - a.some(t => t.id === FIRST) || b.length - a.length); return order.flatMap(([, l]) => l); };
  return `<!doctype html><html lang="en"><head>${head({ title: 'Terms: name what feels wrong in your game or page | unfloaty', description: `Type what feels wrong in your own words and find its name. ${terms.length} terms for games and interfaces, with starting values and steps.`, path: 'terms/' })}
<link rel="stylesheet" href="./page.css">
</head><body class="plain-page terms-page">
${nav('../', 'terms')}
<main id="main">
<section class="find" id="find"><canvas id="scene" aria-hidden="true"></canvas><div class="wrap">
<h1 id="ask">What feels wrong?</h1>
<form class="ask" role="search" id="form"><input id="q" type="search" aria-labelledby="ask" aria-describedby="now" placeholder="${esc(e.said)}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" maxlength="160"><button class="btn" id="go">Find the word</button></form>
<ul class="samples" id="samples" aria-label="Try one of these">${samples.map(s => `<li><button type="button">${esc(s)}</button></li>`).join('')}</ul>
<div class="chain" id="chain">
<div class="c-you"><div><h2>You say it</h2><p id="said">“${e.marked}”</p></div><i id="post"></i></div>
<div class="c-word"><h2>The skill finds the word</h2><p class="c-name" id="name"><a href="#${e.t.id}">${esc(e.t.name)}</a></p><p id="def">${text(e.t.definition)}</p><div class="c-or" id="or"${e.others.length ? '' : ' hidden'}><span>Or was it</span> ${e.others.map(o => `<a href="#${o.id}">${esc(o.name)}</a>`).join(' ')}</div></div>
<div class="c-agent"><h2>Your agent fixes it</h2><div id="fix">${values(e.t)}<ol>${e.t.steps.slice(0, e.t.values.length ? 1 : 2).map(s => `<li>${text(s)}</li>`).join('')}</ol><p class="t-links">${links(e.t)}</p></div></div>
</div><p class="sr" id="now" role="status"></p>
</div></section>
<div class="lists">
${groups.map(([skill, list]) => `<section class="group g-${label(skill)[0]}" id="group-${label(skill)[0]}" aria-labelledby="h-${label(skill)[0]}"><div class="wrap g-head"><h2 id="h-${label(skill)[0]}">${list.length} words ${label(skill)[2]}</h2><p>${groups.filter(([s]) => s !== skill).map(([s]) => `<a href="#group-${label(s)[0]}">${label(s)[1]}</a>`).join(' ')}</p></div>
${sorted(list).map(row).join('\n')}
</section>`).join('\n')}
</div>
<section class="band yellow"><div class="wrap d-take"><h2>Give your agent the words</h2><div><p>The skills hold every term on this page. Install them once, then describe problems the way you did above.</p><a class="btn" href="../#install">Install</a></div></div></section>
</main>
<a class="btn to-find" id="to-find" href="#find" hidden>Search</a>
${foot('../')}
<script type="application/json" id="broad">${JSON.stringify(ask).replaceAll('<', '\\u003c')}</script>
<script type="module" src="./page.js"></script></body></html>`;
}
