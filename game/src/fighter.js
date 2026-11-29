// Ember Clash — one fighter: physics, moves, health, meter and state.
// A fighter is a small state machine: idle / walk / jump / block / punch /
// kick / fireball / hit / ko. Attacks are data-driven from config.MOVES.

import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, JUMP_SPEED, MAX_HP,
  MAX_METER, METER_ON_TAKING_HIT, MOVES, WALK_SPEED,
} from './config.js';

export class Fighter {
  constructor(index, def) {
    this.index = index;
    this.def = def;
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;
    this.dark = def.dark;
    this.skin = def.skin;
    this.fire = def.fire;
    this.reset(def.startX);
    this.roundsWon = 0;
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.index === 0 ? 1 : -1;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null; // active move key: 'punch' | 'kick' | 'fireball'
    this.moveHitDone = false;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0; // white hit-flash timer
    this.walkPhase = 0;
    this.koFall = 0; // 0..1 fall-over progress once KO'd
  }

  get alive() { return this.hp > 0; }
  get busy() { return this.move !== null || this.state === 'hit' || this.state === 'ko'; }

  // -- input intent for this frame (already resolved to this fighter's keys)
  update(dt, input, foe, fx) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.state === 'ko') {
      this.koFall = Math.min(1, this.koFall + dt * 2.2);
      this.applyPhysics(dt);
      return;
    }

    // Face the opponent while free.
    if (!this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit') {
      this.applyPhysics(dt);
      if (this.stateT >= this.hitstun) this.setState('idle');
      return;
    }

    if (this.move) {
      const spec = MOVES[this.move];
      this.applyPhysics(dt);
      if (this.stateT >= spec.total) {
        this.move = null;
        this.setState('idle');
      }
      return;
    }

    // Free: walk / jump / block / start attacks.
    this.blocking = false;
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    // Moving toward/away is relative to facing, so flip when turned around.
    const moveDir = dir * this.facing;
    if (input.block && this.onGround) {
      this.blocking = true;
      this.setState('block');
      this.vx = 0;
    } else if (moveDir !== 0 && this.onGround) {
      this.setState('walk');
      this.vx = moveDir * WALK_SPEED * this.facing;
      this.walkPhase += dt * 11;
    } else {
      if (this.onGround) this.setState('idle');
      this.vx = 0;
    }

    if (input.jump && this.onGround) {
      this.vy = -JUMP_SPEED;
      this.onGround = false;
      this.setState('jump');
      fx.onJump(this);
    }

    if (input.punch) this.startMove('punch', fx);
    else if (input.kick) this.startMove('kick', fx);
    else if (input.fireball && this.meter >= MOVES.fireball.cost) this.startMove('fireball', fx);

    this.applyPhysics(dt);
  }

  startMove(key, fx) {
    const spec = MOVES[key];
    if (key === 'fireball') this.meter -= spec.cost;
    this.move = key;
    this.moveHitDone = false;
    this.setState(key);
    this.vx = 0;
    fx.onMoveStart(this, key);
  }

  applyPhysics(dt) {
    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 300) {
        // landing dust is emitted by the caller through fx hooks in main
      }
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') this.setState('idle');
    } else {
      this.onGround = false;
    }
    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
  }

  // Called by combat when an attack's active window overlaps the foe.
  // Returns the damage actually dealt (0 when out of range / already hit).
  tryHit(foe, fx) {
    if (!this.move || this.moveHitDone) return 0;
    const spec = MOVES[this.move];
    if (this.move === 'fireball') return 0; // fireballs hit as projectiles
    if (this.stateT < spec.startup || this.stateT > spec.startup + spec.active) return 0;
    const dist = Math.abs(foe.x - this.x);
    const reach = spec.range + 26; // both fighters have body radius
    if (dist > reach) return 0;
    // Must be roughly facing the foe and on the same height band.
    if (Math.sign(foe.x - this.x) !== this.facing) return 0;
    if (Math.abs(foe.y - this.y) > 130) return 0;
    this.moveHitDone = true;
    return this.applyDamageTo(foe, spec, fx);
  }

  applyDamageTo(foe, spec, fx) {
    let dmg = spec.damage;
    let blocked = false;
    if (foe.blocking && foe.onGround) {
      dmg = 1; // chip damage leaks through a block
      blocked = true;
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    foe.meter = Math.min(MAX_METER, foe.meter + METER_ON_TAKING_HIT);
    this.meter = Math.min(MAX_METER, this.meter + (spec.meter || 0));
    if (!blocked) {
      foe.enterHit(spec.hitstun, spec.knockback * this.facing, fx);
    } else {
      foe.vx = spec.knockback * 0.35 * this.facing;
      fx.onBlock(foe, this);
    }
    fx.onHitLanded(this, foe, dmg, blocked);
    if (foe.hp <= 0) foe.enterKo(fx);
    return dmg;
  }

  enterHit(hitstun, knockback, fx) {
    this.move = null;
    this.hitstun = hitstun;
    this.stateT = 0;
    this.state = 'hit';
    this.vx = knockback;
    this.flash = 0.14;
    fx.onHurt(this);
  }

  enterKo(fx) {
    this.move = null;
    this.state = 'ko';
    this.stateT = 0;
    this.vx = 0;
    this.koFall = 0;
    fx.onKo(this);
  }

  setState(s) {
    if (this.state !== s) {
      this.state = s;
      this.stateT = 0;
    }
  }
}
