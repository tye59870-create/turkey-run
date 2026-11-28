// Turkey Run — the world. One file, one job: the game state and the
// simulation. It knows nothing about drawing or sound; each step it
// returns sound names in `world.events` for the loop to play, and the
// renderer reads the state to draw it.
//
// The turkey auto-runs to the right at a fixed screen x; the world
// scrolls left past it. The farmer chases from behind: "danger" is the
// gap in pixels between his hands and the turkey's tail.

import {
  VIEW, GROUND_Y, PLAYER_X, PLAYER_W, PLAYER_H, PLAYER_DUCK_H,
  PHYSICS, FARMER, FREEZE, STAGES, GATE_DISTANCE, PX_PER_METRE,
  SCORE, LIVES_START,
} from './config.js';

/** A small deterministic RNG (mulberry32) so ?shot= scenes reproduce. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh world. `seed` drives the spawner, so shots are repeatable. */
export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: mulberry32(seed),
    screen: 'title',
    time: 0,
    distance: 0,
    distanceMetres: 0,
    score: 0,
    best: 0,
    lives: LIVES_START,
    stamina: PHYSICS.staminaMax,
    sprintLocked: false,
    speed: STAGES[0].speed,
    stageIndex: 0,
    danger: FARMER.startDanger,
    farmerBoost: 0,
    stumble: 0,
    invulnerable: 0,
    freezeAt: FREEZE.everyMetres,
    freezeActive: false,
    freezeTime: 0,
    player: {
      x: PLAYER_X, y: GROUND_Y - PLAYER_H, vy: 0,
      width: PLAYER_W, height: PLAYER_H,
      onGround: true, ducking: false, runPhase: 0,
    },
    obstacles: [],
    pickups: [],
    gate: null,
    gateSpawned: false,
    leaves: [],
    leafTimer: 0,
    popups: [],
    banner: null,
    events: [],
  };
  return world;
}

/** Put the world back to a fresh run (keeps the seed and the best). */
export function resetWorld(world) {
  const best = world.best;
  const seed = world.seed;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
  world.rng = mulberry32(seed);
}

