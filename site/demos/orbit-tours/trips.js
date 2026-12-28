// The five planets and twelve trips. Plain data.
export const PLANETS = [
  { id: 'tumble', name: 'Tumble', color: '#ffab6b', sky: '#7a2f55', text: 'Red sand, tall mesas and a sunset every four hours. The little train goes all the way round, and it stops if you wave.', facts: [['Walk round', '40 minutes'], ['One day', '4 hours'], ['Bring', 'A hat']] },
  { id: 'posy', name: 'Posy', color: '#ff9fa6', sky: '#1f4a63', text: 'The mushrooms are taller than houses. Sleep under one and you can hear it grow.', facts: [['Walk round', '25 minutes'], ['One day', '9 hours'], ['Bring', 'A pillow']] },
  { id: 'shiver', name: 'Shiver', color: '#a5e6ea', sky: '#2c3f8a', text: 'Ice all the way down. Skate to the pole, then warm up in the pool behind the big crystals.', facts: [['Walk round', '30 minutes'], ['One day', '31 hours'], ['Bring', 'Two jumpers']] },
  { id: 'grumble', name: 'Grumble', color: '#c3b0f0', sky: '#33265e', text: 'It has rained here for nine hundred years and the planet is not happy about it. The cabin hangs from a balloon, just above the thunder.', facts: [['Walk round', 'Not possible'], ['One day', 'Hard to say'], ['Bring', 'Earplugs']] },
  { id: 'lasso', name: 'Lasso', color: '#ffd139', sky: '#5b2c5e', text: 'The rings are round stones, close enough to hop between. We tie a rope to you first.', facts: [['Walk round', '35 minutes'], ['One day', '6 hours'], ['Bring', 'Good shoes']] },
];
export const TRIPS = [
  { id: 'sunset-express', name: 'Sunset Express', planet: 'tumble', days: 3, price: 240, text: 'Ride the little train after the sunset. You catch it six times a day.', turn: 0.2 },
  { id: 'ring-hop', name: 'Ring Hop', planet: 'lasso', days: 2, price: 230, text: 'Hop from stone to stone, all the way across the rings.', turn: 0.1 },
  { id: 'mushroom-sleepover', name: 'Mushroom Sleepover', planet: 'posy', days: 2, price: 160, text: 'A bed, a lamp and a very large mushroom above you.', turn: 0.3 },
  { id: 'crystal-bath', name: 'Crystal Bath', planet: 'shiver', days: 2, price: 190, text: 'The pool is warm. The walk to the pool is not.', turn: 0 },
  { id: 'cloud-cabin', name: 'Cloud Cabin', planet: 'grumble', days: 3, price: 260, text: 'Three nights under a balloon, with thunder for company.', turn: 0.35 },
  { id: 'mesa-breakfast', name: 'Mesa Breakfast', planet: 'tumble', days: 1, price: 90, text: 'Eggs and coffee on the flat top of the tallest rock.', turn: 2.1 },
  { id: 'snail-ferry', name: 'Snail Ferry', planet: 'posy', days: 4, price: 210, text: 'The whole way round Posy on the back of a snail. Take a book.', turn: 2.4 },
  { id: 'pole-skate', name: 'Pole to Pole Skate', planet: 'shiver', days: 3, price: 175, text: 'Skates, a map and a flask of soup.', turn: 2.2 },
  { id: 'thunder-supper', name: 'Thunder Supper', planet: 'grumble', days: 1, price: 110, text: 'Five courses. The lightning does the candles.', turn: -0.5 },
  { id: 'rope-school', name: 'Rope School', planet: 'lasso', days: 1, price: 95, text: 'Learn three knots and catch a passing rock.', turn: 1.9 },
  { id: 'cactus-count', name: 'Cactus Count', planet: 'tumble', days: 2, price: 120, text: 'We think there are nineteen. Help us check.', turn: 3.6 },
  { id: 'petal-slide', name: 'Petal Slide', planet: 'posy', days: 1, price: 85, text: 'Climb the stem, slide down the petal, climb it again.', turn: 4 },
];
export const planetOf = t => PLANETS.find(p => p.id === t.planet);
/** A trip matches when everything you typed is somewhere on its ticket. */
const text = new Map(TRIPS.map(t => [t, `${t.name} ${t.planet} ${t.text}`.toLowerCase()]));
export const find = q => { const parts = q.toLowerCase().split(/\s+/).filter(Boolean); return TRIPS.filter(t => parts.every(p => text.get(t).includes(p))); };
