// Small synthesised sounds, so there are no audio files to license or load. Silent until the first tap or key.
let ctx, out, muted = false;
export function wake() { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.32; const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }
export const sleep = () => ctx?.suspend().catch(() => {});
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.32; }
function tone({ f = 440, to = f, t = 0.12, type = 'triangle', v = 0.6, at = 0 }) { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t + 0.02); }
let noiseBuf;
function noise({ t = 0.12, v = 0.5, f = 1200, to = 300, q = 0.8, type = 'lowpass', at = 0 }) { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime + at; s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); s.connect(b).connect(g).connect(out); s.start(n, Math.random() * 0.5); s.stop(n + t + 0.02); }
const BANK = {
  jump: () => tone({ f: 300, to: 620, t: 0.13, v: 0.35 }), land: () => { noise({ t: 0.09, f: 700, to: 120, v: 0.4 }); tone({ f: 120, to: 60, t: 0.09, type: 'sine', v: 0.5 }); },
  step: () => noise({ t: 0.035, f: 900, to: 400, v: 0.1 }), swing: () => noise({ t: 0.13, f: 500, to: 2600, type: 'bandpass', q: 1.4, v: 0.35 }),
  hit: () => { noise({ t: 0.1, f: 3200, to: 300, v: 0.6 }); tone({ f: 200, to: 55, t: 0.16, type: 'square', v: 0.35 }); }, tap: () => noise({ t: 0.04, f: 1500, to: 700, v: 0.16 }),
  hurt: () => tone({ f: 340, to: 110, t: 0.22, type: 'sawtooth', v: 0.3 }), coin: () => { tone({ f: 880, to: 880, t: 0.07, type: 'square', v: 0.14 }); tone({ f: 1320, to: 1320, t: 0.16, type: 'square', v: 0.14, at: 0.07 }); },
  grab: () => { tone({ f: 420, to: 260, t: 0.07, v: 0.4 }); noise({ t: 0.05, f: 2000, to: 800, v: 0.2 }); }, fall: () => tone({ f: 520, to: 90, t: 0.45, type: 'sine', v: 0.35 }),
  scan: () => { tone({ f: 420, to: 1250, t: 0.5, type: 'sine', v: 0.3 }); tone({ f: 210, to: 620, t: 0.6, type: 'sine', v: 0.16 }); }, ping: () => { tone({ f: 1180, to: 1180, t: 0.16, type: 'sine', v: 0.26 }); tone({ f: 1570, to: 1570, t: 0.3, type: 'sine', v: 0.18, at: 0.09 }); },
  shutter: () => { noise({ t: 0.03, f: 4200, to: 1500, v: 0.4 }); noise({ t: 0.05, f: 2600, to: 700, v: 0.34, at: 0.075 }); }, latch: () => { noise({ t: 0.05, f: 900, to: 200, v: 0.6 }); tone({ f: 92, to: 48, t: 0.32, type: 'sine', v: 0.7 }); [0.07, 0.13, 0.19].forEach(at => noise({ t: 0.03, f: 1700, to: 500, v: 0.3, at })); },
  no: () => tone({ f: 150, to: 130, t: 0.09, type: 'square', v: 0.16 }), win: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, to: f, t: 0.2, type: 'square', v: 0.16, at: i * 0.1 })), ui: () => tone({ f: 620, to: 760, t: 0.05, v: 0.2 }),
};
/** play('hit') etc. Unknown names are ignored. */
export const play = name => { if (ctx && !muted && ctx.state === 'running') BANK[name]?.(); };

/** A low engine or wheel sound through the hull, 0 to 1. Call it again before it fades (about 0.2 s) to keep it going. */
export function rumble(k) { if (!ctx || muted || ctx.state !== 'running') return; noise({ t: 0.26, f: 90 + 90 * k, to: 60, q: 0.5, v: Math.min(0.75, 0.2 + k) }); }
