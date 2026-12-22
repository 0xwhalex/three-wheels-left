// THREE WHEELS LEFT — game shell.
// States: title, garage, cups, race, results. The race itself lives
// in physics.js, the road in render.js, the furniture in hud.js.
// Screenshot scenes (?shot=cover|grid|garage|finish) build fixed,
// deterministic race states and render them with a fixed clock, so
// the entry's screenshots are real renders of this code, byte-stable
// between runs. Career (cups won, feats, best places) persists in
// localStorage; nothing ever touches the network.

import { CIRCUITS, KARTS } from './world.js';
import { buildTrack } from './track.js';
import { makeRace, stepRace, useItem, raceResults, shedWheel } from './physics.js';
import { renderRace, VIEW_W, VIEW_H } from './render.js';
import {
  paintHud, paintTitleScreen, paintGarage, paintCups, paintResults,
} from './hud.js';
import { FairInput } from './input.js';
import { FairAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const input = new FairInput(window);
const audio = new FairAudio();

function loadCareer() {
  try {
    return JSON.parse(localStorage.getItem('three-wheels-career') || '{}');
  } catch (err) {
    return {};
  }
}

function saveCareer(career) {
  try {
    localStorage.setItem('three-wheels-career', JSON.stringify(career));
  } catch (err) { /* private mode: the fair forgets, the race goes on */ }
}

const game = {
  state: 'title',
  circuitIndex: 0,
  kartId: KARTS[0].id,
  race: null,
  results: null,
  career: loadCareer(),
  time: 0,
  lastEventCount: 0,
  countdownBeeped: 4,
};

function currentCircuit() {
  return CIRCUITS[game.circuitIndex % CIRCUITS.length];
}

function startRace() {
  const circuit = currentCircuit();
  const track = buildTrack(circuit);
  game.race = makeRace(circuit, track, game.kartId, circuit.id + '-fair');
  game.results = null;
  game.lastEventCount = 0;
  game.countdownBeeped = 4;
  game.state = 'race';
}

function finishRace() {
  game.results = raceResults(game.race);
  const player = game.results.find((r) => r.isPlayer);
  game.career.races = (game.career.races || 0) + 1;
  game.career.bestPlace = Math.min(game.career.bestPlace || 99, player.place);
  if (player.place === 1) game.career.wins = (game.career.wins || 0) + 1;
  saveCareer(game.career);
  audio.finishFanfare();
  game.state = 'results';
}

function handleRaceEvents() {
  const race = game.race;
  for (; game.lastEventCount < race.events.length; game.lastEventCount++) {
    const event = race.events[game.lastEventCount];
    event.at = race.time;
    const mine = event.racer === race.player.def.id;
    if (event.type === 'wheel-off' && mine) audio.wheelOff();
    if (event.type === 'spare-on' && mine) audio.spareOn();
    if (event.type === 'crate' && mine) audio.cratePickup();
    if (event.type === 'bubble-pop' && mine) audio.bubblePop();
    if (event.type === 'item-used' && mine) {
      if (event.item === 'spring' || event.item === 'kite' || event.item === 'band') audio.boost();
      if (event.item === 'pepper' || event.item === 'confetti') audio.shot();
      if (event.item === 'bell') audio.bell();
    }
  }
}

function updateRace(dt) {
  const race = game.race;
  if (input.takeItemPress() && race.state === 'racing') {
    audio.ensureStarted();
    useItem(race, race.player);
  }
  const before = race.state;
  stepRace(race, input.control(), dt);
  handleRaceEvents();
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdown);
    if (n < game.countdownBeeped && n >= 1) {
      game.countdownBeeped = n;
      audio.countdownBeep(false);
    }
  }
  if (before === 'countdown' && race.state === 'racing') audio.countdownBeep(true);
  audio.setEngine(Math.abs(race.player.speed) / 11800, race.player.wheels);
  if (race.state === 'finished' && game.state === 'race') finishRace();
}

