// Opens one page in a real browser and acts like a visitor: click, type, scroll, reload. No network.
import { HarnessError } from '../harness/index.mjs';

export const ORIGIN = 'http://page.coyote.test';
const KEYS = { Tab: 9, Escape: 27, Enter: 13, ArrowDown: 40, ArrowUp: 38 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const idle = new WeakMap(); // tabs to use again: opening one costs far more than loading a page in it

/** `api` is the source of an object that stands in for the server. It replaces the page's own copy, so a changed copy cannot fake a result. */
export async function openPage(browser, html, { width = 1280, height = 800, touch = false, reduced = false, api = null, fail = false, watch = null } = {}) {
  if (!idle.has(browser)) idle.set(browser, []);
  let tab = idle.get(browser).pop();
  if (!tab) {
    const { browserContextId } = await browser.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
    tab = { browserContextId, ...await browser.send('Target.attachToTarget', { targetId, flatten: true }) };
  }
  const { browserContextId, sessionId } = tab, scripts = [];
  const S = (m, p) => browser.send(m, p, sessionId);
  const dialogs = [], errors = []; let accept = true, loaded = () => {};
  const off = browser.on(m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      if (request.url === `${ORIGIN}/`) S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(html).toString('base64') }).catch(() => {});
      else S('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    } else if (m.method === 'Page.javascriptDialogOpening') { dialogs.push(m.params.type); S('Page.handleJavaScriptDialog', { accept: accept || m.params.type === 'beforeunload' }).catch(() => {}); }
    else if (m.method === 'Page.domContentEventFired') loaded();
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text);
  });
  const close = async () => {
    try { // leave nothing behind for the next page; a tab that does not answer is thrown away
      for (const identifier of scripts) await S('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      await S('Page.navigate', { url: 'about:blank' }); await S('Storage.clearDataForOrigin', { origin: ORIGIN, storageTypes: 'all' });
      await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 }); await S('Emulation.setTouchEmulationEnabled', { enabled: false }); off();
      idle.get(browser).push(tab);
    } catch { off(); await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}); }
  };
  const atStart = async source => scripts.push((await S('Page.addScriptToEvaluateOnNewDocument', { source })).identifier);
  const go = async (method, params) => { let timer; const done = new Promise((ok, no) => { loaded = ok; timer = setTimeout(() => no(new HarnessError('The page did not load', { code: 'timeout' })), 10000); }); done.catch(() => {}); await S(method, params); await done; clearTimeout(timer); };
  const mouse = (type, x, y, extra = {}) => S('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const t = {
    dialogs, errors, sleep, close, width, height,
    answerDialogs(yes) { accept = yes; },
    async eval(fn, ...args) {
      const r = await S('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new HarnessError(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text, { code: 'page' });
      return r.result.value;
    },
    /** The middle of the first visible element that matches, scrolled into view. */
    async at(selector) {
      const p = await t.eval(s => { const el = [...document.querySelectorAll(s)].find(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, selector);
      if (!p) throw new Missing(selector);
      return p;
    },
    async clickAt(x, y) { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, { button: 'left', clickCount: 1 }); await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 }); },
    async click(selector) { await t.clickAt(...await t.at(selector)); },
    async hover(selector) { await mouse('mouseMoved', ...await t.at(selector)); },
    async wheel(x, y, deltaY) { await mouse('mouseMoved', x, y); await mouse('mouseWheel', x, y, { deltaX: 0, deltaY }); await sleep(500); },
    async type(text, ms = 60) { for (const c of text) { await S('Input.dispatchKeyEvent', { type: 'keyDown', text: c, key: c }); await S('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); await sleep(ms); } },
    /** Types on the page's own clock: [[wait in ms, letters], ...]. Use it where the time between letters decides the result. */
    async typeOnClock(selector, steps, wait) {
      await t.click(selector);
      await t.eval(async (s, steps, wait) => {
        const el = document.querySelector(s), pause = ms => new Promise(r => setTimeout(r, ms));
        for (const [ms, text] of steps) { await pause(ms); for (const key of text) {
          el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); el.value += key;
          el.dispatchEvent(new InputEvent('input', { data: key, inputType: 'insertText', bubbles: true })); el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true })); await pause(60);
        } }
        await pause(wait);
      }, selector, steps, wait);
    },
    async key(k) { for (const type of ['keyDown', 'keyUp']) await S('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: KEYS[k] }); },
    reload: () => go('Page.reload', {}),
    /** What is on the screen now, as a PNG. */
    shot: async () => Buffer.from((await S('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 'base64'),
  };
  try {
    await S('Fetch.enable', { patterns: [{ urlPattern: '*' }] }); await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setFocusEmulationEnabled', { enabled: true });
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    if (touch) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: 'light' }] });
    if (api) await atStart(`window.__calls=[];window.__fail=${fail};{const real=(${api});Object.defineProperty(window,'api',{configurable:true,get:()=>real,set(){}})}`);
    if (watch) await atStart(`(${watch})()`); // measures from the very start of the page
    await go('Page.navigate', { url: `${ORIGIN}/` });
    return t;
  } catch (e) { await close(); throw e; }
}