/** The turkey's rectangle, shrunk a little on every side: fair hits. */
export function playerRect(world) {
  const p = world.player;
  return { x: p.x + 6, y: p.y + 4, w: p.width - 12, h: p.height - 4 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** The distance from a point to a line segment (for the knife blade). */
function pointSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** Whether a segment crosses a rectangle (the knife blade vs the turkey). */
function segmentHitsRect(x1, y1, x2, y2, rect) {
  // An endpoint inside the rectangle is a hit.
  if (x1 >= rect.x && x1 <= rect.x + rect.w && y1 >= rect.y && y1 <= rect.y + rect.h) return true;
  if (x2 >= rect.x && x2 <= rect.x + rect.w && y2 >= rect.y && y2 <= rect.y + rect.h) return true;
  // Otherwise the segment must cross one of the four edges.
  const edges = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];
  for (const [ax, ay, bx, by] of edges) {
    if (segmentsCross(x1, y1, x2, y2, ax, ay, bx, by)) return true;
  }
  return false;
}

function segmentsCross(x1, y1, x2, y2, x3, y3, x4, y4) {
  const d1 = (x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3);
  const d2 = (x4 - x3) * (y2 - y3) - (y4 - y3) * (x2 - x3);
  const d3 = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  const d4 = (x2 - x1) * (y4 - y1) - (y2 - y1) * (x4 - x1);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

// ---------------------------------------------------------------- spawning

function pickWeighted(rng, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((n, [, w]) => n + w, 0);
  let roll = rng() * total;
  for (const [kind, w] of entries) {
    roll -= w;
    if (roll <= 0) return kind;
  }
  return entries[entries.length - 1][0];
}

function obstacleSize(kind) {
  switch (kind) {
    case 'fence': return { w: 26, h: 54 };
    case 'hay': return { w: 70, h: 84, gap: 44 };
    case 'pumpkin': return { w: 44, h: 44, r: 22 };
    case 'oven': return { w: 96, h: 84 };
    case 'knife': return { w: 40, h: 135 };
    case 'dog': return { w: 58, h: 34 };
    default: return { w: 30, h: 40 };
  }
}

function spawnObstacle(world, kind, x) {
  const size = obstacleSize(kind);
  const obstacle = {
    kind, x, active: true, passed: false,
    w: size.w, h: size.h,
    y: GROUND_Y - size.h,
    // Knife: hangs from a branch and swings.
    pivotY: kind === 'knife' ? GROUND_Y - 179 : 0,
    bladeLen: kind === 'knife' ? 135 : 0,
    angle: 0,
    // Dog: patrols back and forth and watches for the turkey.
    patrol: 0, patrolDir: -1, facingLeft: true, barked: false,
    // Pumpkin: rolls as it comes.
    roll: 0,
  };
  world.obstacles.push(obstacle);
  return obstacle;
}

function spawnPickup(world, kind, x, y) {
  const size = kind === 'corn' ? { w: 30, h: 30 } : kind === 'feather' ? { w: 30, h: 34 } : { w: 34, h: 26 };
  world.pickups.push({ kind, x, y, w: size.w, h: size.h, active: true, bob: world.rng() * Math.PI * 2 });
}

function spawnPattern(world) {
  const stage = STAGES[world.stageIndex];
  const rng = world.rng;
  const x = VIEW.width + 80;
  const roll = rng();
  // A rare pie, only when it can help (or just rarely, for the screenshot).
  if (roll < 0.05) {
    spawnPickup(world, 'pie', x + 40, GROUND_Y - 130);
    return;
  }
  const kind = pickWeighted(rng, stage.weights);
  const obstacle = spawnObstacle(world, kind, x);
  // A reward for clearing it: corn over a fence or pumpkin, a golden
  // feather high above an oven.
  if (kind === 'fence' || kind === 'pumpkin') {
    const n = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < n; i++) spawnPickup(world, 'corn', x + 10 + i * 34, GROUND_Y - 120);
  } else if (kind === 'oven') {
    spawnPickup(world, 'feather', x + 30, GROUND_Y - 170);
  } else if (kind === 'hay') {
    spawnPickup(world, 'corn', x + 28, GROUND_Y - 130);
  }
  // Sometimes a lone corn trail between obstacles.
  if (rng() < 0.3) {
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) spawnPickup(world, 'corn', x + 140 + i * 36, GROUND_Y - 30);
  }
}

// ---------------------------------------------------------------- the loop

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.4 });
}

function hurtTurkey(world, reason) {
  if (world.invulnerable > 0) return;
  world.lives -= 1;
  world.invulnerable = PHYSICS.invulnerableTime;
  world.stumble = PHYSICS.stumbleTime;
  world.danger = Math.max(0, world.danger - FARMER.stumbleGain);
  world.events.push('thud');
  addPopup(world, world.player.x + 10, world.player.y - 30, reason, '#ff6b5e');
  if (world.lives <= 0) endRun(world, 'over');
}

function endRun(world, screen) {
  world.screen = screen;
  if (screen === 'over') {
    world.events.push('sting');
  } else {
    world.events.push('fanfare');
  }
  if (world.score > world.best) world.best = Math.floor(world.score);
}

/** One fixed step of play. `controls` is { jump, duck, sprint, anyMovement }. */
export function stepWorld(world, dt, controls) {
  world.events.length = 0;
  const p = world.player;

  // Leaves always fall, on every screen.
  updateLeaves(world, dt);
  updatePopups(world, dt);
  if (world.banner !== null) {
    world.banner.time -= dt;
    if (world.banner.time <= 0) world.banner = null;
  }

  if (world.screen === 'title') {
    // Attract mode: the turkey runs on the controls it is given (the
    // loop passes the good autopilot; the shots pass their own pilot),
    // and no freeze ever starts behind the title screen.
    stepPlay(world, dt, controls, true);
    return;
  }
  if (world.screen !== 'play') return;
  stepPlay(world, dt, controls, false);
}

