// Race simulation: karts, wheels, items, laps.
// The heart of the game is shedWheel(): a hit does not just slow a
// kart, it takes a wheel off, and the kart drives like it — leaning
// toward the missing corner, pulling that way under power, sparking
// on two wheels, crawling on one. A spare wheel is the only repair.
// Pure logic with a seeded random, so tests can race whole fields
// headlessly and the screenshot scenes are deterministic.

import { KARTS, drawItem, itemById, seededRandom } from './world.js';
import { SEGMENT_LENGTH, gridSlots } from './track.js';

export const MAX_SPEED = 11800;
export const FIELD_SIZE = 12;

export function topSpeedFor(kartDef, wheels) {
  const base = MAX_SPEED * (0.82 + kartDef.top * 0.028);
  const wheelFactor = [0, 0.42, 0.68, 0.86, 1][wheels];
  return base * wheelFactor;
}

export function gripFor(kartDef, wheels) {
  return (0.55 + kartDef.grip * 0.06) * [0, 0.45, 0.7, 0.88, 1][wheels];
}

// Which corner goes first: rear-left, front-right, rear-right,
// front-left — so the lean and the pull change as wheels go.
export const WHEEL_ORDER = ['rear-left', 'front-right', 'rear-right', 'front-left'];

export function makeRacer(kartDef, slot, isPlayer) {
  return {
    def: kartDef,
    isPlayer: !!isPlayer,
    z: slot.z,
    x: slot.x,
    speed: 0,
    steer: 0,
    drift: 0,
    wheels: 4,
    lostWheels: [],
    lean: 0,
    item: null,
    shield: null,
    boost: 0,
    spin: 0,
    anchorDrag: 0,
    lap: 1,
    progress: slot.z,
    finished: false,
    finishTime: 0,
    place: 0,
    hitsLanded: 0,
    wheelsShed: 0,
    sparesUsed: 0,
    cratesTaken: 0,
    aiSkill: 0.9,
    aiLane: slot.x,
    aiItemTimer: 0,
    wobble: 0,
  };
}

export function makeRace(circuit, track, playerKartId, seedText) {
  const random = seededRandom(seedText || circuit.id + '-race');
  const playerDef = KARTS.find((k) => k.id === playerKartId) || KARTS[0];
  const rivals = KARTS.filter((k) => k.id !== playerDef.id)
    .map((def) => ({ def, roll: random() }))
    .sort((a, b) => a.roll - b.roll)
    .slice(0, FIELD_SIZE - 1)
    .map((entry) => entry.def);
  const field = [playerDef, ...rivals];
  // The player starts mid-grid; the fair is not kind.
  const order = field.slice();
  const playerIndex = 5;
  order.splice(0, 1);
  order.splice(playerIndex, 0, playerDef);
  const slots = gridSlots(FIELD_SIZE);
  const racers = order.map((def, i) => {
    const racer = makeRacer(def, slots[i], def.id === playerDef.id);
    racer.aiSkill = 0.86 + random() * 0.16;
    racer.aiLane = slots[i].x;
    return racer;
  });
  return {
    circuit,
    track,
    racers,
    player: racers.find((r) => r.isPlayer),
    random,
    time: 0,
    state: 'countdown',
    countdown: 3.2,
    projectiles: [],
    slicks: [],
    looseWheels: [],
    events: [],
    lapsTotal: circuit.laps,
  };
}

export function shedWheel(race, racer, source) {
  if (racer.finished) return null;
  if (racer.shield === 'bubble') {
    racer.shield = null;
    race.events.push({ type: 'bubble-pop', racer: racer.def.id, source });
    return 'bubble';
  }
  if (racer.shield === 'mirror') {
    racer.shield = null;
    race.events.push({ type: 'mirror', racer: racer.def.id, source });
    const sender = race.racers.find((r) => r.def.id === source);
    if (sender && sender !== racer) shedWheel(race, sender, racer.def.id);
    return 'mirror';
  }
  if (racer.wheels <= 1) {
    racer.spin = Math.max(racer.spin, 1.1);
    racer.speed *= 0.35;
    race.events.push({ type: 'spin', racer: racer.def.id, source });
    return 'spin';
  }
  const corner = WHEEL_ORDER[4 - racer.wheels];
  racer.wheels -= 1;
  racer.lostWheels.push(corner);
  racer.wheelsShed += 1;
  racer.speed *= 0.72;
  racer.wobble = 1;
  const sender = race.racers.find((r) => r.def.id === source);
  if (sender && sender !== racer) sender.hitsLanded += 1;
  race.looseWheels.push({
    z: racer.z + SEGMENT_LENGTH * 0.4,
    x: racer.x + (corner.includes('left') ? -0.5 : 0.5),
    vx: (corner.includes('left') ? -1 : 1) * (0.6 + race.random() * 0.5),
    vz: racer.speed * 0.55,
    bounce: 1,
    life: 6,
    owner: racer.def.id,
  });
  race.events.push({
    type: 'wheel-off', racer: racer.def.id, corner,
    wheelsLeft: racer.wheels, source,
  });
  return corner;
}

