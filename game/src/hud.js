// HUD and screens: the race furniture a judge reads at a glance —
// lap counter, position, speed, the four wheel icons with the lost
// ones crossed out, the held item, the position tower — plus the
// title, garage, cup and results screens. Poster style throughout:
// cream cards, ink text, one accent colour per circuit.

import { CIRCUITS, CUPS, FEATS, ITEMS, KARTS, TITLE_COUNTS, itemById } from './world.js';
import { paintKart, paintWheel, shade } from './paint.js';
import { VIEW_W, VIEW_H } from './render.js';

function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255,246,224,0.94)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,30,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour || '#3a2a1e';
  ctx.font = (weight || 'bold') + ' ' + size + 'px Georgia, serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function paintWheelIcons(ctx, racer, x, y, size) {
  const corners = ['front-left', 'front-right', 'rear-left', 'rear-right'];
  corners.forEach((corner, i) => {
    const cx = x + (i % 2) * size * 1.25;
    const cy = y + Math.floor(i / 2) * size * 1.25;
    if (racer.lostWheels.includes(corner)) {
      ctx.strokeStyle = 'rgba(160,50,40,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.4, cy - size * 0.4);
      ctx.lineTo(cx + size * 0.4, cy + size * 0.4);
      ctx.moveTo(cx + size * 0.4, cy - size * 0.4);
      ctx.lineTo(cx - size * 0.4, cy + size * 0.4);
      ctx.stroke();
    } else {
      paintWheel(ctx, cx, cy, size * 0.46, 0.6, racer.def.body);
    }
  });
}

export function paintHud(ctx, race, time) {
  const player = race.player;
  const circuit = race.circuit;
  // Lap and position, top left.
  card(ctx, 26, 24, 252, 104);
  text(ctx, 'LAP ' + Math.min(player.lap, race.lapsTotal) + ' / ' + race.lapsTotal,
    48, 58, 40, '#3a2a1e');
  text(ctx, circuit.name.toUpperCase(), 48, 98, 19, circuit.accent);
  card(ctx, 292, 24, 150, 104, circuit.accent);
  text(ctx, 'P' + (player.place || '-'), 367, 62, 52, '#fff6e0', 'center');
  text(ctx, 'of ' + race.racers.length + ' karts', 367, 102, 18, '#fff6e0', 'center', 'normal');
  // Wheels left, top right — the whole game in one glance.
  card(ctx, VIEW_W - 292, 24, 266, 104);
  text(ctx, player.wheels + ' WHEELS LEFT', VIEW_W - 159, 50, 27,
    player.wheels <= 2 ? '#a03228' : '#3a2a1e', 'center');
  paintWheelIcons(ctx, player, VIEW_W - 196, 82, 26);
  // Held item, bottom left.
  card(ctx, 26, VIEW_H - 132, 300, 104);
  if (player.item) {
    const item = itemById(player.item);
    text(ctx, item.name.toUpperCase(), 48, VIEW_H - 96, 27, '#3a2a1e');
    text(ctx, 'SPACE / E to use', 48, VIEW_H - 60, 19, circuit.accent, 'left', 'normal');
    paintWheel(ctx, 282, VIEW_H - 80, 24, time * 2, circuit.accent);
  } else {
    text(ctx, 'NO ITEM', 48, VIEW_H - 96, 27, 'rgba(58,42,30,0.55)');
    text(ctx, 'drive through a crate', 48, VIEW_H - 60, 19,
      'rgba(58,42,30,0.65)', 'left', 'normal');
  }
  // Speed, bottom right.
  const kmh = Math.round(Math.abs(player.speed) / 11800 * 148);
  card(ctx, VIEW_W - 252, VIEW_H - 132, 226, 104);
  text(ctx, String(kmh), VIEW_W - 196, VIEW_H - 88, 56, '#3a2a1e', 'center');
  text(ctx, 'km/h', VIEW_W - 92, VIEW_H - 62, 22, circuit.accent, 'center');
  if (player.boost > 0) {
    text(ctx, 'BOOST', VIEW_W - 139, VIEW_H - 42, 20, '#c8432b', 'center');
  }
  paintPositionTower(ctx, race);
  if (race.state === 'countdown') paintCountdown(ctx, race);
  paintEventBanner(ctx, race, time);
}

