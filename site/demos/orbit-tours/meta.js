export default {
  kind: '3D', ownPage: true, veil: '#2b1b55',
  title: 'Orbit Tours',
  description: 'The website of a made-up travel company that flies you round five small planets. Flip one switch and the page starts to shove your buttons, go blank, wait, forget and trip over your typing.',
  controls: [], buttons: [],
  terms: [
    { id: 'layout-shift', name: 'Layout shift', fix: 'No layout shift', complaint: 'the button moved right as I clicked it', what: 'The launch time takes 1.6 seconds to arrive and the space weather takes 3. Off, each one is squeezed in when it comes and shoves the buttons below it down. On, its space is kept from the start, so nothing moves.' },
    { id: 'skeleton-screen', name: 'Skeleton screen', complaint: 'the page is blank while loading', what: 'The trips take 1.4 seconds to load. Off, you look at an empty space until they pop in. On, pale tickets of the same size are there at once, and the real ones land exactly on top of them.' },
    { id: 'optimistic-ui', name: 'Optimistic UI', complaint: 'the star takes a second to respond', what: 'The made-up server answers after 0.9 seconds and turns down the second of every three presses. Off, the star waits for that answer. On, it fills as you press it, and if the server says no it goes back and the ticket tells you.' },
    { id: 'undo', name: 'Undo', complaint: 'I removed it by accident and can’t get it back', what: 'Off, a trip you take out of the case is gone at once, with the seats you had set. On, its row stays for 6 seconds with an Undo button that puts it back in the same place, seats and all.' },
    { id: 'debounce', name: 'Debounce', complaint: 'search reloads on every keystroke', what: 'The server needs 0.3 seconds plus 0.09 for every trip it finds, so short words take longest. Off, every key starts a search and an old answer can land on top of a newer one. On, one search runs 300 ms after your last key, or at once when you press Enter.' },
  ],
};