export function fitSpareWheel(race, racer) {
  if (racer.wheels >= 4) return false;
  racer.wheels += 1;
  racer.lostWheels.pop();
  racer.sparesUsed += 1;
  race.events.push({ type: 'spare-on', racer: racer.def.id, wheels: racer.wheels });
  return true;
}

// The pull: a kart missing a left wheel drags left under power,
// harder the fewer wheels it has. This is the verb changing.
export function wheelPull(racer) {
  let pull = 0;
  for (const corner of racer.lostWheels) {
    pull += corner.includes('left') ? -1 : 1;
  }
  return pull * 0.16 * (5 - racer.wheels) * 0.5;
}

export function leanFor(racer) {
  let lean = 0;
  for (const corner of racer.lostWheels) {
    lean += corner.includes('left') ? -1 : 1;
  }
  return lean * 0.09 + racer.steer * 0.05 + racer.drift * 0.12;
}

export function useItem(race, racer) {
  const itemId = racer.item;
  if (!itemId || racer.finished) return null;
  const item = itemById(itemId);
  racer.item = null;
  race.events.push({ type: 'item-used', racer: racer.def.id, item: itemId });
  const sorted = race.racers.slice().sort((a, b) => b.progress - a.progress);
  const place = sorted.indexOf(racer) + 1;
  switch (itemId) {
    case 'spare':
      fitSpareWheel(race, racer);
      break;
    case 'spring':
      racer.boost = Math.max(racer.boost, 1.6);
      break;
    case 'kite':
      racer.boost = Math.max(racer.boost, 3.2);
      break;
    case 'band': {
      const behind = (place - 1) / Math.max(1, race.racers.length - 1);
      racer.boost = Math.max(racer.boost, 1 + behind * 3);
      break;
    }
    case 'pepper':
      race.projectiles.push({
        z: racer.z + SEGMENT_LENGTH, x: racer.x,
        speed: racer.speed + 9000, owner: racer.def.id, life: 4, kind: 'pepper',
      });
      break;
    case 'confetti':
      for (const dx of [-0.35, 0, 0.35]) {
        race.projectiles.push({
          z: racer.z + SEGMENT_LENGTH, x: racer.x + dx,
          speed: racer.speed + 8000, owner: racer.def.id, life: 3, kind: 'confetti',
        });
      }
      break;
    case 'oil':
      race.slicks.push({
        z: racer.z - SEGMENT_LENGTH * 0.8, x: racer.x,
        owner: racer.def.id, life: 25,
      });
      break;
    case 'bubble':
      racer.shield = 'bubble';
      break;
    case 'mirror':
      racer.shield = 'mirror';
      break;
    case 'bell':
      for (const other of race.racers) {
        if (other === racer) continue;
        const dz = Math.abs(other.progress - racer.progress);
        if (dz < SEGMENT_LENGTH * 6) shedWheel(race, other, racer.def.id);
      }
      break;
    case 'magnet': {
      const ahead = sorted[place - 2];
      if (ahead) {
        ahead.speed *= 0.55;
        racer.boost = Math.max(racer.boost, 1.2);
        race.events.push({ type: 'magnet', racer: racer.def.id, target: ahead.def.id });
      }
      break;
    }
    case 'anchor': {
      const leader = sorted[0];
      if (leader && leader !== racer) {
        leader.anchorDrag = 3;
        shedWheel(race, leader, racer.def.id);
      }
      break;
    }
    default:
      break;
  }
  return item;
}