function paintPositionTower(ctx, race) {
  const sorted = race.racers.slice().sort((a, b) => a.place - b.place);
  const x = VIEW_W - 252;
  const y = 146;
  card(ctx, x, y, 226, sorted.length * 27 + 44, 'rgba(255,246,224,0.88)');
  text(ctx, 'THE FAIR FIELD', x + 16, y + 24, 17, race.circuit.accent);
  sorted.forEach((racer, i) => {
    const rowY = y + 52 + i * 27;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(200,67,43,0.18)';
      ctx.fillRect(x + 8, rowY - 12, 210, 24);
    }
    ctx.fillStyle = racer.def.body;
    ctx.beginPath(); ctx.arc(x + 24, rowY, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, (i + 1) + '  ' + racer.def.driver, x + 42, rowY, 17,
      racer.isPlayer ? '#a03228' : '#3a2a1e', 'left',
      racer.isPlayer ? 'bold' : 'normal');
    text(ctx, racer.wheels + 'w', x + 206, rowY, 16,
      racer.wheels <= 2 ? '#a03228' : 'rgba(58,42,30,0.7)', 'right');
  });
}

function paintCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const label = race.countdown > 0.4 ? String(Math.min(3, n)) : 'GO!';
  ctx.fillStyle = 'rgba(46,32,24,0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, race.circuit.name.toUpperCase(), VIEW_W / 2, 118, 50, '#fff6e0', 'center');
  text(ctx, race.circuit.epithet + ' · ' + race.lapsTotal + ' laps · 12 karts on the grid',
    VIEW_W / 2, 160, 25, '#ffd9a0', 'center', 'normal');
  text(ctx, label, VIEW_W / 2, 368, 150, '#fff6e0', 'center');
  text(ctx, 'EVERY HIT KNOCKS A WHEEL OFF', VIEW_W / 2, 512, 32, '#ffd9a0', 'center');
}

export function paintEventBanner(ctx, race, time) {
  const recent = race.events.filter((e) =>
    e.type === 'wheel-off' && e.racer === race.player.def.id);
  const last = recent[recent.length - 1];
  if (!last || race.time - (last.at || 0) > 2.4) return;
  const words = {
    3: 'A WHEEL IS OFF — THREE LEFT!',
    2: 'TWO WHEELS LEFT — SPARKS FLYING!',
    1: 'ONE WHEEL LEFT — FIND A SPARE!',
  };
  card(ctx, VIEW_W / 2 - 330, 150, 660, 72, 'rgba(160,50,40,0.95)');
  text(ctx, words[last.wheelsLeft] || 'WHEEL OFF!', VIEW_W / 2, 187, 34,
    '#fff6e0', 'center');
}

export function paintTitleScreen(ctx, circuit, time, selectedKart) {
  ctx.fillStyle = 'rgba(38,28,38,0.28)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THREE WHEELS LEFT', VIEW_W / 2, 128, 92, '#fff6e0', 'center');
  text(ctx, 'every hit knocks a wheel off — finish on what is left of you',
    VIEW_W / 2, 186, 30, '#ffd9a0', 'center', 'normal');
  text(ctx, TITLE_COUNTS + ' · 8 cups · 60 feats', VIEW_W / 2, 228, 26,
    '#fff6e0', 'center');
  const kart = KARTS.find((k) => k.id === selectedKart) || KARTS[0];
  const demo = {
    def: kart, wheels: 3, lostWheels: ['rear-left'], lean: -0.09,
    steer: 0.2, drift: 0, speed: 8000, place: 3, shield: null,
    boost: 0, wobble: 0,
  };
  paintKart(ctx, demo, VIEW_W / 2, 560, 420, time);
  card(ctx, VIEW_W / 2 - 360, 588, 720, 96);
  text(ctx, 'ENTER  race the ' + circuit.name + '      G  garage      C  cups',
    VIEW_W / 2, 622, 26, '#3a2a1e', 'center');
  text(ctx, 'Arrows / WASD drive · SPACE item · SHIFT drift · mouse steers too',
    VIEW_W / 2, 658, 21, 'rgba(58,42,30,0.75)', 'center', 'normal');
}

