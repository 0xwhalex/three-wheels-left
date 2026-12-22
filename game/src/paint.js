// Painting: dawn sky, salt pan, fairground dressing and the karts
// themselves. Everything is drawn with canvas paths — no images —
// in a flat poster style with hard shadows: cream salt, indigo
// ranges, coral and brass karts, one huge sun. A kart is drawn from
// behind and slightly above, so its four spoked wheels, the lean
// when one is missing, and the sparks off a dragging corner all
// read at thumbnail size.

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

export function paintSky(ctx, w, h, circuit, horizonY, skyOffset) {
  const grad = ctx.createLinearGradient(0, 0, 0, horizonY * 1.15);
  grad.addColorStop(0, circuit.sky[0]);
  grad.addColorStop(0.55, circuit.sky[1]);
  grad.addColorStop(1, circuit.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, horizonY + 2);
  // The fair's sun: a huge low disc with a ring, off-centre.
  const sunX = w * 0.72 - skyOffset * 0.4;
  const sunY = horizonY * 0.62;
  ctx.fillStyle = 'rgba(255,236,190,0.35)';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.155, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,67,43,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.185, 0, Math.PI * 2); ctx.stroke();
  // Dawn clouds: flat bands with hard bottoms.
  ctx.fillStyle = 'rgba(255,240,214,0.75)';
  const clouds = [[0.08, 0.16, 0.3], [0.42, 0.1, 0.22], [0.82, 0.2, 0.26], [0.24, 0.3, 0.18]];
  for (const [cx, cy, cw] of clouds) {
    const x = ((cx * w - skyOffset * 0.7) % (w * 1.3) + w * 1.3) % (w * 1.3) - w * 0.15;
    const y = cy * horizonY;
    const width = cw * w;
    ctx.beginPath();
    ctx.ellipse(x, y, width * 0.5, h * 0.028, 0, 0, Math.PI * 2);
    ctx.ellipse(x + width * 0.22, y - h * 0.02, width * 0.3, h * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  paintRange(ctx, w, horizonY, skyOffset, '#4a4468', 0.34, 7);
  paintRange(ctx, w, horizonY, skyOffset * 1.6, '#5e4a5e', 0.22, 11);
}

function paintRange(ctx, w, horizonY, offset, colour, height, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 2);
  const peaks = 9;
  for (let i = 0; i <= peaks; i++) {
    const x = (i / peaks) * w - (offset % (w / peaks));
    const lift = ((Math.sin(i * seed * 1.7) + 1) / 2) * height + 0.08;
    ctx.lineTo(x - w / peaks / 2, horizonY - lift * horizonY);
    ctx.lineTo(x, horizonY + 2);
  }
  ctx.lineTo(w, horizonY + 2);
  ctx.closePath();
  ctx.fill();
  // Snow-light on the ridge line.
  ctx.strokeStyle = 'rgba(255,217,160,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function paintPan(ctx, w, h, circuit, horizonY) {
  ctx.fillStyle = circuit.pan;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  // Salt cracks: a deterministic web of pale lines.
  ctx.strokeStyle = 'rgba(160,130,90,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = horizonY + Math.pow(i / 26, 1.7) * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 90) {
      ctx.lineTo(x, y + Math.sin(x * 0.013 + i * 2.4) * (3 + i * 0.35));
    }
    ctx.stroke();
  }
  const warm = ctx.createLinearGradient(0, horizonY, 0, h);
  warm.addColorStop(0, 'rgba(232,144,106,0.28)');
  warm.addColorStop(1, 'rgba(200,120,70,0.05)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, horizonY, w, h - horizonY);
}

