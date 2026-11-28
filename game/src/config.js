// Turkey Run: No Roast For Me! — tuning and stage data.
// One file, one job: every number the game runs on lives here, so the
// world and the renderer agree on the same sizes, speeds and colours.

export const VIEW = { width: 960, height: 540 };

// The ground line: everything stands on it.
export const GROUND_Y = 460;
export const GROUND_H = 80;

// The turkey's screen position never moves; the world scrolls past it.
export const PLAYER_X = 220;
export const PLAYER_W = 64;
export const PLAYER_H = 56;
export const PLAYER_DUCK_H = 36;

export const PHYSICS = {
  gravity: 2000, // px per second squared
  jumpVelocity: -850, // px per second, a floaty jump of about 180 px
  runSpeed: 260, // px per second at the start of the farmyard
  sprintSpeed: 385, // px per second while Shift is held
  sprintDrain: 34, // stamina points per second while sprinting
  sprintRegen: 22, // stamina points per second while running normally
  staminaMax: 100,
  stumbleSlow: 0.55, // speed factor for 0.6 s after a stumble
  stumbleTime: 0.6,
  invulnerableTime: 1.3, // seconds of blinking after a hit
};

// The farmer chases from behind. "danger" is the gap in pixels between
// the farmer's hands and the turkey's tail: 300 is safe, 0 is caught.
export const FARMER = {
  startDanger: 170,
  maxDanger: 200,
  // He falls behind a clean runner by this much per second.
  fallBehind: 26,
  // A stumble lets him gain this many pixels at once.
  stumbleGain: 80,
  // Being spotted during a freeze lets him lunge this far.
  lungeGain: 70,
  // A bark makes him sprint this much faster for barkTime seconds.
  barkBoost: 60,
  barkTime: 1.5,
  // How close he must get before the turkey's eyes go wide.
  nearDistance: 110,
};

// Gobble Freeze: every freezeEvery metres the farmer stops and looks.
// Hold still (no keys) until the "!" clears, or lose a life.
export const FREEZE = {
  everyMetres: 120,
  duration: 1.9, // seconds the farmer stares
  sneakBonus: 50,
};

// Three stages, then the forest gate. Distances are in metres
// (40 pixels of scrolling is one metre).
export const PX_PER_METRE = 40;
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 150,
    speed: 260,
    // Spawn weights for fence, hay, pumpkin, oven, knife, dog.
    weights: { fence: 5, hay: 4, pumpkin: 4, oven: 0, knife: 0, dog: 0 },
    gapMin: 300,
    gapMax: 520,
  },
  {
    name: 'The Cornfield',
    from: 150,
    to: 350,
    speed: 295,
    weights: { fence: 4, hay: 4, pumpkin: 5, oven: 0, knife: 1, dog: 2 },
    gapMin: 280,
    gapMax: 480,
  },
  {
    name: 'The Kitchen',
    from: 350,
    to: 550,
    speed: 325,
    weights: { fence: 3, hay: 3, pumpkin: 4, oven: 4, knife: 3, dog: 2 },
    gapMin: 260,
    gapMax: 440,
  },
];
export const GATE_DISTANCE = 550; // metres: reaching the gate is the escape

export const SCORE = {
  perMetre: 1,
  corn: 10,
  feather: 50,
  pie: 0, // a pie restores a life instead of points
  stageClear: 100,
};

export const LIVES_START = 3;

// Autumn palette: orange, brown, gold, deep green, sunset sky.
export const COLORS = {
  skyTop: '#2e1a4e',
  skyMid: '#c65d3b',
  skyLow: '#f2a65a',
  sun: '#ffd98a',
  hillFar: '#5a3a5e',
  hillNear: '#3f2a44',
  tree: '#2f4a2a',
  treeDark: '#243d22',
  ground: '#7a4a28',
  groundDark: '#5d3620',
  grass: '#8a6a2f',
  barn: '#a03d2d',
  barnRoof: '#6e2a1e',
  house: '#c98a4b',
  corn: '#c9a227',
  cornDark: '#9c7d1e',
  turkey: '#8b5a2b',
  turkeyDark: '#6b4423',
  turkeyLight: '#c98d4b',
  featherGold: '#f2c14e',
  farmerShirt: '#b83a2e',
  farmerOveralls: '#3a5a8c',
  farmerHat: '#e8c56a',
  dog: '#7a4a21',
  dogDark: '#5d3618',
  oven: '#3a3a42',
  ovenGlow: '#ff7a2a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#6b4423',
  pumpkin: '#e07830',
  pumpkinDark: '#b85a1e',
  hay: '#e8c56a',
  hayDark: '#c9a227',
};
