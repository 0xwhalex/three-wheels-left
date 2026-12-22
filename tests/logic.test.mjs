// THREE WHEELS LEFT — logic tests. Run: node tests/logic.test.mjs
// Counts exact, wheel-loss physics, item effects, a whole field
// racing headlessly to a finish, and determinism.
import assert from 'node:assert';
import { CIRCUITS, CUPS, FEATS, ITEMS, KARTS, worldCounts, drawItem, seededRandom } from '../game/src/world.js';
import { buildTrack, gridSlots, SEGMENT_LENGTH } from '../game/src/track.js';
import {
  makeRace, stepRace, useItem, shedWheel, fitSpareWheel, wheelPull,
  topSpeedFor, gripFor, raceResults, FIELD_SIZE,
} from '../game/src/physics.js';

let checks = 0;
function check(name, condition) {
  checks += 1;
  assert.ok(condition, name);
}

// The counted world, exact.
const counts = worldCounts();
check('24 circuits', counts.circuits === 24);
check('12 grounds', counts.grounds === 12);
check('16 karts', counts.karts === 16);
check('144 corners', counts.corners === 144);
check('12 items', counts.items === 12);
check('8 cups', counts.cups === 8);
check('60 feats', counts.feats === 60);
check('circuit ids unique', new Set(CIRCUITS.map((c) => c.id)).size === 24);
check('kart ids unique', new Set(KARTS.map((k) => k.id)).size === 16);
check('item ids unique', new Set(ITEMS.map((i) => i.id)).size === 12);
check('feat ids unique', new Set(FEATS.map((f) => f.id)).size === 60);
for (const cup of CUPS) {
  check('cup ' + cup.id + ' has 3 real circuits',
    cup.grounds.length === 3 &&
    cup.grounds.every((id) => CIRCUITS.some((c) => c.id === id)));
}
for (const circuit of CIRCUITS) {
  check(circuit.id + ' has 6 named corners', circuit.corners.length === 6);
  check(circuit.id + ' corners named',
    circuit.corners.every((corner) => corner.name.length > 2));
}

// Every track builds closed, with crates, boards and an arch.
for (const circuit of CIRCUITS) {
  const track = buildTrack(circuit);
  check(circuit.id + ' segments', track.count > 90);
  check(circuit.id + ' length', track.trackLength === track.count * SEGMENT_LENGTH);
  check(circuit.id + ' closes at start height',
    Math.abs(track.segments[track.count - 1].y2) < 1);
  check(circuit.id + ' crate rows', track.crateRows.length >= 3);
  check(circuit.id + ' corner boards placed',
    track.segments.filter((s) => s.cornerBoard).length === 6);
  check(circuit.id + ' arch at start', track.segments[0].arch === true);
  check(circuit.id + ' dressing present',
    track.segments.some((s) => s.sprites.length > 0));
}
check('grid slots', gridSlots(FIELD_SIZE).length === FIELD_SIZE);

// Determinism: same seed, same track and same item draws.
const trackA = buildTrack(CIRCUITS[0], 'seed-one');
const trackB = buildTrack(CIRCUITS[0], 'seed-one');
check('track deterministic',
  JSON.stringify(trackA.segments.map((s) => [s.curve, s.y2, s.sprites.length])) ===
  JSON.stringify(trackB.segments.map((s) => [s.curve, s.y2, s.sprites.length])));
const rngA = seededRandom('crate');
const rngB = seededRandom('crate');
const drawsA = Array.from({ length: 40 }, () => drawItem(rngA, 9, 12));
const drawsB = Array.from({ length: 40 }, () => drawItem(rngB, 9, 12));
check('item draws deterministic', JSON.stringify(drawsA) === JSON.stringify(drawsB));
check('item draws are real items', drawsA.every((id) => ITEMS.some((i) => i.id === id)));

// Wheel loss changes the verb: pull, lean, top speed, grip.
const circuit = CIRCUITS[0];
const race = makeRace(circuit, buildTrack(circuit), 'kala', 'test-race');
race.state = 'racing';
const player = race.player;
check('field of 12', race.racers.length === 12);
check('player mid-grid', race.racers.indexOf(player) === 5);
check('starts on four wheels', player.wheels === 4);
const top4 = topSpeedFor(player.def, 4);
check('top speed falls with wheels',
  topSpeedFor(player.def, 3) < top4 &&
  topSpeedFor(player.def, 2) < topSpeedFor(player.def, 3) &&
  topSpeedFor(player.def, 1) < topSpeedFor(player.def, 2));
