// 꿀 소용돌이: 곰팡이 무리 한가운데에 소용돌이를 만들어 끌어당기며 때려요
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { addRing, addSpark } from '../effects.js';
import { randomTargets, MAP } from './util.js';

const C = CONFIG.skills.vortex;
const picked = [];
const nearby = [];

export default {
  id: 'vortex',

  init(s) {
    s.cx = 0;
    s.cy = 0;
    s.tick = 0;
    s.angle = 0;
  },

  activate(game, s) {
    const p = game.player;
    randomTargets(game, 1, C.range, picked);
    // 곰팡이 쪽에 만들고, 없으면 떡 위쪽에
    s.cx = Math.max(60, Math.min(MAP.width - 60, picked.length ? picked[0].x : p.x));
    s.cy = Math.max(60, Math.min(MAP.height - 60, picked.length ? picked[0].y : p.y - 200));
    s.active = C.duration;
    s.tick = 0;
    addRing(game, s.cx, s.cy, C.radius * p.rangeMul, C.color);
    addSpark(game, s.cx, s.cy, C.color, 14, 220, 4);
  },

  update(game, dt, s) {
    const p = game.player;
    const R = C.radius * p.rangeMul;
    s.angle += dt * 5;
    s.tick -= dt;
    const doTick = s.tick <= 0;
    if (doTick) s.tick += C.tick;
    const dmg = C.damage * p.damageMul;
    game.grid.query(s.cx, s.cy, R + MAX_ENEMY_RADIUS, nearby);
    for (let i = 0; i < nearby.length; i++) {
      const e = nearby[i];
      if (!e.alive) continue;
      const dx = s.cx - e.x;
      const dy = s.cy - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > R + e.r * 0.5) continue;
      if (!e.boss && d > 8) { // 가운데로 끌려가요(보스는 안 끌려요)
        const step = Math.min(d, C.pull * (0.4 + 0.6 * (d / R)) * dt);
        e.x += (dx / d) * step;
        e.y += (dy / d) * step;
      }
      if (doTick) damageEnemy(game, e, dmg);
    }
    if (Math.random() < dt * 14) addSpark(game, s.cx + (Math.random() - 0.5) * R, s.cy + (Math.random() - 0.5) * R, '#e0c3ff', 1, 40, 3, 0.5);
  },

  drawOver(ctx, game, s) {
    const R = C.radius * game.player.rangeMul;
    const a = Math.min(1, s.active / 0.5) * Math.min(1, (C.duration - s.active) * 5);
    ctx.globalAlpha = 0.2 * a;
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, R, 0, Math.PI * 2);
    ctx.fill();
    // 안쪽으로 감기는 나선 팔
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) {
      ctx.strokeStyle = arm % 2 ? '#e0c3ff' : C.color;
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.8 * a;
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const k = i / 22;
        const ang = s.angle + (arm * Math.PI) / 2 + k * 4.2;
        const rr = R * (1 - k) * 0.95;
        const x = s.cx + Math.cos(ang) * rr;
        const y = s.cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = a;
    ctx.fillStyle = '#4a2b6b';
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, 18 + 3 * Math.sin(game.time * 12), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  },

  drawIcon(ctx, x, y, r) {
    ctx.strokeStyle = C.color;
    ctx.lineWidth = r * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      const a = k * 9;
      const rr = r * 0.72 * (1 - k * 0.85);
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.stroke();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · ${C.duration}초 동안 곰팡이를 끌어모아요`;
  },
};
