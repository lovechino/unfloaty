// Numbers and small helpers that every part shares. One step is 1/60 s, one unit is a metre. x is right, s is forward, toward the Earth.
import { BOWL } from './moon.js';
/** The Moon pulls 1.62 m/s2. It is used as it is in every part and in both modes; only a coyote on foot falls faster than it rises, and only with that switch on. */
export const G = 1.62 / 3600, COYOTE = 6, BUFFER = 7;
/** Easing covers a share of what is left each frame. Off, the same thing moves at one speed and stops dead. */
export const EASE = { engine: 0.16, tilt: 0.1, steer: 0.12 };
/** How near and how centred a find has to be: forgiving, and exact. */
export const PHOTO = { far: 5.5, wide: 60, exactFar: 2.6, exactWide: 16 };
/** How far off centre a clean dock may be, in metres, and how fast. */
export const DOCK = { wide: 0.85, exact: 0.4, fast: 1.1 };
export const TOUCH = { soft: 1.6, hard: 2.8, slide: 1.8, tip: 0.24 };
export const frames = n => `${n} frame${n === 1 ? '' : 's'}`, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
export const clock = f => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, '0')}`;
export const FINDS = [
  { id: 'ice', x: BOWL.x, s: BOWL.s, name: 'Water ice', text: 'Near the poles, some craters never see the Sun. Ice can last there for billions of years.', tint: '#8fe9ff' },
  { id: 'rock', x: -17.5, s: 161, name: 'Anorthosite', text: 'Pale rock from the Moon’s first crust, more than four billion years old.', tint: '#fff2d8' },
  { id: 'glass', x: 10, s: 325, name: 'Orange glass', text: 'Tiny beads thrown out by fountains of lava, over three billion years ago.', tint: '#ff9a4a' },
];
