import { defineConfig } from 'vite';
import { rowsHtml } from './src/words.js';
import { existsSync } from 'node:fs';
import { DEMOS } from './demos/registry.js';
import { galleryPage, gamePage, gameSection, pickHtml } from './demos/_kit/template.js';
import { termsPage } from './terms/build.js';
import { agentFiles, LINKS, PROMPT, REPO, URL } from './agent-files.js';

const text = s => s.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').trim();

// The game at the top of the home page. The picture is its first frame, shown until the game has loaded.
const hero = DEMOS.find(d => d.slug === 'moonhop');
const HOME = { title: 'Tell your coding agent what feels wrong. Get the fix.', picture: '<picture><source media="(max-aspect-ratio: 4/5)" srcset="./moon-phone.webp"><img src="./moon.webp" alt="" fetchpriority="high"></picture>' };

// Structured data is read from the page itself, so it always matches what visitors see.
function demoPages() {
  return { name: 'demo-pages', transformIndexHtml: { order: 'pre', handler(html, ctx) { const d = DEMOS.find(d => ctx.path === `/demos/${d.slug}/index.html`); if (ctx.path === '/demos/index.html') return galleryPage(DEMOS); if (ctx.path === '/terms/index.html') return termsPage(DEMOS); if (ctx.path === '/index.html') return html.replace('<!--hero-->', () => gameSection(hero, HOME)).replace('<!--demos-->', () => pickHtml(DEMOS.filter(d => d !== hero))); return d && !d.ownPage ? gamePage(d, DEMOS) : html; } } };
}
// Pages other than the home page. UNFLOATY_PAGE builds just one of them, for quick checks.
const pages = ['', 'demos/', 'terms/', ...DEMOS.map(d => `demos/${d.slug}/`)].filter(p => existsSync(new globalThis.URL(`./${p}index.html`, import.meta.url)));
const only = process.env.UNFLOATY_PAGE, input = pages.filter(p => only === undefined || p === only).map(p => `${p}index.html`);

function seo() {
  return {
    name: 'seo',
    transformIndexHtml: { order: 'post', handler(html, ctx) {
      if (ctx.path !== '/index.html') return html;
      const description = html.match(/name="description" content="([^"]+)"/)[1];
      const faq = [...html.matchAll(/<details[^>]*><summary>(.*?)<\/summary><p>(.*?)<\/p>/g)];
      const data = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'WebSite', '@id': URL + '#site', url: URL, name: 'unfloaty', inLanguage: 'en' },
        { '@type': 'SoftwareApplication', '@id': URL + '#app', name: 'unfloaty', url: URL, description, image: URL + 'og.png', applicationCategory: 'DeveloperApplication', operatingSystem: 'Windows, macOS, Linux', softwareVersion: '0.5.0', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@type': 'Person', name: 'lovechino', url: 'https://github.com/lovechino' }, downloadUrl: 'https://www.npmjs.com/package/unfloaty', license: REPO + '/blob/main/LICENSE', sameAs: [REPO, 'https://www.npmjs.com/package/unfloaty'] },
        { '@type': 'FAQPage', '@id': URL + '#faq', mainEntity: faq.map(([, q, a]) => ({ '@type': 'Question', name: text(q), acceptedAnswer: { '@type': 'Answer', text: text(a) } })) },
      ] };
      const fonts = Object.keys(ctx.bundle ?? {}).filter(f => /(dela-gothic-one-latin-400|be-vietnam-pro-latin-400).*woff2$/.test(f));
      return { html: html.replace('{{PROMPT}}', () => PROMPT).replace('{{CLAUDE}}', () => LINKS.claude).replace('{{CURSOR}}', () => LINKS.cursor).replace('{{CHATGPT}}', () => LINKS.chatgpt).replace('<div id="rows"></div>', () => `<div id="rows">${rowsHtml()}</div>`), tags: [
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(data), injectTo: 'head' },
        ...fonts.map(f => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: './' + f, crossorigin: '' }, injectTo: 'head' })),
      ] };
    } },
    generateBundle() {
      for (const [fileName, source] of Object.entries(agentFiles())) this.emitFile({ type: 'asset', fileName, source });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${URL}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n${pages.filter(Boolean).map(p => `  <url><loc>${URL}${p}</loc></url>\n`).join('')}</urlset>\n` });
    },
  };
}
export default defineConfig({ base: './', plugins: [demoPages(), seo()], build: { rolldownOptions: { input } } });
