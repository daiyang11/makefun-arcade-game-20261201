// The screenshot scenes behind ?shot=start|play|boss|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot that looks a short way ahead, keeps clear of bullets and lines up shots,
// so the frame is what a real game looks like and the same seed always gives the
// same frame.

import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 32;
const END_LIMIT_SECONDS = 300;

/**
 * The autopilot: it holds a lane under one raider and lets the bullet stream do
 * the work, and only moves when a bullet is really about to cross its line.
 * It commits to one raider until that raider is gone, and leads it by its
 * sideways drift, since a bullet takes a while to climb. A pilot that chases
 * every target, or that samples danger only at one instant ahead, jitters and
 * walks into bullets instead of shooting.
 */
export function createPilot() {
  let target = null;
  let targetSince = 0;
  const lastSeen = new Map();

  function pickTarget(state, now) {
    if (target && state.enemies.includes(target) && now - targetSince < 1.5) return target;
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      if (e.y < 120) continue;
      // The lane it can reach soonest, preferring raiders low on the screen.
      const d = Math.abs(e.x - state.player.x) + (640 - e.y) * 0.15;
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    target = best;
    targetSince = now;
    return target;
  }

  function leadX(enemy, fromY, now) {
    const prev = lastSeen.get(enemy);
    const vx = prev ? (enemy.x - prev.x) / Math.max(STEP, now - prev.t) : 0;
    lastSeen.set(enemy, { x: enemy.x, t: now });
    const travel = Math.max(0, (fromY - enemy.y) / PLAYER.bulletSpeed);
    return enemy.x + Math.max(-320, Math.min(320, vx)) * travel;
  }

  /** Which way to dodge a bullet that will cross the player's line, or 0. */
  function dodge(state) {
    const p = state.player;
    let urgent = null;
    let urgentT = Infinity;
    for (const b of state.enemyBullets) {
      if (b.vy <= 40) continue;
      const t = (p.y - b.y) / b.vy;
      if (t < 0.05 || t > 0.5) continue;
      const xAt = b.x + b.vx * t;
      if (Math.abs(xAt - p.x) < 58 && t < urgentT) {
        urgentT = t;
        urgent = xAt;
      }
    }
    if (urgent === null) return 0;
    return urgent > p.x ? -1 : 1;
  }

  return function pilot(state) {
    const p = state.player;
    const now = state.time;
    const dodgeX = dodge(state);
    if (dodgeX !== 0) return { x: dodgeX, y: 0, surge: false };
    const mark = pickTarget(state, now);
    if (mark === null) {
      const home = FIELD.width / 2 - p.x;
      return { x: home > 24 ? 1 : home < -24 ? -1 : 0, y: 0, surge: false };
    }
    const aimX = leadX(mark, p.y, now);
    const dx = aimX - p.x;
    // A power-up close by is worth a detour when nothing threatens.
    for (const u of state.powerups) {
      if (Math.hypot(u.x - p.x, u.y - p.y) < 200) {
        return { x: u.x > p.x + 12 ? 1 : u.x < p.x - 12 ? -1 : 0, y: 0, surge: false };
      }
    }
    const surge = state.surge >= 100 && state.enemyBullets.length >= 6;
    return { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: 0, surge };
  };
}

/** A pilot that never moves: the end scene's hurried player, caught out fast. */
function stillPilot() {
  return { x: 0, y: 0, surge: false };
}

/**
 * Set `world` to the named scene (start, play, boss or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'boss' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'boss') {
    // Jump straight to the fifth wave and let the Dreadnought arrive.
    world.state.wave = 5;
    world.state.waveState = 'breather';
    world.state.breatherTimer = 0.01;
    const pilot = createPilot();
    let bossSeen = false;
    let bossTime = 0;
    for (let i = 0; i < 240 / STEP; i += 1) {
      const move = pilot(world.state);
      const events = world.step(STEP, move, move.surge, false);
      if (world.state.boss) {
        bossSeen = true;
        bossTime += STEP;
        // Take the frame once the sky is full of bullets and the Dreadnought
        // is near the middle of the screen, or after a long fight regardless.
        const centred = Math.abs(world.state.boss.x - FIELD.width / 2) < 170;
        if (bossTime >= 8 && centred && world.state.enemyBullets.length >= 10) break;
        if (bossTime >= 18) break;
      }
      if (events & EVENT_OVER) break;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: bossSeen ? world.state.score : 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? stillPilot : createPilot();
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = pilot(world.state);
    const events = world.step(STEP, move, move.surge, false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