function updateProjectiles(race, dt) {
  for (const shot of race.projectiles) {
    shot.z += shot.speed * dt;
    shot.life -= dt;
    for (const racer of race.racers) {
      if (racer.def.id === shot.owner || racer.finished) continue;
      const dz = racer.z - shot.z;
      if (Math.abs(dz) < SEGMENT_LENGTH * 0.7 && Math.abs(racer.x - shot.x) < 0.42) {
        shedWheel(race, racer, shot.owner);
        shot.life = 0;
        break;
      }
    }
  }
  race.projectiles = race.projectiles.filter((s) => s.life > 0);
  for (const slick of race.slicks) {
    slick.life -= dt;
    for (const racer of race.racers) {
      if (racer.def.id === slick.owner || racer.finished) continue;
      if (Math.abs(racer.z - slick.z) < SEGMENT_LENGTH * 0.6 &&
          Math.abs(racer.x - slick.x) < 0.4 && racer.speed > 2000) {
        shedWheel(race, racer, slick.owner);
        slick.life = 0;
        break;
      }
    }
  }
  race.slicks = race.slicks.filter((s) => s.life > 0);
  for (const wheel of race.looseWheels) {
    wheel.life -= dt;
    wheel.z += wheel.vz * dt;
    wheel.vz *= (1 - dt * 0.5);
    wheel.x += wheel.vx * dt;
    wheel.vx *= (1 - dt * 0.8);
    wheel.bounce = Math.max(0, wheel.bounce - dt * 0.7);
  }
  race.looseWheels = race.looseWheels.filter((w) => w.life > 0);
}

function aiControl(race, racer, dt) {
  const aheadCurve = race.track.curveAhead(racer.z, 90);
  const targetLane = Math.max(-0.75, Math.min(0.75,
    racer.aiLane - aheadCurve * 0.7));
  // Steer around the kart directly ahead, or line up a shot.
  let steer = (targetLane - racer.x) * 1.6;
  for (const other of race.racers) {
    if (other === racer) continue;
    const dz = other.progress - racer.progress;
    if (dz > 0 && dz < SEGMENT_LENGTH * 3 && Math.abs(other.x - racer.x) < 0.4) {
      steer += racer.x < other.x ? -0.8 : 0.8;
    }
  }
  const curveSpeed = 1 - Math.min(0.42, Math.abs(aheadCurve) * 0.45);
  const rubber = racer.progress < race.player.progress - SEGMENT_LENGTH * 40
    ? 1.05 : racer.progress > race.player.progress + SEGMENT_LENGTH * 40 ? 0.96 : 1;
  const throttle = curveSpeed * rubber * racer.aiSkill;
  // Item brain: patient drivers hold a spare until they need it;
  // bold drivers fire the moment a rival is in range.
  racer.aiItemTimer -= dt;
  if (racer.item && racer.aiItemTimer <= 0) {
    const temper = racer.def.temper;
    let fire = false;
    if (racer.item === 'spare') fire = racer.wheels < 4 && (temper === 'bold' || racer.wheels <= 2);
    else if (racer.item === 'bubble' || racer.item === 'mirror') fire = !racer.shield;
    else if (racer.item === 'pepper' || racer.item === 'confetti' || racer.item === 'bell') {
      fire = race.racers.some((o) => o !== racer &&
        o.progress - racer.progress > 0 &&
        o.progress - racer.progress < SEGMENT_LENGTH * 16);
    } else fire = race.random() < 0.7;
    if (fire) useItem(race, racer);
    racer.aiItemTimer = 0.8 + race.random() * 1.6;
  }
  return { steer: Math.max(-1, Math.min(1, steer)), throttle, brake: 0, drift: false };
}

