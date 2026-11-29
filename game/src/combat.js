// Ember Clash — combat effects: fireball projectiles, hit sparks, dust,
// floating damage numbers and screen shake. Pure presentation + projectiles;
// damage itself lives in fighter.js.

import { GROUND_Y, MOVES, VIEW_W } from './config.js';

export class Projectile {
  constructor(owner, x, y, dir, colors) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.colors = colors;
    this.r = 20;
    this.t = 0;
    this.dead = false;
  }

  update(dt, fighters, fx) {
    this.t += dt;
    this.x += MOVES.fireball.speed * this.dir * dt;
    if (this.x < -40 || this.x > VIEW_W + 40) { this.dead = true; return; }
    for (const f of fighters) {
      if (f === this.owner || f.state === 'ko') continue;
      if (Math.abs(f.x - this.x) < 46 && Math.abs(f.y - 34 - this.y) < 78) {
        this.dead = true;
        const spec = MOVES.fireball;
        this.owner.applyDamageTo(f, spec, fx);
        fx.burst(this.x, this.y, this.colors[0], 18, 260);
        break;
      }
    }
  }
}

export class Effects {
  constructor() {
    this.particles = [];
    this.numbers = [];
    this.projectiles = [];
    this.shake = 0;
    this.shakeMag = 0;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: 0.35 + Math.random() * 0.3, t: 0,
        size: 2 + Math.random() * 4, color,
        grav: 500,
      });
    }
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 60,
        life: 0.4 + Math.random() * 0.25, t: 0,
        size: 3 + Math.random() * 4, color: '#c9a06a', grav: 120,
      });
    }
  }

  fireTrail(x, y, color) {
    this.particles.push({
      x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
      life: 0.25, t: 0, size: 4 + Math.random() * 5, color, grav: 0,
    });
  }

  damageNumber(x, y, text, color) {
    this.numbers.push({ x, y, text, color, t: 0, life: 0.9 });
  }

  addShake(mag, dur) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shake = Math.max(this.shake, dur);
  }

  spawnFireball(owner) {
    const y = owner.y - 96;
    const x = owner.x + owner.facing * 46;
    this.projectiles.push(new Projectile(owner, x, y, owner.facing, owner.fire));
  }

  update(dt, fighters, fx) {
    for (const p of this.projectiles) p.update(dt, fighters, fx);
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    for (const p of this.projectiles) {
      this.fireTrail(p.x - p.dir * 22, p.y + (Math.random() - 0.5) * 16, p.colors[0]);
    }
    for (const pt of this.particles) {
      pt.t += dt;
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.y > GROUND_Y) { pt.y = GROUND_Y; pt.vy *= -0.3; }
    }
    this.particles = this.particles.filter((pt) => pt.t < pt.life);
    for (const n of this.numbers) { n.t += dt; n.y -= 55 * dt; }
    this.numbers = this.numbers.filter((n) => n.t < n.life);
    if (this.shake > 0) {
      this.shake -= dt;
      if (this.shake <= 0) this.shakeMag = 0;
    }
  }

  shakeOffset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    const m = this.shakeMag * (this.shake / 0.3);
    return {
      x: (Math.random() - 0.5) * 2 * m,
      y: (Math.random() - 0.5) * 2 * m,
    };
  }
}
