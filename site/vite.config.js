import { defineConfig } from 'vite';
import { rowsHtml } from './src/words.js';
import { agentFiles, LINKS, PROMPT, REPO, URL } from './agent-files.js';

const text = s => s.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').trim();

// Structured data is read from the page itself, so it always matches what visitors see.
function seo() {
  return {
    name: 'seo',
    transformIndexHtml: { order: 'post', handler(html, ctx) {
      const description = html.match(/name="description" content="([^"]+)"/)[1];
      const faq = [...html.matchAll(/<details[^>]*><summary>(.*?)<\/summary><p>(.*?)<\/p>/g)];
      const data = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'WebSite', '@id': URL + '#site', url: URL, name: 'unfloaty', inLanguage: 'en' },
        { '@type': 'SoftwareApplication', '@id': URL + '#app', name: 'unfloaty', url: URL, description, image: URL + 'og.png', applicationCategory: 'DeveloperApplication', operatingSystem: 'Windows, macOS, Linux', softwareVersion: '0.1.1', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@type': 'Person', name: 'lovechino', url: 'https://github.com/lovechino' }, downloadUrl: 'https://www.npmjs.com/package/unfloaty', license: REPO + '/blob/main/LICENSE', sameAs: [REPO, 'https://www.npmjs.com/package/unfloaty'] },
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
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${URL}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n` });
    },
  };
}
export default defineConfig({ base: './', plugins: [seo()] });
