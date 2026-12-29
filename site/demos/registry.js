// Every demo, in the order the gallery shows them. Each folder's meta.js is plain data, so the build can read it in Node.
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
const here = fileURLToPath(new URL('.', import.meta.url));
const ORDER = ['moonhop', 'mesa-run', 'star-run', 'canyon-brawl', 'chimney-climb', 'beetle-duel', 'night-camp', 'orbit-tours'];
const slugs = readdirSync(here).filter(d => existsSync(join(here, d, 'meta.js'))).sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
export const DEMOS = await Promise.all(slugs.map(async slug => ({ slug, ...(await import(pathToFileURL(join(here, slug, 'meta.js')))).default })));
