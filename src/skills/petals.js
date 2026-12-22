// 꽃잎 회오리: 떡 주위에 꽃잎이 휘몰아쳐 곰팡이를 밀어내며 때려요
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { addRing, addSpark, addFlash } from '../effects.js';

const C = CONFIG.skills.petals;
const nearby = [];

export default {
  id: 'petals',

  init(s) {
    s.angle = 0;
    s.tick = 0;
  },

  activate(game, s) {
    s.active = C.duration;
    s.tick = 0;
    addRing(game, game.player.x, game.player.y, C.radius * game.player.rangeMul, C.color);
    addSpark(game, game.player.x, game.player.y, '#ffd0de', 20, 300, 4.5, 0.8);
    addFlash(game, '#ffe0ec', 0.15, 0.22);
  },

  update(game, dt, s) {
    const p = game.player;
    s.angle += 5 * dt;
    s.tick -= dt;
    const doTick = s.tick <= 0;
    if (doTick) s.tick += C.tick;
    const R = C.radius * p.rangeMul * p.meleeRange;
    if (Math.random() < dt * 20) { // 꽃잎이 흩날려요
      const a = Math.random() * Math.PI * 2;
      addSpark(game, p.x + Math.cos(a) * R * 0.8, p.y + Math.sin(a) * R * 0.8, '#ffc4d6', 1, 90, 3.5, 0.6);
    }
    const dmg = C.damage * p.damageMul * p.meleeMul;
    game.grid.query(p.x, p.y, R + MAX_ENEMY_RADIUS, nearby);
    for (let i = 0; i < nearby.length; i++) {
      const e = nearby[i];
      if (!e.alive) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > R + e.r * 0.5) continue;
      if (!e.boss) { // 왕곰팡이는 밀리지 않아요
        e.x += (dx / d) * C.push * dt;
        e.y += (dy / d) * C.push * dt;
      }
      if (doTick) damageEnemy(game, e, dmg);
    }
  },

  // 떡 위에 그려요: 빙글빙글 도는 꽃잎
  drawOver(ctx, game, s) {
    const p = game.player;
    const R = C.radius * p.rangeMul * p.meleeRange;
    const fadeIn = Math.min(1, (C.duration - s.active) * 6);
    const fadeOut = Math.min(1, s.active / 0.6);
    const a = fadeIn * fadeOut;
    ctx.globalAlpha = 0.12 * a;
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
    ctx.fill();
    for (let ring = 0; ring < 2; ring++) {
      const rr = R * (ring ? 0.55 : 0.85);
      for (let i = 0; i < C.petals; i++) {
        const ang = s.angle * (ring ? -1.3 : 1) + (i * Math.PI * 2) / C.petals;
        const x = p.x + Math.cos(ang) * rr;
        const y = p.y + Math.sin(ang) * rr;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang + Math.PI / 2);
        ctx.globalAlpha = 0.9 * a;
        ctx.fillStyle = ring ? '#ffd0de' : C.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.6 * a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-2, -5, 2.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  },

  drawIcon(ctx, x, y, r) {
    ctx.fillStyle = C.color;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · ${C.duration}초 동안 · 곰팡이를 밀어내요`;
  },
};
