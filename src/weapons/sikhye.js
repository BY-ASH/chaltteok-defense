// 식혜 웅덩이: 곰팡이 위에 웅덩이를 던져요. 안에 있으면 느려지고 조금씩 아파요
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { inView } from '../camera.js';
import { cooldownScale, findNearestEnemy } from './common.js';

const C = CONFIG.weapons.sikhye;
const nearby = [];

export default {
  id: 'sikhye',

  describe(level) {
    const i = level - 1;
    return `크기 ${C.radius[i]} · ${C.duration[i]}초 머묾 · ${C.cooldown[i]}초마다`;
  },

  init(w) {
    w.timer = 1; // 얻고 1초 뒤에 첫 웅덩이
    w.puddles = Array.from({ length: C.max }, () => ({
      alive: false, x: 0, y: 0, r: 0, life: 0, dur: 0, tick: 0, dmg: 0, phase: 0,
    }));
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;

    // 새 웅덩이 던지기
    w.timer -= dt;
    if (w.timer <= 0) {
      const target = findNearestEnemy(game, p.x, p.y, C.throwRange * p.rangeMul);
      const free = w.puddles.find((q) => !q.alive);
      if (target && free) {
        free.alive = true;
        free.x = target.x;
        free.y = target.y;
        free.r = C.radius[i] * p.areaMul;
        free.dur = C.duration[i];
        free.life = free.dur;
        free.tick = 0;
        free.dmg = C.damage[i] * p.damageMul;
        free.phase = Math.random() * 6.28;
        w.timer = C.cooldown[i] / cooldownScale(p);
      } else {
        w.timer = 0.3; // 던질 곰팡이가 없으면 곧 다시 살펴봐요
      }
    }

    // 웅덩이 안의 곰팡이: 느리게 + 일정 간격으로 피해
    for (let k = 0; k < w.puddles.length; k++) {
      const q = w.puddles[k];
      if (!q.alive) continue;
      q.life -= dt;
      if (q.life <= 0) {
        q.alive = false;
        continue;
      }
      q.tick -= dt;
      const doTick = q.tick <= 0;
      if (doTick) q.tick += C.tick;
      game.grid.query(q.x, q.y, q.r + MAX_ENEMY_RADIUS, nearby);
      for (let m = 0; m < nearby.length; m++) {
        const e = nearby[m];
        if (!e.alive) continue;
        const dx = e.x - q.x;
        const dy = e.y - q.y;
        const rr = q.r + e.r * 0.4;
        if (dx * dx + dy * dy > rr * rr) continue;
        e.slowT = 0.25;
        if (doTick) damageEnemy(game, e, q.dmg);
      }
    }
  },

  // 곰팡이·떡 아래에 그려요
  drawUnder(ctx, game, w) {
    for (let k = 0; k < w.puddles.length; k++) {
      const q = w.puddles[k];
      if (!q.alive || !inView(game.cam, q.x, q.y, q.r + 10)) continue;
      const age = q.dur - q.life;
      const fade = Math.min(1, q.life / 0.7) * Math.min(1, age * 5); // 나타날 때·사라질 때 부드럽게
      ctx.globalAlpha = 0.3 * fade;
      ctx.fillStyle = C.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.55 * fade;
      ctx.strokeStyle = '#d4a064';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r - 2, 0, Math.PI * 2);
      ctx.stroke();
      // 보글보글 거품
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let b = 0; b < 4; b++) {
        const t = (game.time * 0.6 + q.phase + b * 0.25) % 1;
        const ang = q.phase + b * 1.7;
        const rr = q.r * (0.25 + 0.5 * ((b * 0.37) % 1));
        ctx.globalAlpha = 0.7 * fade * (1 - t);
        ctx.beginPath();
        ctx.arc(q.x + Math.cos(ang) * rr, q.y + Math.sin(ang) * rr - t * 10, 3 + t * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  },
};
