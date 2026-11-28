// The world: the turkey, the farmer, the obstacles, the corn and the knives.
// One fixed step (1/60 s) advances everything; the renderer only draws state.
// The turkey runs right and the world scrolls left; the farmer chases from behind
// and closes in unless the turkey keeps collecting corn (or hides in a haystack).
import {
  BEST_KEY, ESCAPE_M, FARMER, GRAVITY, GROUND_Y, JUMP_V, LIVES, PX_PER_M,
  SCORE, SPEED_BASE, SPEED_MAX, SPEED_PER_M, STAGES, STEP, TURKEY, TURKEY_X,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_HIDE = 32;

const OBSTACLE = {
  // h is the drawn height; ch is the collision height. The bale and the
  // haystack are round-topped, so their collision is a little lower than the
  // picture — a jump that looks clear is clear.
  fence: { w: 30, h: 70, ch: 70 },
  bale: { w: 64, h: 58, ch: 52 },
  oven: { w: 84, h: 100, ch: 100 },
  haystack: { w: 96, h: 72, ch: 64 },
};
/** Knife flight heights (centre y): high is ducked under, low is jumped over. */
const KNIFE_Y = { high: 572, low: 606 };
/** Gap the farmer gains back per corn cob / golden cob. */
const CORN_PUSH = 9;
const GOLDEN_PUSH = 18;

function stageFor(metres) {
  for (const s of STAGES) if (metres >= s.from && metres < s.to) return s;
  return STAGES[STAGES.length - 1];
}

export function createWorld(random) {
  const state = {
    time: 0,
    distancePx: 0,
    distanceM: 0,
    score: 0,
    cornScore: 0,
    stageBonus: 0,
    lives: LIVES,
    best: 0,
    turkey: {
      y: GROUND_Y, vy: 0, onGround: true, ducking: false, hidden: false,
      hideStack: null, invuln: 0, coyote: 0, jumpBuffer: 0, squash: 0,
      runPhase: 0, wasAir: false,
    },
    farmerGap: FARMER.startGap,
    obstacles: [],
    knives: [],
    corn: [],
    particles: [],
    throwTimer: 2.6,
    throwPhase: 'idle',
    throwKind: 'high',
    throwT: 0,
    spawnAt: 420,
    speed: SPEED_BASE,
    stage: STAGES[0],
    banner: null,
    shake: 0,
    over: false,
    overReason: null,
    escaped: false,
    spottedCooldown: 0,
    attract: false,
  };

  function reset() {
    state.time = 0;
    state.distancePx = 0;
    state.distanceM = 0;
    state.score = 0;
    state.cornScore = 0;
    state.stageBonus = 0;
    state.lives = LIVES;
    Object.assign(state.turkey, {
      y: GROUND_Y, vy: 0, onGround: true, ducking: false, hidden: false,
      hideStack: null, invuln: 0, coyote: 0, jumpBuffer: 0, squash: 0, runPhase: 0, wasAir: false,
    });
    state.farmerGap = FARMER.startGap;
    state.obstacles = [];
    state.knives = [];
    state.corn = [];
    state.particles = [];
    state.throwTimer = 2.6;
    state.throwPhase = 'idle';
    state.throwT = 0;
    state.spawnAt = 420;
    state.speed = SPEED_BASE;
    state.stage = STAGES[0];
    state.banner = null;
    state.shake = 0;
    state.over = false;
    state.overReason = null;
    state.escaped = false;
    state.spottedCooldown = 0;
  }

  function burst(x, y, count, color, speed, size, up) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-speed, speed),
        vy: random.range(-speed, up ? speed : speed * 0.4),
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        color, size: random.range(size * 0.6, size * 1.4),
        kind: 'dot',
      });
    }
  }

  function dust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + random.range(-8, 8), y: y - random.range(0, 4),
        vx: random.range(-30, 10), vy: random.range(-40, -5),
        life: random.range(0.25, 0.5), maxLife: 0.5,
        color: '#cbb28a', size: random.range(3, 6), kind: 'dust',
      });
    }
  }

  function addCorn(x, y, golden) {
    state.corn.push({ x, y, golden: !!golden, taken: false, bob: random.range(0, Math.PI * 2) });
  }

  function cornArc(cx, topY) {
    for (let i = -2; i <= 2; i += 1) {
      const t = i / 2;
      addCorn(cx + i * 34, topY + t * t * 46, false);
    }
  }

  function cornLine(x, y, n) {
    for (let i = 0; i < n; i += 1) addCorn(x + i * 40, y, false);
  }

  /** Pick the next obstacle pattern for the current stage and lay it down. */
  function spawnPattern() {
    const m = state.distanceM;
    const stage = state.stage.name;
    const x = 1280 + 80;
    const roll = random.next();
    const gap = stage === 'Farmyard' ? random.range(340, 540)
      : stage === 'Barn' ? random.range(400, 560) : random.range(460, 620);
    state.spawnAt = state.distancePx + gap;

    if (roll < 0.3) {
      // A fence or bale with a corn arc over it: jump to clear, jump to collect.
      const kind = stage === 'Kitchen' && random.chance(0.45) ? 'oven' : random.pick(['fence', 'bale']);
      const def = OBSTACLE[kind];
      state.obstacles.push({ kind, x, w: def.w, h: def.h, ch: def.ch, passed: false });
      cornArc(x + def.w / 2, GROUND_Y - def.h - 96);
    } else if (roll < 0.48) {
      // A haystack: jump it, or duck into it and hide while the farmer loses the trail.
      const def = OBSTACLE.haystack;
      state.obstacles.push({ kind: 'haystack', x, w: def.w, h: def.h, ch: def.ch, passed: false });
      cornLine(x + def.w + 30, GROUND_Y - 30, 2);
    } else if (roll < 0.62) {
      // A plain corn line on the ground: the farmer hates it when you eat.
      cornLine(x, GROUND_Y - 30, random.int(3, 4));
    } else if (roll < 0.74 && stage !== 'Farmyard') {
      // Two fences close together: one jump clears both (they sit inside a
      // single jump's high window, so there is no impossible second hop).
      const def = OBSTACLE.fence;
      state.obstacles.push({ kind: 'fence', x, w: def.w, h: def.h, ch: def.ch, passed: false });
      state.obstacles.push({ kind: 'fence', x: x + 80, w: def.w, h: def.h, ch: def.ch, passed: false });
      cornArc(x + def.w / 2, GROUND_Y - def.h - 96);
    } else if (roll < 0.84 && stage === 'Kitchen') {
      // The oven, tall and hot, with a golden cob over it for the brave.
      const def = OBSTACLE.oven;
      state.obstacles.push({ kind: 'oven', x, w: def.w, h: def.h, ch: def.ch, passed: false });
      addCorn(x + def.w / 2, GROUND_Y - def.h - 110, true);
    } else if (roll < 0.92) {
      // A golden cob arc over a bale: worth the hop.
      const def = OBSTACLE.bale;
      state.obstacles.push({ kind: 'bale', x, w: def.w, h: def.h, ch: def.ch, passed: false });
      addCorn(x + def.w / 2, GROUND_Y - def.h - 100, true);
    } else {
      // A hay bale to clear, nothing more.
      const def = OBSTACLE.bale;
      state.obstacles.push({ kind: 'bale', x, w: def.w, h: def.h, ch: def.ch, passed: false });
    }
  }

  function startThrow(kind) {
    state.throwPhase = 'windup';
    state.throwKind = kind;
    state.throwT = FARMER.throwWindup;
  }

  function launchKnife() {
    const y = KNIFE_Y[state.throwKind];
    state.knives.push({
      // Always leave at least 160px of flight so the throw is dodgeable, even
      // when the farmer has closed right up behind the turkey.
      x: Math.min(TURKEY_X - state.farmerGap + 34, TURKEY_X - 160),
      y, vx: FARMER.knifeSpeed,
      kind: state.throwKind, spin: random.range(0, Math.PI * 2),
      active: true,
    });
    state.throwPhase = 'idle';
    const base = state.stage.name === 'Farmyard' ? 3.6 : state.stage.name === 'Barn' ? 2.9 : 2.3;
    state.throwTimer = base + random.range(-0.5, 0.5);
  }

  function hitTurkey(events) {
    const t = state.turkey;
    if (t.invuln > 0 || t.hidden || state.over) return events;
    state.lives -= 1;
    t.invuln = 1.2;
    state.farmerGap -= FARMER.hitPenalty;
    state.shake = 0.35;
    burst(TURKEY_X + 30, t.y - 30, 14, '#8a5a2b', 260, 5, true);
    burst(TURKEY_X + 30, t.y - 30, 8, '#ffffff', 200, 4, true);
    if (state.lives <= 0) {
      state.over = true;
      state.overReason = 'caught';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function step(dt, input, attract) {
    state.attract = attract;
    if (state.over) {
      // The end screen still drifts the background a little and settles particles.
      state.time += dt;
      for (const p of state.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 300 * dt;
      }
      state.particles = state.particles.filter((p) => p.life > 0);
      return 0;
    }

    const t = state.turkey;
    let events = 0;
    state.time += dt;

    // --- speed: grows with distance; hiding in a haystack halves it.
    const baseSpeed = Math.min(SPEED_MAX, SPEED_BASE + state.distanceM * SPEED_PER_M);
    state.speed = t.hidden ? baseSpeed * 0.5 : baseSpeed;
    const move = state.speed * dt;
    state.distancePx += move;
    state.distanceM = state.distancePx / PX_PER_M;

    // --- stage changes: a banner and a bonus each time the scene shifts.
    const stage = stageFor(state.distanceM);
    if (stage.name !== state.stage.name) {
      state.stage = stage;
      state.stageBonus += SCORE.stageBonus;
      state.banner = { text: `${stage.name}!`, sub: stage.name === 'Kitchen' ? 'Mind the oven!' : 'Keep running!', timer: 1.8 };
    }
    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }

    // --- the turkey: jump (buffered, with coyote time), duck, gravity.
    if (input.jump) t.jumpBuffer = 0.12;
    else t.jumpBuffer = Math.max(0, t.jumpBuffer - dt);
    if (t.onGround) t.coyote = 0.09;
    else t.coyote = Math.max(0, t.coyote - dt);
    if (t.jumpBuffer > 0 && t.coyote > 0) {
      if (t.hidden) {
        t.hidden = false;
        t.hideStack = null;
        events |= EVENT_HIDE;
      }
      t.vy = JUMP_V;
      t.onGround = false;
      t.coyote = 0;
      t.jumpBuffer = 0;
      t.squash = -0.18;
    }
    t.ducking = input.duck && t.onGround && !t.hidden;
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      if (!t.onGround && t.wasAir) {
        t.squash = 0.16;
        dust(TURKEY_X + 30, GROUND_Y, 4);
      }
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    } else {
      t.onGround = false;
    }
    t.wasAir = !t.onGround;
    if (t.invuln > 0) t.invuln -= dt;
    if (t.squash !== 0) t.squash *= Math.pow(0.001, dt);
    t.runPhase += dt * (state.speed / 40);

    // --- the farmer: he gains on his own, faster the further the turkey gets;
    // corn pushes him back; hiding loses him.
    if (!attract) {
      const drift = FARMER.driftBase + state.distanceM * FARMER.driftPerMetre;
      state.farmerGap -= drift * dt;
      if (t.hidden) state.farmerGap += FARMER.hideBonusPerSec * dt;
      state.farmerGap = Math.min(170, state.farmerGap);
      if (state.farmerGap < 75 && state.spottedCooldown <= 0) {
        state.spottedCooldown = 2.5;
        events |= EVENT_SPOTTED;
      }
      if (state.spottedCooldown > 0) state.spottedCooldown -= dt;
      if (state.farmerGap <= FARMER.catchGap) {
        state.over = true;
        state.overReason = 'caught';
        return events | EVENT_OVER;
      }
    }

    // --- spawning.
    if (!attract && state.distancePx >= state.spawnAt) spawnPattern();
    if (attract && state.distancePx >= state.spawnAt) {
      // Title backdrop: corn only, no hazards, the turkey just runs.
      cornLine(1280 + 80, GROUND_Y - 30, 3);
      state.spawnAt = state.distancePx + random.range(420, 700);
    }

    // --- scroll the world left; knives fly right.
    for (const o of state.obstacles) o.x -= move;
    for (const c of state.corn) {
      c.x -= move;
      c.bob += dt * 4;
    }
    for (const k of state.knives) {
      k.x += k.vx * dt;
      k.spin += dt * 14;
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -160);
    state.corn = state.corn.filter((c) => !c.taken && c.x > -60);
    state.knives = state.knives.filter((k) => k.active && k.x < 1340);

    // --- the farmer throws knives (not in attract mode).
    if (!attract) {
      if (state.throwPhase === 'windup') {
        // The wind-up only counts down while the turkey is on the ground.
        // If the turkey hops an obstacle mid-wind-up, the farmer holds his
        // throw until it lands — a knife that arrives while the player is
        // descending from a jump is a hit they could never have dodged.
        if (state.turkey.onGround) state.throwT -= dt;
        if (state.throwT <= 0) launchKnife();
      } else {
        state.throwTimer -= dt;
        if (state.throwTimer <= 0) {
          // The farmer picks high or low first, because the fairness rules
          // differ. A low knife is jumped over, and the same jump clears an
          // obstacle too, so he throws it whenever the turkey is on the
          // ground. A high knife must be ducked under, which the player
          // cannot do while jumping an obstacle — so he only throws it when
          // the road ahead is clear as well. Either way he never starts a
          // throw while the turkey is airborne: the wind-up must find the
          // player on the ground, able to react.
          const kind = random.chance(0.5) ? 'high' : 'low';
          if (!state.turkey.onGround) {
            state.throwTimer = 0.5;
          } else if (kind === 'high') {
            const horizon = TURKEY_X + 1.0 * state.speed;
            const busy = state.obstacles.some((o) => o.x < horizon && o.x + o.w > TURKEY_X - 40);
            if (busy) state.throwTimer = 0.5;
            else startThrow('high');
          } else {
            // A low knife is jumped over — but the jump it forces lands the
            // turkey ~0.73s later, and if an obstacle is sitting in that
            // landing zone the player is made to land on it through no fault
            // of their own. So, like the high knife's clear-road rule, a low
            // knife waits when the landing zone is busy. The landing is
            // ~1.18s after this decision (0.45s wind-up + 0.73s in the air),
            // so the zone is read that far ahead, not at the jump itself.
            const landNear = TURKEY_X + state.speed * 1.05;
            const landFar = TURKEY_X + state.speed * 1.3;
            const landingBusy = state.obstacles.some((o) => o.x < landFar && o.x + o.w > landNear);
            if (landingBusy) state.throwTimer = 0.5;
            else startThrow('low');
          }
        }
      }
    }

    // --- hiding: ducking inside a haystack hides the turkey from the farmer.
    if (!t.hidden && t.ducking) {
      const stack = state.obstacles.find((o) => o.kind === 'haystack'
        && TURKEY_X + 6 < o.x + o.w && TURKEY_X + TURKEY.w - 6 > o.x);
      if (stack) {
        t.hidden = true;
        t.hideStack = stack;
        events |= EVENT_HIDE;
      }
    }
    if (t.hidden) {
      const s = t.hideStack;
      const stillInside = s && TURKEY_X + 6 < s.x + s.w && TURKEY_X + TURKEY.w - 6 > s.x;
      if (!stillInside) {
        t.hidden = false;
        t.hideStack = null;
      }
    }

    // --- collisions with obstacles.
    const th = t.ducking || t.hidden ? TURKEY.duckH : TURKEY.h;
    const tx0 = TURKEY_X + 6;
    const tx1 = TURKEY_X + TURKEY.w - 6;
    const ty0 = t.y - th;
    const ty1 = t.y;
    for (const o of state.obstacles) {
      const ox0 = o.x;
      const ox1 = o.x + o.w;
      const oy0 = GROUND_Y - (o.ch ?? o.h);
      const oy1 = GROUND_Y;
      const overlaps = tx1 > ox0 && tx0 < ox1 && ty1 > oy0 && ty0 < oy1;
      if (!overlaps) continue;
      if (o.kind === 'haystack') {
        // Ducking into it hides; running into it trips; jumping over it clears it.
        if (t.ducking || t.hidden) continue;
        if (t.invuln > 0) continue;
        events = hitTurkey(events);
      } else if (!t.hidden && t.invuln <= 0) {
        events = hitTurkey(events);
      }
      if (state.over) return events;
    }

    // --- knives.
    for (const k of state.knives) {
      if (!k.active) continue;
      const kx0 = k.x - 18;
      const kx1 = k.x + 18;
      const ky0 = k.y - 7;
      const ky1 = k.y + 7;
      if (tx1 > kx0 && tx0 < kx1 && ty1 > ky0 && ty0 < ky1 && !t.hidden && t.invuln <= 0) {
        k.active = false;
        events = hitTurkey(events);
        if (state.over) return events;
      }
    }

    // --- corn: eating pushes the farmer back.
    for (const c of state.corn) {
      if (c.taken || t.hidden) continue;
      const cx = c.x;
      const cy = c.y + Math.sin(c.bob) * 3;
      if (Math.abs(cx - (TURKEY_X + 31)) < 44 && Math.abs(cy - (t.y - 30)) < 46) {
        c.taken = true;
        state.cornScore += c.golden ? SCORE.goldenCorn : SCORE.corn;
        state.farmerGap = Math.min(170, state.farmerGap + (c.golden ? GOLDEN_PUSH : CORN_PUSH));
        burst(cx, cy, c.golden ? 10 : 6, c.golden ? '#ffd94a' : '#ffcf3f', 140, 4, true);
        events |= EVENT_PICKUP;
      }
    }
    state.corn = state.corn.filter((c) => !c.taken);

    // --- running dust.
    if (t.onGround && !t.hidden && random.chance(0.25)) dust(TURKEY_X + 8, GROUND_Y, 1);

    // --- particles.
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.shake > 0) state.shake -= dt;

    // --- score and escape.
    state.score = Math.floor(state.distanceM) * SCORE.perMetre + state.cornScore + state.stageBonus;
    if (state.distanceM >= ESCAPE_M) {
      state.over = true;
      state.overReason = 'escaped';
      state.escaped = true;
      for (let i = 0; i < 60; i += 1) {
        state.particles.push({
          x: random.range(100, 1180), y: random.range(-40, 200),
          vx: random.range(-40, 40), vy: random.range(60, 220),
          life: random.range(0.8, 1.6), maxLife: 1.6,
          color: ['#ff9f1c', '#e4572e', '#ffd94a', '#7fb069', '#c084fc'][i % 5],
          size: random.range(4, 8), kind: 'confetti',
        });
      }
      return events | EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  function readBest() {
    try {
      return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Storage can be off (private windows): the best then lasts this visit only.
    }
  }

  return { state, reset, step, readBest, saveBest, stageFor };
}
