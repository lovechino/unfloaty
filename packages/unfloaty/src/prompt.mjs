// Hỏi trên terminal bằng node:readline, không dependency. Một phiên giữ hàng đợi phím, nên phím bấm sớm hơn câu hỏi không bị mất.
import { emitKeypressEvents } from 'node:readline';

export class Cancelled extends Error {}

export function openPrompts(input, output) {
  const queue = []; let wake = null;
  const push = k => { queue.push(k); wake?.(); };
  const onKey = (ch, key = {}) => push(key.ctrl && key.name === 'c' ? 'cancel' : key.name === 'escape' ? 'cancel' : key.name === 'enter' ? 'return' : key.name ?? ch);
  const onEnd = () => push('cancel');
  emitKeypressEvents(input);
  input.on('keypress', onKey); input.on('end', onEnd);
  input.setRawMode?.(true); input.resume();

  async function next() {
    while (!queue.length) await new Promise(r => { wake = r; });
    wake = null;
    const k = queue.shift();
    if (k === 'cancel') { output.write('\n'); throw new Cancelled(); }
    return k;
  }

  /** Vẽ lại một khối dòng tại chỗ; cắt dòng theo bề rộng để số dòng luôn đúng. */
  function painter() {
    let drawn = 0;
    return lines => {
      const width = Math.max(20, (output.columns || 80) - 1);
      output.write((drawn ? `\x1b[${drawn}A\x1b[J` : '') + lines.map(l => l.length > width ? `${l.slice(0, width - 3)}...` : l).join('\n') + '\n');
      drawn = lines.length;
    };
  }

  async function choose(message, options, multi) {
    const paint = painter(), can = options.filter(o => !o.disabled), on = new Set(can.filter(o => o.checked).map(o => o.value));
    let at = Math.max(0, multi ? 0 : can.findIndex(o => o.checked)), warn = '';
    for (;;) {
      paint([message, ...options.map(o => {
        const here = can[at] === o ? '>' : ' ', box = multi ? (o.disabled ? '    ' : on.has(o.value) ? '[x] ' : '[ ] ') : '';
        return `${here} ${box}${o.label}${o.disabled ? ' (coming soon)' : o.hint ? `: ${o.hint}` : ''}`;
      }), warn || (multi ? '  Arrows to move, Space to select, Enter to continue' : '  Arrows to move, Enter to choose')]);
      const k = await next(); warn = '';
      if (k === 'up' || k === 'k') at = (at + can.length - 1) % can.length;
      else if (k === 'down' || k === 'j') at = (at + 1) % can.length;
      else if (k === 'space' && multi) { const v = can[at].value; if (!on.delete(v)) on.add(v); }
      else if (k === 'return') {
        if (multi && !on.size) { warn = '  Select at least one with Space'; continue; }
        const picked = multi ? can.filter(o => on.has(o.value)) : [can[at]];
        paint([`${message} ${picked.map(o => o.label).join(', ')}`]);
        return multi ? picked.map(o => o.value) : picked[0].value;
      }
    }
  }

  return {
    select: (message, options) => choose(message, options, false),
    multiselect: (message, options) => choose(message, options, true),
    /** Enter = có. */
    async confirm(message) {
      output.write(`${message} (Y/n) `);
      for (;;) {
        const k = await next(), yes = k === 'y' || k === 'return';
        if (yes || k === 'n') { output.write(`${yes ? 'yes' : 'no'}\n`); return yes; }
      }
    },
    close() { input.off('keypress', onKey); input.off('end', onEnd); input.setRawMode?.(false); input.pause(); },
  };
}
