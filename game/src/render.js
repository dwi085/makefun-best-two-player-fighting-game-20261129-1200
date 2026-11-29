// Ember Clash — all drawing: dusk arena, procedural fighters, HUD.
// Fighters are drawn from code (no image assets): body, head, limbs and
// weapon glow posed per state, so every frame is a render of this game.

import { GROUND_Y, MAX_HP, MAX_METER, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    const off = game.fx.shakeOffset();
    ctx.translate(off.x, off.y);
    this.drawArena(ctx, game.time);
    for (const f of game.fighters) this.drawFighter(ctx, f, game.time);
    this.drawProjectiles(ctx, game.fx);
    this.drawParticles(ctx, game.fx);
    this.drawNumbers(ctx, game.fx);
    ctx.restore();
    this.drawHud(ctx, game);
    this.drawAnnouncements(ctx, game);
  }

  // -- arena ---------------------------------------------------------------
  drawArena(ctx, t) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#2a1030');
    sky.addColorStop(0.45, '#7a2a3d');
    sky.addColorStop(0.72, '#e2603a');
    sky.addColorStop(1, '#f7a54a');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);

    // Low sun with slow pulse.
    const sunX = 640, sunY = 430, sunR = 86 + Math.sin(t * 0.7) * 3;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 150, 70, 0.55)');
    glow.addColorStop(1, 'rgba(255, 120, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 250, sunY - 250, 500, 500);
    ctx.fillStyle = '#ffe6ad';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Mountain silhouettes.
    ctx.fillStyle = '#4a1e33';
    ctx.beginPath();
    ctx.moveTo(-20, 560);
    ctx.lineTo(180, 380); ctx.lineTo(340, 520); ctx.lineTo(520, 400);
    ctx.lineTo(700, 540); ctx.lineTo(880, 410); ctx.lineTo(1060, 530);
    ctx.lineTo(1300, 420); ctx.lineTo(1300, 560); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#33142a';
    ctx.beginPath();
    ctx.moveTo(-20, 580);
    ctx.lineTo(240, 470); ctx.lineTo(470, 580); ctx.lineTo(760, 460);
    ctx.lineTo(1000, 580); ctx.lineTo(1300, 480); ctx.lineTo(1300, 600);
    ctx.closePath();
    ctx.fill();

    // Torii gate, centre-back.
    ctx.strokeStyle = '#8c1f2a';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(560, 330); ctx.lineTo(720, 330); ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(575, 360); ctx.lineTo(705, 360); ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(590, 330); ctx.lineTo(590, 560); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(690, 330); ctx.lineTo(690, 560); ctx.stroke();
    ctx.fillStyle = '#5c1420';
    ctx.fillRect(548, 316, 184, 16);

    // Paper lanterns swaying gently.
    for (const [lx, hue] of [[180, '#ffb347'], [1100, '#ff6b5e']]) {
      const sway = Math.sin(t * 0.9 + lx) * 4;
      ctx.strokeStyle = '#3a0f1c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 300); ctx.lineTo(lx + sway, 348); ctx.stroke();
      ctx.fillStyle = hue;
      ctx.beginPath(); ctx.ellipse(lx + sway, 372, 26, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(lx + sway - 18, 360, 36, 5);
      ctx.fillRect(lx + sway - 18, 378, 36, 5);
    }

    // Wooden floor.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    floor.addColorStop(0, '#7a4a28');
    floor.addColorStop(1, '#4a2a14');
    ctx.fillStyle = floor;
    ctx.fillRect(-20, GROUND_Y, VIEW_W + 40, VIEW_H - GROUND_Y + 20);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = -20; x < VIEW_W + 20; x += 86) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x - 30, VIEW_H); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-20, GROUND_Y + 46); ctx.lineTo(VIEW_W + 20, GROUND_Y + 46); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 200, 120, 0.16)';
    ctx.fillRect(-20, GROUND_Y, VIEW_W + 40, 4);
  }

  // -- fighters ------------------------------------------------------------
  drawFighter(ctx, f, t) {
    const bob = f.state === 'idle' ? Math.sin(t * 3 + f.index * 2) * 3 : 0;
    const flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, f.y - bob);

    if (f.state === 'ko') {
      // Fallen: rotate the whole body onto the floor.
      const fall = f.koFall * (Math.PI / 2) * 0.94 * f.facing;
      ctx.rotate(fall);
      ctx.translate(0, -6);
    }

    const dir = f.facing;
    const punch = f.move === 'punch' ? this.moveProgress(f, 'punch') : 0;
    const kick = f.move === 'kick' ? this.moveProgress(f, 'kick') : 0;
    const casting = f.move === 'fireball';
    const blocking = f.state === 'block';
    const hurting = f.state === 'hit';
    const jumping = !f.onGround;

    const bodyCol = flash ? '#ffffff' : f.color;
    const darkCol = flash ? '#eeeeee' : f.dark;

    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back leg.
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(-16 * dir - walkSwing, -2);
    ctx.stroke();

    // Front leg (kick extends it).
    const kickExt = kick * 58;
    const kickLift = kick * 26;
    ctx.strokeStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo((18 + kickExt) * dir + walkSwing, -2 - kickLift);
    ctx.stroke();

    // Torso.
    const lean = (punch * 10 + kick * 8 + (casting ? 8 : 0) - (blocking ? 6 : 0) - (hurting ? 10 : 0)) * dir;
    ctx.save();
    ctx.translate(0, -72);
    ctx.rotate((lean * Math.PI) / 180);
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-20, -62, 40, 64, 12);
    ctx.fill();
    // Belt + chest emblem.
    ctx.fillStyle = darkCol;
    ctx.fillRect(-20, -14, 40, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, -40, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(0, -40, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Back arm.
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-6 * dir, -52);
    ctx.lineTo((-26 - punch * 10) * dir, -30 + (blocking ? -8 : 0));
    ctx.stroke();

    // Front arm: punch extends, fireball gathers glow, block guards face.
    const armExt = punch * 52 + (casting ? 26 : 0);
    const armY = -52 + (blocking ? -16 : 0) - punch * 6;
    ctx.strokeStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(6 * dir, -52);
    ctx.lineTo((26 + armExt) * dir, armY);
    ctx.stroke();
    // Fist.
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc((26 + armExt) * dir, armY, 9, 0, Math.PI * 2);
    ctx.fill();
    if (casting) {
      const pulse = 12 + Math.sin(t * 22) * 4;
      const g = ctx.createRadialGradient((34 + armExt) * dir, armY, 2, (34 + armExt) * dir, armY, pulse + 14);
      g.addColorStop(0, f.fire[0]);
      g.addColorStop(1, 'rgba(255,94,31,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc((34 + armExt) * dir, armY, pulse + 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Head.
    const headY = -72 - 62 - 14 + (blocking ? 4 : 0) + (hurting ? 3 : 0);
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(0, headY, 17, 0, Math.PI * 2);
    ctx.fill();
    // Headband.
    ctx.fillStyle = f.color;
    ctx.fillRect(-17, headY - 12, 34, 7);
    ctx.fillRect(10 * dir, headY - 12, 16, 4);
    const tailWave = Math.sin(t * 5 + f.index) * 4;
    ctx.beginPath();
    ctx.moveTo(14 * dir, headY - 9);
    ctx.lineTo((30 + tailWave) * dir, headY - 2 + tailWave * 0.4);
    ctx.lineTo(14 * dir, headY - 4);
    ctx.closePath();
    ctx.fill();
    // Eye (determined, or X when KO'd).
    ctx.fillStyle = '#1c0d12';
    if (f.state === 'ko') {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1c0d12';
      ctx.beginPath();
      ctx.moveTo(4 * dir - 4, headY - 3); ctx.lineTo(4 * dir + 4, headY + 5);
      ctx.moveTo(4 * dir + 4, headY - 3); ctx.lineTo(4 * dir - 4, headY + 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(7 * dir, headY - 1, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    void jumping;
    ctx.restore();
  }

  moveProgress(f, key) {
    // 0 → 1 → 0 over the move's active window, for limb extension.
    const spec = { punch: { startup: 0.06, active: 0.09 }, kick: { startup: 0.11, active: 0.10 } }[key];
    const s = f.stateT;
    if (s < spec.startup) return s / spec.startup;
    if (s < spec.startup + spec.active) return 1;
    return Math.max(0, 1 - (s - spec.startup - spec.active) / 0.08);
  }

  drawProjectiles(ctx, fx) {
    for (const p of fx.projectiles) {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 14);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, p.colors[0]);
      g.addColorStop(1, 'rgba(255,94,31,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.colors[1];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x - p.dir * 4, p.y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticles(ctx, fx) {
    for (const pt of fx.particles) {
      const a = 1 - pt.t / pt.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawNumbers(ctx, fx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    for (const n of fx.numbers) {
      const a = 1 - n.t / n.life;
      ctx.globalAlpha = a;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(20,5,10,0.8)';
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  // -- HUD -----------------------------------------------------------------
  drawHud(ctx, game) {
    const [a, b] = game.fighters;
    this.healthBar(ctx, a, 40, 34, false);
    this.healthBar(ctx, b, 1240, 34, true);

    // Round timer.
    ctx.save();
    ctx.fillStyle = '#1c0d12';
    ctx.beginPath();
    ctx.roundRect(590, 26, 100, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = game.timeLeft <= 10 ? '#ff5e4d' : '#ffe6ad';
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 58);
    ctx.restore();

    // Round pips under each health bar.
    this.roundPips(ctx, a, 40, 96, false);
    this.roundPips(ctx, b, 1240, 96, true);

    // Meter bars.
    this.meterBar(ctx, a, 40, 118, false);
    this.meterBar(ctx, b, 1240, 118, true);

    // Controls reminder, small, bottom corners (fades after round 1 starts).
    if (game.phase === 'title' || game.time < 4) {
      ctx.save();
      ctx.globalAlpha = game.phase === 'title' ? 0.9 : Math.max(0, 0.9 - (game.time - 2) * 0.5);
      ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffe6ad';
      ctx.textAlign = 'left';
      ctx.fillText('P1 KIRA — A/D move · W jump · S block · F punch · G kick · H fireball (25 meter)', 40, 700);
      ctx.textAlign = 'right';
      ctx.fillText('P2 RENO — ←/→ move · ↑ jump · ↓ block · K punch · L kick · O fireball (25 meter)', 1240, 700);
      ctx.restore();
    }
  }

  healthBar(ctx, f, x, y, flip) {
    const w = 520, h = 30;
    const bx = flip ? x - w : x;
    ctx.save();
    // Frame.
    ctx.fillStyle = 'rgba(20,5,10,0.85)';
    ctx.beginPath();
    ctx.roundRect(bx - 4, y - 4, w + 8, h + 8, 8);
    ctx.fill();
    // Empty track.
    ctx.fillStyle = '#3a1220';
    ctx.beginPath();
    ctx.roundRect(bx, y, w, h, 5);
    ctx.fill();
    // Health fill (drains from the inner side).
    const frac = Math.max(0, f.hp / MAX_HP);
    const grad = ctx.createLinearGradient(bx, y, bx + w, y);
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(0.55, '#ffb347');
    grad.addColorStop(1, '#ff5e3d');
    ctx.fillStyle = grad;
    const fw = w * frac;
    if (fw > 0) {
      ctx.beginPath();
      if (flip) ctx.roundRect(bx + w - fw, y, fw, h, 5);
      else ctx.roundRect(bx, y, fw, h, 5);
      ctx.fill();
    }
    // Low-health pulse.
    if (frac > 0 && frac <= 0.25) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(Date.now() / 120);
      ctx.fillStyle = '#ff2e1f';
      ctx.beginPath();
      ctx.roundRect(bx, y, w, h, 5);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Name + title.
    ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,5,10,0.85)';
    const label = `${f.name} · ${f.title}`;
    ctx.strokeText(label, flip ? bx + w : bx, y - 10);
    ctx.fillStyle = '#ffe6ad';
    ctx.fillText(label, flip ? bx + w : bx, y - 10);
    ctx.restore();
  }

  roundPips(ctx, f, x, y, flip) {
    ctx.save();
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      const px = flip ? x - 18 - i * 26 : x + i * 26;
      ctx.beginPath();
      ctx.arc(px, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < f.roundsWon ? '#ffd94d' : 'rgba(255,230,173,0.25)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1c0d12';
      ctx.stroke();
    }
    ctx.restore();
  }

  meterBar(ctx, f, x, y, flip) {
    const w = 260, h = 10;
    const bx = flip ? x - w : x;
    ctx.save();
    ctx.fillStyle = 'rgba(20,5,10,0.7)';
    ctx.beginPath();
    ctx.roundRect(bx - 2, y - 2, w + 4, h + 4, 5);
    ctx.fill();
    ctx.fillStyle = f.color;
    const fw = w * Math.max(0, f.meter / MAX_METER);
    if (fw > 0) {
      ctx.beginPath();
      ctx.roundRect(bx, y, fw, h, 4);
      ctx.fill();
    }
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillStyle = 'rgba(255,230,173,0.85)';
    ctx.fillText(f.meter >= 25 ? 'FIREBALL READY' : 'METER', flip ? bx + w : bx, y + 24);
    ctx.restore();
  }

  // -- announcements -------------------------------------------------------
  drawAnnouncements(ctx, game) {
    const cx = VIEW_W / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (game.phase === 'title') {
      ctx.fillStyle = 'rgba(20,5,10,0.55)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#ff5e3d';
      ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#1c0d12';
      ctx.strokeText('EMBER CLASH', cx, 210);
      ctx.fillText('EMBER CLASH', cx, 210);
      ctx.fillStyle = '#ffe6ad';
      ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('TWO-PLAYER FIGHTING GAME', cx, 285);
      ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('First to win 2 rounds takes the match · 60-second rounds', cx, 330);
      // Versus card.
      ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ff4d3d';
      ctx.fillText('KIRA', cx - 210, 420);
      ctx.fillStyle = '#ffe6ad';
      ctx.font = 'bold 36px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('VS', cx, 420);
      ctx.fillStyle = '#3da9ff';
      ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('RENO', cx + 210, 420);
      const blink = Math.sin(Date.now() / 300) > 0;
      if (blink) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillText('PRESS ENTER TO FIGHT', cx, 520);
      }
      ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255,230,173,0.9)';
      ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H fireball', cx, 580);
      ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · O fireball', cx, 610);
    } else if (game.phase === 'intro') {
      ctx.fillStyle = '#ffe6ad';
      ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#1c0d12';
      ctx.strokeText(`ROUND ${game.round}`, cx, 300);
      ctx.fillText(`ROUND ${game.round}`, cx, 300);
    } else if (game.phase === 'fight') {
      if (game.announceT > 0) {
        const big = game.announce === 'FIGHT!';
        ctx.font = `bold ${big ? 84 : 64}px "Trebuchet MS", Verdana, sans-serif`;
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#1c0d12';
        ctx.fillStyle = big ? '#ffd94d' : '#ffe6ad';
        ctx.strokeText(game.announce, cx, 300);
        ctx.fillText(game.announce, cx, 300);
      }
    } else if (game.phase === 'roundEnd' || game.phase === 'matchEnd') {
      ctx.fillStyle = game.phase === 'matchEnd' ? '#ffd94d' : '#ff5e3d';
      ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#1c0d12';
      ctx.strokeText(game.announce, cx, 280);
      ctx.fillText(game.announce, cx, 280);
      if (game.phase === 'matchEnd') {
        ctx.fillStyle = '#ffe6ad';
        ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillText(`${game.winner.name} WINS THE MATCH`, cx, 360);
        ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillText(`${game.winner.name} ${game.winner.roundsWon} — ${game.loser.roundsWon} ${game.loser.name}`, cx, 405);
        const blink = Math.sin(Date.now() / 300) > 0;
        if (blink) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
          ctx.fillText('PRESS R FOR A REMATCH', cx, 480);
        }
      } else {
        ctx.fillStyle = '#ffe6ad';
        ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillText(`${game.roundWinner.name} TAKES ROUND ${game.round}`, cx, 360);
      }
    }
    ctx.restore();
  }
}
