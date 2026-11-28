// Turkey Trot: tuning constants. One place for every number the game balances on,
// so a tweak here is a tweak everywhere.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 620;
export const STEP = 1 / 60;
/** Pixels that make one metre on the HUD. */
export const PX_PER_M = 12;
/** Distance (metres) the turkey must cover to escape Thanksgiving. */
export const ESCAPE_M = 1500;
/** How many hits the turkey can take before the farmer grabs it. */
export const LIVES = 3;

export const GRAVITY = 2400;
export const JUMP_V = -880;
/** Base scroll speed (px/s); it grows with distance, capped. */
export const SPEED_BASE = 340;
export const SPEED_PER_M = 0.18;
export const SPEED_MAX = 620;

/** The turkey's fixed screen x; the world scrolls past it. */
export const TURKEY_X = 220;
export const TURKEY = { w: 62, h: 56, duckH: 34 };

/** The farmer chases from the left. Gap is the screen gap behind the turkey. */
export const FARMER = {
  startGap: 170,
  catchGap: 30,
  hitPenalty: 48,
  recoverPerSec: 5,
  hideBonusPerSec: 38,
  /** px/s the farmer's thrown knife flies right. Fast enough that it is past
   *  the turkey quickly once dodged: a slow knife lingers across the turkey
   *  and punishes a jump that was timed right. The wind-up telegraphs high
   *  or low, so the player still gets a fair chance to duck or jump. */
  knifeSpeed: 520,
  /** Seconds of wind-up (arm raised, "!" shown) before a knife leaves his hand. */
  throwWindup: 0.45,
  /** px/s the farmer closes in on his own at 0m; it grows with distance so the
   *  chase bites harder the closer the turkey gets to the kitchen. */
  driftBase: 3.2,
  driftPerMetre: 0.018,
};

/** Stage boundaries in metres: farmyard, barn, kitchen. */
export const STAGES = [
  { name: 'Farmyard', from: 0, to: 500, tint: 'farm' },
  { name: 'Barn', from: 500, to: 1000, tint: 'barn' },
  { name: 'Kitchen', from: 1000, to: ESCAPE_M, tint: 'kitchen' },
];

export const SCORE = { corn: 10, goldenCorn: 25, perMetre: 1, stageBonus: 150 };

/** Best score key in localStorage. */
export const BEST_KEY = 'turkey-trot-best';
