// Two repeating squares worked out pixel by pixel: dust and broken rock. Plain arrays, so a worker can make them.
import { clamp, rand } from './moon.js';

/** A repeating square of dust seen under this sun: red and green lean, blue brightness, alpha how much is not in its own tiny shadows. */
export function dustArray(size = 512) {
  const R = rand(11), n = size, H = new Float32Array(n * n), M = n - 1, wrap = (x, y) => ((y & M) * n + (x & M));
  for (const [f, a] of [[8, 1.5], [16, 1.2], [32, 0.95], [64, 0.8], [128, 0.65]]) { const l = Float32Array.from({ length: f * f }, () => R() - 0.5), k = n / f; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / k, Y = y / k, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => l[(b % f) * f + a % f]; H[y * n + x] += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); } }
  for (let i = 0; i < 170; i++) { const r = 2.6 * Math.pow(1 - R() * 0.99, -0.55), k = 0.2 + R() * 0.55, cx = R() * n, cy = R() * n, m = Math.ceil(r * 2.4); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / r; if (d < 2.4) H[wrap(cx + x | 0, cy + y | 0)] += k * r * (d < 1 ? 0.5 * Math.pow(d, 2.2) - 0.4 : 0.1 * (1 / (d * d * d) - 0.07)); } }
  const Br = new Float32Array(n * n); for (let i = 0; i < 1100; i++) { const r = 0.8 * Math.pow(1 - R() * 0.99, -0.45), cx = R() * n, cy = R() * n, m = Math.ceil(r), b = R() * 0.35 - 0.08; for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / r; if (d < 1) { const o = wrap(cx + x | 0, cy + y | 0); H[o] += r * 1.1 * Math.sqrt(1 - d * d); Br[o] = b; } } }
  for (let i = 0; i < n * n; i++) { H[i] += (R() - 0.5) * 0.6; Br[i] += (R() - 0.5) * 0.12; }
  const S = new Float32Array(n * n).fill(-1e9), drop = 0.2035; for (let k = 0, x = n - 1; k < n * 1.4; k++, x = (x - 1) & M) for (let y = 0; y < n; y++) S[y * n + x] = Math.max(S[y * n + ((x + 1) & M)], H[y * n + ((x + 1) & M)]) - drop;
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, gx = (H[wrap(x + 1, y)] - H[wrap(x - 1, y)]) * 0.5, gy = (H[wrap(x, y + 1)] - H[wrap(x, y - 1)]) * 0.5, l = 1 / Math.sqrt(1 + gx * gx + gy * gy); d[o * 4] = 127.5 - gx * l * 127; d[o * 4 + 1] = 127.5 - gy * l * 127; d[o * 4 + 2] = clamp(0.5 + Br[o] + H[o] * 0.012, 0, 1) * 255; d[o * 4 + 3] = clamp(1 - (S[o] - H[o]) * 1.4, 0, 1) * 255; }
  return d;
}
/** Broken rock from the side: layers, joints and chips. Same channels as the dust, alpha is how open a spot is. */
export function rockArray(n = 256) {
  const R = rand(21), H = new Float32Array(n * n), M = n - 1, lat = Float32Array.from({ length: 4096 }, () => R() * 2 - 1), q = (x, y, f) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const l = (a, b) => lat[(((b % f) + f) % f * 61 + ((a % f) + f) % f + f * 7) & 4095]; return (l(i, j) * (1 - u) + l(i + 1, j) * u) * (1 - v) + (l(i, j + 1) * (1 - u) + l(i + 1, j + 1) * u) * v; };
  // ridges folded over each other, tilted beds, then pits and grit
  const ridge = (x, y, f) => 1 - 2 * Math.abs(q(x * f, y * f, f)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = x / n, b = y / n; const wa = q(a * 4 + 7, b * 4, 4) * 0.09, wb = q(a * 4, b * 4 + 5, 4) * 0.07; a += wa; b += wb; const big = ridge(a, b, 4), mid = ridge(a + 0.3, b + 0.1, 9), bed = (b * 11 + a * 2 + q(a * 5, b * 5, 5) * 1.3) % 1, step = Math.abs(bed) < 0.75 ? Math.abs(bed) / 0.75 : (1 - Math.abs(bed)) / 0.25;
    H[y * n + x] = big * 7 + mid * 3.4 * (0.6 + 0.4 * big) + step * 2.4 * (0.5 + 0.5 * q(a * 3, b * 3, 3)) + ridge(a, b, 21) * 1.7 + q(a * 43, b * 43, 43) * 1.3 + (R() - 0.5) * 1.2; }
  for (let k = 0; k < 60; k++) { const r = 1.6 * Math.pow(1 - R() * 0.97, -0.5), cx = R() * n, cy = R() * n, m = Math.ceil(r * 1.6); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / r; if (d < 1.6) H[((cy + y | 0) & M) * n + ((cx + x | 0) & M)] += r * (d < 1 ? 0.5 * d * d - 0.42 : 0.08 * (1.6 - d) / 0.6); } }
  const d = new Uint8Array(n * n * 4), at = (x, y) => H[(y & M) * n + (x & M)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, h = at(x, y), gx = (at(x + 1, y) - at(x - 1, y)) * 0.3, gy = (at(x, y + 1) - at(x, y - 1)) * 0.3, l = 1 / Math.sqrt(1 + gx * gx + gy * gy), low = (at(x + 3, y) + at(x - 3, y) + at(x, y + 3) + at(x, y - 3)) / 4 - h; d[o] = 127.5 - gx * l * 127; d[o + 1] = 127.5 - gy * l * 127; d[o + 2] = clamp(0.5 + h * 0.02, 0, 1) * 255; d[o + 3] = clamp(1 - low * 0.2, 0.15, 1) * 255; }
  return d;
}
