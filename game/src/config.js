// VOID SURGE — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many lives a run starts with. */
export const LIVES = 3;

export const PLAYER = {
  radius: 14,
  speed: 430,
  /** Seconds of invulnerability after a hit. */
  invulnerable: 2.0,
  /** Seconds between shots at base fire rate. */
  fireInterval: 0.15,
  /** Pixels per second a player bullet travels upward. */
  bulletSpeed: 760,
  bulletRadius: 4,
  /** How close an enemy bullet must pass to count as a graze. */
  grazeRadius: 34,
};

/** Seconds a kill stays "fresh" for the combo chain. */
export const COMBO_WINDOW = 2.5;
/** Each chained kill adds this much to the multiplier, up to the cap. */
export const COMBO_STEP = 0.5;
export const COMBO_MAX = 8;

export const SURGE = {
  /** Graze charge per bullet that passes close by. */
  grazeCharge: 7,
  /** Kill charge, scaled by the enemy's points. */
  killCharge: 4,
  /** Full meter. */
  max: 100,
  /** Damage the surge blast deals to every enemy on screen. */
  blastDamage: 3,
};

/** Enemy kinds, their points, hit points and how they move. */
export const ENEMY = {
  dart: { points: 10, hp: 1, radius: 15, speed: 138, speedPerWave: 9 },
  weaver: { points: 20, hp: 1, radius: 16, speed: 112, speedPerWave: 8 },
  bulwark: { points: 40, hp: 3, radius: 24, speed: 58, speedPerWave: 4 },
};

export const BULLET = {
  /** Enemy bullet speed, pixels per second. */
  speed: 265,
  speedPerWave: 10,
  radius: 5,
};

/** The boss that closes every fifth wave. */
export const BOSS = {
  points: 500,
  hp: 55,
  hpPerBoss: 18,
  radius: 58,
  /** Seconds between its bullet patterns. */
  patternInterval: 1.6,
  escortDarts: 4,
};

/** Wave make-up: how many of each enemy a wave fields, before the caps. */
export const WAVE = {
  dartBase: 6,
  dartPerWave: 2,
  dartMax: 26,
  weaverBase: 2,
  weaverPerWave: 1,
  weaverMax: 12,
  bulwarkPerWave: 0.5,
  bulwarkMax: 6,
  /** Seconds between spawns at the start of a wave, shrinking as waves rise. */
  spawnInterval: 0.6,
  spawnScale: 0.95,
  spawnMin: 0.22,
  /** Seconds of quiet between one wave's end and the next wave's first spawn. */
  breather: 1.4,
  /** Wave-clear bonus, per wave cleared. */
  clearBonus: 50,
};

/** Power-ups: how long each lasts, and the drop chance from a kill. */
export const POWERUP = {
  dropChance: 0.12,
  fallSpeed: 130,
  spreadSeconds: 12,
  rapidSeconds: 10,
  /** Fire interval while rapid is active. */
  rapidInterval: 0.08,
};

/** How many of each thing can exist at once. */
export const POOL = { bullets: 256, enemyBullets: 256, enemies: 48, particles: 320, popups: 24, powerups: 12 };

export const PALETTE = {
  space: '#04060f',
  nebulaA: '#131a3a',
  nebulaB: '#2a1040',
  star: '#cfe6ff',
  player: '#35f0ff',
  playerCore: '#e8feff',
  bullet: '#8ef6ff',
  enemyBullet: '#ff5d7a',
  dart: '#ff3d81',
  weaver: '#ff9f1c',
  bulwark: '#b26bff',
  boss: '#ff2e63',
  gold: '#ffd23d',
  shield: '#59ff8a',
  surge: '#7cf7ff',
  panel: '#0d1322',
  text: '#eef4ff',
  muted: '#8b93a3',
  danger: '#ff5d7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'void-surge.best';
