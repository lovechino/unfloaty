export default {
  kind: '3D', title: 'Star Run', veil: '#4a2a72', stick: 'xy',
  description: 'Fly a coyote in a homemade rocket through an asteroid belt to a ringed planet, then switch the hitbox, cooldown, hit flash and three more techniques off to feel what each one does.',
  controls: [['Arrows / WASD', 'Fly'], ['Space / J', 'Hold to fire'], ['K / Shift', 'Roll']],
  click: 'fire',
  buttons: [{ key: 'roll', label: 'Roll', codes: ['KeyK', 'ShiftLeft', 'ShiftRight'] }, { key: 'fire', label: 'Fire', codes: ['Space', 'KeyJ'] }],
  terms: [
    { id: 'hitbox', name: 'Hitbox', complaint: 'I clearly dodged that rock and it still hit me.', what: 'A rock can only hurt you with the inner 80% of its shape, and only if it reaches a circle 0.9 wide around the coyote. The rocket is drawn 2.3 wide, so a scraped fin is free. Off, the whole drawn rock is tested against a box as big as the drawn rocket.' },
    { id: 'cooldown', name: 'Cooldown', complaint: 'I hold fire, everything comes out at once, and then the gun is empty.', what: 'The gun waits 8 frames (133 ms) between bolts, so holding fire gives a steady stream. The rocket can have 10 bolts in the air. Off, all 10 leave in 10 frames and you wait for them to come back.' },
    { id: 'mercy-invincibility', name: 'Mercy invincibility', complaint: 'I touched one rock and lost nearly all my hearts.', what: 'After a hit the rocket blinks and cannot be hurt for 90 frames (1.5 seconds). Without it, a rock takes a heart on every frame it touches you.' },
    { id: 'hit-flash', name: 'Hit flash', complaint: 'I can’t tell if my shots are doing anything.', what: 'Whatever was hit turns solid white for 5 frames (83 ms). One target never flashes more than three times a second.' },
    { id: 'hit-particles', name: 'Hit particles', complaint: 'The rock just disappears when I shoot it.', what: 'A hit knocks 5 chips off the point of contact. A rock that breaks throws 12 to 15. They are gone in under half a second.' },
    { id: 'screen-shake', name: 'Screen shake', complaint: 'I crashed into a rock and it felt like nothing.', what: 'The picture jumps 8 pixels when you are hit and 5 when a big rock breaks, then settles within 16 frames. Small rocks never shake it. It stays still if your system asks for less motion.' },
  ],
};
