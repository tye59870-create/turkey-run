// Turkey Run — the renderer. One file, one job: draw the world on a
// canvas. Every sprite is drawn in code (no image files), in a warm
// autumn palette, with a parallax farm that changes by stage.

import { VIEW, GROUND_Y, GROUND_H, PLAYER_X, FARMER, STAGES, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.font = `${bold ? '700' : '400'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(2, size / 7);
  ctx.strokeStyle = 'rgba(40, 16, 8, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- the farm

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
  // Low sun, big and warm.
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(VIEW.width - 190, 150, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(VIEW.width - 190, 150, 64, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly with time.
  ctx.fillStyle = 'rgba(255, 220, 190, 0.5)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 260 + world.time * 6) % (VIEW.width + 220)) - 110;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, world) {
  const far = (world.distance * 0.15) % 480;
  const near = (world.distance * 0.35) % 480;
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = -480; x <= VIEW.width + 480; x += 60) {
    ctx.lineTo(x - far, GROUND_Y - 62 - Math.sin((x - far) * 0.008) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = -480; x <= VIEW.width + 480; x += 60) {
    ctx.lineTo(x - near, GROUND_Y - 30 - Math.sin((x - near) * 0.011 + 2) * 16);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Trees on the near hill.
  ctx.fillStyle = COLORS.treeDark;
  for (let i = 0; i < 7; i++) {
    const tx = ((i * 173 - near * 1.4) % (VIEW.width + 200) + VIEW.width + 200) % (VIEW.width + 200) - 100;
    const ty = GROUND_Y - 30 - Math.sin((tx + near) * 0.011 + 2) * 16;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 52);
    ctx.lineTo(tx - 22, ty);
    ctx.lineTo(tx + 22, ty);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx - 3, ty, 6, 10);
  }
}

function drawMidground(ctx, world) {
  const stage = world.stageIndex;
  const off = world.distance * 0.6;
  if (stage === 0) {
    // The farmyard: a red barn and a fence line.
    const barnX = VIEW.width - ((off + 260) % 1100);
    drawBarn(ctx, barnX, GROUND_Y);
    ctx.fillStyle = '#6b4423';
    for (let x = -((off) % 90); x < VIEW.width; x += 90) {
      ctx.fillRect(x, GROUND_Y - 34, 6, 34);
    }
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, GROUND_Y - 30, VIEW.width, 5);
    ctx.fillRect(0, GROUND_Y - 16, VIEW.width, 5);
  } else if (stage === 1) {
    // The cornfield: tall stalks in rows.
    for (let x = -((off) % 46); x < VIEW.width; x += 46) {
      const h = 84 + Math.sin(x * 0.05) * 14;
      ctx.strokeStyle = COLORS.cornDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x + 4, GROUND_Y - h);
      ctx.stroke();
      ctx.fillStyle = COLORS.corn;
      ctx.beginPath();
      ctx.ellipse(x + 8, GROUND_Y - h + 22, 7, 18, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a9a3a';
      ctx.beginPath();
      ctx.ellipse(x - 8, GROUND_Y - h + 34, 12, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // The kitchen: the farmhouse with a smoking chimney.
    const houseX = VIEW.width - ((off + 120) % 1100);
    drawHouse(ctx, houseX, GROUND_Y, world.time);
  }
}

function drawBarn(ctx, x, groundY) {
  ctx.fillStyle = COLORS.barn;
  ctx.fillRect(x, groundY - 120, 150, 120);
  ctx.fillStyle = COLORS.barnRoof;
  ctx.beginPath();
  ctx.moveTo(x - 12, groundY - 118);
  ctx.lineTo(x + 75, groundY - 168);
  ctx.lineTo(x + 162, groundY - 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3620';
  ctx.fillRect(x + 55, groundY - 72, 40, 72);
  ctx.strokeStyle = '#e8c56a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 55, groundY - 72);
  ctx.lineTo(x + 95, groundY);
  ctx.moveTo(x + 95, groundY - 72);
  ctx.lineTo(x + 55, groundY);
  ctx.stroke();
  ctx.fillStyle = '#f2e3c9';
  ctx.fillRect(x + 18, groundY - 100, 22, 22);
  ctx.fillRect(x + 110, groundY - 100, 22, 22);
}

function drawHouse(ctx, x, groundY, time) {
  ctx.fillStyle = COLORS.house;
  ctx.fillRect(x, groundY - 104, 170, 104);
  ctx.fillStyle = '#7a4a28';
  ctx.beginPath();
  ctx.moveTo(x - 10, groundY - 102);
  ctx.lineTo(x + 85, groundY - 146);
  ctx.lineTo(x + 180, groundY - 102);
  ctx.closePath();
  ctx.fill();
  // Chimney with smoke.
  ctx.fillStyle = '#8a6a5a';
  ctx.fillRect(x + 128, groundY - 168, 22, 66);
  ctx.fillStyle = 'rgba(240, 235, 225, 0.55)';
  for (let i = 0; i < 3; i++) {
    const sy = groundY - 176 - ((time * 22 + i * 26) % 78);
    const sx = x + 139 + Math.sin(time + i * 2) * 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 7 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // A warm kitchen window.
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x + 20, groundY - 78, 30, 30);
  ctx.fillRect(x + 110, groundY - 78, 30, 30);
  ctx.strokeStyle = '#5d3620';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 20, groundY - 78, 30, 30);
  ctx.strokeRect(x + 110, groundY - 78, 30, 30);
}

function drawGround(ctx, world) {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, GROUND_H);
  ctx.fillStyle = COLORS.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 8);
  // Grass tufts scroll with the world.
  const off = world.distance % 52;
  ctx.strokeStyle = COLORS.grass;
  ctx.lineWidth = 2;
  for (let x = -off; x < VIEW.width; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.lineTo(x - 4, GROUND_Y - 6);
    ctx.moveTo(x + 5, GROUND_Y + 4);
    ctx.lineTo(x + 8, GROUND_Y - 7);
    ctx.stroke();
  }
  // Pebbles.
  ctx.fillStyle = 'rgba(60, 35, 18, 0.5)';
  for (let x = -((world.distance * 1.0) % 130); x < VIEW.width; x += 130) {
    ctx.beginPath();
    ctx.ellipse(x + 40, GROUND_Y + 52, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, world) {
  if (world.gate === null) return;
  const gx = world.gate.x;
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(gx - 8, GROUND_Y - 190, 14, 190);
  ctx.fillRect(gx + 96, GROUND_Y - 190, 14, 190);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(gx - 18, GROUND_Y - 204, 140, 18);
  ctx.fillStyle = '#2f4a2a';
  ctx.beginPath();
  ctx.ellipse(gx + 44, GROUND_Y - 230, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'FOREST', gx + 44, GROUND_Y - 222, 15, '#f2e3c9', 'center');
  text(ctx, 'FREEDOM →', gx + 44, GROUND_Y - 120, 15, '#ffd98a', 'center');
}

// ---------------------------------------------------------------- sprites

function drawTurkey(ctx, world) {
  const p = world.player;
  const x = p.x;
  const y = p.y;
  const w = p.width;
  const h = p.height;
  const blink = world.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const wideEyed = world.danger < FARMER.nearDistance;
  const sprinting = world.speed > 340 && p.onGround;

  ctx.save();
  ctx.translate(x, y);
  if (sprinting) ctx.rotate(-0.06);

  // Tail feathers, fanning behind.
  ctx.fillStyle = COLORS.turkeyDark;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(10, h * 0.42);
    ctx.rotate(-0.5 + i * 0.32 + Math.sin(world.time * 6 + i) * 0.05);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.featherGold;
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(12, h * 0.42);
    ctx.rotate(-0.5 + i * 0.4);
    ctx.beginPath();
    ctx.ellipse(-12, 0, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: running alternately on the ground, tucked tight in the air,
  // hidden when ducking.
  ctx.strokeStyle = '#e07830';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (!p.ducking) {
    if (p.onGround) {
      const swing = Math.sin(p.runPhase * 10) * 9;
      const groundLocal = GROUND_Y - y;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h - 6);
      ctx.lineTo(w * 0.42 + swing, groundLocal);
      ctx.moveTo(w * 0.58, h - 6);
      ctx.lineTo(w * 0.58 - swing, groundLocal);
      ctx.stroke();
    } else {
      // Tucked: two short legs folded back under the body.
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h - 8);
      ctx.lineTo(w * 0.34, h + 6);
      ctx.moveTo(w * 0.58, h - 8);
      ctx.lineTo(w * 0.5, h + 6);
      ctx.stroke();
    }
  }

  // Body: a plump ellipse.
  ctx.fillStyle = COLORS.turkey;
  ctx.beginPath();
  ctx.ellipse(w * 0.46, h * 0.58, w * 0.44, h * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.66, w * 0.26, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing: flaps when jumping, tucked when ducking.
  const flap = p.onGround ? Math.sin(p.runPhase * 10) * 0.25 : -0.7;
  ctx.save();
  ctx.translate(w * 0.42, h * 0.5);
  ctx.rotate(flap);
  ctx.fillStyle = COLORS.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.26, h * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head, beak, wattle, eye.
  const hx = w * 0.8;
  const hy = h * 0.16;
  ctx.fillStyle = COLORS.turkey;
  ctx.beginPath();
  ctx.arc(hx, hy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e07830';
  ctx.beginPath();
  ctx.moveTo(hx + 8, hy - 2);
  ctx.lineTo(hx + 22, hy + 3);
  ctx.lineTo(hx + 8, hy + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(hx + 10, hy + 11, 4, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  const eyeR = wideEyed ? 6.5 : 4.5;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(hx + 3, hy - 4, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(hx + 5, hy - 4, wideEyed ? 2 : 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;

  // Sprint lines.
  if (sprinting) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ly = y + 8 + i * 16;
      const lx = x - 12 - ((world.time * 500 + i * 40) % 60);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 26, ly);
      ctx.stroke();
    }
  }
}

function drawFarmer(ctx, world) {
  const danger = world.danger;
  // His reaching hand is `danger` pixels behind the turkey's tail.
  const handX = PLAYER_X - danger;
  const w = 56;
  const h = 108;
  const x = handX - w;
  const groundY = GROUND_Y;
  const y = groundY - h;
  const near = danger < FARMER.nearDistance;
  const frozen = world.freezeActive;
  const phase = world.time * 11;

  ctx.save();
  ctx.translate(x, y);
  if (near && !frozen) ctx.rotate(0.1);

  // Legs: overalls, running.
  ctx.strokeStyle = COLORS.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (frozen) {
    ctx.beginPath();
    ctx.moveTo(20, 62);
    ctx.lineTo(16, h);
    ctx.moveTo(38, 62);
    ctx.lineTo(42, h);
    ctx.stroke();
  } else {
    const swing = Math.sin(phase) * 13;
    ctx.beginPath();
    ctx.moveTo(20, 62);
    ctx.lineTo(16 + swing, h);
    ctx.moveTo(38, 62);
    ctx.lineTo(42 - swing, h);
    ctx.stroke();
  }
  // Body: red shirt and blue overalls.
  ctx.fillStyle = COLORS.farmerShirt;
  roundRect(ctx, 10, 26, 38, 42, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.farmerOveralls;
  ctx.fillRect(14, 52, 30, 18);
  // Apron.
  ctx.fillStyle = '#f2e3c9';
  ctx.fillRect(20, 40, 20, 26);
  // Arms: reaching for the turkey, or raised while staring.
  ctx.strokeStyle = COLORS.farmerShirt;
  ctx.lineWidth = 7;
  if (frozen) {
    ctx.beginPath();
    ctx.moveTo(44, 34);
    ctx.lineTo(58, 8);
    ctx.stroke();
  } else {
    const reach = Math.sin(phase) * 5;
    ctx.beginPath();
    ctx.moveTo(42, 34);
    ctx.lineTo(58, 44 + reach);
    ctx.moveTo(14, 34);
    ctx.lineTo(2, 48 - reach);
    ctx.stroke();
  }
  // Head, beard, hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(29, 14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e3d3';
  ctx.beginPath();
  ctx.arc(29, 22, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = COLORS.farmerHat;
  ctx.beginPath();
  ctx.ellipse(29, 6, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(17, -8, 24, 12);
  ctx.restore();

  // The "!" while he stares, and a "?" while he searches.
  if (frozen) {
    const bob = Math.sin(world.time * 8) * 3;
    text(ctx, '!', x + w / 2, y - 18 + bob, 34, '#ffd23e', 'center');
    text(ctx, 'FREEZE!', VIEW.width / 2, 96, 30, '#ffd23e', 'center');
    text(ctx, "don't move a feather…", VIEW.width / 2, 124, 17, '#fff', 'center');
  } else if (danger < 60) {
    text(ctx, '!', x + w / 2, y - 14, 30, '#ff6b5e', 'center');
  }
}

function drawDog(ctx, o, world) {
  const ox = o.x + o.patrol;
  const oy = o.y;
  // Sight cone: a translucent wedge in front of the dog.
  if (o.facingLeft && !o.barked) {
    ctx.fillStyle = 'rgba(255, 210, 62, 0.16)';
    ctx.beginPath();
    ctx.moveTo(ox + 6, oy + 12);
    ctx.lineTo(ox - 150, oy - 26);
    ctx.lineTo(ox - 150, oy + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(ox, oy);
  if (!o.facingLeft) ctx.scale(-1, 1);
  // Tail, wagging.
  const wag = Math.sin(world.time * 12) * 0.4;
  ctx.strokeStyle = COLORS.dogDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.lineTo(-34, -6 + wag * 10);
  ctx.stroke();
  // Body and head.
  ctx.fillStyle = COLORS.dog;
  ctx.beginPath();
  ctx.ellipse(0, 16, 28, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(26, 6, 11, 0, Math.PI * 2);
  ctx.fill();
  // Floppy ear and snout.
  ctx.fillStyle = COLORS.dogDark;
  ctx.beginPath();
  ctx.ellipse(20, 2, 6, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.dogDark;
  ctx.beginPath();
  ctx.ellipse(36, 10, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs, trotting.
  ctx.strokeStyle = COLORS.dogDark;
  ctx.lineWidth = 4;
  const trot = Math.sin(world.time * 14) * 5;
  ctx.beginPath();
  ctx.moveTo(-16, 26);
  ctx.lineTo(-16 + trot, 34);
  ctx.moveTo(16, 26);
  ctx.lineTo(16 - trot, 34);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx, o, world) {
  switch (o.kind) {
    case 'fence': {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(o.x, o.y, 6, o.h);
      ctx.fillRect(o.x + o.w - 6, o.y, 6, o.h);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(o.x - 4, o.y + 8, o.w + 8, 7);
      ctx.fillRect(o.x - 4, o.y + 28, o.w + 8, 7);
      break;
    }
    case 'hay': {
      // A bale on a low frame: the gap underneath is the duck-under lane.
      ctx.fillStyle = '#5d3620';
      ctx.fillRect(o.x + 4, GROUND_Y - 10, 8, 10);
      ctx.fillRect(o.x + o.w - 12, GROUND_Y - 10, 8, 10);
      ctx.fillStyle = COLORS.hay;
      roundRect(ctx, o.x, GROUND_Y - o.h, o.w, o.h - o.gap, 16);
      ctx.fill();
      ctx.strokeStyle = COLORS.hayDark;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x + 8, GROUND_Y - o.h + 12 + i * 11);
        ctx.lineTo(o.x + o.w - 8, GROUND_Y - o.h + 12 + i * 11);
        ctx.stroke();
      }
      break;
    }
    case 'pumpkin': {
      ctx.save();
      ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
      ctx.rotate(o.roll);
      ctx.fillStyle = COLORS.pumpkin;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.pumpkinDark;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 8, 0, 7, 21, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#2f4a2a';
      ctx.fillRect(-3, -28, 6, 10);
      // A cheeky jack-o'-lantern face.
      ctx.fillStyle = '#2a1608';
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-6, -12);
      ctx.lineTo(-2, -5);
      ctx.closePath();
      ctx.moveTo(12, -6);
      ctx.lineTo(6, -12);
      ctx.lineTo(2, -5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 6, 7, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'oven': {
      const flicker = 0.75 + Math.sin(world.time * 13) * 0.15 + Math.sin(world.time * 29) * 0.1;
      ctx.fillStyle = COLORS.oven;
      roundRect(ctx, o.x, o.y, o.w, o.h, 8);
      ctx.fill();
      ctx.fillStyle = '#2a2a32';
      ctx.fillRect(o.x + o.w - 24, o.y - 26, 16, 26);
      // Glowing door with fire inside.
      ctx.fillStyle = `rgba(255, 122, 42, ${flicker})`;
      roundRect(ctx, o.x + 14, o.y + 26, o.w - 28, o.h - 40, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(o.x + 26, o.y + o.h - 16);
      ctx.quadraticCurveTo(o.x + 34, o.y + 40, o.x + 44, o.y + o.h - 16);
      ctx.quadraticCurveTo(o.x + 54, o.y + 44, o.x + 64, o.y + o.h - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9c9d4';
      ctx.fillRect(o.x + 8, o.y + 8, o.w - 16, 6);
      break;
    }
    case 'knife': {
      const px = o.x + o.w / 2;
      const py = o.pivotY;
      const tipX = px + Math.sin(o.angle) * o.bladeLen;
      const tipY = py + Math.cos(o.angle) * o.bladeLen;
      // A wooden beam it hangs from.
      ctx.strokeStyle = '#5d3620';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px - 40, py - 6);
      ctx.lineTo(px + 40, py - 6);
      ctx.stroke();
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(o.angle);
      // Handle, then the long blade.
      ctx.fillStyle = '#6b4423';
      roundRect(ctx, -5, 0, 10, 26, 4);
      ctx.fill();
      const blade = ctx.createLinearGradient(0, 26, 0, o.bladeLen);
      blade.addColorStop(0, '#f4f7fb');
      blade.addColorStop(1, '#9fb0c3');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.moveTo(-7, 26);
      ctx.lineTo(7, 26);
      ctx.lineTo(0, o.bladeLen);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // A glint at the tip.
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dog':
      drawDog(ctx, o, world);
      break;
    default:
      break;
  }
}

function drawPickup(ctx, pk, world) {
  const bobY = pk.y + Math.sin(pk.bob) * 4;
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(pk.x + 15, bobY + 15, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a521';
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.arc(pk.x + 9 + j * 4, bobY + 7 + i * 6, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#7a9a3a';
    ctx.beginPath();
    ctx.ellipse(pk.x + 15, bobY + 28, 12, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (pk.kind === 'feather') {
    const glow = 0.35 + Math.sin(world.time * 5 + pk.bob) * 0.2;
    ctx.fillStyle = `rgba(242, 193, 78, ${glow})`;
    ctx.beginPath();
    ctx.arc(pk.x + 15, bobY + 17, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.featherGold;
    ctx.beginPath();
    ctx.ellipse(pk.x + 15, bobY + 17, 7, 15, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pk.x + 15, bobY + 4);
    ctx.lineTo(pk.x + 15, bobY + 32);
    ctx.stroke();
  } else if (pk.kind === 'pie') {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(pk.x + 17, bobY + 22, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(pk.x + 4, bobY + 20);
    ctx.lineTo(pk.x + 30, bobY + 20);
    ctx.lineTo(pk.x + 17, bobY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8c56a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pk.x + 4, bobY + 20);
    ctx.lineTo(pk.x + 17, bobY + 2);
    ctx.lineTo(pk.x + 30, bobY + 20);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- HUD and screens

function drawLives(ctx, world) {
  for (let i = 0; i < 3; i++) {
    const lx = 22 + i * 30;
    const ly = 92;
    ctx.globalAlpha = i < world.lives ? 1 : 0.25;
    ctx.fillStyle = COLORS.featherGold;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 12);
    ctx.lineTo(lx, ly + 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, world) {
  text(ctx, `SCORE ${Math.floor(world.score)}`, 18, 34, 26, '#fff');
  text(ctx, `${Math.floor(world.distanceMetres)} m  ·  Stage ${world.stageIndex + 1}: ${STAGES[world.stageIndex].name}`, 18, 60, 15, '#ffd98a', 'left', false);
  drawLives(ctx, world);
  // Stamina bar.
  ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
  roundRect(ctx, 18, 108, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.stamina > 25 ? '#7ac74f' : '#e07830';
  const sw = 130 * (world.stamina / 100);
  if (sw > 2) {
    roundRect(ctx, 18, 108, sw, 12, 6);
    ctx.fill();
  }
  text(ctx, 'SPRINT', 154, 119, 11, '#fff', 'left', false);
  // Best score, top right.
  text(ctx, `BEST ${world.best}`, VIEW.width - 18, 34, 18, '#ffd98a', 'right');
  text(ctx, 'M mute', VIEW.width - 18, 58, 13, 'rgba(255,255,255,0.75)', 'right', false);
  // Danger meter: the farmer closing in from the left.
  const mw = 220;
  const mx = VIEW.width / 2 - mw / 2;
  const my = 18;
  ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
  roundRect(ctx, mx, my, mw, 16, 8);
  ctx.fill();
  const closeness = 1 - world.danger / FARMER.maxDanger;
  const fillW = Math.max(0, Math.min(1, closeness)) * mw;
  ctx.fillStyle = closeness > 0.7 ? '#ff4b3e' : closeness > 0.45 ? '#ff9a3e' : '#c65d3b';
  if (fillW > 2) {
    roundRect(ctx, mx, my, fillW, 16, 8);
    ctx.fill();
  }
  text(ctx, 'FARMER', mx + mw / 2, my + 34, 11, '#fff', 'center', false);
  // Stage banner.
  if (world.banner !== null) {
    const a = Math.min(1, world.banner.time);
    ctx.globalAlpha = a;
    text(ctx, world.banner.text, VIEW.width / 2, 170, 34, '#ffd98a', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawPopups(ctx, world) {
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.min(1, popup.life);
    text(ctx, popup.text, popup.x, popup.y, 18, popup.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30, 12, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'TURKEY RUN', VIEW.width / 2, 148, 72, '#ffd98a', 'center');
  text(ctx, 'No Roast For Me!', VIEW.width / 2, 196, 30, '#fff', 'center');
  text(ctx, 'Giblet the turkey is running from Thanksgiving dinner.', VIEW.width / 2, 236, 17, '#ffe9c9', 'center', false);
  text(ctx, 'Farmer Bramwell and his dog Biscuit are right behind him.', VIEW.width / 2, 260, 17, '#ffe9c9', 'center', false);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'Press Enter or click to start', VIEW.width / 2, 320, 24, '#fff', 'center');
  text(ctx, 'Space / ↑ / W — jump      ↓ / S — duck      Shift — sprint', VIEW.width / 2, 366, 16, '#ffd98a', 'center', false);
  text(ctx, 'When the farmer shows ! — FREEZE. Do not move a feather.', VIEW.width / 2, 392, 16, '#ffd98a', 'center', false);
  text(ctx, 'Jump the fences, pumpkins and oven. Duck under the hay and the knife.', VIEW.width / 2, 418, 16, '#ffd98a', 'center', false);
  text(ctx, 'Reach the forest gate and Giblet is FREE RANGE.', VIEW.width / 2, 444, 16, '#ffd98a', 'center', false);
  if (world.best > 0) text(ctx, `Best score: ${world.best}`, VIEW.width / 2, 486, 17, '#fff', 'center');
}

function drawEnd(ctx, world) {
  const escaped = world.screen === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(60, 40, 8, 0.55)' : 'rgba(40, 8, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (escaped) {
    text(ctx, 'FREE RANGE!', VIEW.width / 2, 190, 64, '#ffd98a', 'center');
    text(ctx, 'Giblet made it to the forest. No roast tonight!', VIEW.width / 2, 238, 20, '#fff', 'center', false);
  } else {
    text(ctx, 'Thanksgiving Dinner…', VIEW.width / 2, 190, 56, '#ff9a8a', 'center');
    text(ctx, 'Farmer Bramwell caught Giblet. The oven wins this time.', VIEW.width / 2, 238, 20, '#fff', 'center', false);
  }
  text(ctx, `Score ${Math.floor(world.score)}   ·   ${Math.floor(world.distanceMetres)} m   ·   Best ${world.best}`, VIEW.width / 2, 292, 20, '#ffd98a', 'center');
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'Press R or Enter to run again', VIEW.width / 2, 350, 22, '#fff', 'center');
}

// ---------------------------------------------------------------- entry point

/** Draw one frame of the game. */
export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world);
  drawHills(ctx, world);
  drawMidground(ctx, world);
  drawGround(ctx, world);
  drawGate(ctx, world);
  for (const pk of world.pickups) if (pk.active) drawPickup(ctx, pk, world);
  for (const o of world.obstacles) if (o.active) drawObstacle(ctx, o, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  for (const leaf of world.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawPopups(ctx, world);
  if (world.screen === 'play') drawHUD(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'over' || world.screen === 'escaped') {
    drawHUD(ctx, world);
    drawEnd(ctx, world);
  }
}
