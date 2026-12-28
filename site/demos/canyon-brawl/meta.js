export default {
  kind: '3D', title: 'Canyon Brawl', veil: '#e9825f', stick: 'xy',
  description: 'Punch three waves of beetles off a sunset mesa, then switch hitstop, knockback, hit flash, screen shake and more off to feel what each one does.',
  controls: [['Arrows / WASD', 'Run'], ['J / Space', 'Punch'], ['K / Shift', 'Dash']],
  click: 'hit',
  buttons: [{ key: 'dash', label: 'Dash', codes: ['KeyK', 'ShiftLeft'] }, { key: 'hit', label: 'Punch', codes: ['KeyJ', 'Space'] }],
  terms: [
    { id: 'hitstop', name: 'Hitstop', complaint: 'My punches feel weak', what: 'Coyote and beetle both hold still for 4 frames (67 ms) when a punch lands, and 7 frames (117 ms) on the third punch. Buttons pressed during the pause still count.' },
    { id: 'knockback', name: 'Knockback', complaint: 'I hit them and they just stand there', what: 'A punch shoves the beetle away, and it cannot walk or bite until it stops. The third punch throws a small one up to 7 metres, on a mesa 17 metres across. The big one only flies on the third.' },
    { id: 'hit-flash', name: 'Hit flash', complaint: 'I can’t tell which one I hit', what: 'The beetle that was hit turns solid white for 5 frames (83 ms), once per punch.' },
    { id: 'screen-shake', name: 'Screen shake', complaint: 'The big punch looks as light as the small one', what: 'The picture moves by 2 pixels for a jab and 7 pixels for the third punch, then settles within 14 frames. It stays still if your system asks for less motion.' },
    { id: 'hit-particles', name: 'Hit particles', complaint: 'Nothing flies off when I hit something', what: 'A star and 7 chips fly from the point of contact, 15 on the third punch. They are gone in under half a second.' },
    { id: 'mercy-invincibility', name: 'Mercy invincibility', complaint: 'One touch and all my health is gone', what: 'After a bite, the coyote blinks and cannot be hurt again for 75 frames (1.25 seconds). Without it, a bite takes a heart on every frame of contact.' },
  ],
};
