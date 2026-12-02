// VOID SURGE — the whole simulation, no DOM in here: the same seed always plays
// the same game. The player flies a lone interceptor against descending raiders.
// Kills chain into a combo multiplier; enemy bullets grazed up close charge the
// surge meter, and a full meter fires a screen-clearing blast. Every fifth wave
// ends with a Dreadnought boss.

import {
  BOSS, BULLET, COMBO_MAX, COMBO_STEP, COMBO_WINDOW, ENEMY, FIELD,
  LIVES, PLAYER, POOL, POWERUP, SURGE, WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_BOSS = 8;
export const EVENT_SURGE = 16;

export const KIND_DART = 'dart';
export const KIND_WEAVER = 'weaver';
export const KIND_BULWARK = 'bulwark';
export const KIND_BOSS = 'boss';

/** Roster of a wave: boss waves field a Dreadnought with escorts, the rest a mix. */
function waveRoster(wave, rng) {
  const roster = [];
  if (wave % 5 === 0) {
    roster.push({ kind: KIND_BOSS });
    for (let i = 0; i < BOSS.escortDarts; i += 1) roster.push({ kind: KIND_DART });
    return roster;
  }
  const darts = Math.min(WAVE.dartBase + WAVE.dartPerWave * wave, WAVE.dartMax);
  const weavers = wave >= 2 ? Math.min(WAVE.weaverBase + WAVE.weaverPerWave * (wave - 1), WAVE.weaverMax) : 0;
  const bulwarks = wave >= 3 ? Math.min(Math.floor(wave * WAVE.bulwarkPerWave), WAVE.bulwarkMax) : 0;
  for (let i = 0; i < darts; i += 1) roster.push({ kind: KIND_DART });
  for (let i = 0; i < weavers; i += 1) roster.push({ kind: KIND_WEAVER });
  for (let i = 0; i < bulwarks; i += 1) roster.push({ kind: KIND_BULWARK });
  // Shuffle the spawn order so the wave never reads the same twice.
  for (let i = roster.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  return roster;
}

export function createWorld(rng) {
  const state = {
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    lives: LIVES,
    wave: 1,
    waveState: 'breather',
    breatherTimer: 1.0,
    spawnQueue: [],
    spawnTimer: 0,
    surge: 0,
    spreadTimer: 0,
    rapidTimer: 0,
    shield: false,
    player: { x: FIELD.width / 2, y: 640, invuln: 0, fireTimer: 0.3 },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    particles: [],
    popups: [],
    powerups: [],
    stars: [],
    shake: 0,
    flash: 0,
    kills: 0,
    grazes: 0,
    over: false,
    boss: null,
  };

  function makeStars() {
    state.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      for (let i = 0; i < 42; i += 1) {
        state.stars.push({
          x: rng.range(0, FIELD.width),
          y: rng.range(0, FIELD.height),
          speed: 14 + layer * 22,
          size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
          layer,
        });
      }
    }
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.lives = LIVES;
    state.wave = 1;
    state.waveState = 'breather';
    state.breatherTimer = 1.0;
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.surge = 0;
    state.spreadTimer = 0;
    state.rapidTimer = 0;
    state.shield = false;
    state.player.x = FIELD.width / 2;
    state.player.y = 640;
    state.player.invuln = 0;
    state.player.fireTimer = 0.3;
    state.bullets = [];
    state.enemyBullets = [];
    state.enemies = [];
    state.particles = [];
    state.popups = [];
    state.powerups = [];
    state.shake = 0;
    state.flash = 0;
    state.kills = 0;
    state.grazes = 0;
    state.over = false;
    state.boss = null;
    makeStars();
  }

  function addPopup(x, y, text, color) {
    if (state.popups.length >= POOL.popups) state.popups.shift();
    state.popups.push({ x, y, text, color, life: 0.9 });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL.particles) state.particles.shift();
      const angle = rng.range(0, Math.PI * 2);
      const v = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: rng.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: rng.range(1.5, 3.5),
      });
    }
  }

  function spawnEnemy(kind) {
    const spec = kind === KIND_BOSS ? BOSS : ENEMY[kind];
    const enemy = {
      kind,
      x: rng.range(50, FIELD.width - 50),
      y: -40,
      hp: kind === KIND_BOSS ? BOSS.hp + BOSS.hpPerBoss * (Math.floor(state.wave / 5) - 1) : spec.hp,
      maxHp: 0,
      radius: spec.radius,
      speed: kind === KIND_BOSS ? 90 : spec.speed + spec.speedPerWave * state.wave,
      baseX: 0,
      phase: rng.range(0, Math.PI * 2),
      fireTimer: rng.range(1.2, 2.4),
      pattern: 0,
      patternTimer: 1.2,
      t: 0,
    };
    enemy.maxHp = enemy.hp;
    enemy.baseX = enemy.x;
    if (kind === KIND_BOSS) {
      enemy.x = FIELD.width / 2;
      enemy.baseX = enemy.x;
      state.boss = enemy;
      state.pendingBoss = true;
    }
    state.enemies.push(enemy);
    return enemy;
  }

  function startWave() {
    state.spawnQueue = waveRoster(state.wave, rng);
    state.spawnTimer = 0.2;
    state.waveState = 'spawning';
  }

  function firePlayerBullet() {
    const p = state.player;
    const spread = state.spreadTimer > 0;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const a of angles) {
      if (state.bullets.length >= POOL.bullets) return;
      state.bullets.push({
        x: p.x,
        y: p.y - 18,
        vx: Math.sin(a) * PLAYER.bulletSpeed,
        vy: -Math.cos(a) * PLAYER.bulletSpeed,
        radius: PLAYER.bulletRadius,
      });
    }
  }

  function fireAimed(from, speed, spread = 0) {
    if (state.enemyBullets.length >= POOL.enemyBullets) return;
    const p = state.player;
    const angle = Math.atan2(p.y - from.y, p.x - from.x) + spread;
    state.enemyBullets.push({
      x: from.x,
      y: from.y + from.radius * 0.6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: BULLET.radius,
      grazed: false,
    });
  }

  function fireRadial(from, count, speed, offset = 0) {
    for (let i = 0; i < count; i += 1) {
      if (state.enemyBullets.length >= POOL.enemyBullets) return;
      const angle = offset + (i / count) * Math.PI * 2;
      state.enemyBullets.push({
        x: from.x,
        y: from.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: BULLET.radius,
        grazed: false,
      });
    }
  }

  function dropPowerup(x, y) {
    if (!rng.chance(POWERUP.dropChance) || state.powerups.length >= POOL.powerups) return;
    const kind = rng.pick(['spread', 'rapid', 'shield']);
    state.powerups.push({ x, y, kind, vy: POWERUP.fallSpeed, t: rng.range(0, Math.PI * 2) });
  }

  function killEnemy(enemy, index) {
    const spec = enemy.kind === KIND_BOSS ? BOSS : ENEMY[enemy.kind];
    state.enemies.splice(index, 1);
    state.kills += 1;
    state.combo += 1;
    state.comboTimer = COMBO_WINDOW;
    state.multiplier = Math.min(1 + (state.combo - 1) * COMBO_STEP, COMBO_MAX);
    const gained = Math.round(spec.points * state.multiplier);
    state.score += gained;
    state.surge = Math.min(SURGE.max, state.surge + SURGE.killCharge);
    addPopup(enemy.x, enemy.y, `+${gained}`, '#ffd23d');
    burst(enemy.x, enemy.y, enemy.kind === KIND_BOSS ? '#ff2e63' : '#ff9f1c', enemy.kind === KIND_BOSS ? 70 : 18, 260);
    state.shake = Math.max(state.shake, enemy.kind === KIND_BOSS ? 14 : 4);
    if (enemy.kind === KIND_BOSS) {
      state.boss = null;
      state.flash = 0.5;
    }
    dropPowerup(enemy.x, enemy.y);
  }

  function hurtPlayer(sourceX, sourceY) {
    const p = state.player;
    if (p.invuln > 0 || state.over) return 0;
    if (state.shield) {
      state.shield = false;
      p.invuln = 1.0;
      burst(p.x, p.y, '#59ff8a', 22, 240);
      addPopup(p.x, p.y - 30, 'SHIELD DOWN', '#59ff8a');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
    p.invuln = PLAYER.invulnerable;
    state.shake = 16;
    state.flash = 0.45;
    burst(p.x, p.y, '#35f0ff', 40, 320);
    if (state.lives <= 0) {
      state.over = true;
      burst(p.x, p.y, '#ff5d7a', 80, 380);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function fireSurge() {
    if (state.surge < SURGE.max || state.over) return 0;
    state.surge = 0;
    state.flash = 0.7;
    state.shake = 18;
    for (const b of state.enemyBullets) burst(b.x, b.y, '#7cf7ff', 2, 120);
    state.enemyBullets = [];
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      enemy.hp -= SURGE.blastDamage;
      if (enemy.hp <= 0) killEnemy(enemy, i);
    }
    return EVENT_SURGE;
  }

  function updatePlayer(dt, move) {
    const p = state.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (state.spreadTimer > 0) state.spreadTimer -= dt;
    if (state.rapidTimer > 0) state.rapidTimer -= dt;
    // Keyboard direction, or steer straight at the pointer.
    let mx = move.x;
    let my = move.y;
    if (move.pointer) {
      const dx = move.pointer.x - p.x;
      const dy = move.pointer.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        mx = dx / dist;
        my = dy / dist;
      } else {
        mx = 0;
        my = 0;
      }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    const speed = move.pointer ? PLAYER.speed * 1.35 : PLAYER.speed;
    p.x = Math.min(FIELD.width - 24, Math.max(24, p.x + mx * speed * dt));
    p.y = Math.min(FIELD.height - 30, Math.max(70, p.y + my * speed * dt));
    p.fireTimer -= dt;
    if (p.fireTimer <= 0) {
      firePlayerBullet();
      p.fireTimer = state.rapidTimer > 0 ? POWERUP.rapidInterval : PLAYER.fireInterval;
    }
    // Engine trail.
    if (rng.chance(0.6) && state.particles.length < POOL.particles) {
      state.particles.push({
        x: p.x + rng.range(-4, 4), y: p.y + 16,
        vx: rng.range(-12, 12), vy: rng.range(60, 120),
        life: 0.3, maxLife: 0.3, color: '#35f0ff', size: 2,
      });
    }
  }

  function updateEnemies(dt) {
    const p = state.player;
    const bulletSpeed = BULLET.speed + BULLET.speedPerWave * state.wave;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.t += dt;
      if (e.kind === KIND_DART) {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 2.2 + e.phase) * 26;
      } else if (e.kind === KIND_WEAVER) {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 3.1 + e.phase) * 90;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && e.y > 20 && e.y < 480) {
          fireAimed(e, bulletSpeed);
          e.fireTimer = rng.range(2.0, 3.0);
        }
      } else if (e.kind === KIND_BULWARK) {
        if (e.y < 130) e.y += e.speed * dt;
        else e.x = e.baseX + Math.sin(e.t * 0.9 + e.phase) * 130;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && e.y > 20) {
          fireAimed(e, bulletSpeed * 0.9, -0.22);
          fireAimed(e, bulletSpeed * 0.9, 0);
          fireAimed(e, bulletSpeed * 0.9, 0.22);
          e.fireTimer = rng.range(2.4, 3.2);
        }
      } else if (e.kind === KIND_BOSS) {
        if (e.y < 110) e.y += e.speed * dt;
        else e.x = FIELD.width / 2 + Math.sin(e.t * 0.7 + e.phase) * 380;
        e.patternTimer -= dt;
        if (e.patternTimer <= 0 && e.y > 40) {
          e.pattern = (e.pattern + 1) % 3;
          if (e.pattern === 0) fireRadial(e, 14, bulletSpeed * 0.85, e.t);
          else if (e.pattern === 1) {
            fireAimed(e, bulletSpeed * 1.05, -0.18);
            fireAimed(e, bulletSpeed * 1.05, 0);
            fireAimed(e, bulletSpeed * 1.05, 0.18);
          } else fireRadial(e, 8, bulletSpeed * 0.7, 0.4);
          e.patternTimer = BOSS.patternInterval;
        }
        // Escorts trickle in while the boss lives.
        if (state.enemies.length < 6 && rng.chance(dt * 0.5)) spawnEnemy(KIND_DART);
      }
      if (e.x < e.radius) e.x = e.radius;
      if (e.x > FIELD.width - e.radius) e.x = FIELD.width - e.radius;
      // A raider that slips past the bottom line is gone, no penalty.
      if (e.y > FIELD.height + 60) {
        if (e.kind === KIND_BOSS) state.boss = null;
        state.enemies.splice(i, 1);
      }
    }
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -24 || b.x < -24 || b.x > FIELD.width + 24) state.bullets.splice(i, 1);
    }
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -24 || b.y > FIELD.height + 24 || b.x < -24 || b.x > FIELD.width + 24) {
        state.enemyBullets.splice(i, 1);
      }
    }
  }

  function collide() {
    let events = 0;
    const p = state.player;
    // Player bullets against enemies.
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      let spent = false;
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const reach = b.radius + e.radius;
        if (dx * dx + dy * dy < reach * reach) {
          spent = true;
          e.hp -= 1;
          burst(b.x, b.y, '#8ef6ff', 3, 140);
          if (e.hp <= 0) killEnemy(e, j);
          break;
        }
      }
      if (spent) state.bullets.splice(i, 1);
    }
    if (state.over) return events;
    // Enemy bullets against the player, with grazing.
    const hitReach = PLAYER.radius + BULLET.radius - 3;
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < hitReach) {
        state.enemyBullets.splice(i, 1);
        events |= hurtPlayer(b.x, b.y);
        if (state.over) return events;
      } else if (!b.grazed && dist < PLAYER.grazeRadius) {
        b.grazed = true;
        state.grazes += 1;
        state.surge = Math.min(SURGE.max, state.surge + SURGE.grazeCharge);
        addPopup(b.x, b.y - 10, 'GRAZE', '#7cf7ff');
      }
    }
    // Raiders ramming the player.
    for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
      const e = state.enemies[j];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const reach = PLAYER.radius + e.radius - 4;
      if (dx * dx + dy * dy < reach * reach) {
        burst(e.x, e.y, '#ff9f1c', 20, 260);
        state.enemies.splice(j, 1);
        if (e.kind === KIND_BOSS) state.boss = null;
        events |= hurtPlayer(e.x, e.y);
        if (state.over) return events;
      }
    }
    // Power-ups.
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      const dx = u.x - p.x;
      const dy = u.y - p.y;
      if (dx * dx + dy * dy < 30 * 30) {
        if (u.kind === 'spread') {
          state.spreadTimer = POWERUP.spreadSeconds;
          addPopup(p.x, p.y - 34, 'TRIPLE SHOT', '#ffd23d');
        } else if (u.kind === 'rapid') {
          state.rapidTimer = POWERUP.rapidSeconds;
          addPopup(p.x, p.y - 34, 'RAPID FIRE', '#ff9f1c');
        } else {
          state.shield = true;
          addPopup(p.x, p.y - 34, 'SHIELD UP', '#59ff8a');
        }
        state.powerups.splice(i, 1);
      }
    }
    return events;
  }

  function updateFx(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pu = state.popups[i];
      pu.y -= 34 * dt;
      pu.life -= dt;
      if (pu.life <= 0) state.popups.splice(i, 1);
    }
    for (const s of state.stars) {
      s.y += s.speed * dt;
      if (s.y > FIELD.height) {
        s.y = -2;
        s.x = rng.range(0, FIELD.width);
      }
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 42 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - 1.6 * dt);
  }

  function updatePowerups(dt) {
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      u.t += dt;
      u.y += u.vy * dt;
      u.x += Math.sin(u.t * 3) * 12 * dt;
      if (u.y > FIELD.height + 20) state.powerups.splice(i, 1);
    }
  }

  function updateWaves(dt) {
    if (state.waveState === 'breather') {
      state.breatherTimer -= dt;
      if (state.breatherTimer <= 0) startWave();
      return 0;
    }
    if (state.waveState === 'spawning') {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const next = state.spawnQueue.shift();
        if (next) {
          spawnEnemy(next.kind);
          const interval = Math.max(WAVE.spawnMin, WAVE.spawnInterval * Math.pow(WAVE.spawnScale, state.wave));
          state.spawnTimer = interval;
        } else {
          state.waveState = 'fighting';
        }
      }
      return 0;
    }
    // Fighting: the wave is clear once nothing is left to kill.
    if (state.enemies.length === 0 && state.spawnQueue.length === 0) {
      const bonus = WAVE.clearBonus * state.wave;
      state.score += bonus;
      addPopup(FIELD.width / 2, 300, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffd23d');
      state.wave += 1;
      state.waveState = 'breather';
      state.breatherTimer = WAVE.breather;
      return EVENT_WAVE;
    }
    return 0;
  }

  /**
   * Advance the world one fixed step. `move` is {x, y} in -1..1, or {pointer}
   * to steer at the pointer. `surgePressed` fires the surge blast. `attract`
   * runs the title backdrop: drifting stars and raiders, no player, no score.
   */
  function step(dt, move, surgePressed, attract = false) {
    state.time += dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    updateFx(dt);
    if (attract) {
      // Title backdrop: a few raiders drift down for life, never firing.
      if (state.enemies.length < 7 && rng.chance(dt * 1.4)) {
        const e = spawnEnemy(rng.pick([KIND_DART, KIND_WEAVER]));
        e.y = rng.range(-40, 240);
      }
      for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
        const e = state.enemies[i];
        e.t += dt;
        e.y += e.speed * 0.55 * dt;
        e.x = e.baseX + Math.sin(e.t * 2 + e.phase) * 40;
        if (e.y > FIELD.height + 60) state.enemies.splice(i, 1);
      }
      return 0;
    }
    if (state.over) return 0;
    let events = 0;
    if (surgePressed) events |= fireSurge();
    updatePlayer(dt, move);
    events |= updateWaves(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updatePowerups(dt);
    events |= collide();
    if (state.pendingBoss) {
      state.pendingBoss = false;
      events |= EVENT_BOSS;
    }
    return events;
  }

  reset();
  return { state, reset, step, startWave, fireSurge, waveRoster };
}