function stepPlay(world, dt, controls, attract) {
  const p = world.player;
  const rng = world.rng;
  world.time += dt;

  // --- Gobble Freeze: the farmer stops and looks. Hold still.
  if (world.freezeActive) {
    world.freezeTime -= dt;
    if (controls.anyMovement) {
      world.freezeActive = false;
      world.lives -= 1;
      world.invulnerable = PHYSICS.invulnerableTime;
      world.danger = Math.max(0, world.danger - FARMER.lungeGain);
      world.events.push('sting');
      addPopup(world, p.x + 10, p.y - 30, 'SPOTTED!', '#ff6b5e');
      if (world.lives <= 0) endRun(world, 'over');
      return;
    }
    if (world.freezeTime <= 0) {
      world.freezeActive = false;
      world.score += FREEZE.sneakBonus;
      world.events.push('jingle');
      addPopup(world, p.x + 10, p.y - 30, `SNEAKY +${FREEZE.sneakBonus}`, '#f2c14e');
    }
    return; // the world holds its breath while the farmer stares
  }
  if (!attract && world.distanceMetres >= world.freezeAt) {
    world.freezeActive = true;
    world.freezeTime = FREEZE.duration;
    world.freezeAt += FREEZE.everyMetres;
    world.events.push('ding');
    return;
  }

  // --- Speed: stage base, sprint on Shift, a stumble slows the turkey.
  const stage = STAGES[world.stageIndex];
  let speed = stage.speed;
  if (world.stumble > 0) speed *= PHYSICS.stumbleSlow;
  if (controls.sprint && !world.sprintLocked && world.stamina > 0) {
    speed = Math.max(speed, PHYSICS.sprintSpeed);
    world.stamina = Math.max(0, world.stamina - PHYSICS.sprintDrain * dt);
    if (world.stamina <= 0) world.sprintLocked = true;
  } else {
    world.stamina = Math.min(PHYSICS.staminaMax, world.stamina + PHYSICS.sprintRegen * dt);
    if (world.sprintLocked && world.stamina > 25) world.sprintLocked = false;
  }
  world.speed = speed;

  // --- Distance and score.
  world.distance += speed * dt;
  world.distanceMetres = world.distance / PX_PER_METRE;
  world.score += (speed * dt / PX_PER_METRE) * SCORE.perMetre;

  // --- The farmer: he falls behind a clean runner, gains on a stumble,
  // and sprints when the dog barks.
  if (world.farmerBoost > 0) world.farmerBoost -= dt;
  const gapChange = (FARMER.fallBehind - (world.farmerBoost > 0 ? FARMER.barkBoost : 0)) * dt;
  world.danger = Math.max(0, Math.min(FARMER.maxDanger, world.danger + gapChange));
  if (world.danger <= 0) {
    endRun(world, 'over');
    return;
  }

  // --- The turkey: jump, duck, gravity.
  if (controls.jump && p.onGround && !p.ducking) {
    p.vy = PHYSICS.jumpVelocity;
    p.onGround = false;
    world.events.push('gobble');
  }
  const wantDuck = controls.duck && p.onGround;
  p.ducking = wantDuck;
  p.height = wantDuck ? PLAYER_DUCK_H : PLAYER_H;
  if (p.onGround) p.y = GROUND_Y - p.height;
  if (!p.onGround) {
    p.vy += PHYSICS.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y - p.height) {
      p.y = GROUND_Y - p.height;
      p.vy = 0;
      p.onGround = true;
    }
  }
  p.runPhase += (speed / 60) * dt;

  if (world.stumble > 0) world.stumble -= dt;
  if (world.invulnerable > 0) world.invulnerable -= dt;

  // --- Stage changes and the forest gate.
  if (world.stageIndex < STAGES.length - 1 && world.distanceMetres >= STAGES[world.stageIndex + 1].from) {
    world.stageIndex += 1;
    world.score += SCORE.stageClear;
    world.banner = { text: `Stage ${world.stageIndex + 1}: ${STAGES[world.stageIndex].name}`, time: 2.2 };
    world.events.push('jingle');
  }
  if (!world.gateSpawned && world.distanceMetres >= GATE_DISTANCE - 6) {
    world.gateSpawned = true;
    world.gate = { x: VIEW.width + 120 };
    world.banner = { text: 'The Forest Gate!', time: 2.2 };
  }

  // --- Spawning (stops once the gate is on its way).
  if (!world.gateSpawned) {
    world.spawnIn = (world.spawnIn ?? 420) - speed * dt;
    if (world.spawnIn <= 0) {
      spawnPattern(world);
      world.spawnIn = stage.gapMin + rng() * (stage.gapMax - stage.gapMin);
    }
  }

  // --- Move the world left.
  const rect = playerRect(world);
  for (const o of world.obstacles) {
    if (!o.active) continue;
    o.x -= speed * dt;
    if (o.kind === 'pumpkin') o.roll += (speed * dt) / 22;
    if (o.kind === 'knife') o.angle = 0.85 * Math.sin(world.time * Math.PI);
    if (o.kind === 'dog') {
      o.patrol += o.patrolDir * 55 * dt;
      if (o.patrol < -45) { o.patrol = -45; o.patrolDir = 1; o.facingLeft = false; }
      if (o.patrol > 45) { o.patrol = 45; o.patrolDir = -1; o.facingLeft = true; }
    }
    if (o.x + o.w < -120) o.active = false;
  }
  for (const pk of world.pickups) {
    if (!pk.active) continue;
    pk.x -= speed * dt;
    pk.bob += dt * 3;
    if (pk.x + pk.w < -60) pk.active = false;
  }
  if (world.gate !== null) {
    world.gate.x -= speed * dt;
    if (world.gate.x <= p.x + p.width) {
      endRun(world, 'escaped');
      return;
    }
  }

  // --- Collisions with obstacles.
  for (const o of world.obstacles) {
    if (!o.active) continue;
    const ox = o.x + (o.kind === 'dog' ? o.patrol : 0);
    let hit = false;
    if (o.kind === 'knife') {
      const tipX = ox + o.w / 2 + Math.sin(o.angle) * o.bladeLen;
      const tipY = o.pivotY + Math.cos(o.angle) * o.bladeLen;
      hit = segmentHitsRect(ox + o.w / 2, o.pivotY, tipX, tipY, rect);
    } else if (o.kind === 'hay') {
      // The bale sits high on its frame; the gap underneath is free.
      const bale = { x: ox, y: GROUND_Y - o.h, w: o.w, h: o.h - o.gap };
      hit = rectsOverlap(rect, bale);
    } else {
      hit = rectsOverlap(rect, { x: ox, y: o.y, w: o.w, h: o.h });
    }
    if (hit) {
      o.active = false;
      hurtTurkey(world, 'OUCH!');
      if (world.screen !== 'play') return;
    }
  }

  // --- The dog's bark: it spots the turkey in its sight cone.
  for (const o of world.obstacles) {
    if (!o.active || o.kind !== 'dog' || o.barked) continue;
    const ox = o.x + o.patrol;
    const turkeyAhead = o.facingLeft && p.x + p.width > ox - 150 && p.x < ox;
    if (turkeyAhead) {
      o.barked = true;
      world.farmerBoost = FARMER.barkTime;
      world.events.push('bark');
      addPopup(world, ox, o.y - 30, 'BARK!', '#ff9a5e');
    }
  }

  // --- Pickups.
  for (const pk of world.pickups) {
    if (!pk.active) continue;
    const bobY = pk.y + Math.sin(pk.bob) * 4;
    if (rectsOverlap(rect, { x: pk.x, y: bobY, w: pk.w, h: pk.h })) {
      pk.active = false;
      if (pk.kind === 'corn') {
        world.score += SCORE.corn;
        world.events.push('jingle');
        addPopup(world, pk.x, bobY - 10, `+${SCORE.corn}`, '#ffd98a');
      } else if (pk.kind === 'feather') {
        world.score += SCORE.feather;
        world.events.push('feather');
        addPopup(world, pk.x, bobY - 10, `+${SCORE.feather}`, '#f2c14e');
      } else if (pk.kind === 'pie') {
        world.lives = Math.min(LIVES_START, world.lives + 1);
        world.events.push('feather');
        addPopup(world, pk.x, bobY - 10, '+1 LIFE', '#ff9a9a');
      }
    }
  }

  // Clean up spent objects.
  world.obstacles = world.obstacles.filter((o) => o.active);
  world.pickups = world.pickups.filter((pk) => pk.active);
}

