// THREE WHEELS LEFT — the counted world.
// A dawn fair on a cracked salt pan, run by wheelwrights who build
// wooden karts with four big spoked wheels. The fair's one rule is
// painted on the start arch: every hit knocks a wheel off. A kart on
// three wheels leans and pulls toward the missing corner; on two it
// drags sparks; on one it crawls until a spare wheel finds it.
// Everything the title counts is defined here and counted by tests:
// 24 circuits, 16 karts, 144 named corners, 12 items, 8 cups,
// 60 feats. No number in the title is decoration.

export function seededRandom(seedText) {
  let h = 2166136261;
  const text = String(seedText);
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return function nextRandom() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const FAIR = {
  name: 'The Wheelwright Fair',
  place: 'Kala Salt Pan, first light',
  rule: 'EVERY HIT KNOCKS A WHEEL OFF',
  motto: 'Finish on what is left of you.',
};

// Twelve fairgrounds, each raced both ways: 24 circuits. `shape` is
// the recipe track.js turns into segments: a list of [length, curve,
// hill] runs. Curves are signed; hills rise and fall back to zero so
// the loop closes. `sky`, `pan` and `accent` paint the dawn.
const GROUNDS = [
  { id: 'kala', name: 'Kala Pan', epithet: 'where the fair began',
    sky: ['#2e4a7a', '#e8906a', '#ffd9a0'], pan: '#f2e3c8', accent: '#c8432b',
    laps: 3, shape: [[26,0,0],[18,2,4],[14,-3,6],[20,0,-6],[16,4,-4],[22,-2,0]] },
  { id: 'anvil', name: 'Anvil Yard', epithet: 'sparks before sunrise',
    sky: ['#3a3f6e', '#d97b5a', '#ffc98f'], pan: '#ecd9bd', accent: '#8a4b2a',
    laps: 3, shape: [[20,0,2],[12,5,4],[18,-2,-2],[12,-5,-4],[24,1,0],[16,3,2]] },
  { id: 'spoke', name: 'Spoke Meadow', epithet: 'wheels planted like flowers',
    sky: ['#2f5d6e', '#e8a06a', '#ffe3ae'], pan: '#eef0d2', accent: '#3e7a4e',
    laps: 3, shape: [[30,1,0],[16,-4,5],[16,4,-5],[26,0,3],[14,-3,-3],[18,2,0]] },
  { id: 'kiln', name: 'Kiln Hollow', epithet: 'the clay still warm',
    sky: ['#4a3560', '#e07a52', '#ffcf96'], pan: '#f0d7b8', accent: '#b3542e',
    laps: 3, shape: [[18,0,-3],[14,4,7],[20,-4,2],[14,3,-6],[22,0,0],[16,-2,3]] },
  { id: 'tidepool', name: 'Mirror Pan', epithet: 'the sky races under you',
    sky: ['#274b73', '#e9a26b', '#fff0c4'], pan: '#e8e4ce', accent: '#2a7a8a',
    laps: 3, shape: [[34,0,0],[18,3,3],[18,-3,-3],[28,1,2],[16,-4,-2],[20,2,0]] },
  { id: 'barrel', name: 'Cooperage Row', epithet: 'barrels for grandstands',
    sky: ['#463a63', '#dd855c', '#ffd39b'], pan: '#efdcbc', accent: '#7a4a8a',
    laps: 3, shape: [[22,2,3],[14,-5,3],[22,0,-4],[14,5,-2],[20,-1,0],[18,3,2]] },
  { id: 'saffron', name: 'Saffron Flats', epithet: 'gold dust on every spoke',
    sky: ['#5a3d5e', '#ee9a5c', '#ffe0a8'], pan: '#f4e2ba', accent: '#d98a1f',
    laps: 3, shape: [[26,0,5],[16,3,-2],[20,-3,-3],[18,4,4],[24,-2,-4],[16,0,0]] },
  { id: 'quarry', name: 'Chalk Quarry', epithet: 'white walls, red dust',
    sky: ['#33456e', '#e2926a', '#ffdcae'], pan: '#f0e8d8', accent: '#a03a3a',
    laps: 3, shape: [[16,0,8],[14,4,2],[18,-4,-6],[16,2,-4],[22,-3,2],[18,1,-2]] },
  { id: 'orchard', name: 'Dead Orchard', epithet: 'bare trees, full baskets',
    sky: ['#3c4a5e', '#e09a68', '#ffdfb0'], pan: '#eadfc4', accent: '#6e7a2e',
    laps: 3, shape: [[24,-2,0],[16,4,4],[20,0,-4],[16,-4,2],[24,2,-2],[16,0,0]] },
  { id: 'bellfoundry', name: 'Bell Foundry', epithet: 'every corner rings',
    sky: ['#2e3d66', '#e58a5e', '#ffd096'], pan: '#eee0c2', accent: '#b8862b',
    laps: 3, shape: [[20,3,2],[18,-3,5],[16,5,-3],[20,-5,-4],[22,0,0],[16,2,2]] },
  { id: 'ropewalk', name: 'Ropewalk', epithet: 'one long straight, then trouble',
    sky: ['#35506e', '#eba26e', '#ffe7b8'], pan: '#f2e6ca', accent: '#2e6e7a',
    laps: 3, shape: [[40,0,0],[12,6,4],[20,-2,-4],[12,-6,2],[24,1,-2],[16,2,0]] },
  { id: 'lastlight', name: 'Lastlight Ring', epithet: 'the final race of the fair',
    sky: ['#2a2f5e', '#d96a52', '#ffc284'], pan: '#e9d9bc', accent: '#8a2e4a',
    laps: 4, shape: [[24,0,4],[16,4,4],[16,-4,-2],[20,3,-6],[18,-3,0],[22,1,2]] },
];

// Six corner names per ground, painted on boards at the roadside.
// 12 grounds x 6 corners x 2 directions = 144 named corners; the
// reverse direction races them in the opposite order.
const CORNER_NAMES = {
  kala: ['First Crack', 'Arch Elbow', 'Salt Kiss', 'Long Shadow', 'Fair Gate', 'Dawn Bend'],
  anvil: ['Hammerfall', 'Quench Corner', 'Soot Slide', 'Bellows Bend', 'Hot Iron', 'Ash Tray'],
  spoke: ['Hub Hollow', 'Petal Turn', 'Rim Runner', 'Axle Alley', 'Wheel Garden', 'Spoke Shine'],
  kiln: ['Glaze Dip', 'Fire Mouth', 'Clay Foot', 'Smoke Ring', 'Warm Wall', 'Potter\'s Thumb'],
  tidepool: ['Sky Underfoot', 'Mirror Elbow', 'Still Water', 'Cloud Crossing', 'Pale Horizon', 'Second Sun'],
  barrel: ['Hoop Bend', 'Stave Alley', 'Cork Corner', 'Cellar Door', 'Round House', 'Tap Room'],
  saffron: ['Gold Thread', 'Petal Drift', 'Amber Elbow', 'Spice Market', 'Sun Basket', 'Pollen Turn'],
  quarry: ['Chalk Face', 'Dust Bowl', 'White Stair', 'Echo Cut', 'Stone Tooth', 'Red Seam'],
  orchard: ['Bare Branch', 'Basket Bend', 'Cider Press', 'Fallen Fruit', 'Root Crossing', 'Last Apple'],
  bellfoundry: ['First Toll', 'Bronze Bend', 'Mould Room', 'Rope Pull', 'Deep Note', 'Clapper Corner'],
  ropewalk: ['Long Walk', 'Twist End', 'Hemp Bend', 'Splice Corner', 'Tar Pot', 'Final Knot'],
  lastlight: ['Ember Gate', 'Long Dusk', 'Final Arch', 'Ashes Bend', 'Night Market', 'Home Straight'],
};

export function buildCircuits() {
  const circuits = [];
  for (const ground of GROUNDS) {
    for (const way of ['forward', 'reverse']) {
      const corners = CORNER_NAMES[ground.id].map((name, i) => ({
        name,
        ground: ground.id,
        way,
        order: way === 'forward' ? i + 1 : CORNER_NAMES[ground.id].length - i,
      }));
      circuits.push({
        id: ground.id + (way === 'reverse' ? '-rev' : ''),
        ground: ground.id,
        name: ground.name + (way === 'reverse' ? ' Backwards' : ''),
        epithet: ground.epithet,
        way,
        laps: ground.laps,
        sky: ground.sky,
        pan: ground.pan,
        accent: ground.accent,
        shape: way === 'forward'
          ? ground.shape
          : ground.shape.slice().reverse().map(([len, curve, hill]) => [len, -curve, -hill]),
        corners: corners.slice().sort((a, b) => a.order - b.order),
      });
    }
  }
  return circuits;
}

export const CIRCUITS = buildCircuits();

export const CUPS = [
  { id: 'dawn', name: 'Dawn Cup', grounds: ['kala', 'spoke', 'tidepool'] },
  { id: 'forge', name: 'Forge Cup', grounds: ['anvil', 'kiln', 'bellfoundry'] },
  { id: 'harvest', name: 'Harvest Cup', grounds: ['saffron', 'orchard', 'barrel'] },
  { id: 'stone', name: 'Stone Cup', grounds: ['quarry', 'ropewalk', 'lastlight'] },
  { id: 'backwards', name: 'Backwards Cup', grounds: ['kala-rev', 'anvil-rev', 'spoke-rev'] },
  { id: 'ember', name: 'Ember Cup', grounds: ['kiln-rev', 'saffron-rev', 'lastlight-rev'] },
  { id: 'mirror', name: 'Mirror Cup', grounds: ['tidepool-rev', 'quarry-rev', 'orchard-rev'] },
  { id: 'wheelwright', name: 'Wheelwright Cup', grounds: ['barrel-rev', 'bellfoundry-rev', 'ropewalk-rev'] },
];

// Sixteen wheelwright karts. Stats are 1..10 and real: physics.js
// reads topSpeed, grip and heft (how hard a hit must be to shed a
// wheel, and how much a bump shoves you). `temper` drives the AI:
// bold drivers fire items early, patient ones hold a spare wheel.
export const KARTS = [
  { id: 'kala', driver: 'Mira Kala', kart: 'First Light', body: '#c8432b', trim: '#ffd9a0', scarf: '#2e4a7a', top: 7, grip: 8, heft: 6, temper: 'patient' },
  { id: 'bram', driver: 'Bram Anvil', kart: 'Quench', body: '#8a4b2a', trim: '#f2e3c8', scarf: '#3a3f6e', top: 8, grip: 6, heft: 9, temper: 'bold' },
  { id: 'sela', driver: 'Sela Spoke', kart: 'Petal Rim', body: '#3e7a4e', trim: '#ffe3ae', scarf: '#c8432b', top: 7, grip: 9, heft: 5, temper: 'patient' },
  { id: 'otto', driver: 'Otto Kiln', kart: 'Warm Clay', body: '#b3542e', trim: '#ffd39b', scarf: '#463a63', top: 8, grip: 7, heft: 7, temper: 'bold' },
  { id: 'nila', driver: 'Nila Mirror', kart: 'Second Sun', body: '#2a7a8a', trim: '#fff0c4', scarf: '#8a2e4a', top: 9, grip: 7, heft: 5, temper: 'bold' },
  { id: 'cora', driver: 'Cora Cooper', kart: 'Hoop Skirt', body: '#7a4a8a', trim: '#f2e3c8', scarf: '#d98a1f', top: 7, grip: 8, heft: 7, temper: 'patient' },
  { id: 'saff', driver: 'Saffron Ade', kart: 'Gold Thread', body: '#d98a1f', trim: '#5a3d5e', scarf: '#2e4a7a', top: 9, grip: 6, heft: 6, temper: 'bold' },
  { id: 'chalk', driver: 'Petra Chalk', kart: 'White Stair', body: '#e8e0cc', trim: '#a03a3a', scarf: '#33456e', top: 6, grip: 9, heft: 8, temper: 'patient' },
  { id: 'apple', driver: 'Juno Orchard', kart: 'Last Apple', body: '#6e7a2e', trim: '#ffdfb0', scarf: '#b3542e', top: 7, grip: 8, heft: 6, temper: 'patient' },
  { id: 'bell', driver: 'Tomas Bell', kart: 'Deep Note', body: '#b8862b', trim: '#2e3d66', scarf: '#c8432b', top: 8, grip: 7, heft: 8, temper: 'bold' },
  { id: 'rope', driver: 'Rhea Ropewalk', kart: 'Final Knot', body: '#2e6e7a', trim: '#ffe7b8', scarf: '#8a4b2a', top: 8, grip: 8, heft: 5, temper: 'bold' },
  { id: 'ember', driver: 'Ember Lastlight', kart: 'Long Dusk', body: '#8a2e4a', trim: '#ffc284', scarf: '#2a2f5e', top: 10, grip: 5, heft: 5, temper: 'bold' },
  { id: 'hub', driver: 'Hubert Hub', kart: 'Axle Alley', body: '#4a6e8a', trim: '#ffd9a0', scarf: '#3e7a4e', top: 6, grip: 8, heft: 10, temper: 'patient' },
  { id: 'glaze', driver: 'Glaze Pot', kart: 'Fire Mouth', body: '#a03a3a', trim: '#ffd39b', scarf: '#2f5d6e', top: 9, grip: 6, heft: 6, temper: 'bold' },
  { id: 'pale', driver: 'Pale Horizon', kart: 'Still Water', body: '#7a9ab8', trim: '#fff0c4', scarf: '#7a4a8a', top: 8, grip: 9, heft: 4, temper: 'patient' },
  { id: 'tar', driver: 'Tar Pot', kart: 'Splice', body: '#3a3a44', trim: '#e8906a', scarf: '#d98a1f', top: 7, grip: 7, heft: 9, temper: 'patient' },
];

// Twelve fairground items. Every offensive item knocks a wheel off
// the kart it hits — that is the game. The spare wheel is the only
// way back, which is why patient drivers hold one. `weight` is the
// draw weight in an item crate; trailing racers draw stronger items.
export const ITEMS = [
  { id: 'spare', name: 'Spare Wheel', kind: 'repair', weight: 10, blurb: 'Bolt a wheel back on, mid-race.' },
  { id: 'spring', name: 'Spring Boost', kind: 'boost', weight: 10, blurb: 'A wound spring lets go behind you.' },
  { id: 'pepper', name: 'Pepper Pot', kind: 'shot', weight: 10, blurb: 'Fired ahead; a hit knocks a wheel off.' },
  { id: 'oil', name: 'Oil Slick', kind: 'drop', weight: 8, blurb: 'Dropped behind; whoever slides loses a wheel.' },
  { id: 'bubble', name: 'Soap Bubble', kind: 'shield', weight: 8, blurb: 'One hit pops the bubble, not your wheel.' },
  { id: 'bell', name: 'Brass Bell', kind: 'ring', weight: 6, blurb: 'Rung loud: karts beside you shed a wheel.' },
  { id: 'kite', name: 'Kite Sail', kind: 'boost', weight: 6, blurb: 'Catch the dawn wind; long boost, light steering.' },
  { id: 'magnet', name: 'Magnet Shoe', kind: 'pull', weight: 6, blurb: 'Drags the kart ahead back toward you.' },
  { id: 'anchor', name: 'Fair Anchor', kind: 'leader', weight: 4, blurb: 'The leader drags iron and loses a wheel.' },
  { id: 'mirror', name: 'Mirror Charm', kind: 'shield', weight: 5, blurb: 'The next hit is reflected at its sender.' },
  { id: 'band', name: 'Rubber Band', kind: 'boost', weight: 7, blurb: 'Snap toward the pack; stronger the further back.' },
  { id: 'confetti', name: 'Confetti Cannon', kind: 'shot', weight: 7, blurb: 'Three paper bursts; each hit sheds a wheel.' },
];

export function itemById(id) {
  return ITEMS.find((item) => item.id === id) || null;
}

export function drawItem(random, place, fieldSize) {
  // Trailing racers draw from the strong end of the crate.
  const behind = fieldSize > 1 ? (place - 1) / (fieldSize - 1) : 0;
  let total = 0;
  const weights = ITEMS.map((item) => {
    let w = item.weight;
    if (item.kind === 'leader' || item.id === 'band') w *= 0.3 + behind * 2.4;
    if (item.id === 'spare') w *= 0.7 + behind * 0.9;
    if (place === 1 && (item.kind === 'shot' || item.kind === 'ring')) w *= 0.4;
    total += w;
    return w;
  });
  let roll = random() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ITEMS[i].id;
  }
  return ITEMS[ITEMS.length - 1].id;
}