function handleMenus() {
  const key = input.takeMenuPress();
  if (!key) return;
  audio.ensureStarted();
  if (key === 'm') { audio.toggleMute(); return; }
  if (game.state === 'title') {
    if (key === 'enter') startRace();
    if (key === 'g') game.state = 'garage';
    if (key === 'c') game.state = 'cups';
    if (key === 'arrowright') game.circuitIndex += 1;
    if (key === 'arrowleft') game.circuitIndex += CIRCUITS.length - 1;
  } else if (game.state === 'garage') {
    const index = KARTS.findIndex((k) => k.id === game.kartId);
    if (key === 'arrowright' || key === 'd') {
      game.kartId = KARTS[(index + 1) % KARTS.length].id;
    }
    if (key === 'arrowleft' || key === 'a') {
      game.kartId = KARTS[(index + KARTS.length - 1) % KARTS.length].id;
    }
    if (key === 'enter') startRace();
    if (key === 'escape') game.state = 'title';
  } else if (game.state === 'cups') {
    if (key === 'escape' || key === 'enter') game.state = 'title';
  } else if (game.state === 'results') {
    if (key === 'enter') { game.circuitIndex += 1; startRace(); }
    if (key === 'r') startRace();
    if (key === 'g') game.state = 'garage';
    if (key === 'c') game.state = 'cups';
  } else if (game.state === 'race' && key === 'escape') {
    game.state = 'title';
  }
}

function drawBackdropRace(time) {
  if (!game.race) {
    const circuit = currentCircuit();
    game.race = makeRace(circuit, buildTrack(circuit), game.kartId, circuit.id + '-fair');
    game.race.state = 'racing';
    placeCoverScene(game.race);
  }
  renderRace(ctx, game.race, time);
}

function draw(time) {
  const circuit = currentCircuit();
  if (game.state === 'race' || game.state === 'results') {
    renderRace(ctx, game.race, time);
    if (game.state === 'race') paintHud(ctx, game.race, time);
    else paintResults(ctx, game.race, game.results, time);
  } else if (game.state === 'garage') {
    drawBackdropRace(time);
    paintGarage(ctx, circuit, time, game.kartId);
  } else if (game.state === 'cups') {
    drawBackdropRace(time);
    paintCups(ctx, circuit, game.career);
  } else {
    drawBackdropRace(time);
    paintTitleScreen(ctx, circuit, time, game.kartId);
  }
}

// ---- Deterministic screenshot scenes -------------------------------
// Each scene is a real race state, placed by hand and rendered by
// the same code that renders play. The cover is the game's one big
// moment: lap two, third place, a wheel just knocked off and still
// bouncing ahead, the arch and its rule overhead, crates coming,
// rivals on three and two wheels, a pepper pot in the air.

function placeRacer(race, racer, offset, x, wheels, place) {
  const trackLength = race.track.trackLength;
  racer.z = ((race.player.z + offset) % trackLength + trackLength) % trackLength;
  racer.progress = race.player.progress + offset;
  racer.x = x;
  racer.speed = 9200;
  racer.place = place;
  racer.wheels = wheels;
  racer.lostWheels = ['rear-left', 'front-right', 'rear-right'].slice(0, 4 - wheels);
  racer.lean = racer.lostWheels.length * -0.07;
  racer.steer = x * 0.3;
}

function ensureCrates(race, offset) {
  const seg = race.track.segmentAt(race.player.z + offset);
  if (!seg.crates.length) {
    for (const crateX of [-0.55, 0, 0.55]) seg.crates.push({ offset: crateX, taken: 0 });
  }
  for (const crate of seg.crates) crate.taken = 0;
}

