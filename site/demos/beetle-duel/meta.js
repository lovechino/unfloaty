export default {
  kind: '2D', title: 'Beetle Duel', veil: '#2b1650', stick: 'x', click: 'hit',
  description: 'A one on one fight with a rhinoceros beetle under a big moon. Turn hitboxes, animation priority, cooldown, mercy invincibility and hitstop off and on while you play.',
  controls: [['A / D', 'Run'], ['J / Click', 'Hit'], ['K / Shift', 'Dash'], ['Space', 'Jump']],
  buttons: [{ key: 'hit', label: 'Hit', codes: ['KeyJ'] }, { key: 'dash', label: 'Dash', codes: ['KeyK', 'ShiftLeft'] }, { key: 'jump', label: 'Jump', codes: ['Space', 'ArrowUp', 'KeyW'] }],
  terms: [
    { id: 'hitbox', name: 'Hitbox', complaint: 'I hit it and nothing happened', what: 'The area that hurts follows the staff you see, for the 5 frames it cuts, and the beetle only hurts where it is drawn. Off, the staff is one 40 px box by the paws and the beetle is one big rectangle.' },
    { id: 'animation-priority', name: 'Animation priority', complaint: 'I mash the button and it never swings', what: 'A swing that has started finishes: 9 frames back, 5 cutting, 12 to recover. One press made meanwhile is kept and used next. Off, every press starts the swing again from frame 1.' },
    { id: 'cooldown', name: 'Cooldown', complaint: 'I can dash forever', what: 'After a dash the next one takes 54 frames (0.9 seconds) to come back. The ring at the paws fills and the scarf turns yellow again. Off, you can dash without end, so you are untouchable most of the time and the fight has no tension.' },
    { id: 'mercy-invincibility', name: 'Mercy invincibility', complaint: 'One touch takes all my hearts', what: 'After a hit the coyote blinks and cannot be hurt for 75 frames (1.25 seconds). Off, every frame of contact takes another heart.' },
    { id: 'hitstop', name: 'Hitstop', complaint: 'My hits feel weak', what: 'When the staff connects, everything holds still for 5 frames (83 ms), and 12 on the last blow. Presses made during the freeze still count.' },
  ],
};