check('grip falls with wheels', gripFor(player.def, 2) < gripFor(player.def, 4));
player.speed = 9000;
const corner1 = shedWheel(race, player, race.racers[0].def.id);
check('first hit sheds rear-left', corner1 === 'rear-left' && player.wheels === 3);
check('loose wheel spawned', race.looseWheels.length === 1);
check('missing left wheel pulls left', wheelPull(player) < 0);
check('hit slows the kart', player.speed < 9000);
shedWheel(race, player, race.racers[0].def.id);
check('second hit sheds front-right', player.wheels === 2);
check('pull nearly cancels at two wheels', Math.abs(wheelPull(player)) < 0.05);
check('spare wheel bolts back on', fitSpareWheel(race, player) && player.wheels === 3);
player.shield = 'bubble';
check('bubble pops instead of a wheel',
  shedWheel(race, player, race.racers[0].def.id) === 'bubble' && player.wheels === 3);
player.wheels = 1;
player.lostWheels = ['rear-left', 'front-right', 'rear-right'];
check('one wheel left spins instead of shedding',
  shedWheel(race, player, race.racers[0].def.id) === 'spin' && player.wheels === 1);

// Items do what their blurbs say.
const itemRace = makeRace(circuit, buildTrack(circuit), 'kala', 'item-race');
itemRace.state = 'racing';
const me = itemRace.player;
me.item = 'spring';
useItem(itemRace, me);
check('spring boosts', me.boost > 0 && me.item === null);
me.item = 'pepper';
useItem(itemRace, me);
check('pepper fires a projectile', itemRace.projectiles.length === 1);
me.item = 'oil';
useItem(itemRace, me);
check('oil drops a slick', itemRace.slicks.length === 1);
me.item = 'bubble';
useItem(itemRace, me);
check('bubble shields', me.shield === 'bubble');
me.wheels = 2;
me.lostWheels = ['rear-left', 'front-right'];
me.item = 'spare';
useItem(itemRace, me);
check('spare item repairs', me.wheels === 3);
const leader = itemRace.racers[0];
leader.progress = me.progress + 5000;
me.item = 'anchor';
const leaderWheels = leader.wheels;
useItem(itemRace, me);
check('anchor hits the leader', leader.wheels === leaderWheels - 1 && leader.anchorDrag > 0);

// A whole race, headless: the player autopilots, rivals think,
// somebody finishes, places are a permutation, wheels get shed.
function runWholeRace(seed) {
  const c = CIRCUITS[0];
  const r = makeRace(c, buildTrack(c), 'kala', seed);
  r.state = 'racing';
  r.countdown = 0;
  let steps = 0;
  while (r.state === 'racing' && steps < 60 * 600) {
    const curve = r.track.curveAhead(r.player.z, 12);
    const control = {
      steer: Math.max(-1, Math.min(1, -r.player.x * 1.4 - curve * 0.12)),
      throttle: 1, brake: 0, drift: false,
    };
    if (r.player.item && steps % 90 === 0) useItem(r, r.player);
    stepRace(r, control, 1 / 30);
    steps += 1;
  }
  return { race: r, steps };
}
const whole = runWholeRace('whole-race');
check('race finishes', whole.race.state === 'finished');
check('player finished', whole.race.player.finished === true);
check('race took real time', whole.race.time > 40 && whole.race.time < 600);
const results = raceResults(whole.race);
check('places are 1..12',
  JSON.stringify(results.map((r) => r.place).sort((a, b) => a - b)) ===
  JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
check('wheels were shed in the field',
  whole.race.racers.reduce((sum, r) => sum + r.wheelsShed, 0) > 0);
check('crates were taken',
  whole.race.racers.reduce((sum, r) => sum + r.cratesTaken, 0) > 0);
check('laps counted', whole.race.player.lap > whole.race.lapsTotal);

// Same seed, same race: deterministic simulation.
const again = runWholeRace('whole-race');
check('simulation deterministic',
  again.race.time === whole.race.time &&
  again.race.player.place === whole.race.player.place &&
  again.race.player.wheels === whole.race.player.wheels);

// Countdown gates the start.
const gated = makeRace(circuit, buildTrack(circuit), 'kala', 'gated');
check('race starts in countdown', gated.state === 'countdown');
stepRace(gated, { steer: 0, throttle: 1, brake: 0, drift: false }, 0.1);
check('no movement during countdown', gated.player.speed === 0);

console.log('PASS ' + checks + ' checks — THREE WHEELS LEFT logic');
