// Ember Clash — game loop, input, rounds and the fx hooks that tie the
// fighters, projectiles and particles together. No network, no assets:
// a static page that plays in any desktop browser.

import { FIGHTERS, GROUND_Y, MAX_METER, MOVES, ROUNDS_TO_WIN, ROUND_TIME, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { Effects } from './combat.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';

// Player key maps. Distinct keys per player, one keyboard, two fighters.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', fireball: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', fireball: 'KeyO',
};

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.sounds = new SoundBank();
    this.fx = new Effects();
    this.fighters = [new Fighter(0, FIGHTERS[0]), new Fighter(1, FIGHTERS[1])];
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.time = 0;
    this.timeLeft = ROUND_TIME;
    this.announce = '';
    this.announceT = 0;
    this.phaseT = 0;
    this.winner = null;
    this.loser = null;
    this.roundWinner = null;
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered keys, consumed each frame
    this.slowmo = 1;
    this.lastTs = 0;
    this.bindInput();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  // -- input ---------------------------------------------------------------
  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      this.sounds.ensure();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === 'Enter' && this.phase === 'title') this.startMatch();
      if (e.code === 'KeyR' && this.phase === 'matchEnd') this.startMatch();
      if (e.code === 'KeyM') {
        const muted = this.sounds.toggleMute();
        this.announce = muted ? 'MUTED' : 'SOUND ON';
        this.announceT = 0.8;
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed.clear(); });
    this.canvas.addEventListener('mousedown', () => {
      this.sounds.ensure();
      if (this.phase === 'title') this.startMatch();
      else if (this.phase === 'matchEnd') this.startMatch();
    });
  }

  playerInput(map) {
    const held = (code) => this.keys.has(code);
    const hit = (code) => this.pressed.has(code);
    return {
      left: held(map.left),
      right: held(map.right),
      jump: hit(map.jump),
      block: held(map.block),
      punch: hit(map.punch),
      kick: hit(map.kick),
      fireball: hit(map.fireball),
    };
  }

  // -- match flow ----------------------------------------------------------
  startMatch() {
    for (const f of this.fighters) {
      f.roundsWon = 0;
      f.reset(f.def.startX);
    }
    this.fx.projectiles = [];
    this.fx.particles = [];
    this.fx.numbers = [];
    this.round = 1;
    this.winner = null;
    this.loser = null;
    this.startRound();
  }

  startRound() {
    for (const f of this.fighters) f.reset(f.def.startX);
    this.fx.projectiles = [];
    this.timeLeft = ROUND_TIME;
    this.phase = 'intro';
    this.phaseT = 0;
    this.announce = '';
    this.sounds.round();
  }

  beginFight() {
    this.phase = 'fight';
    this.announce = 'FIGHT!';
    this.announceT = 1.0;
    this.sounds.round();
  }

  endRound(winner, reason) {
    const loser = this.fighters.find((f) => f !== winner);
    winner.roundsWon += 1;
    this.roundWinner = winner;
    this.loser = loser;
    if (reason === 'ko') {
      this.announce = 'K.O.!';
      this.slowmo = 0.25;
      setTimeout(() => { this.slowmo = 1; }, 450);
    } else {
      this.announce = 'TIME!';
    }
    this.sounds.ko();
    this.fx.addShake(10, 0.4);
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.phase = 'matchEnd';
      this.winner = winner;
      this.sounds.win();
    } else {
      this.phase = 'roundEnd';
    }
    this.phaseT = 0;
  }

  // -- fx hooks (called by fighters / combat) ------------------------------
  get hooks() {
    return {
      // Projectiles ask their `fx` argument for a burst; the object they get
      // is this hooks bag, so forward the call to the real effects instance.
      burst: (x, y, color, count, speed) => this.fx.burst(x, y, color, count, speed),
      onJump: (f) => { this.sounds.jump(); this.fx.dust(f.x, GROUND_Y, 5); },
      onMoveStart: (f, key) => {
        if (key === 'fireball') {
          this.sounds.fireball();
          this.fx.spawnFireball(f);
        } else {
          this.sounds.whiff();
        }
      },
      onHurt: () => {},
      onHitLanded: (att, foe, dmg, blocked) => {
        if (blocked) {
          this.sounds.block();
          this.fx.burst(foe.x - att.facing * 30, foe.y - 100, '#9fd8ff', 8, 160);
          this.fx.damageNumber(foe.x, foe.y - 190, 'BLOCK', '#9fd8ff');
          return;
        }
        const move = att.move;
        if (move === 'kick') this.sounds.kick(); else this.sounds.punch();
        this.fx.burst(foe.x - att.facing * 30, foe.y - 100, '#ffd94d', move === 'kick' ? 16 : 11, 300);
        this.fx.damageNumber(foe.x, foe.y - 190, `-${dmg}`, '#ffe14d');
        this.fx.addShake(move === 'kick' ? 7 : 4, 0.18);
        if (move === 'fireball') this.fx.burst(foe.x, foe.y - 90, att.fire[0], 18, 320);
      },
      onBlock: () => {},
      onKo: (f) => { this.fx.dust(f.x, GROUND_Y, 14); this.fx.addShake(12, 0.5); },
    };
  }

  // -- loop ----------------------------------------------------------------
  loop(ts) {
    requestAnimationFrame((t) => this.loop(t));
    const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    const dt = rawDt * this.slowmo;
    this.time += dt;

    if (this.phase === 'intro') {
      this.phaseT += dt;
      if (this.phaseT > 1.1) this.beginFight();
    } else if (this.phase === 'fight') {
      this.timeLeft -= dt;
      if (this.announceT > 0) this.announceT -= dt;
      const [a, b] = this.fighters;
      a.update(dt, this.playerInput(P1_KEYS), b, this.hooks);
      b.update(dt, this.playerInput(P2_KEYS), a, this.hooks);
      a.tryHit(b, this.hooks);
      b.tryHit(a, this.hooks);
      this.fx.update(dt, this.fighters, this.hooks);
      // Body push-apart so fighters never overlap.
      const gap = Math.abs(a.x - b.x);
      if (gap < 56 && a.alive && b.alive) {
        const push = (56 - gap) / 2;
        const dir = a.x < b.x ? -1 : 1;
        a.x = Math.max(70, a.x + dir * push);
        b.x = Math.min(1210, b.x - dir * push);
      }
      if (!a.alive || !b.alive) {
        this.endRound(a.alive ? a : b, 'ko');
      } else if (this.timeLeft <= 0) {
        const winner = a.hp === b.hp ? (a.meter >= b.meter ? a : b) : (a.hp > b.hp ? a : b);
        this.endRound(winner, 'time');
      }
    } else if (this.phase === 'roundEnd') {
      this.phaseT += dt;
      this.fx.update(dt, this.fighters, this.hooks);
      for (const f of this.fighters) f.update(dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, fireball: false }, this.fighters[1 - f.index], this.hooks);
      if (this.phaseT > 2.4) {
        this.round += 1;
        this.startRound();
      }
    } else if (this.phase === 'matchEnd') {
      this.phaseT += dt;
      this.fx.update(dt, this.fighters, this.hooks);
    } else {
      // Title: idle animation only.
      for (const f of this.fighters) f.update(dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, fireball: false }, this.fighters[1 - f.index], this.hooks);
    }

    this.pressed.clear();
    this.renderer.draw(this);
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);

// Test hook for this game's own play-test script (used to stage exact
// moments for screenshots: set health low, then land one hit to end a
// round). It only reads/writes live game state; it changes no rules.
window.__ember = {
  game,
  state: () => ({
    phase: game.phase,
    round: game.round,
    timeLeft: +game.timeLeft.toFixed(2),
    p1: { hp: game.fighters[0].hp, meter: game.fighters[0].meter, x: Math.round(game.fighters[0].x), state: game.fighters[0].state },
    p2: { hp: game.fighters[1].hp, meter: game.fighters[1].meter, x: Math.round(game.fighters[1].x), state: game.fighters[1].state },
  }),
  setHealth: (i, hp) => { game.fighters[i].hp = hp; },
  setMeter: (i, m) => { game.fighters[i].meter = m; },
  start: () => { if (game.phase === 'title') game.startMatch(); },
};
