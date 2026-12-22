// Segment track builder. A circuit shape is a list of
// [length, curve, hill] runs; this turns it into a closed loop of
// road segments with eased curves and hills, roadside fairground
// dressing, item crates, corner boards and a start arch. Pure and
// deterministic: the same circuit and seed build the same track in
// the browser and in the Node tests.

import { seededRandom } from './world.js';

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2200;
export const RUMBLE = 3;

function easeInOut(a, b, t) {
  return a + (b - a) * (0.5 - 0.5 * Math.cos(t * Math.PI));
}

function lastY(segments) {
  return segments.length ? segments[segments.length - 1].y2 : 0;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    y1: lastY(segments),
    y2: y,
    z: n * SEGMENT_LENGTH,
    sprites: [],
    crates: [],
    cornerBoard: null,
    arch: false,
    finish: false,
    fog: 0,
  });
}

function addRun(segments, length, curve, hill) {
  const startY = lastY(segments);
  const enter = Math.max(2, Math.floor(length * 0.3));
  const leave = Math.max(2, Math.floor(length * 0.3));
  const hold = Math.max(1, length - enter - leave);
  const total = enter + hold + leave;
  for (let i = 0; i < enter; i++) {
    addSegment(segments, easeInOut(0, curve, i / enter),
      startY + hill * ((i + 1) / total));
  }
  for (let i = 0; i < hold; i++) {
    addSegment(segments, curve,
      startY + hill * ((enter + i + 1) / total));
  }
  for (let i = 0; i < leave; i++) {
    addSegment(segments, easeInOut(curve, 0, i / leave),
      startY + hill * ((enter + hold + i + 1) / total));
  }
}

// Roadside dressing kinds render.js knows how to paint. The fair
// dresses its pan with wheel stacks, tents, banners, salt pillars,
// dead trees, barrels and lamp posts — never a copied world.
export const DRESSING = [
  'wheel-stack', 'tent', 'banner-pole', 'salt-pillar', 'dead-tree',
  'barrels', 'lamp', 'crate-stack', 'flag-string', 'anvil-sign',
];

export function buildTrack(circuit, seedText) {
  const random = seededRandom(seedText || circuit.id);
  const segments = [];
  // Shape runs are authored short; the fair races them long. Scaling
  // length up and curve down keeps the same bends over a lap that
  // takes real time to drive (about twenty seconds at full speed).
  const LENGTH_SCALE = 8;
  for (const [length, curve, hill] of circuit.shape) {
    addRun(segments, length * LENGTH_SCALE, curve / LENGTH_SCALE,
      hill * SEGMENT_LENGTH * 0.55);
  }
  // Close the loop: ease the final height back to the start height.
  const drift = lastY(segments);
  const closing = 60;
  for (let i = 0; i < closing; i++) {
    addSegment(segments, 0, drift * (1 - (i + 1) / closing));
  }
  const count = segments.length;
  const trackLength = count * SEGMENT_LENGTH;

  // Dressing: a fairground edge, denser near the start arch.
  for (let i = 0; i < count; i++) {
    const seg = segments[i];
    const nearStart = (i < 90 || i > count - 90) && i % 9 === 0;
    const roll = random();
    if (nearStart || roll < 0.055) {
      const side = random() < 0.5 ? -1 : 1;
      seg.sprites.push({
        kind: DRESSING[Math.floor(random() * DRESSING.length)],
        offset: side * (1.7 + random() * 2.6),
        scale: 0.8 + random() * 0.7,
        seed: Math.floor(random() * 100000),
      });
    }
    if (roll > 0.985) {
      seg.sprites.push({
        kind: 'salt-pillar',
        offset: (random() < 0.5 ? -1 : 1) * (3.4 + random() * 3),
        scale: 1.2 + random(),
        seed: Math.floor(random() * 100000),
      });
    }
  }

  // Item crates: rows of three across the road, spaced around the
  // loop so a trailing kart always has a chance coming.
  const crateRows = [];
  for (let i = 180; i < count - 40; i += 165) {
    const offsets = [-0.55, 0, 0.55];
    for (const offset of offsets) {
      segments[i].crates.push({ offset, taken: 0 });
    }
    crateRows.push(i);
  }

  // Corner boards: the six named corners, spread over the loop at
  // the sharpest nearby curve so the board stands where it belongs.
  const cornerSegments = [];
  circuit.corners.forEach((corner, i) => {
    const ideal = Math.floor(((i + 0.5) / circuit.corners.length) * count);
    let best = ideal;
    let bestCurve = -1;
    for (let d = -60; d <= 60; d++) {
      const idx = (ideal + d + count) % count;
      const c = Math.abs(segments[idx].curve);
      if (c > bestCurve) { bestCurve = c; best = idx; }
    }
    segments[best].cornerBoard = corner.name;
    cornerSegments.push(best);
  });

  // Start arch and finish line at segment zero.
  segments[0].arch = true;
  segments[0].finish = true;
  segments[1].finish = true;

  return {
    circuit,
    segments,
    count,
    trackLength,
    crateRows,
    cornerSegments,
    segmentAt(z) {
      const wrapped = ((z % trackLength) + trackLength) % trackLength;
      return segments[Math.floor(wrapped / SEGMENT_LENGTH) % count];
    },
    curveAhead(z, look) {
      let sum = 0;
      const base = Math.floor((((z % trackLength) + trackLength) % trackLength) / SEGMENT_LENGTH);
      for (let i = 0; i < look; i++) sum += segments[(base + i) % count].curve;
      return sum / look;
    },
  };
}

export function gridSlots(fieldSize) {
  // Two columns behind the arch, staggered like a fairground grid.
  const slots = [];
  for (let i = 0; i < fieldSize; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    slots.push({
      z: -row * SEGMENT_LENGTH * 2.2 - SEGMENT_LENGTH * 1.5,
      x: col === 0 ? -0.42 : 0.42,
    });
  }
  return slots;
}
