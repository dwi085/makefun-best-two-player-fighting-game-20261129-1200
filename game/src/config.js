// Ember Clash — shared tuning constants. One place for every number that
// decides how the fight feels, so balancing is a single-file edit.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

export const GRAVITY = 2600;
export const WALK_SPEED = 340;
export const JUMP_SPEED = 880;

export const MAX_HP = 100;
export const MAX_METER = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Attack table: damage, reach (px from fighter centre), active window,
// total length, hitstun, knockback, meter gained on landing the hit.
export const MOVES = {
  punch: { damage: 6, range: 84, startup: 0.06, active: 0.09, total: 0.28, hitstun: 0.30, knockback: 150, meter: 8 },
  kick: { damage: 11, range: 112, startup: 0.11, active: 0.10, total: 0.45, hitstun: 0.42, knockback: 260, meter: 12 },
  fireball: { damage: 13, cost: 25, speed: 560, startup: 0.16, active: 0.06, total: 0.55, hitstun: 0.45, knockback: 200, meter: 0 },
};

export const BLOCK_CHIP = 1; // damage that leaks through a block
export const METER_ON_TAKING_HIT = 5;

// Colours.
export const COLORS = {
  p1: '#ff4d3d', p1Dark: '#a11d12', p1Skin: '#f2c184',
  p2: '#3da9ff', p2Dark: '#145a9e', p2Skin: '#e8b98a',
  fire1: '#ffb347', fire2: '#ff5e1f',
  ice1: '#aee6ff', ice2: '#2f7fe0',
};

export const FIGHTERS = [
  {
    name: 'KIRA',
    title: 'Ember Fist',
    color: COLORS.p1,
    dark: COLORS.p1Dark,
    skin: COLORS.p1Skin,
    fire: [COLORS.fire1, COLORS.fire2],
    startX: 380,
  },
  {
    name: 'RENO',
    title: 'Storm Blade',
    color: COLORS.p2,
    dark: COLORS.p2Dark,
    skin: COLORS.p2Skin,
    fire: [COLORS.ice1, COLORS.ice2],
    startX: 900,
  },
];