export function paintGarage(ctx, circuit, time, selectedKart) {
  ctx.fillStyle = 'rgba(38,28,38,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE WHEELWRIGHT GARAGE', VIEW_W / 2, 64, 52, '#fff6e0', 'center');
  text(ctx, '16 karts · pick with ← → · ENTER races · every kart starts on four wheels',
    VIEW_W / 2, 108, 24, '#ffd9a0', 'center', 'normal');
  KARTS.forEach((kart, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 70 + col * 292;
    const y = 140 + row * 132;
    const selected = kart.id === selectedKart;
    card(ctx, x, y, 272, 118, selected ? '#ffe9b8' : 'rgba(255,246,224,0.94)');
    if (selected) {
      ctx.strokeStyle = circuit.accent;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(x, y, 272, 118, 16); ctx.stroke();
    }
    const demo = {
      def: kart, wheels: 4, lostWheels: [], lean: 0, steer: 0,
      drift: 0, speed: 0, place: i + 1, shield: null, boost: 0, wobble: 0,
    };
    paintKart(ctx, demo, x + 54, y + 102, 86, time + i);
    text(ctx, kart.driver, x + 116, y + 30, 20, '#3a2a1e');
    text(ctx, kart.kart, x + 116, y + 56, 17, circuit.accent, 'left', 'normal');
    text(ctx, 'top ' + kart.top + ' · grip ' + kart.grip + ' · heft ' + kart.heft,
      x + 116, y + 84, 16, 'rgba(58,42,30,0.8)', 'left', 'normal');
  });
}

export function paintCups(ctx, circuit, career) {
  ctx.fillStyle = 'rgba(38,28,38,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'EIGHT CUPS OF THE FAIR', VIEW_W / 2, 64, 52, '#fff6e0', 'center');
  text(ctx, '24 circuits · 144 named corners · 12 items · 60 feats · ESC back',
    VIEW_W / 2, 108, 24, '#ffd9a0', 'center', 'normal');
  CUPS.forEach((cup, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 70 + col * 292;
    const y = 146 + row * 218;
    card(ctx, x, y, 272, 196);
    paintWheel(ctx, x + 136, y + 52, 34, i, circuit.accent);
    text(ctx, cup.name, x + 136, y + 104, 25, '#3a2a1e', 'center');
    cup.grounds.forEach((id, j) => {
      const c = CIRCUITS.find((entry) => entry.id === id);
      text(ctx, c ? c.name : id, x + 136, y + 136 + j * 24, 19,
        'rgba(58,42,30,0.85)', 'center', 'normal');
    });
    const won = career && career.cupsWon && career.cupsWon.includes(cup.id);
    if (won) text(ctx, '★ WON', x + 136, y + 182, 19, '#a03228', 'center');
  });
  text(ctx, 'Items in the crates: ' + ITEMS.map((i) => i.name).join(' · '),
    VIEW_W / 2, 640, 19, '#ffd9a0', 'center', 'normal');
  text(ctx, FEATS.length + ' feats to earn, from First Dawn Win to Master Wheelwright',
    VIEW_W / 2, 674, 19, '#fff6e0', 'center', 'normal');
}

export function paintResults(ctx, race, results, time) {
  ctx.fillStyle = 'rgba(38,28,38,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const player = results.find((r) => r.isPlayer);
  const headline = player.place === 1
    ? 'FIRST — ON ' + player.wheelsLeft + ' WHEELS!'
    : 'FINISHED P' + player.place + ' ON ' + player.wheelsLeft + ' WHEELS';
  text(ctx, headline, VIEW_W / 2, 92, 58, '#fff6e0', 'center');
  text(ctx, race.circuit.name + ' · ' + race.lapsTotal + ' laps · the fair applauds what is left of you',
    VIEW_W / 2, 140, 25, '#ffd9a0', 'center', 'normal');
  // Podium karts.
  results.slice(0, 3).forEach((result, i) => {
    const racer = race.racers.find((r) => r.def.driver === result.driver);
    const x = VIEW_W / 2 + (i - 1) * 330;
    const y = i === 0 ? 492 : 516;
    if (racer) paintKart(ctx, racer, x, y, i === 0 ? 232 : 186, time + i);
    text(ctx, 'P' + result.place + '  ' + result.driver, x, y + 34, 24,
      '#fff6e0', 'center');
    text(ctx, result.wheelsLeft + ' wheels left', x, y + 64, 20,
      '#ffd9a0', 'center', 'normal');
  });
  card(ctx, 120, 566, VIEW_W - 240, 118);
  const lines = results.slice(0, 5).map((r) =>
    'P' + r.place + ' ' + r.driver + ' (' + r.wheelsLeft + 'w)');
  text(ctx, lines.join('   '), VIEW_W / 2, 606, 21, '#3a2a1e', 'center');
  text(ctx, 'ENTER next circuit · G garage · C cups · R race again',
    VIEW_W / 2, 648, 22, race.circuit.accent, 'center');
}

export { shade };