function placeCoverScene(race) {
  const trackLength = race.track.trackLength;
  const player = race.player;
  player.z = trackLength - 4300;
  player.progress = trackLength + player.z;
  player.x = -0.08;
  player.speed = 9850;
  player.lap = 2;
  player.place = 3;
  player.wheels = 3;
  player.lostWheels = ['rear-left'];
  player.lean = -0.1;
  player.steer = 0.28;
  player.drift = 0.32;
  player.item = 'spare';
  player.wobble = 0.7;
  race.time = 74;
  race.state = 'racing';
  const rivals = race.racers.filter((r) => !r.isPlayer);
  const spots = [
    [1950, 0.34, 4, 2], [2850, -0.3, 3, 1], [3700, 0.14, 2, 4],
    [4500, -0.5, 4, 5], [1850, -0.56, 3, 6], [-1600, 0.6, 4, 7],
    [5600, 0.28, 3, 8], [6800, -0.18, 4, 9], [-2400, -0.5, 2, 10],
    [8200, 0.5, 4, 11], [-3200, 0.15, 3, 12],
  ];
  rivals.forEach((racer, i) => {
    const [offset, x, wheels, place] = spots[i % spots.length];
    placeRacer(race, racer, offset, x, wheels, place);
  });
  ensureCrates(race, 1650);
  ensureCrates(race, 3050);
  race.looseWheels = [{
    z: (player.z + 2200) % trackLength, x: -0.78, vx: -0.4,
    vz: 4000, bounce: 0.95, life: 6, owner: player.def.id,
  }];
  race.projectiles = [{
    z: (player.z + 2450) % trackLength, x: -0.18,
    speed: 17000, owner: rivals[0].def.id, life: 3, kind: 'pepper',
  }];
  race.slicks = [{
    z: (player.z + 3350) % trackLength, x: 0.48,
    owner: rivals[1].def.id, life: 20,
  }];
  race.events = [];
}

function placeGridScene(race) {
  // Pull the whole grid back so the arch, the chequered line and
  // eleven rival karts all fit in the first frame.
  const trackLength = race.track.trackLength;
  for (const racer of race.racers) {
    racer.progress -= 4600;
    racer.z = ((trackLength + racer.z - 4600) % trackLength + trackLength) % trackLength;
    racer.speed = 0;
  }
  race.racers.forEach((racer, i) => {
    racer.place = i + 1;
    const extra = (5 - i) * 620;
    racer.progress += extra;
    racer.z = ((racer.z + extra) % trackLength + trackLength) % trackLength;
  });
  race.player.place = 6;
  race.state = 'countdown';
  race.countdown = 2.4;
  race.time = 0;
}

function placeFinishScene(race) {
  placeCoverScene(race);
  const player = race.player;
  player.place = 1;
  player.finished = true;
  player.finishTime = 182.4;
  const rivals = race.racers.filter((r) => !r.isPlayer);
  rivals.forEach((racer, i) => {
    racer.place = i + 2;
    racer.finished = i < 5;
    racer.finishTime = 184 + i * 2.7;
  });
  race.state = 'finished';
  game.results = raceResults(race);
}

function setupShotScene() {
  const circuit = currentCircuit();
  game.race = makeRace(circuit, buildTrack(circuit), game.kartId, circuit.id + '-fair');
  if (shot === 'cover') {
    placeCoverScene(game.race);
    game.state = 'race';
  } else if (shot === 'grid') {
    placeGridScene(game.race);
    game.state = 'race';
  } else if (shot === 'garage') {
    placeCoverScene(game.race);
    game.state = 'garage';
  } else if (shot === 'finish') {
    placeFinishScene(game.race);
    game.state = 'results';
  } else if (shot === 'title') {
    placeCoverScene(game.race);
    game.state = 'title';
  }
  draw(12.5);
  document.title = 'THREE WHEELS LEFT shot=' + shot;
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  game.time += dt;
  handleMenus();
  if (game.state === 'race') updateRace(dt);
  draw(game.time);
  requestAnimationFrame(frame);
}

if (shot) {
  setupShotScene();
} else {
  draw(0);
  requestAnimationFrame(frame);
}

// A tiny handle for play-testing in the console; harmless in play.
window.threeWheels = { game, startRace, shedWheel };