export function stepRacer(race, racer, control, dt) {
  const track = race.track;
  const seg = track.segmentAt(racer.z);
  const top = topSpeedFor(racer.def, racer.wheels) *
    (racer.boost > 0 ? 1.32 : 1) * (racer.anchorDrag > 0 ? 0.55 : 1);
  if (racer.spin > 0) {
    racer.spin -= dt;
    racer.speed = Math.max(0, racer.speed - MAX_SPEED * dt * 0.8);
    racer.steer = Math.sin(race.time * 14) * 0.8;
  } else {
    if (control.throttle > 0) {
      racer.speed += MAX_SPEED * 0.34 * control.throttle * dt *
        (1 - racer.speed / (top * 1.15));
    }
    if (control.brake > 0) {
      racer.speed -= MAX_SPEED * 0.55 * control.brake * dt;
      if (racer.speed < 0) racer.speed = Math.max(racer.speed, -MAX_SPEED * 0.12);
    }
    const drag = racer.boost > 0 ? 0.06 : 0.16;
    racer.speed -= racer.speed * drag * dt;
    if (racer.speed > top) racer.speed -= (racer.speed - top) * dt * 1.6;
    racer.steer += (control.steer - racer.steer) * Math.min(1, dt * 7);
  }
  racer.boost = Math.max(0, racer.boost - dt);
  racer.anchorDrag = Math.max(0, racer.anchorDrag - dt);
  racer.wobble = Math.max(0, racer.wobble - dt * 1.4);

  const speedFactor = Math.max(0, racer.speed) / MAX_SPEED;
  const grip = gripFor(racer.def, racer.wheels);
  const drifting = control.drift && Math.abs(racer.steer) > 0.35 && speedFactor > 0.35;
  racer.drift += ((drifting ? racer.steer : 0) - racer.drift) * Math.min(1, dt * 5);
  // Steering, the missing-wheel pull, and centrifugal push.
  let dx = racer.steer * dt * 2.1 * grip * (0.35 + speedFactor);
  dx += wheelPull(racer) * dt * speedFactor * 2.4;
  dx -= seg.curve * speedFactor * speedFactor * dt * 2.6;
  racer.x += dx;
  // Off the pan edge: salt ruts drag you down.
  if (Math.abs(racer.x) > 1) {
    racer.speed -= racer.speed * dt * 1.1;
    racer.wobble = Math.max(racer.wobble, 0.4);
  }
  racer.x = Math.max(-1.9, Math.min(1.9, racer.x));

  const before = racer.z;
  racer.z += racer.speed * dt;
  racer.progress += racer.speed * dt;
  if (before < track.trackLength && racer.z >= track.trackLength) {
    racer.z -= track.trackLength;
    racer.lap += 1;
    race.events.push({ type: 'lap', racer: racer.def.id, lap: racer.lap });
    if (racer.lap > race.lapsTotal && !racer.finished) {
      racer.finished = true;
      racer.finishTime = race.time;
      race.events.push({ type: 'finish', racer: racer.def.id, time: race.time });
    }
  }
  if (racer.z < 0) racer.z += track.trackLength;
  racer.lean = leanFor(racer);

  // Item crates on this segment.
  for (const crate of seg.crates) {
    if (crate.taken > 0) continue;
    if (Math.abs(racer.x - crate.offset) < 0.34 && !racer.item && !racer.finished) {
      crate.taken = 6;
      racer.cratesTaken += 1;
      const sorted = race.racers.slice().sort((a, b) => b.progress - a.progress);
      racer.item = drawItem(race.random, sorted.indexOf(racer) + 1, race.racers.length);
      race.events.push({ type: 'crate', racer: racer.def.id, item: racer.item });
    }
  }
}

function collideRacers(race) {
  for (let i = 0; i < race.racers.length; i++) {
    for (let j = i + 1; j < race.racers.length; j++) {
      const a = race.racers[i];
      const b = race.racers[j];
      const dz = Math.abs(a.progress - b.progress);
      if (dz < SEGMENT_LENGTH * 0.55 && Math.abs(a.x - b.x) < 0.34) {
        const push = a.x < b.x ? -1 : 1;
        a.x += push * 0.012;
        b.x -= push * 0.012;
        const faster = a.speed > b.speed ? a : b;
        const slower = faster === a ? b : a;
        if (faster.speed - slower.speed > MAX_SPEED * 0.34 &&
            slower.def.heft < faster.def.heft + 3) {
          shedWheel(race, slower, faster.def.id);
        }
        faster.speed *= 0.94;
      }
    }
  }
}

export function stepRace(race, playerControl, dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.events.push({ type: 'go' });
    }
    return;
  }
  if (race.state !== 'racing') return;
  race.time += dt;
  for (const seg of race.track.segments) {
    for (const crate of seg.crates) {
      if (crate.taken > 0) crate.taken = Math.max(0, crate.taken - dt);
    }
  }
  for (const racer of race.racers) {
    const control = racer.isPlayer
      ? playerControl
      : aiControl(race, racer, dt);
    stepRacer(race, racer, control, dt);
  }
  collideRacers(race);
  updateProjectiles(race, dt);
  const sorted = race.racers.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((racer, i) => { racer.place = i + 1; });
  if (race.player.finished) race.state = 'finished';
}

export function raceResults(race) {
  return race.racers.slice().sort((a, b) => a.place - b.place).map((racer) => ({
    place: racer.place,
    driver: racer.def.driver,
    kart: racer.def.kart,
    wheelsLeft: racer.wheels,
    wheelsShed: racer.wheelsShed,
    hitsLanded: racer.hitsLanded,
    finishTime: racer.finishTime,
    isPlayer: racer.isPlayer,
  }));
}
