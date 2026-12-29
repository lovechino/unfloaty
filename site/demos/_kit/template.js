// The HTML around a game. Built from meta.js so every demo page has the same bar, switches and term list.
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const URL = 'https://lovechino.github.io/unfloaty/';
export const head = ({ title, description, path, image = 'og.png' }) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${URL}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="unfloaty">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${URL}${path}"><meta property="og:image" content="${URL}${image}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#6cc9dc">
<link rel="icon" href="${up(path)}favicon.svg" type="image/svg+xml">`;
export const up = path => '../'.repeat(path.split('/').filter(Boolean).length) || './';
export const nav = (root, here = '') => `<a class="skip" href="#main">Skip to content</a>
<header class="nav"><a class="logo" href="${root}">unfloaty</a>
<nav aria-label="Site"><a href="${root}demos/"${here === 'demos' ? ' aria-current="page"' : ''}>Demos</a><a href="${root}terms/"${here === 'terms' ? ' aria-current="page"' : ''}>Terms</a></nav>
<a class="nav-gh" href="https://github.com/lovechino/unfloaty">GitHub</a><a class="btn small" href="${root}#install">Install</a></header>`;
export const foot = root => `<footer class="foot d-foot"><div class="wrap foot-row"><p>Open source, made by lovechino.</p><nav aria-label="Links"><a href="${root}">Home</a><a href="${root}demos/">Demos</a><a href="${root}terms/">Terms</a><a href="https://github.com/lovechino/unfloaty">GitHub</a><a href="https://www.npmjs.com/package/unfloaty">npm</a></nav></div></footer>`;

/** The game itself with its switches. home puts it at the top of the home page: its own heading, a still picture first, Play beside the feel switch. */
export function gameSection(d, home) {
  const play = '<button class="btn" id="play">Play</button>';
  return `<section class="d-game${home ? ' home-hero' : ''}" id="game"${home ? ` data-slug="${d.slug}" data-files="./demos/${d.slug}/"` : ''} style="--veil:${d.veil ?? '#6cc9dc'}">
  <div class="d-stage" id="stage" tabindex="-1" role="application" aria-label="${esc(d.title)}. ${esc(d.controls.map(c => c.join(': ')).join('. '))}. Escape to pause.">${home?.picture ?? ''}<canvas id="cv"></canvas></div>
  <div class="d-hud" id="hud" aria-live="off"></div>
  <p class="d-say" id="${home ? 'game-say' : 'say'}" aria-live="polite" hidden></p>
  <div class="d-title" id="title">${home ? `<h1>${home.title}</h1>` : `<h1>${esc(d.title)}</h1>
    ${play}
    <dl class="d-keys">${d.controls.map(([k, v]) => `<div><dt>${k.split(' / ').map(x => `<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`}</div>
  <div class="d-dock"><div class="d-row">
    ${home ? play : ''}<div class="d-feel" role="radiogroup" aria-label="Game feel"><button role="radio" data-feel="floaty" aria-checked="false">Floaty</button><button role="radio" data-feel="unfloaty" aria-checked="true">Unfloaty</button></div>
    <div class="d-tools"><button class="d-tool" id="open-terms" aria-expanded="false" aria-controls="switches">Techniques</button><button class="d-tool" id="again">Restart</button><button class="d-tool" id="mute" aria-pressed="false">Sound on</button></div></div>
    <div class="switches" id="switches" role="group" aria-label="Techniques">${d.terms.map(t => `<button class="switch" role="switch" aria-checked="true" data-term="${t.id}"><i></i><span>${esc(t.name)}</span></button>`).join('')}</div></div>
  <div class="d-pad" id="pad" hidden><div class="d-stick" id="stick" data-axis="${d.stick ?? 'xy'}"><i></i></div><div class="d-btns">${d.buttons.map(b => `<button data-key="${b.key}">${esc(b.label)}</button>`).join('')}</div></div>
</section>`;
}

export function gamePage(d, all) {
  const root = '../../', next = all[(all.indexOf(d) + 1) % all.length];
  const path = `demos/${d.slug}/`;
  return `<!doctype html><html lang="en"><head>${head({ title: `${d.title}: playable game feel demo | unfloaty`, description: d.description, path, image: `demos/${d.slug}.webp` })}
</head><body class="demo-page" data-slug="${d.slug}">
${nav(root, 'demos')}
<main id="main">
${gameSection(d)}
<section class="band dark d-terms"><div class="wrap"><h2>What the switches do</h2><ol>${d.terms.map(t => `<li><p class="d-quote">“${esc(t.complaint)}”</p><div><h3>${t.glossary === false ? esc(t.name) : `<a href="${root}terms/#${t.id}">${esc(t.name)}</a>`}</h3><p>${esc(t.what)}</p></div></li>`).join('')}</ol>${d.credit ? `<p class="d-credit">${esc(d.credit)}</p>` : ''}</div></section>
<section class="band yellow"><div class="wrap d-take"><h2>Put this in your own game</h2><div><div class="cmd"><pre id="cmd" tabindex="0">npx unfloaty init --target game --dim ${d.kind === '3D' ? '3d' : '2d'}</pre><button class="btn" id="copy">Copy</button></div><p>Then tell your coding agent what feels wrong, in your own words.</p></div></div></section>
<section class="d-next"><a href="${root}demos/${next.slug}/"><img src="${root}demos/${next.slug}.webp" alt="" loading="lazy" width="1280" height="720"><span>Next: ${esc(next.title)}</span></a></section>
</main>
${foot(root)}
<script type="module" src="./game.js"></script></body></html>`;
}

const list = d => d.terms.map(t => t.name).join(', ');
/** The row of demos on the home page: tall panels side by side, the one you point at opens up. */
export const pickHtml = all => all.map(d => `<a href="./demos/${d.slug}/"><img src="./demos/${d.slug}.webp" alt="" loading="lazy" width="1280" height="720"><b>${esc(d.title)}</b></a>`).join('');
export const galleryPage = all => `<!doctype html><html lang="en"><head>${head({ title: 'Playable demos: feel each technique on and off | unfloaty', description: `Play ${all.map(d => d.title).join(', ')} in your browser. One switch turns the game feel off and on, and the page names each technique as it acts.`, path: 'demos/' })}
</head><body class="plain-page">
${nav('../', 'demos')}
<main id="main" class="g-main"><h1>Flip the switch and feel it</h1>
${all.map(d => `<a class="g-demo" href="./${d.slug}/"><img src="./${d.slug}.webp" alt="" width="1280" height="720"${d === all[0] ? '' : ' loading="lazy"'}><span class="g-copy"><b>${esc(d.title)}</b><span>${esc(list(d))}</span></span><span class="btn small" aria-hidden="true">${d.ownPage ? 'Visit' : 'Play'}</span></a>`).join('')}
</main>${foot('../')}
<script type="module" src="./gallery.js"></script></body></html>`;