export function paintWheel(ctx, x, y, r, angle, hubColour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,26,20,0.9)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = Math.max(2, r * 0.11);
  for (let i = 0; i < 6; i++) {
    const a = angle + (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = hubColour;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// One kart from behind: wooden tub body, brass boiler, driver with
// helmet and flying scarf, number plate, exhaust puffs, and the
// wheels — present ones spinning, missing ones an empty axle stub
// with the body dropped toward that corner. `size` is the kart's
// width in pixels; `time` animates scarf, puffs and wheel spin.
export function paintKart(ctx, racer, x, y, size, time) {
  const def = racer.def;
  const s = size / 100;
  const lean = racer.lean || 0;
  const wobble = (racer.wobble || 0) * Math.sin(time * 26) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow, wider on the side that still has wheels.
  ctx.fillStyle = 'rgba(70,40,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(lean * 30 * s, 6 * s, 58 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(lean + wobble);
  const drop = (4 - racer.wheels) * 3.2 * s;
  ctx.translate(0, drop);

  const has = (corner) => !racer.lostWheels.includes(corner);
  const wheelR = 21 * s;
  const spin = time * (4 + Math.abs(racer.speed) / 900);
  // Rear wheels first, big and spoked, outside the body.
  for (const side of [-1, 1]) {
    const corner = side < 0 ? 'rear-left' : 'rear-right';
    const wx = side * 46 * s;
    const wy = -wheelR * 0.72;
    if (has(corner)) {
      paintWheel(ctx, wx, wy, wheelR, spin * (side < 0 ? 1 : 1), def.body);
    } else {
      // Empty axle stub and a dragging scrape of sparks.
      ctx.strokeStyle = '#5a4030';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(side * 30 * s, wy - 4 * s);
      ctx.lineTo(wx, wy + 6 * s);
      ctx.stroke();
      paintSparks(ctx, wx, 2 * s, s, time, side);
    }
  }
  // Front wheels peek out ahead of the tub.
  for (const side of [-1, 1]) {
    const corner = side < 0 ? 'front-left' : 'front-right';
    const wx = side * 38 * s;
    const wy = -34 * s;
    if (has(corner)) {
      paintWheel(ctx, wx, wy, wheelR * 0.62, spin, def.trim);
    } else {
      paintSparks(ctx, wx, -16 * s, s * 0.8, time, side);
    }
  }

  // Wooden tub body with plank lines and a brass band.
  const bodyGrad = ctx.createLinearGradient(0, -62 * s, 0, -6 * s);
  bodyGrad.addColorStop(0, shade(def.body, 34));
  bodyGrad.addColorStop(0.55, def.body);
  bodyGrad.addColorStop(1, shade(def.body, -42));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-42 * s, -10 * s);
  ctx.quadraticCurveTo(-46 * s, -48 * s, -30 * s, -58 * s);
  ctx.lineTo(30 * s, -58 * s);
  ctx.quadraticCurveTo(46 * s, -48 * s, 42 * s, -10 * s);
  ctx.quadraticCurveTo(0, 2 * s, -42 * s, -10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,36,24,0.55)';
  ctx.lineWidth = 2 * s;
  for (const px of [-26, -13, 0, 13, 26]) {
    ctx.beginPath();
    ctx.moveTo(px * s, -56 * s);
    ctx.quadraticCurveTo(px * 1.12 * s, -32 * s, px * 1.05 * s, -8 * s);
    ctx.stroke();
  }
  ctx.fillStyle = def.trim;
  ctx.fillRect(-43 * s, -34 * s, 86 * s, 7 * s);
  ctx.fillStyle = 'rgba(58,36,24,0.35)';
  ctx.fillRect(-43 * s, -27 * s, 86 * s, 2.4 * s);

  // Brass boiler and chimney behind the driver.
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.ellipse(24 * s, -62 * s, 11 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6428';
  ctx.fillRect(20 * s, -86 * s, 8 * s, 16 * s);
  ctx.fillStyle = '#5e4218';
  ctx.fillRect(18 * s, -90 * s, 12 * s, 5 * s);
  // Steam puffs drifting back.
  ctx.fillStyle = 'rgba(255,248,232,0.55)';
  for (let i = 0; i < 3; i++) {
    const phase = (time * 1.4 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc((24 + phase * 12) * s, (-92 - phase * 16) * s,
      (3 + phase * 4.5) * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Driver: shoulders, helmet, goggles strap, flying scarf.
  ctx.fillStyle = shade(def.scarf, -18);
  ctx.beginPath();
  ctx.ellipse(-4 * s, -60 * s, 19 * s, 14 * s, 0, Math.PI, 0);
  ctx.fill();
  const scarfWave = Math.sin(time * 9 + x * 0.01) * 4 * s;
  ctx.fillStyle = def.scarf;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -78 * s);
  ctx.quadraticCurveTo(-34 * s, (-84 + scarfWave / s) * s, -48 * s, -70 * s + scarfWave);
  ctx.quadraticCurveTo(-32 * s, -66 * s, -14 * s, -68 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(-4 * s, -80 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.body;
  ctx.beginPath(); ctx.arc(-4 * s, -84 * s, 14 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-18 * s, -86 * s, 28 * s, 4.5 * s);
  ctx.fillStyle = def.trim;
  ctx.beginPath(); ctx.arc(-4 * s, -92 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-17 * s, -79 * s); ctx.lineTo(9 * s, -79 * s);
  ctx.stroke();

  // Number plate on the tail.
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.arc(0, -20 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 2.4 * s;
  ctx.stroke();
  ctx.fillStyle = '#3a2a1e';
  ctx.font = 'bold ' + Math.round(17 * s) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const number = (racer.place || 1);
  ctx.fillText(String(number), 0, -19 * s);

  // Shield bubble / mirror charm ring.
  if (racer.shield) {
    ctx.strokeStyle = racer.shield === 'bubble'
      ? 'rgba(150,220,255,0.85)' : 'rgba(255,230,160,0.9)';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.ellipse(0, -48 * s, 62 * s, 56 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(190,235,255,0.13)';
    ctx.fill();
  }
  // Boost flames from the boiler pipe.
  if (racer.boost > 0) {
    const flicker = 0.8 + Math.sin(time * 40) * 0.25;
    ctx.fillStyle = 'rgba(255,150,50,0.9)';
    ctx.beginPath();
    ctx.moveTo(-14 * s, -8 * s);
    ctx.lineTo(0, (26 * flicker) * s);
    ctx.lineTo(14 * s, -8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,120,0.95)';
    ctx.beginPath();
    ctx.moveTo(-7 * s, -8 * s);
    ctx.lineTo(0, (15 * flicker) * s);
    ctx.lineTo(7 * s, -8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function paintSparks(ctx, x, y, s, time, side) {
  ctx.strokeStyle = 'rgba(255,190,70,0.95)';
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + side * (0.3 + ((i * 37 + Math.floor(time * 18)) % 10) / 14);
    const len = (9 + ((i * 53 + Math.floor(time * 24)) % 16)) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.abs(Math.sin(a)) * len * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,230,150,0.9)';
  ctx.beginPath(); ctx.arc(x, y, 3.4 * s, 0, Math.PI * 2); ctx.fill();
}

export function paintLooseWheel(ctx, x, y, size, time, bounce) {
  const lift = Math.abs(Math.sin(time * 7)) * bounce * size * 0.5;
  ctx.fillStyle = 'rgba(70,40,30,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.1, size * 0.5, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  paintWheel(ctx, x, y - lift - size * 0.42, size * 0.46, time * 9, '#c8432b');
}

// Roadside fairground dressing, drawn at a projected scale.
// `size` is roughly the sprite height in pixels; the base sits at
// (x, y). Kinds come from track.js DRESSING.
export function paintDressing(ctx, kind, x, y, size, seed, accent) {
  const s = size / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(70,40,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 34 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  const pick = (arr) => arr[seed % arr.length];
  if (kind === 'wheel-stack') {
    paintWheel(ctx, -16 * s, -18 * s, 19 * s, seed, accent);
    paintWheel(ctx, 15 * s, -18 * s, 19 * s, seed + 2, '#8a5a34');
    paintWheel(ctx, 0, -48 * s, 17 * s, seed + 4, '#c9973f');
  } else if (kind === 'tent') {
    const colour = pick([accent, '#2e6e7a', '#b8862b', '#7a4a8a']);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-52 * s, 0); ctx.lineTo(0, -78 * s); ctx.lineTo(52 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,224,0.85)';
    ctx.beginPath();
    ctx.moveTo(-18 * s, 0); ctx.lineTo(0, -78 * s); ctx.lineTo(18 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a1e';
    ctx.beginPath();
    ctx.moveTo(-11 * s, 0); ctx.lineTo(0, -34 * s); ctx.lineTo(11 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(0, -78 * s); ctx.lineTo(0, -96 * s); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -96 * s); ctx.lineTo(24 * s, -90 * s); ctx.lineTo(0, -84 * s);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'banner-pole' || kind === 'flag-string') {
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -104 * s); ctx.stroke();
    const colours = [accent, '#d98a1f', '#2e6e7a', '#7a4a8a', '#3e7a4e'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = colours[(seed + i) % colours.length];
      const fy = (-100 + i * 13) * s;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(30 * s, fy + 6 * s);
      ctx.lineTo(0, fy + 12 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'salt-pillar') {
    ctx.fillStyle = '#f6ecd4';
    ctx.beginPath();
    ctx.moveTo(-20 * s, 0);
    ctx.lineTo(-9 * s, -92 * s);
    ctx.lineTo(4 * s, -108 * s);
    ctx.lineTo(17 * s, -70 * s);
    ctx.lineTo(22 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(200,150,100,0.45)';
    ctx.beginPath();
    ctx.moveTo(4 * s, -108 * s);
    ctx.lineTo(17 * s, -70 * s);
    ctx.lineTo(22 * s, 0);
    ctx.lineTo(6 * s, 0);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'dead-tree') {
    ctx.strokeStyle = '#4a3628';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4 * s, -50 * s, -2 * s, -84 * s); ctx.stroke();
    ctx.lineWidth = 4 * s;
    const branches = [[-2, -84, -34, -108], [-2, -84, 26, -112], [0, -58, -30, -76], [2, -66, 32, -82]];
    for (const [x1, y1, x2, y2] of branches) {
      ctx.beginPath();
      ctx.moveTo(x1 * s, y1 * s);
      ctx.quadraticCurveTo((x1 + x2) / 2 * s, (y1 - 12) * s, x2 * s, y2 * s);
      ctx.stroke();
    }
    // One last apple, painted gold.
    ctx.fillStyle = '#d98a1f';
    ctx.beginPath(); ctx.arc(26 * s, -106 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'barrels') {
    for (const [bx, tone] of [[-22, '#8a5a34'], [4, '#a06a3a'], [28, '#7a4e2c']]) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.ellipse(bx * s, -24 * s, 17 * s, 25 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a3628';
      ctx.lineWidth = 3 * s;
      for (const by of [-40, -24, -8]) {
        ctx.beginPath();
        ctx.ellipse(bx * s, by * s, 17 * s, 5 * s, 0, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (kind === 'lamp') {
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -88 * s); ctx.stroke();
    ctx.fillStyle = 'rgba(255,210,120,0.35)';
    ctx.beginPath(); ctx.arc(0, -94 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(0, -94 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3a44';
    ctx.beginPath();
    ctx.moveTo(-13 * s, -102 * s); ctx.lineTo(0, -114 * s); ctx.lineTo(13 * s, -102 * s);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'crate-stack') {
    ctx.fillStyle = '#b07a42';
    ctx.fillRect(-30 * s, -34 * s, 34 * s, 34 * s);
    ctx.fillRect(2 * s, -30 * s, 30 * s, 30 * s);
    ctx.fillRect(-16 * s, -64 * s, 32 * s, 30 * s);
    ctx.strokeStyle = '#6e4a26';
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(-30 * s, -34 * s, 34 * s, 34 * s);
    ctx.strokeRect(2 * s, -30 * s, 30 * s, 30 * s);
    ctx.strokeRect(-16 * s, -64 * s, 32 * s, 30 * s);
  } else {
    // anvil-sign: a painted board on posts.
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(-26 * s, -52 * s, 6 * s, 52 * s);
    ctx.fillRect(20 * s, -52 * s, 6 * s, 52 * s);
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(-40 * s, -92 * s, 80 * s, 44 * s);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4 * s;
    ctx.strokeRect(-40 * s, -92 * s, 80 * s, 44 * s);
    paintWheel(ctx, 0, -70 * s, 16 * s, seed, accent);
  }
  ctx.restore();
}

export function paintItemCrate(ctx, x, y, size, time, taken) {
  if (taken > 0) return;
  const s = size / 100;
  const bob = Math.sin(time * 3 + x * 0.02) * 5 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(70,40,30,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, -bob + 4 * s, 26 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  const glow = ctx.createRadialGradient(0, -30 * s, 4 * s, 0, -30 * s, 52 * s);
  glow.addColorStop(0, 'rgba(255,220,130,0.55)');
  glow.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, -30 * s, 52 * s, 0, Math.PI * 2); ctx.fill();
  // A little wooden crate with a painted wheel and a question of
  // what is inside: spare, pepper, spring — the fair decides.
  ctx.fillStyle = '#c98a4a';
  ctx.fillRect(-27 * s, -58 * s, 54 * s, 54 * s);
  ctx.fillStyle = '#e0a55c';
  ctx.fillRect(-27 * s, -58 * s, 54 * s, 12 * s);
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 4 * s;
  ctx.strokeRect(-27 * s, -58 * s, 54 * s, 54 * s);
  ctx.beginPath();
  ctx.moveTo(-27 * s, -58 * s); ctx.lineTo(27 * s, -4 * s);
  ctx.moveTo(27 * s, -58 * s); ctx.lineTo(-27 * s, -4 * s);
  ctx.stroke();
  paintWheel(ctx, 0, -31 * s, 15 * s, time * 2, '#c8432b');
  ctx.restore();
}

export function paintArch(ctx, x, y, width, height, accent, text) {
  const s = width / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-52 * s, -height, 7 * s, height);
  ctx.fillRect(45 * s, -height, 7 * s, height);
  // Chequered banner across the top.
  const bannerH = height * 0.24;
  const cells = 12;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#2e2a26' : '#fff6e0';
      ctx.fillRect((-54 + i * 9) * s, -height + j * bannerH / 2, 9 * s, bannerH / 2);
    }
  }
  ctx.fillStyle = accent;
  ctx.fillRect(-54 * s, -height + bannerH, 108 * s, bannerH * 0.92);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold ' + Math.round(bannerH * 0.52) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -height + bannerH * 1.46);
  // Bunting under the banner.
  const colours = [accent, '#d98a1f', '#2e6e7a', '#7a4a8a'];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = colours[i % colours.length];
    const bx = (-48 + i * 12) * s;
    ctx.beginPath();
    ctx.moveTo(bx, -height + bannerH * 1.92);
    ctx.lineTo(bx + 11 * s, -height + bannerH * 1.92);
    ctx.lineTo(bx + 5.5 * s, -height + bannerH * 2.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