// Sixty feats: twelve for items, twelve for wheels, twelve for
// places, twelve for cups, twelve for style. Names are generated
// from the tables so the count can never drift from the code.
function buildFeats() {
  const feats = [];
  for (const item of ITEMS) {
    feats.push({ id: 'item-' + item.id, name: item.name + ' Hand', rule: 'Use a ' + item.name + ' in a race' });
  }
  const wheelFeats = [
    'Finish on three wheels', 'Finish on two wheels', 'Finish on one wheel',
    'Win on three wheels', 'Win on two wheels', 'Bolt a spare on at speed',
    'Shed a rival wheel', 'Shed three wheels in one race', 'Never shed a wheel',
    'Crawl home', 'Spark shower', 'Lean into it',
  ];
  wheelFeats.forEach((name, i) => feats.push({ id: 'wheel-' + i, name, rule: name }));
  const placeFeats = [
    'First dawn win', 'Podium at the fair', 'Comeback from last', 'Photo finish',
    'Lead every lap', 'Win by a wheel', 'Beat the fair champion', 'Grid to glory',
    'Last-lap pass', 'Clean sweep', 'Points leader', 'Fair favourite',
  ];
  placeFeats.forEach((name, i) => feats.push({ id: 'place-' + i, name, rule: name }));
  for (const cup of CUPS) {
    feats.push({ id: 'cup-' + cup.id, name: cup.name + ' Champion', rule: 'Win the ' + cup.name });
  }
  feats.push({ id: 'cup-all', name: 'Every Cup', rule: 'Win all eight cups' });
  feats.push({ id: 'cup-back', name: 'Backwards Royalty', rule: 'Win a backwards cup' });
  feats.push({ id: 'cup-clean', name: 'Unmarked', rule: 'Win a cup shedding no wheel' });
  feats.push({ id: 'cup-sparks', name: 'Spark Champion', rule: 'Win a cup on two wheels' });
  const styleFeats = [
    'Drift the Arch Elbow', 'Air over the quarry', 'Thread the crates',
    'No brakes at Dawn Bend', 'Reverse finish', 'Horn at the leader',
    'Collect every crate', 'Dawn patrol', 'Salt in the spokes',
    'Fairground regular', 'Wheelwright apprentice', 'Master wheelwright',
  ];
  styleFeats.forEach((name, i) => feats.push({ id: 'style-' + i, name, rule: name }));
  return feats;
}

export const FEATS = buildFeats();

export function worldCounts() {
  const corners = CIRCUITS.reduce((sum, c) => sum + c.corners.length, 0);
  return {
    circuits: CIRCUITS.length,
    grounds: GROUNDS.length,
    karts: KARTS.length,
    corners,
    items: ITEMS.length,
    cups: CUPS.length,
    feats: FEATS.length,
  };
}

export const TITLE_COUNTS = '24 circuits · 16 karts · 144 corners · 12 items';