function updateLeaves(world, dt) {
  world.leafTimer -= dt;
  if (world.leafTimer <= 0 && world.leaves.length < 42) {
    world.leafTimer = 0.12 + world.rng() * 0.25;
    const colors = ['#e07830', '#f2c14e', '#c65d3b', '#c98d4b'];
    world.leaves.push({
      x: world.rng() * VIEW.width,
      y: -12,
      vy: 34 + world.rng() * 40,
      vx: -14 + world.rng() * 28,
      rot: world.rng() * Math.PI * 2,
      spin: -1.2 + world.rng() * 2.4,
      size: 5 + world.rng() * 6,
      color: colors[Math.floor(world.rng() * colors.length)],
    });
  }
  for (const leaf of world.leaves) {
    leaf.y += leaf.vy * dt;
    leaf.x += leaf.vx * dt + Math.sin(world.time * 2 + leaf.rot) * 12 * dt;
    leaf.rot += leaf.spin * dt;
  }
  world.leaves = world.leaves.filter((leaf) => leaf.y < VIEW.height + 20 && leaf.x > -30 && leaf.x < VIEW.width + 30);
}

function updatePopups(world, dt) {
  for (const popup of world.popups) {
    popup.y -= 34 * dt;
    popup.life -= dt;
  }
  world.popups = world.popups.filter((popup) => popup.life > 0);
}

