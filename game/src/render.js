// All drawing lives here: the autumn farm, the barn, the kitchen, the turkey,
// the farmer, the obstacles, the HUD and the screens. Everything is drawn with
// canvas paths (no images, no fonts from the network), in one fixed 1280x720
// view that is letterboxed onto whatever window opens the game.
import { GROUND_Y, TURKEY, TURKEY_X, VIEW, ESCAPE_M } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const SKY_TOP = '#ff9d5c';
const SKY_MID = '#ffc98a';
const SKY_BOT = '#ffe3b3';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let cw = 0;
  let ch = 0;
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = canvas.clientWidth;
    ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(cw / VIEW.width, ch / VIEW.height);
    ox = (cw - VIEW.width * scale) / 2;
    oy = (ch - VIEW.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  // ---------- backgrounds ----------

  function drawSky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(0.55, SKY_MID);
    g.addColorStop(1, SKY_BOT);
    ctx.fillStyle = g;
    ctx.fillRect(-80, -80, VIEW.width + 160, VIEW.height + 160);
    // Low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1050, 130, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1050, 130, 84, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + t * 12) % (VIEW.width + 360)) - 180;
      const cy = 70 + i * 42;
      ellipse(cx, cy, 62, 20);
      ctx.fill();
      ellipse(cx + 34, cy + 6, 44, 16);
      ctx.fill();
      ellipse(cx - 38, cy + 8, 38, 14);
      ctx.fill();
    }
  }

  function drawHills(t, stage) {
    // Far hills.
    ctx.fillStyle = stage === 'kitchen' ? '#7a5a44' : '#b0713e';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= VIEW.width; x += 80) {
      ctx.lineTo(x, 470 - Math.sin((x + t * 20) * 0.004) * 34 - 20);
    }
    ctx.lineTo(VIEW.width, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();
    // Near trees / barn silhouettes drifting past (farmyard and barn only).
    if (stage !== 'kitchen') {
      ctx.fillStyle = '#8a5a2b';
      for (let i = 0; i < 6; i += 1) {
        const bx = ((i * 260 - t * 60) % (VIEW.width + 300)) - 150;
        const by = 520;
        // A tree: trunk + round canopy.
        ctx.fillRect(bx, by - 60, 10, 60);
        ctx.beginPath();
        ctx.arc(bx + 5, by - 78, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFarmhouse(t) {
    // A little farmhouse with a red barn roof, drifting with the mid layer.
    const bx = ((900 - t * 60) % (VIEW.width + 500)) - 250;
    ctx.fillStyle = '#a34a2e';
    ctx.fillRect(bx, 420, 150, 100);
    ctx.fillStyle = '#7c2f1a';
    ctx.beginPath();
    ctx.moveTo(bx - 12, 424);
    ctx.lineTo(bx + 75, 360);
    ctx.lineTo(bx + 162, 424);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe3b3';
    ctx.fillRect(bx + 24, 452, 26, 30);
    ctx.fillRect(bx + 100, 452, 26, 30);
    ctx.fillStyle = '#5b2d18';
    ctx.fillRect(bx + 62, 470, 26, 50);
  }

  function drawKitchenBackdrop() {
    // Inside the kitchen: warm wall, tiles, a window and hanging pots.
    ctx.fillStyle = '#e8b48a';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.fillStyle = '#f6d9b8';
    for (let y = 0; y < 300; y += 46) {
      for (let x = 0; x < VIEW.width; x += 46) {
        ctx.fillRect(x + ((y / 46) % 2) * 23, y, 42, 42);
      }
    }
    // A window with the farm outside.
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(880, 90, 260, 200);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(896, 106, 228, 168);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1000, 160, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(896, 230, 228, 44);
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(1004, 106, 8, 168);
    ctx.fillRect(896, 184, 228, 8);
    // Hanging pots and a pan.
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 4;
    for (const px of [150, 250, 350]) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 60);
      ctx.stroke();
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.arc(px, 92, 26, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(px - 26, 92, 52, 6);
    }
    // A shelf with jars.
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(80, 330, 320, 14);
    for (const [jx, jc] of [[110, '#e4572e'], [170, '#7fb069'], [230, '#ffd94a'], [300, '#c084fc']]) {
      ctx.fillStyle = jc;
      rr(jx, 296, 34, 34, 6);
      ctx.fill();
    }
  }

  function drawGround(t, stage) {
    if (stage === 'kitchen') {
      // Checkered kitchen floor.
      for (let x = 0; x < VIEW.width; x += 64) {
        for (let y = GROUND_Y; y < VIEW.height; y += 64) {
          ctx.fillStyle = ((x / 64 + y / 64) % 2 === 0) ? '#d9a06b' : '#c68b52';
          ctx.fillRect(x, y, 64, 64);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
      return;
    }
    // Dirt path with grass above and below.
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(0, 560, VIEW.width, 60);
    ctx.fillStyle = '#c68b52';
    ctx.fillRect(0, GROUND_Y - 6, VIEW.width, VIEW.height - GROUND_Y + 6);
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(0, GROUND_Y - 6, VIEW.width, 5);
    // Tufts of grass and scattered leaves scrolling past.
    ctx.strokeStyle = '#5d8a4a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i += 1) {
      const gx = ((i * 173 - t * 340) % (VIEW.width + 200)) - 100;
      const gy = 566 + (i % 3) * 12;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 12);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 8, gy - 14);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i += 1) {
      const lx = ((i * 211 - t * 340) % (VIEW.width + 200)) - 100;
      const ly = GROUND_Y + 24 + ((i * 37) % 70);
      ctx.fillStyle = i % 2 ? '#e4572e' : '#ff9f1c';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 4, (i % 5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- characters ----------

  function drawTurkey(s, t) {
    const tk = s.turkey;
    if (tk.hidden) return; // The haystack covers it; only eyes peek (drawn by the stack).
    const x = TURKEY_X + 31;
    const feetY = tk.y;
    const ducking = tk.ducking;
    const squashY = 1 + tk.squash;
    const squashX = 1 - tk.squash * 0.6;
    const blink = tk.invuln > 0 && Math.floor(t * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(squashX, squashY);
    const legSwing = tk.onGround ? Math.sin(tk.runPhase) * 10 : 0;
    // Legs.
    ctx.strokeStyle = '#e8821e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Tail fan (behind the body).
    const tailColors = ['#c96a1e', '#a34a2e', '#e4572e', '#8a5a2b', '#ff9f1c'];
    for (let i = 0; i < 5; i += 1) {
      const ang = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(ang);
      ctx.fillStyle = tailColors[i];
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5b2d18';
      ctx.beginPath();
      ctx.ellipse(0, -34, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ellipse(0, -30, 30, ducking ? 20 : 26);
    ctx.fill();
    ctx.fillStyle = '#a9743f';
    ellipse(2, -24, 20, ducking ? 13 : 17);
    ctx.fill();
    // Wing.
    const wingFlap = tk.onGround ? 0 : -0.5;
    ctx.save();
    ctx.translate(-4, -32);
    ctx.rotate(wingFlap);
    ctx.fillStyle = '#6b4220';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head.
    const headY = ducking ? -44 : -58;
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(24, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(34, headY - 3);
    ctx.lineTo(48, headY + 2);
    ctx.lineTo(34, headY + 7);
    ctx.closePath();
    ctx.fill();
    // Wattle and snood.
    ctx.fillStyle = '#d64541';
    ctx.beginPath();
    ctx.ellipse(36, headY + 9, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(30, headY - 12, 2.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(27, headY - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(28.5, headY - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (blink) ctx.globalAlpha = 1;
  }

  function drawFarmer(s, t) {
    const gap = s.farmerGap;
    const x = TURKEY_X - gap + 20;
    if (x < -90) return;
    const feetY = GROUND_Y;
    const legSwing = Math.sin(t * 11) * 11;
    const winding = s.throwPhase === 'windup';
    ctx.save();
    ctx.translate(x, feetY);
    // Legs (overalls).
    ctx.strokeStyle = '#3b5bdb';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Body: red plaid shirt + blue overalls.
    ctx.fillStyle = '#c0392b';
    rr(-16, -72, 34, 42, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -58);
    ctx.lineTo(18, -58);
    ctx.moveTo(-16, -46);
    ctx.lineTo(18, -46);
    ctx.stroke();
    ctx.fillStyle = '#3b5bdb';
    ctx.fillRect(-14, -44, 30, 12);
    // Back arm with the pitchfork.
    ctx.strokeStyle = '#e8b48a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-12, -64);
    ctx.lineTo(-30, -44);
    ctx.stroke();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-30, -44);
    ctx.lineTo(-44, -96);
    ctx.stroke();
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 3;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(-44 + dx, -96);
      ctx.lineTo(-44 + dx, -112);
      ctx.stroke();
    }
    // Front arm: raised with a knife while winding up, pumping while running.
    // The wind-up telegraphs the throw's height, so the player can choose:
    // a high throw is cocked up over the shoulder, a low throw is cocked back
    // low at the hip. High is ducked under, low is jumped over.
    ctx.strokeStyle = '#e8b48a';
    ctx.lineWidth = 6;
    if (winding) {
      const high = s.throwKind === 'high';
      if (high) {
        ctx.beginPath();
        ctx.moveTo(12, -64);
        ctx.lineTo(34, -92);
        ctx.stroke();
        // The knife in his hand, held high.
        ctx.save();
        ctx.translate(38, -96);
        ctx.rotate(-0.7);
        ctx.fillStyle = '#d7d7d7';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(26, 0);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2b2b2b';
        ctx.fillRect(-10, -4, 10, 8);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(12, -64);
        ctx.lineTo(-14, -38);
        ctx.stroke();
        // The knife in his hand, cocked low behind him.
        ctx.save();
        ctx.translate(-20, -36);
        ctx.rotate(0.9);
        ctx.fillStyle = '#d7d7d7';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(26, 0);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2b2b2b';
        ctx.fillRect(-10, -4, 10, 8);
        ctx.restore();
      }
      // The "!" telegraph.
      ctx.fillStyle = '#d64541';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 44, -116);
    } else {
      ctx.beginPath();
      ctx.moveTo(12, -64);
      ctx.lineTo(26, -44 - legSwing * 0.5);
      ctx.stroke();
    }
    // Head + straw hat + beard.
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(2, -84, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.ellipse(2, -72, 12, 8, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(2, -94, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, -98, 14, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-12, -96, 28, 4);
    // Angry eyes.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(7, -86, 2, 0, Math.PI * 2);
    ctx.arc(13, -86, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -91);
    ctx.lineTo(10, -89);
    ctx.moveTo(16, -89);
    ctx.lineTo(10, -91);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- obstacles, knives, corn ----------

  function drawObstacle(o, s) {
    const top = GROUND_Y - o.h;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x, top, 7, o.h);
      ctx.fillRect(o.x + o.w - 7, top, 7, o.h);
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(o.x - 4, top + 12, o.w + 8, 9);
      ctx.fillRect(o.x - 4, top + 38, o.w + 8, 9);
    } else if (o.kind === 'bale') {
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8922a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + o.h / 2, o.w / 2 - 8, o.h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + o.h / 2, o.w / 2 - 18, o.h / 2 - 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (o.kind === 'oven') {
      // A hot kitchen oven on the floor: jump it, don't touch it.
      ctx.fillStyle = '#2b2b2b';
      rr(o.x, top, o.w, o.h, 6);
      ctx.fill();
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + 34, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + 38, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 8, top + 58, o.w - 16, 40);
      ctx.fillStyle = '#c0c0c0';
      ctx.beginPath();
      ctx.arc(o.x + 18, top + 12, 4, 0, Math.PI * 2);
      ctx.arc(o.x + o.w - 18, top + 12, 4, 0, Math.PI * 2);
      ctx.fill();
      // Heat shimmer.
      ctx.fillStyle = 'rgba(255, 122, 26, 0.25)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top - 8, o.w / 2, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'haystack') {
      // A haystack: jump it, or duck into it and hide.
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath();
      ctx.moveTo(o.x - 6, GROUND_Y);
      ctx.quadraticCurveTo(o.x + o.w / 2, top - 26, o.x + o.w + 6, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b8922a';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x + 12 + i * 16, top + 26 + (i % 2) * 8);
        ctx.quadraticCurveTo(o.x + 18 + i * 16, top + 44, o.x + 24 + i * 16, top + 58);
        ctx.stroke();
      }
      // Eyes peeking out when the turkey hides inside.
      if (s.turkey.hidden && s.turkey.hideStack === o) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2 - 10, top + 34, 6, 0, Math.PI * 2);
        ctx.arc(o.x + o.w / 2 + 10, top + 34, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1c1c1c';
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2 - 9, top + 34, 2.6, 0, Math.PI * 2);
        ctx.arc(o.x + o.w / 2 + 11, top + 34, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.spin);
    ctx.fillStyle = '#d7d7d7';
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.lineTo(14, -4);
    ctx.lineTo(22, 0);
    ctx.lineTo(14, 4);
    ctx.lineTo(-20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(-30, -5, 11, 10);
    ctx.restore();
    // A faint trail so the eye can follow it.
    ctx.strokeStyle = 'rgba(215,215,215,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(k.x - 40, k.y);
    ctx.lineTo(k.x - 18, k.y);
    ctx.stroke();
  }

  function drawCorn(c) {
    const y = c.y + Math.sin(c.bob) * 3;
    if (c.golden) {
      ctx.save();
      ctx.shadowColor = '#ffd94a';
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = c.golden ? '#ffd94a' : '#ffcf3f';
    ctx.beginPath();
    ctx.ellipse(c.x, y, 9, 15, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 120, 20, 0.55)';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(c.x + i * 4, y - 6, 1.6, 0, Math.PI * 2);
      ctx.arc(c.x + i * 4, y + 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.moveTo(c.x - 8, y + 10);
    ctx.lineTo(c.x - 16, y + 22);
    ctx.lineTo(c.x - 2, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c.x + 8, y + 10);
    ctx.lineTo(c.x + 16, y + 22);
    ctx.lineTo(c.x + 2, y + 16);
    ctx.closePath();
    ctx.fill();
    if (c.golden) ctx.restore();
  }

  function drawParticles(s) {
    for (const p of s.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD and screens ----------

  function pill(x, y, w, h) {
    ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
    rr(x, y, w, h, 12);
    ctx.fill();
  }

  function drawHUD(s, best, muted) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    // Score (left).
    pill(18, 14, 240, 58);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`SCORE ${s.score}`, 34, 34);
    ctx.fillStyle = '#ffd94a';
    ctx.font = '14px sans-serif';
    ctx.fillText(`BEST ${Math.max(best, s.score)}`, 34, 58);
    // Stage + distance (centre) with a progress bar to escape.
    const barW = 420;
    const barX = (VIEW.width - barW) / 2;
    pill(barX - 14, 14, barW + 28, 58);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${s.stage.name.toUpperCase()}  ·  ${Math.floor(s.distanceM)}m / ${ESCAPE_M}m`, VIEW.width / 2, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(barX, 52, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    rr(barX, 52, barW * clamp(s.distanceM / ESCAPE_M, 0, 1), 8, 4);
    ctx.fill();
    ctx.textAlign = 'left';
    // Lives (right) as hearts.
    pill(VIEW.width - 268, 14, 250, 58);
    for (let i = 0; i < 3; i += 1) {
      const hx = VIEW.width - 246 + i * 34;
      const hy = 43;
      ctx.fillStyle = i < s.lives ? '#e4572e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 12, hy - 4, hx - 5, hy - 12, hx, hy - 5);
      ctx.bezierCurveTo(hx + 5, hy - 12, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    // Farmer proximity: a bar that fills red as he closes in.
    const closeness = clamp(1 - (s.farmerGap - 30) / 180, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(VIEW.width - 168, 30, 130, 10, 5);
    ctx.fill();
    ctx.fillStyle = closeness > 0.66 ? '#e4572e' : closeness > 0.33 ? '#ff9f1c' : '#7fb069';
    rr(VIEW.width - 168, 30, 130 * closeness, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.fillText('FARMER', VIEW.width - 168, 56);
    if (s.farmerGap < 75) {
      ctx.fillStyle = Math.floor(s.time * 6) % 2 ? '#e4572e' : '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText("HE'S CLOSE!", VIEW.width - 168, 72);
    }
    // Mute state, in a pill of its own so it reads on any backdrop.
    pill(18, 82, 118, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '13px sans-serif';
    ctx.fillText(muted ? 'M: sound off' : 'M: sound on', 30, 97);
    // Controls hint, early in a run.
    if (s.distanceM < 60) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '15px sans-serif';
      ctx.fillText('SPACE jump  ·  ↓ duck / hide in haystacks  ·  P pause', 34, VIEW.height - 24);
    }
    // Stage banner.
    if (s.banner) {
      const a = clamp(s.banner.timer / 0.6, 0, 1);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 54px sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 12;
      ctx.fillText(s.banner.text, VIEW.width / 2, 190);
      ctx.font = '22px sans-serif';
      ctx.fillText(s.banner.sub, VIEW.width / 2, 228);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  function dim(alpha) {
    ctx.fillStyle = `rgba(20, 10, 4, ${alpha})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawTitle(s, best) {
    dim(0.45);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 84px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 16;
    ctx.fillText('TURKEY TROT', VIEW.width / 2, 190);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('THE GREAT ESCAPE', VIEW.width / 2, 236);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '19px sans-serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster. Run, turkey, run!', VIEW.width / 2, 292);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const lines = [
      'SPACE / ↑  jump fences, bales and ovens     ↓  duck under high knives — or hide in a haystack',
      'Eat corn to keep the farmer behind you. Reach 1500m and you are free.',
      'High knife? Duck. Low knife? Jump. The oven? Jump high and do not touch it.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 336 + i * 28));
    if (best > 0) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`BEST SCORE ${best}`, VIEW.width / 2, 448);
    }
    ctx.fillStyle = Math.floor(s.time * 2) % 2 ? '#fff' : '#ffd94a';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO START', VIEW.width / 2, 500);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    dim(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep running', VIEW.width / 2, 380);
    ctx.textAlign = 'left';
  }

  function drawOver(s, best) {
    dim(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 200);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('The farmer got his Thanksgiving dinner after all.', VIEW.width / 2, 248);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`SCORE ${s.score}`, VIEW.width / 2, 320);
    ctx.font = '20px sans-serif';
    ctx.fillText(`BEST ${Math.max(best, s.score)}   ·   DISTANCE ${Math.floor(s.distanceM)}m`, VIEW.width / 2, 360);
    ctx.fillStyle = Math.floor(s.time * 2) % 2 ? '#fff' : '#ffd94a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', VIEW.width / 2, 430);
    ctx.textAlign = 'left';
  }

  function drawEscaped(s, best) {
    dim(0.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 14;
    ctx.fillText('YOU ESCAPED!', VIEW.width / 2, 200);
    ctx.shadowBlur = 0;
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('1500m of running, dodging and gobbling — Thanksgiving is cancelled!', VIEW.width / 2, 248);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`SCORE ${s.score}`, VIEW.width / 2, 320);
    ctx.font = '20px sans-serif';
    ctx.fillText(`BEST ${Math.max(best, s.score)}`, VIEW.width / 2, 360);
    ctx.fillStyle = Math.floor(s.time * 2) % 2 ? '#fff' : '#ffd94a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', VIEW.width / 2, 430);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, muted) {
    const s = state;
    const t = s.time;
    const stage = s.stage.tint;
    // Shake: the whole view jolts for a moment after a hit.
    const shx = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 30 : 0;
    const shy = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 22 : 0;
    // Letterbox: fill the whole canvas with sky, then the 1280x720 view on top.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(1, SKY_BOT);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + shx * scale), dpr * (oy + shy * scale));
    // Ground-coloured strip under the view when the window is taller than 720.
    const groundScreenY = oy + GROUND_Y * scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = stage === 'kitchen' ? '#c68b52' : '#a9743f';
    ctx.fillRect(0, groundScreenY, cw, ch - groundScreenY);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + shx * scale), dpr * (oy + shy * scale));

    if (stage === 'kitchen') drawKitchenBackdrop();
    else {
      drawSky(t);
      drawHills(t, stage);
      if (stage === 'farm') drawFarmhouse(t);
    }
    drawGround(t, stage);

    // The hidden haystack is drawn over the turkey, so draw order matters:
    // obstacles, then turkey, then the stack the turkey hides in, then the rest.
    const hiddenStack = s.turkey.hidden ? s.turkey.hideStack : null;
    for (const o of s.obstacles) {
      if (o === hiddenStack) continue;
      drawObstacle(o, s);
    }
    drawTurkey(s, t);
    if (hiddenStack) drawObstacle(hiddenStack, s);
    drawFarmer(s, t);
    for (const k of s.knives) drawKnife(k);
    for (const c of s.corn) drawCorn(c);
    drawParticles(s);

    // A red vignette when the farmer is about to grab the turkey.
    if (!s.over && s.farmerGap < 75) {
      const pulse = 0.12 + 0.1 * Math.sin(t * 8);
      const vg = ctx.createRadialGradient(
        VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
        VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.75,
      );
      vg.addColorStop(0, 'rgba(228, 87, 46, 0)');
      vg.addColorStop(1, `rgba(228, 87, 46, ${pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(s, best, muted);
    if (screen === SCREEN_TITLE) drawTitle(s, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(s, best);
    else if (screen === SCREEN_ESCAPED) drawEscaped(s, best);
  }

  return { draw, resize };
}
