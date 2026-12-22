// Pseudo-3D road renderer. The track is a loop of segments; each
// frame projects the segments ahead of the player, paints the road
// far to near with rumble strips and salt-pan shoulders, then draws
// dressing, item crates, loose wheels, projectiles and rival karts
// in depth order, and finally the player's own kart huge in the
// foreground — leaning on however many wheels it has left.

import { SEGMENT_LENGTH, ROAD_WIDTH } from './track.js';
import {
  paintSky, paintPan, paintKart, paintDressing, paintItemCrate,
  paintArch, paintLooseWheel, shade,
} from './paint.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const CAMERA_HEIGHT = 1150;
const CAMERA_DEPTH = 0.84;
const DRAW_SEGMENTS = 96;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(worldX, worldY, worldZ, cameraX, cameraY, cameraZ) {
  const dz = Math.max(1, worldZ - cameraZ);
  const scale = CAMERA_DEPTH / dz;
  return {
    scale,
    x: VIEW_W / 2 + scale * (worldX - cameraX) * VIEW_W / 2,
    y: VIEW_H / 2 - scale * (worldY - cameraY) * VIEW_H / 2,
    w: scale * ROAD_WIDTH * VIEW_W / 2,
  };
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function roadColours(circuit, index) {
  const light = Math.floor(index / 3) % 2 === 0;
  return {
    road: light ? '#6e5a4e' : '#655246',
    shoulder: light ? circuit.accent : '#fff2dc',
    lane: light ? 'rgba(255,242,220,0.85)' : 'rgba(255,242,220,0)',
    panBand: light ? 'rgba(255,255,255,0.10)' : 'rgba(160,110,70,0.10)',
  };
}

export function renderRace(ctx, race, time) {
  const { track, circuit, player } = race;
  const horizonY = VIEW_H * 0.46;
  const skyOffset = (player.progress * 0.004) % VIEW_W;
  paintSky(ctx, VIEW_W, VIEW_H, circuit, horizonY, skyOffset);
  paintPan(ctx, VIEW_W, VIEW_H, circuit, horizonY);

  const cameraZ = player.z - PLAYER_Z;
  const baseSegment = track.segmentAt(cameraZ);
  const basePercent = (((cameraZ % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = track.segmentAt(player.z);
  const playerPercent = (((player.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.y1 +
    (playerSegment.y2 - playerSegment.y1) * playerPercent;
  const cameraY = playerY + CAMERA_HEIGHT;
  const cameraZProjected = cameraZ < 0 ? cameraZ + track.trackLength : cameraZ;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  let maxY = VIEW_H;

  const projected = [];
  for (let n = 0; n < DRAW_SEGMENTS; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.count];
    const looped = seg.index < baseSegment.index;
    const fog = Math.pow(n / DRAW_SEGMENTS, 2) * 0.55;
    const z1 = seg.z + (looped ? track.trackLength : 0);
    const z2 = z1 + SEGMENT_LENGTH;
    const p1 = project(player.x * ROAD_WIDTH - x, seg.y1, z1,
      0, cameraY, cameraZProjected);
    const p2 = project(player.x * ROAD_WIDTH - x - dx, seg.y2, z2,
      0, cameraY, cameraZProjected);
    // project() already centres on the camera x we pass through
    // worldX offsetting; recompute screen x around the road centre.
    p1.x = VIEW_W / 2 + p1.scale * (x - player.x * ROAD_WIDTH) * VIEW_W / 2;
    p2.x = VIEW_W / 2 + p2.scale * (x + dx - player.x * ROAD_WIDTH) * VIEW_W / 2;
    x += dx;
    dx += seg.curve;
    seg.fog = fog;
    projected.push({ seg, p1, p2, clip: maxY, looped });
    if (p1.y >= maxY || p2.y >= p1.y) continue;
    const colours = roadColours(circuit, seg.index);
    // Salt-pan band, shoulders, road, lane dashes.
    ctx.fillStyle = colours.panBand;
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
    const r1 = p1.w * 1.16;
    const r2 = p2.w * 1.16;
    polygon(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y,
      p2.x + r2, p2.y, p2.x - r2, p2.y, colours.shoulder);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y,
      p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, colours.road);
    if (colours.lane !== 'rgba(255,242,220,0)') {
      const laneW1 = p1.w * 0.035;
      const laneW2 = p2.w * 0.035;
      for (const laneX of [-0.36, 0.36]) {
        polygon(ctx,
          p1.x + laneX * p1.w - laneW1, p1.y,
          p1.x + laneX * p1.w + laneW1, p1.y,
          p2.x + laneX * p2.w + laneW2, p2.y,
          p2.x + laneX * p2.w - laneW2, p2.y, colours.lane);
      }
    }
    if (seg.finish) paintFinishLine(ctx, p1, p2);
    if (fog > 0.02) {
      ctx.fillStyle = 'rgba(255,214,170,' + fog.toFixed(3) + ')';
      ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
    }
    maxY = p1.y;
  }

  // Depth-ordered world objects, far to near.
  for (let n = projected.length - 1; n >= 0; n--) {
    const { seg, p1, clip } = projected[n];
    // Near segments project below the screen, but karts and crates
    // on them still rise into frame — only skip truly off-screen.
    if (p1.y > VIEW_H + 280) continue;
    if (n > 6 && p1.y > clip + 4) continue;
    const scale = p1.scale;
    for (const sprite of seg.sprites) {
      const sx = p1.x + scale * sprite.offset * ROAD_WIDTH * VIEW_W / 2;
      const size = scale * 540000 * sprite.scale;
      if (size > 4) paintDressing(ctx, sprite.kind, sx, p1.y, size, sprite.seed, circuit.accent);
    }
    if (seg.cornerBoard) {
      paintCornerBoard(ctx, seg.cornerBoard, p1, circuit);
    }
    if (seg.arch) {
      const archW = p1.w * 2.5;
      const archH = archW * 0.44;
      if (archW > 30) {
        paintArch(ctx, p1.x, p1.y, archW, archH, circuit.accent,
          'EVERY HIT KNOCKS A WHEEL OFF');
      }
    }
    for (const crate of seg.crates) {
      const cx = p1.x + scale * crate.offset * ROAD_WIDTH * VIEW_W / 2;
      const size = scale * 190000;
      if (size > 5) paintItemCrate(ctx, cx, p1.y, size, time, crate.taken);
    }
    paintSlicksAndShots(ctx, race, seg, p1, time);
    paintRivalsOnSegment(ctx, race, seg, p1, time);
    paintLooseWheelsOnSegment(ctx, race, seg, p1, time);
  }

  // The player's kart, huge in the foreground, bouncing with speed.
  const speedFactor = Math.abs(player.speed) / 11800;
  const bounce = Math.sin(time * (10 + speedFactor * 16)) * 3 * speedFactor;
  const kartSize = 302;
  const kartX = VIEW_W / 2 + player.steer * 26 + player.drift * 40;
  const kartY = VIEW_H - 62 + bounce;
  if (player.boost > 0) paintBoostStreaks(ctx, time);
  paintKart(ctx, player, kartX, kartY, kartSize, time);
  return { horizonY, playerSegment };
}

function paintFinishLine(ctx, p1, p2) {
  const cells = 10;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < 2; j++) {
      const t0 = -1 + (i / cells) * 2;
      const t1 = -1 + ((i + 1) / cells) * 2;
      const yA = j === 0 ? p1.y : (p1.y + p2.y) / 2;
      const yB = j === 0 ? (p1.y + p2.y) / 2 : p2.y;
      const wA = j === 0 ? p1.w : (p1.w + p2.w) / 2;
      const wB = j === 0 ? (p1.w + p2.w) / 2 : p2.w;
      const xA = j === 0 ? p1.x : (p1.x + p2.x) / 2;
      const xB = j === 0 ? (p1.x + p2.x) / 2 : p2.x;
      polygon(ctx,
        xA + t0 * wA, yA, xA + t1 * wA, yA,
        xB + t1 * wB, yB, xB + t0 * wB, yB,
        (i + j) % 2 ? '#2e2a26' : '#fff6e0');
    }
  }
}

function paintCornerBoard(ctx, name, p1, circuit) {
  const size = p1.scale * 330000;
  if (size < 26) return;
  const x = p1.x + p1.scale * 1.85 * ROAD_WIDTH * VIEW_W / 2;
  const s = size / 100;
  ctx.save();
  ctx.translate(x, p1.y);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-3 * s, -44 * s, 6 * s, 44 * s);
  ctx.fillStyle = '#fff6e0';
  const boardW = Math.max(90 * s, name.length * 9.5 * s);
  ctx.fillRect(-boardW / 2, -86 * s, boardW, 42 * s);
  ctx.strokeStyle = circuit.accent;
  ctx.lineWidth = 4 * s;
  ctx.strokeRect(-boardW / 2, -86 * s, boardW, 42 * s);
  ctx.fillStyle = '#3a2a1e';
  ctx.font = 'bold ' + Math.round(19 * s) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.toUpperCase(), 0, -64 * s);
  ctx.restore();
}

function segmentScreenX(race, seg, p1, lateral) {
  return p1.x + p1.scale * lateral * ROAD_WIDTH * VIEW_W / 2;
}

function paintRivalsOnSegment(ctx, race, seg, p1, time) {
  for (const racer of race.racers) {
    if (racer.isPlayer) continue;
    const racerSeg = race.track.segmentAt(racer.z);
    if (racerSeg.index !== seg.index) continue;
    const x = segmentScreenX(race, seg, p1, racer.x);
    const size = p1.scale * 290000;
    if (size > 8) paintKart(ctx, racer, x, p1.y, size, time);
  }
}

function paintLooseWheelsOnSegment(ctx, race, seg, p1, time) {
  for (const wheel of race.looseWheels) {
    const wheelSeg = race.track.segmentAt(wheel.z);
    if (wheelSeg.index !== seg.index) continue;
    const x = segmentScreenX(race, seg, p1, wheel.x);
    const size = p1.scale * 170000;
    if (size > 6) paintLooseWheel(ctx, x, p1.y, size, time, wheel.bounce);
  }
}

function paintSlicksAndShots(ctx, race, seg, p1, time) {
  for (const slick of race.slicks) {
    if (race.track.segmentAt(slick.z).index !== seg.index) continue;
    const x = segmentScreenX(race, seg, p1, slick.x);
    const w = p1.scale * 150000;
    if (w < 4) continue;
    ctx.fillStyle = 'rgba(30,26,40,0.82)';
    ctx.beginPath();
    ctx.ellipse(x, p1.y, w, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,180,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.3, p1.y - w * 0.05, w * 0.4, w * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const shot of race.projectiles) {
    if (race.track.segmentAt(shot.z).index !== seg.index) continue;
    const x = segmentScreenX(race, seg, p1, shot.x);
    const r = Math.max(3, p1.scale * 60000);
    ctx.fillStyle = shot.kind === 'pepper' ? '#c8432b' : '#e8a0c8';
    ctx.beginPath(); ctx.arc(x, p1.y - r * 1.6, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, p1.y - r * 1.6);
    ctx.lineTo(x, p1.y - r * 0.4);
    ctx.stroke();
  }
}

function paintBoostStreaks(ctx, time) {
  ctx.strokeStyle = 'rgba(255,240,210,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    const y = 120 + ((i * 83 + Math.floor(time * 900)) % 520);
    const side = i % 2 ? 1 : -1;
    const x = VIEW_W / 2 + side * (430 + (i * 37) % 170);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 30, y + 74);
    ctx.stroke();
  }
}

export { shade };