/**
 * A simple autopilot: look at the nearest obstacle ahead and react.
 * The good pilot ducks early for a knife or a hay bale (both are
 * duck-under hazards) and jumps at the right moment for everything
 * else; a jump timed at about 70 px clears a fence, a pumpkin and an
 * oven at every stage speed. The clumsy pilot never ducks and jumps
 * far too late, so it runs into the hay and jumps straight into the
 * swinging knife. Used by the title screen and the shots.
 */
export function autopilot(world, skill = 'good') {
  const idle = { jump: false, duck: false, sprint: false, anyMovement: false };
  if (world.freezeActive) return idle;
  const p = world.player;
  let nearest = null;
  let nearestDist = Infinity;
  for (const o of world.obstacles) {
    if (!o.active) continue;
    const d = o.x - (p.x + p.width);
    if (d >= -20 && d < nearestDist) {
      nearest = o;
      nearestDist = d;
    }
  }
  if (nearest === null || nearestDist > 160) return idle;
  if (skill === 'clumsy') {
    // Jumps at 15 px: far too late to clear anything, and it never
    // ducks, so the farmyard catches it after a few stumbles.
    if (p.onGround && nearestDist < 15) return { jump: true, duck: false, sprint: false, anyMovement: true };
    return idle;
  }
  if ((nearest.kind === 'knife' || nearest.kind === 'hay') && nearestDist < 130) {
    return { jump: false, duck: true, sprint: false, anyMovement: true };
  }
  if (p.onGround && nearestDist < 70) return { jump: true, duck: false, sprint: false, anyMovement: true };
  return idle;
}
