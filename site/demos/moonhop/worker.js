// The slow part of the start, about a second of plain arithmetic, away from the page so nothing freezes.
import { compute } from './moon.js';
import { dustArray, rockArray } from './tiles.js';
export const all = raw => ({ ground: compute(raw), dust: dustArray(), rock: rockArray() });
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const o = all(e.data); self.postMessage(o, [...Object.values(o.ground), o.dust, o.rock].map(v => v?.buffer).filter(Boolean)); };
