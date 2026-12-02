// VOID SURGE — everything the eye sees: a parallax starfield, neon vector ships,
// particles, floating scores and the HUD: lives in the top-left corner, the score
// across the top, the wave number top-right, and the surge meter along the bottom.
// Nothing here rolls dice: every wobble comes from the world's own clock, so the
// same world state always paints the same frame.

import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function drawShip(ctx, x, y, scale, color, core, tilt, invuln) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  if (invuln > 0 && Math.floor(invuln * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  glow(ctx, color, 16);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDart(ctx, e) {
  glow(ctx, PALETTE.dart, 14);
  ctx.fillStyle = PALETTE.dart;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y + 16);
  ctx.lineTo(e.x + 14, e.y - 10);
  ctx.lineTo(e.x, e.y - 4);
  ctx.lineTo(e.x - 14, e.y - 10);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#ffd7e8';
  ctx.beginPath();
  ctx.arc(e.x, e.y - 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeaver(ctx, e) {
  glow(ctx, PALETTE.weaver, 14);
  ctx.fillStyle = PALETTE.weaver;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y - 16);
  ctx.lineTo(e.x + 14, e.y);
  ctx.lineTo(e.x, e.y + 16);
  ctx.lineTo(e.x - 14, e.y);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.t * 2);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
}

function drawBulwark(ctx, e) {
  glow(ctx, PALETTE.bulwark, 16);
  ctx.fillStyle = PALETTE.bulwark;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = e.x + Math.cos(a) * e.radius;
    const py = e.y + Math.sin(a) * e.radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#eadcff';
  ctx.beginPath();
  ctx.arc(e.x, e.y, 6, 0, Math.PI * 2);
  ctx.fill();
  // Hit points as pips above the hull.
  ctx.fillStyle = PALETTE.text;
  for (let i = 0; i < e.hp; i += 1) {
    ctx.fillRect(e.x - 12 + i * 9, e.y - e.radius - 12, 6, 4);
  }
}

function drawBoss(ctx, e) {
  const pulse = 1 + Math.sin(e.t * 3) * 0.05;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(pulse, pulse);
  glow(ctx, PALETTE.boss, 26);
  ctx.fillStyle = PALETTE.boss;
  ctx.beginPath();
  ctx.moveTo(-58, -18);
  ctx.lineTo(58, -18);
  ctx.lineTo(44, 22);
  ctx.lineTo(18, 34);
  ctx.lineTo(0, 26);
  ctx.lineTo(-18, 34);
  ctx.lineTo(-44, 22);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#2a0210';
  ctx.beginPath();
  ctx.arc(0, 2, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8fb0';
  ctx.beginPath();
  ctx.arc(0, 2, 11 + Math.sin(e.t * 5) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(-40, -8, 5, 0, Math.PI * 2);
  ctx.arc(40, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, u) {
  const colors = { spread: PALETTE.gold, rapid: PALETTE.weaver, shield: PALETTE.shield };
  const labels = { spread: '3X', rapid: '>>', shield: '()' };
  const color = colors[u.kind] ?? PALETTE.gold;
  const bob = Math.sin(u.t * 4) * 3;
  glow(ctx, color, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(u.x, u.y + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#081018';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[u.kind] ?? '?', u.x, u.y + bob + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };
  let width = FIELD.width;
  let height = FIELD.height;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || FIELD.width;
    height = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    scale.x = canvas.width / FIELD.width;
    scale.y = canvas.height / FIELD.height;
  }

  function drawBackground(state) {
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in place.
    const nebA = ctx.createRadialGradient(300, 180, 20, 300, 180, 420);
    nebA.addColorStop(0, 'rgba(38, 52, 120, 0.55)');
    nebA.addColorStop(1, 'rgba(38, 52, 120, 0)');
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebB = ctx.createRadialGradient(1020, 540, 20, 1020, 540, 380);
    nebB.addColorStop(0, 'rgba(90, 24, 96, 0.5)');
    nebB.addColorStop(1, 'rgba(90, 24, 96, 0)');
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of state.stars) {
      ctx.globalAlpha = 0.35 + s.layer * 0.25;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, s.y, s.size, s.size * 2.2);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen, best) {
    const top = 16;
    // Lives, top-left, as little ships.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LIVES', 24, top + 14);
    for (let i = 0; i < state.lives; i += 1) {
      drawShip(ctx, 88 + i * 30, top + 9, 0.62, PALETTE.player, PALETTE.playerCore, 0, 0);
    }
    // Score, top-centre, with the combo multiplier beneath it.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, top + 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, top + 46);
    if (state.multiplier > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`COMBO x${state.multiplier.toFixed(1)}`, FIELD.width / 2, top + 68);
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, top + 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 24, top + 46);
    // Boss health bar under the score.
    if (state.boss) {
      const w = 420;
      const x = (FIELD.width - w) / 2;
      const y = top + 78;
      const frac = Math.max(0, state.boss.hp / state.boss.maxHp);
      ctx.fillStyle = 'rgba(255, 46, 99, 0.25)';
      roundRect(ctx, x, y, w, 10, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.boss;
      roundRect(ctx, x, y, w * frac, 10, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('DREADNOUGHT', FIELD.width / 2, y + 26);
    }
    // Surge meter, bottom-centre.
    if (screen === SCREEN_PLAY) {
      const w = 300;
      const x = (FIELD.width - w) / 2;
      const y = FIELD.height - 30;
      const ready = state.surge >= 100;
      const pulse = ready ? 0.7 + Math.sin(state.time * 8) * 0.3 : 1;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(124, 247, 255, 0.18)';
      roundRect(ctx, x, y, w, 12, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.surge;
      roundRect(ctx, x, y, w * (state.surge / 100), 12, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = ready ? PALETTE.surge : PALETTE.muted;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(ready ? 'SURGE READY — PRESS SPACE' : 'SURGE — GRAZE BULLETS TO CHARGE', FIELD.width / 2, y - 8);
    }
    // Active power-up timers, bottom-left.
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    let line = FIELD.height - 24;
    if (state.spreadTimer > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`TRIPLE SHOT ${Math.ceil(state.spreadTimer)}s`, 24, line);
      line -= 20;
    }
    if (state.rapidTimer > 0) {
      ctx.fillStyle = PALETTE.weaver;
      ctx.fillText(`RAPID FIRE ${Math.ceil(state.rapidTimer)}s`, 24, line);
      line -= 20;
    }
    if (state.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.fillText('SHIELD', 24, line);
    }
    // Best score, bottom-right, quiet.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`BEST ${best}`, FIELD.width - 24, FIELD.height - 24);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const bob = Math.sin(state.time * 1.4) * 6;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 84px ${FONT}`;
    try {
      ctx.letterSpacing = '10px';
    } catch {
      // Older browsers ignore letter spacing; the title still reads.
    }
    glow(ctx, PALETTE.player, 30);
    ctx.fillText('VOID SURGE', FIELD.width / 2, 250 + bob);
    noGlow(ctx);
    try {
      ctx.letterSpacing = '0px';
    } catch {
      // Reset for the lines below.
    }
    ctx.fillStyle = PALETTE.surge;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('A NEON ARCADE SHOOTER', FIELD.width / 2, 292 + bob);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Fly with arrows, WASD or mouse — your cannon fires on its own.', FIELD.width / 2, 372);
    ctx.fillText('Graze enemy bullets to charge SURGE, then press SPACE to blast the sky clear.', FIELD.width / 2, 404);
    ctx.fillText('Chain kills for a combo multiplier. Survive the Dreadnought every fifth wave.', FIELD.width / 2, 436);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 24px ${FONT}`;
    const blink = Math.floor(state.time * 1.6) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 510);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 552);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 64px ${FONT}`;
    glow(ctx, PALETTE.danger, 24);
    ctx.fillText('GAME OVER', FIELD.width / 2, 240);
    noGlow(ctx);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 362);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText(`Reached wave ${state.wave}  ·  ${state.kills} raiders destroyed  ·  ${state.grazes} grazes`, FIELD.width / 2, 412);
    ctx.fillStyle = best > state.score ? PALETTE.muted : PALETTE.gold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(best > state.score ? `BEST ${best}` : 'NEW BEST!', FIELD.width / 2, 452);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    if (Math.floor(state.time * 1.6) % 2 === 0) ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 522);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Press P or Escape to keep flying', FIELD.width / 2, 384);
  }

  function draw(state, screen, best) {
    resize();
    ctx.save();
    // Screen shake, driven by the world's own clock so a frame is reproducible.
    if (state.shake > 0.2) {
      const s = state.shake;
      const ox = Math.sin(state.time * 91.7) * s * 0.6;
      const oy = Math.cos(state.time * 113.3) * s * 0.6;
      ctx.translate(ox, oy);
    }
    drawBackground(state);
    // A quiet band behind the top row, so drifting stars never peek through a
    // label. It goes down before the ships, so nothing it covers is dimmed.
    ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, 92);
    // Power-ups under the ships.
    for (const u of state.powerups) drawPowerup(ctx, u);
    // Raiders.
    for (const e of state.enemies) {
      if (e.kind === 'dart') drawDart(ctx, e);
      else if (e.kind === 'weaver') drawWeaver(ctx, e);
      else if (e.kind === 'bulwark') drawBulwark(ctx, e);
      else if (e.kind === 'boss') drawBoss(ctx, e);
    }
    // Bullets.
    for (const b of state.bullets) {
      glow(ctx, PALETTE.bullet, 10);
      ctx.fillStyle = PALETTE.bullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 1, 0, Math.PI * 2);
      ctx.fill();
      noGlow(ctx);
    }
    for (const b of state.enemyBullets) {
      glow(ctx, PALETTE.enemyBullet, 12);
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe3e8';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
      ctx.fill();
      noGlow(ctx);
    }
    // The player, and the shield ring around it.
    if (screen !== SCREEN_TITLE && !state.over) {
      const p = state.player;
      if (state.shield) {
        ctx.strokeStyle = PALETTE.shield;
        ctx.globalAlpha = 0.55 + Math.sin(state.time * 6) * 0.2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const tilt = Math.sin(state.time * 2) * 0.02;
      drawShip(ctx, p.x, p.y, 1, PALETTE.player, PALETTE.playerCore, tilt, p.invuln);
    }
    // Particles and floating scores.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = `bold 15px ${FONT}`;
    for (const pu of state.popups) {
      ctx.globalAlpha = Math.min(1, pu.life * 2);
      ctx.fillStyle = pu.color;
      ctx.fillText(pu.text, pu.x, pu.y);
    }
    ctx.globalAlpha = 1;
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${state.flash * 0.45})`;
      ctx.fillRect(-40, -40, FIELD.width + 80, FIELD.height + 80);
    }
    ctx.restore();
    drawHud(state, screen, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, resize };
}
