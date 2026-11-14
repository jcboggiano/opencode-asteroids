'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── EnemyBullet ───────────────────────────────────────────────────────────────
class EnemyBullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 220;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 4;
    this.radius = 3;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#ff4fa3';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar extends Asteroid {
  constructor(x, y, angle) {
    super(x, y, 1);
    const speed = (SPEEDS[1] + rand(-15, 15)) * 3;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl  = 8;
    this.life = 8;
    this.isShootingStar = true;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) {
      this.dead = true;
      explode(this.x, this.y, 6);
    }
  }

  draw() {
    const alpha = this.ttl < 2 ? (Math.floor(this.ttl * 8) % 2 === 0 ? 0.35 : 1) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Estela
    ctx.strokeStyle = 'rgba(255, 213, 74, 0.35)';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.08, this.y - this.vy * 0.08);
    ctx.stroke();

    // Cuerpo
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }
}

// ── Skins ─────────────────────────────────────────────────────────────────────
const SHIP_SHAPES = {
  clasica: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
  neon:    [[22, 0], [4, -6], [-10, -11], [-6, -2], [-6, 2], [-10, 11], [4, 6]],
  roja:    [[20, 0], [2, -5], [-9, -10], [-5, 0], [-9, 10], [2, 5]],
  dorada:  [[18, 0], [-2, -4], [-12, -12], [-8, 0], [-12, 12], [-2, 4]],
};

const SKINS = [
  { id: 'clasica', name: 'CLÁSICA', color: '#fff',    glow: null,      flame: 'rgba(255, 130, 0, 0.85)',   shape: SHIP_SHAPES.clasica, scale: 1, pointsMultiplier: 1 },
  { id: 'neon',    name: 'NEÓN',    color: '#00e5ff', glow: '#00e5ff', flame: 'rgba(0, 229, 255, 0.85)',   shape: SHIP_SHAPES.neon,    scale: 1, pointsMultiplier: 1 },
  { id: 'roja',    name: 'ROJA',    color: '#ff4d4d', glow: '#ff2200', flame: 'rgba(255, 90, 0, 0.85)',    shape: SHIP_SHAPES.roja,    scale: 1, pointsMultiplier: 1 },
  { id: 'dorada',  name: 'DORADA',  color: '#ffd54a', glow: '#ffb300', flame: 'rgba(255, 200, 60, 0.85)',  shape: SHIP_SHAPES.dorada,  scale: 1, pointsMultiplier: 1 },
  { id: 'morada',  name: 'MORADA',  color: '#b347ff', glow: '#8800ff', flame: 'rgba(179, 71, 255, 0.85)',  shape: SHIP_SHAPES.clasica, scale: 2, pointsMultiplier: 2 },
];

const SKIN_KEY = 'asteroids.skin';
let skinIndex = 0;

function loadSkin() {
  try {
    const saved = parseInt(localStorage.getItem(SKIN_KEY), 10);
    if (!Number.isNaN(saved) && saved >= 0 && saved < SKINS.length) skinIndex = saved;
  } catch (e) {}
}

function saveSkin() {
  try { localStorage.setItem(SKIN_KEY, String(skinIndex)); } catch (e) {}
}

const currentSkin = () => SKINS[skinIndex];

function traceShipShape(c, shape) {
  c.beginPath();
  c.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++)
    c.lineTo(shape[i][0], shape[i][1]);
  c.closePath();
}

function drawShipShape(c, skin, scale = null) {
  c.save();
  const finalScale = scale !== null ? scale : (skin.scale || 1);
  c.scale(finalScale, finalScale);
  c.strokeStyle = skin.color;
  c.lineWidth   = 1.5 / finalScale;
  c.lineJoin    = 'round';
  if (skin.glow) {
    c.shadowColor = skin.glow;
    c.shadowBlur  = 10 / finalScale;
  }
  traceShipShape(c, skin.shape);
  c.stroke();
  c.restore();
}

