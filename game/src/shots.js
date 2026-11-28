// The screenshot scenes behind ?shot=title|play|kitchen|caught. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (jump the near obstacle, duck the high knife, jump the low one,
// hide in a haystack when the farmer is close), so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { STEP, TURKEY_X } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 18;
const KITCHEN_SECONDS = 33;
const CAUGHT_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** The autopilot's decision for one step: jump, duck, or neither. */
function autopilot(state) {
  const t = state.turkey;
  if (!t.onGround) return { jump: false, duck: false };
  const tx = TURKEY_X;
  // The nearest obstacle that has not passed the turkey yet.
  let obstacle = null;
  for (const o of state.obstacles) {
    if (o.x + o.w > tx - 10 && o.x < tx + 420 && (obstacle === null || o.x < obstacle.x)) obstacle = o;
  }
  // The nearest knife still flying at the turkey (approaching from the left).
  // Keep tracking it until it is fully past the turkey: its blade is 36px wide
  // and the turkey is 44px, so it is still a threat a little past the centre.
  let knife = null;
  for (const k of state.knives) {
    if (k.active && k.x < tx + 60 && tx - k.x < 300 && (knife === null || k.x > knife.x)) knife = k;
  }
  // An obstacle close enough to jump is the first priority: jumping also clears knives.
  // Tall obstacles need an earlier jump (the turkey must be high when it arrives).
  const jumpAt = obstacle && obstacle.kind === 'oven' ? tx + 185 : tx + 150;
  if (obstacle && obstacle.x < jumpAt) {
    if (obstacle.kind === 'haystack' && state.farmerGap < 100 && obstacle.x < tx + 130) {
      return { jump: false, duck: true };
    }
    return { jump: true, duck: false };
  }
  if (knife) {
    if (knife.kind === 'high' && tx - knife.x < 280) return { jump: false, duck: true };
    if (knife.kind === 'low' && tx - knife.x < 240) return { jump: true, duck: false };
  }
  return { jump: false, duck: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? autopilot(world.state) : { jump: false, duck: false };
    const events = world.step(SAMPLE, input, false);
    if (events & EVENT_OVER) break;
  }
}

function runAttract(world, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) world.step(SAMPLE, { jump: false, duck: false }, true);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Names: title, play, kitchen, caught, escaped.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    runAttract(world, TITLE_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    runFor(world, KITCHEN_SECONDS, true);
    const over = world.state.over;
    return { screen: over ? (world.state.escaped ? SCREEN_ESCAPED : SCREEN_OVER) : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'caught') {
    runFor(world, CAUGHT_LIMIT_SECONDS, false);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'escaped') {
    runFor(world, CAUGHT_LIMIT_SECONDS, true);
    const over = world.state.over;
    return { screen: over ? (world.state.escaped ? SCREEN_ESCAPED : SCREEN_OVER) : SCREEN_PLAY, best: world.state.score };
  }
  // 'play' and anything else.
  runFor(world, PLAY_SECONDS, true);
  const over = world.state.over;
  return { screen: over ? (world.state.escaped ? SCREEN_ESCAPED : SCREEN_OVER) : SCREEN_PLAY, best: world.state.score };
}
