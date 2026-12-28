export default {
  kind: '3D', title: 'Mesa Run',
  description: 'Run and jump a coyote across floating desert mesas in 3D, then switch coyote time, jump buffering and three more techniques off to feel what each one does.',
  veil: '#ffe0bb', stick: 'xy',
  controls: [['Arrows / WASD', 'Run'], ['Space', 'Jump, hold for higher']],
  click: 'jump', buttons: [{ key: 'jump', label: 'Jump', codes: ['Space'] }],
  terms: [
    { id: 'coyote-time', name: 'Coyote time', complaint: 'I pressed jump at the edge and just fell off.', what: 'For 7 frames (117 ms) after the coyote runs off an edge, a jump still counts as a jump from the ground.' },
    { id: 'jump-buffer', name: 'Jump buffer', complaint: 'I land, press jump, and half the time nothing happens.', what: 'A jump pressed up to 8 frames (133 ms) before landing is remembered and happens on the first frame of contact.' },
    { id: 'variable-jump-height', name: 'Variable jump height', complaint: 'Every jump is the same height, I can’t do a small hop.', what: 'Letting go of jump on the way up keeps only 35% of the upward speed. A quick tap goes 1.2 high, a full hold goes 3.' },
    { id: 'squash-and-stretch', name: 'Squash and stretch', complaint: 'The character looks stiff and landing has no weight.', what: 'The coyote gets 20% taller at takeoff and up to 30% shorter on a hard landing, then springs back in about 12 frames. The collision size never changes.' },
    { id: 'landing-dust', name: 'Landing dust', complaint: 'The feet don’t seem to touch the ground.', what: 'A landing kicks up 4 to 10 puffs, more for a harder fall. Takeoffs and sharp turns kick up a smaller cloud.' },
  ],
};