// ── OVNI enemigo ──────────────────────────────────────────────────────────────
class Enemy {
  constructor() {
    const MARGIN = 40;
    const edge = randInt(0, 3);
    if (edge === 0)      { this.x = MARGIN;     this.y = rand(0, H); }
    else if (edge === 1) { this.x = W - MARGIN; this.y = rand(0, H); }
    else if (edge === 2) { this.x = rand(0, W); this.y = MARGIN; }
    else                 { this.x = rand(0, W); this.y = H - MARGIN; }

    this.radius = 14;
    this.ttl    = 12;
    this.dead   = false;
    this.phase  = rand(0, Math.PI * 2);
    this.shootTimer = rand(1.5, 2.5);

    const angle = Math.atan2(H / 2 - this.y, W / 2 - this.x) + rand(-0.4, 0.4);
    const speed = rand(55, 85);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt, target) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.phase += dt * 3;
    this.ttl -= dt;
    if (this.ttl <= 0) { this.dead = true; return null; }

    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this.shootTimer = rand(1.5, 2.5);
      const angle = Math.atan2(target.y - this.y, target.x - this.x) + rand(-0.2, 0.2);
      return new EnemyBullet(this.x, this.y, angle);
    }
    return null;
  }

  draw() {
    const bob = Math.sin(this.phase) * 1.5;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.strokeStyle = '#ff4fa3';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.lineTo(14, 0);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(0, -12);
    ctx.lineTo(6, -6);
    ctx.stroke();

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    const skin = currentSkin();
    this.radius = 12 * (skin.scale || 1);
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shield        = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shield        > 0) this.shield        -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = this.speedBoost > 0 ? 520 : 260;  // px/s² (x2 con power-up)
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const skin = currentSkin();
    const NOSE = 21 * (skin.scale || 1);
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      const SPREAD = 0.18;
      return [-SPREAD, 0, SPREAD].map(a => new Bullet(ox, oy, this.angle + a));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin  = currentSkin();
    const shipScale = skin.scale || 1;
    const tailX = Math.min(...skin.shape.map(p => p[0])) * shipScale;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    drawShipShape(ctx, skin);

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(tailX, -4 * shipScale);
      ctx.lineTo(tailX - rand(6, 14) * shipScale, 0);
      ctx.lineTo(tailX,  4 * shipScale);
      ctx.strokeStyle = skin.flame;
      ctx.stroke();
    }

    // Escudo
    if (this.shield > 0) {
      const t = performance.now() / 1000;
      const pulse = 1 + Math.sin(t * 6) * 0.06;
      const blink = this.shield < 1.5 && Math.floor(this.shield * 8) % 2 === 0;
      ctx.save();
      ctx.globalAlpha = blink ? 0.35 : 0.85;
      ctx.strokeStyle = '#4dff88';
      ctx.fillStyle   = 'rgba(77, 255, 136, 0.08)';
      ctx.lineWidth   = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * pulse * shipScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── PowerUp ───────────────────────────────────────────────────────────────────
class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.radius = 12;
    this.ttl    = 10;
    this.life   = this.ttl;
    this.phase  = rand(0, Math.PI * 2);
    this.dead   = false;
  }

  update(dt) {
    this.ttl -= dt;
    this.phase += dt * 4;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const pulse = 1 + Math.sin(this.phase) * 0.12;
    const alpha = this.ttl < 2 ? (Math.floor(this.ttl * 6) % 2 === 0 ? 0.35 : 1) : 1;
    const isTriple = this.type === 'triple';
    const isShield = this.type === 'shield';
    const color = isTriple ? '#ffd54a' : isShield ? '#4dff88' : '#00e5ff';
    const fill  = isTriple ? 'rgba(255, 213, 74, 0.12)'
                : isShield ? 'rgba(77, 255, 136, 0.12)'
                : 'rgba(0, 229, 255, 0.12)';

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = color;
    ctx.fillStyle   = fill;
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isTriple) {
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth   = 2;
      for (const ox of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(ox,  7);
        ctx.lineTo(ox, -4);
        ctx.moveTo(ox - 2, -4);
        ctx.lineTo(ox,     -7);
        ctx.lineTo(ox + 2, -4);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      if (isShield) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(a) * 7;
          const py = Math.sin(a) * 7;
          if (i === 0) ctx.moveTo(px, py);
          else         ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.moveTo( 2, -9);
        ctx.lineTo(-6,  1);
        ctx.lineTo(-1,  1);
        ctx.lineTo(-2,  9);
        ctx.lineTo( 6, -1);
        ctx.lineTo( 1, -1);
        ctx.closePath();
      }
      ctx.fillStyle = color;
      ctx.fill();
    }

    ctx.restore();
  }
}

function randomPowerUpType() {
  const types = ['speed', 'shield', 'triple'];
  return types[randInt(0, types.length - 1)];
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups;
let enemies, enemyBullets;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;
let enemyTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnShootingStar() {
  const MARGIN = 40;
  const edge = randInt(0, 3);
  let x, y;
  if (edge === 0)      { x = MARGIN;     y = rand(0, H); }
  else if (edge === 1) { x = W - MARGIN; y = rand(0, H); }
  else if (edge === 2) { x = rand(0, W); y = MARGIN; }
  else                 { x = rand(0, W); y = H - MARGIN; }

  const angle = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.5, 0.5);
  asteroids.push(new ShootingStar(x, y, angle));
}