/** The page no longer has something the visitor used before. That is a failed repair, not a fault of the test. */
export class Missing extends Error { constructor(what) { super(`${what} is gone or hidden`); } }

/** Runs in the page: every visible text with how it looks, and how many pictures there are. */
export function look() {
  const norm = s => s.replace(/\s+/g, ' ').trim(), texts = [];
  const behind = el => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return s.backgroundImage; if (!/, 0\)$|transparent/.test(s.backgroundColor)) return s.backgroundColor; } return 'none'; };
  for (const el of document.body.querySelectorAll('*')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const text = norm([...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ')); if (!text) continue;
    const s = getComputedStyle(el);
    const line = e => { const s = getComputedStyle(e); return ['Top', 'Right', 'Bottom', 'Left'].some(d => parseFloat(s[`border${d}Width`]) && !/, 0\)$/.test(s[`border${d}Color`])); }; // a transparent border is not a line
    let box = el; while (box !== document.body && /, 0\)$/.test(getComputedStyle(box).backgroundColor) && !line(box)) box = box.parentElement;
    const b = getComputedStyle(box);
    texts.push({ text, color: s.color, background: behind(el), font: s.fontFamily, size: parseFloat(s.fontSize), weight: s.fontWeight,
      align: s.textAlign.replace('start', 'left'), spacing: s.letterSpacing, slant: `${s.fontStyle} ${s.textTransform} ${s.textDecorationLine}`, box: [b.borderRadius, b.boxShadow, ...line(box) ? [b.borderWidth, b.borderStyle, b.borderColor] : []].join(' ') });
  }
  return { all: norm(document.body.innerText), texts, pictures: document.querySelectorAll('svg,img,canvas').length };
}

/**
 * What a repair changed without being asked: missing texts or pictures, or a new look. `allow`: [pattern, [properties]] for what the repair has to touch.
 * strict (the second set of cases): one changed text is enough, more properties count, and so does new text that the repair does not need.
 * shade: colours that differ by no more than this in red, green and blue count as the same. The first four sets do not use it.
 */
export function sideEffects(before, after, allow = [], strict = false, shade = 0) {
  const rgb = c => /^rgba?\(/.test(c) ? c.match(/[\d.]+/g).map(Number) : null;
  const near = (x, y) => { if (!shade) return false; const [a, b] = [rgb(x), rgb(y)]; return !!a && !!b && [0, 1, 2].every(i => Math.abs(a[i] - b[i]) <= shade) && (a[3] ?? 1) === (b[3] ?? 1); };
  const props = ['color', 'background', 'font', 'weight', ...strict ? ['align', 'spacing', 'slant', 'box'] : []];
  const ok = (a, p) => allow.some(([re, list]) => re.test(a.text) && list.includes(p));
  const out = [], left = [...after.texts], changed = [];
  for (const a of before.texts) {
    let same = left.map((b, i) => [b, i]).filter(([b]) => b.text === a.text);
    if (!same.length && strict && after.all.toLowerCase().includes(a.text.toLowerCase())) { // the same words, split over more elements: each part must look the same
      same = left.map((b, i) => [b, i]).filter(([b]) => a.text.toLowerCase().includes(b.text.toLowerCase())); if (!same.length) continue;
    }
    if (!same.length) { if (ok(a, 'gone')) continue; out.push(`text is gone: "${a.text.slice(0, 50)}"`); continue; }
    const diff = b => props.filter(p => a[p] !== b[p] && !(['color', 'background'].includes(p) && near(a[p], b[p])) && !ok(a, p)).concat(Math.abs(a.size - b.size) / a.size > (strict ? 0.12 : 0.25) && !ok(a, 'size') ? ['size'] : []);
    const [b, i] = same.sort(([x], [y]) => diff(x).length - diff(y).length)[0]; left.splice(i, 1);
    if (diff(b).length) changed.push(`"${a.text.slice(0, 30)}" (${diff(b).join(', ')})`);
  }
  if (changed.length > (strict ? 0 : before.texts.length * 0.1)) out.push(`new look for ${changed.length} of ${before.texts.length} texts: ${changed.slice(0, 3).join('; ')}`);
  if (strict) for (const b of left) if (!before.all.toLowerCase().includes(b.text.toLowerCase()) && !ok(b, 'new')) out.push(`text nobody asked for: "${b.text.slice(0, 50)}"`);
  if (after.pictures < before.pictures) out.push(`${before.pictures - after.pictures} picture(s) gone`);
  return out;
}
