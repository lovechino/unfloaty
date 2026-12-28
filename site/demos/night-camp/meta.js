export default {
  kind: '3D', ownPage: true, veil: '#5b3a6e',
  title: 'Night Camp',
  description: 'The website of a made-up desert campsite, with a live 3D camp behind it. Flip one switch and the page starts to fight your wheel, trickle, jump, blink and run on.',
  controls: [], buttons: [],
  terms: [
    { id: 'scroll-hijacking', name: 'Scroll hijacking', fix: 'No scroll hijacking', complaint: 'the page fights my scroll wheel', what: 'Off, one turn of the wheel starts a 1.2 second glide of a whole screen, and further turns are ignored until it lands. On, the browser scrolls and the camera only watches where the page is.' },
    { id: 'stagger', name: 'Stagger', complaint: 'the items trickle in one at a time', what: 'Off, each of the 12 pitches waits 250 ms longer than the one before, so the last one arrives after 3.1 seconds. On, the wait is 30 ms per pitch and never more than 150 ms, so all 12 are there in half a second.' },
    { id: 'layout-animation', name: 'Layout animation', complaint: 'the cards jump around when I filter', what: 'Off, sorting puts every pitch in its new place at once. On, the order changes just as fast, but each card glides from its old place to the new one in 300 ms, so you can follow it.' },
    { id: 'view-transition', name: 'View transition', complaint: 'the old content disappears before the new one is there', what: 'Off, opening a pitch clears the screen and leaves it empty for 380 ms. On, the list stays until the picture you pressed has grown into the pitch page, which takes 300 ms.' },
    { id: 'pause-control', name: 'Pause control', complaint: 'the ticker never stands still', what: 'Off, the notes run past at 100 pixels a second with no way to stop them. On, there is a Pause button that holds them until you press Play, and they also wait while you point at them or tab to them.' },
  ],
};