function initGame() {
  ship          = new Ship();
  bullets      = [];
  asteroids    = [];
  particles    = [];
  powerups     = [];
  enemies      = [];
  enemyBullets = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  starTimer  = rand(12, 18);
  enemyTimer = rand(10, 15);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets      = [];
  particles    = [];
  powerups     = [];
  enemies      = [];
  enemyBullets = [];
  enemyTimer   = rand(10, 15);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('KeyS')) {
    skinIndex = (skinIndex + 1) % SKINS.length;
    saveSkin();
  }

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    powerups.forEach(p => p.update(dt));
    powerups = powerups.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    enemies.forEach(e => { const b = e.update(dt, ship); if (b) enemyBullets.push(b); });
    enemies = enemies.filter(e => !e.dead);
    enemyBullets.forEach(b => b.update(dt));
    enemyBullets = enemyBullets.filter(b => !b.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  // Estrella fugaz periódica
  starTimer -= dt;
  if (starTimer <= 0) {
    spawnShootingStar();
    starTimer = rand(12, 18);
  }

  // OVNI enemigo periódico
  enemyTimer -= dt;
  if (enemyTimer <= 0) {
    if (enemies.length < 2) enemies.push(new Enemy());
    enemyTimer = rand(10, 15);
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));
  enemies.forEach(e => { const b = e.update(dt, ship); if (b) enemyBullets.push(b); });
  enemyBullets.forEach(b => b.update(dt));

  bullets      = bullets.filter(b => !b.dead);
  particles    = particles.filter(p => !p.dead);
  powerups     = powerups.filter(p => !p.dead);
  enemies      = enemies.filter(e => !e.dead);
  enemyBullets = enemyBullets.filter(b => !b.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        const basePoints = a.isShootingStar ? 150 : POINTS[a.size];
        const multiplier = currentSkin().pointsMultiplier || 1;
        score += basePoints * multiplier;
        explode(a.x, a.y, a.size * 5);
        if (Math.random() < 0.15)
          powerups.push(new PowerUp(a.x, a.y, randomPowerUpType()));
        newAsteroids.push(...a.split());
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs OVNI
  for (const b of bullets) {
    for (const e of enemies) {
      if (!e.dead && !b.dead && dist(b, e) < e.radius) {
        b.dead = true;
        e.dead = true;
        const multiplier = currentSkin().pointsMultiplier || 1;
        score += 200 * multiplier;
        explode(e.x, e.y, 8);
        if (Math.random() < 0.35)
          powerups.push(new PowerUp(e.x, e.y, randomPowerUpType()));
      }
    }
  }
  enemies = enemies.filter(e => !e.dead);
  bullets = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  // Proyectil enemigo vs nave
  for (const b of enemyBullets) {
    if (b.dead || ship.dead) continue;
    if (dist(ship, b) < ship.radius + b.radius) {
      b.dead = true;
      if (ship.shield > 0) {
        explode(b.x, b.y, 4);
      } else if (ship.invincible <= 0) {
        killShip();
        break;
      }
    }
  }
  enemyBullets = enemyBullets.filter(b => !b.dead);

  // OVNI vs nave
  for (const e of enemies) {
    if (ship.dead) break;
    if (dist(ship, e) < ship.radius + e.radius) {
      e.dead = true;
      explode(e.x, e.y, 8);
      if (ship.shield <= 0 && ship.invincible <= 0) { killShip(); break; }
    }
  }
  enemies = enemies.filter(e => !e.dead);

  // Nave vs power-up
  for (const p of powerups) {
    if (ship.dead) break;
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed')       ship.speedBoost = 5;
      else if (p.type === 'triple') ship.tripleShot = 5;
      else if (p.type === 'shield') ship.shield = 6;
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  drawShipShape(ctx, currentSkin(), 0.45);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  let hudY = 48;
  if (ship.speedBoost > 0) {
    ctx.fillStyle = '#00e5ff';
    ctx.fillText(`VELOCIDAD ${ship.speedBoost.toFixed(1)}s`, 14, hudY);
    hudY += 22;
  }
  if (ship.shield > 0) {
    ctx.fillStyle = '#4dff88';
    ctx.fillText(`ESCUDO ${ship.shield.toFixed(1)}s`, 14, hudY);
    hudY += 22;
  }
  if (ship.tripleShot > 0) {
    ctx.fillStyle = '#ffd54a';
    ctx.fillText(`TRIPLE ${ship.tripleShot.toFixed(1)}s`, 14, hudY);
  }
  ctx.fillStyle = '#fff';

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  ctx.textAlign = 'left';
  ctx.font = '13px monospace';
  ctx.fillStyle = currentSkin().color;
  ctx.fillText(`NAVE: ${currentSkin().name}  [S]`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  enemies.forEach(e => e.draw());
  enemyBullets.forEach(b => b.draw());
  bullets.forEach(b => b.draw());
  powerups.forEach(p => p.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

loadSkin();
initGame();
requestAnimationFrame(loop);
