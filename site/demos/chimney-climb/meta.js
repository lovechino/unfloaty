export default {
  kind: '2D', title: 'Chimney Climb', veil: '#2b1430', stick: 'x',
  description: 'Climb a red canyon from its dark floor to the sunny rim. Switch wall jump, ledge grab, jump buffer, short hops and landing dust off or on while you play.',
  controls: [['A / D', 'Move'], ['Space', 'Jump, kick off walls']], click: 'jump',
  buttons: [{ key: 'jump', label: 'Jump', codes: ['Space', 'ArrowUp', 'KeyW'] }],
  terms: [
    { id: 'wall-jump', name: 'Wall jump', complaint: 'I want to kick off the wall and go up.', what: 'Pressing jump against a wall pushes the coyote up and away from it, and steering back is blocked for 9 frames. Off, the wall does nothing and you take the ledges or the lift.' },
    { id: 'ledge-grab', name: 'Ledge grab', complaint: 'I barely missed the ledge and fell.', what: 'A jump that ends up to 30 pixels short catches the edge, then climbs up. Off, the same jump drops back down.' },
    { id: 'jump-buffer', name: 'Jump buffer', complaint: 'It ate my jump when I landed.', what: 'A press up to 7 frames early (117 ms) is kept and used on landing or on touching a wall. Off, it is thrown away.' },
    { id: 'variable-jump-height', name: 'Variable jump height', complaint: 'Every jump is the same height.', what: 'Letting go early cuts the upward speed to 42 percent, so a 5 frame tap rises 54 pixels and a held jump 99. Off, every tap is a full jump, straight into the thorns.' },
    { id: 'landing-dust', name: 'Landing dust', complaint: 'My feet don’t seem to touch the ground.', what: 'Landings, takeoffs and sharp turns kick up 4 to 10 puffs that fade within 400 ms. A longer fall makes more of them.' },
  ],
};
