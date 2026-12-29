export default {
  kind: '3D', title: 'Moonhop',
  description: 'Hop a coyote across a real crater on the Moon with the Earth low over the wall. Switch coyote time, ledge grab and four more techniques off and feel bare Moon physics.',
  veil: '#050506', stick: 'xy',
  controls: [['Arrows / WASD', 'Run'], ['Space', 'Jump, hold for higher']],
  click: 'jump', buttons: [{ key: 'jump', label: 'Jump', codes: ['Space', 'KeyJ'] }],
  credit: 'The ground is Pythagoras crater on the Moon, shrunk to walking size, with small rocks and craters added by hand. Moon maps: NASA\'s Scientific Visualization Studio. Earth pictures: Solar System Scope (CC BY 4.0), resized.',
  terms: [
    { id: 'coyote-time', name: 'Coyote time', complaint: 'I pressed jump at the rim and just dropped into the pit.', what: 'For 6 frames (100 ms) after the coyote runs off a rim, a jump still counts as a jump from the ground.' },
    { id: 'jump-buffer', name: 'Jump buffer', complaint: 'I press jump as I land and it ignores me.', what: 'A jump pressed up to 7 frames (117 ms) before landing is remembered and happens on the first frame of contact.' },
    { id: 'variable-jump-height', name: 'Variable jump', complaint: 'Every jump is a huge slow float, I can’t do a small hop.', what: 'Letting go of jump on the way up keeps 42% of the upward speed, and falling is 1.8 times faster than rising. A tap goes 0.5 m high, a full hold still goes 2.1 m.' },
    { id: 'ledge-grab', name: 'Ledge grab', complaint: 'I miss the ledge by a hand and slide back down.', what: 'If a falling coyote is 1 to 1.75 m below an edge and pushing toward it, it catches the edge and climbs up. The terraces are about 3 m high and the best jump is 2.1 m.' },
    { id: 'landing-dust', name: 'Landing dust', complaint: 'The boots don’t seem to touch the ground.', what: 'A landing throws 4 to 10 clumps of grains, more for a harder one. With no air they fly in clean arcs and never puff or hang. They last up to 800 ms instead of the usual 200 to 400, because gravity here takes that long to bring them down.' },
    { id: 'squash-and-stretch', name: 'Squash and stretch', complaint: 'The astronaut lands like a statue.', what: 'The suit gets 8% taller at takeoff and up to 10% shorter on a hard landing, then springs back. It is small because a pressure suit is stiff, and the collision size never changes.' },
  ],
};
