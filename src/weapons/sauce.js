// 떡볶이 소스: 매운 소스 덩어리를 포물선으로 던져요. 터지면서 주변을 때리고, 맞은 적은 한동안 불타요
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { addRing, addSpark } from '../effects.js';
import { inView } from '../camera.js';
import { sfx } from '../audio.js';
import { cooldownScale, findNearestEnemy } from './common.js';

const C = CONFIG.weapons.sauce;
const nearby = [];

export default {
  id: 'sauce',

  describe(level) {
    const i = level - 1;
    return `소스 ${C.count[i]}덩이 · 폭발 ${C.damage[i]} · 불타는 피해 초당 ${C.burnDps[i]} · ${C.cooldown[i]}초마다`;
  },

  init(w) {
    w.timer = 1.2;
    w.globs = Array.from({ length: 8 }, () => ({ alive: false, sx: 0, sy: 0, tx: 0, ty: 0, t: 0 }));
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;
    w.timer -= dt;
    if (w.timer <= 0) {
      const target = findNearestEnemy(game, p.x, p.y, C.throwRange * p.rangeMul);
      if (target) {
        for (let k = 0; k < C.count[i]; k++) {
          const g = w.globs.find((q) => !q.alive);
          if (!g) break;
          g.alive = true;
          g.t = 0;
          g.sx = p.x;
          g.sy = p.y - 8;
          const a = Math.random() * Math.PI * 2; // 여러 덩이는 조금씩 흩어져 떨어져요
          const spread = k === 0 ? 0 : 46;
          g.tx = target.x + Math.cos(a) * spread;
          g.ty = target.y + Math.sin(a) * spread;
        }
        w.timer = C.cooldown[i] / cooldownScale(p);
      } else {
        w.timer = 0.3;
      }
    }
    // 날아가다 터지기
    for (let k = 0; k < w.globs.length; k++) {
      const g = w.globs[k];
      if (!g.alive) continue;
      g.t += dt;
      if (g.t < C.flight) continue;
      g.alive = false;
      const R = C.radius[i] * p.rangeMul * p.areaMul;
      const dmg = C.damage[i] * p.damageMul;
      const burn = C.burnDps[i] * p.damageMul * 0.5; // 0.5초마다 들어가는 피해
      game.grid.query(g.tx, g.ty, R + MAX_ENEMY_RADIUS, nearby);
      for (let m = 0; m < nearby.length; m++) {
        const e = nearby[m];
        if (!e.alive) continue;
        const dx = e.x - g.tx;
        const dy = e.y - g.ty;
        if (dx * dx + dy * dy > (R + e.r * 0.5) ** 2) continue;
        damageEnemy(game, e, dmg);
        if (e.alive) {
          e.burnT = C.burnTime;
          e.burnDmg = burn;
          e.burnTick = 0.5;
        }
      }
      addRing(game, g.tx, g.ty, R, C.color);
      addSpark(game, g.tx, g.ty, '#ff8a5c', 8, 220, 4, 0.5);
      addSpark(game, g.tx, g.ty, '#ffe08a', 4, 150, 3, 0.4, true);
      sfx('boomSmall');
    }
  },

  drawOver(ctx, game, w) {
    for (const g of w.globs) {
      if (!g.alive || !inView(game.cam, g.tx, g.ty, 300)) continue;
      const k = Math.min(1, g.t / C.flight);
      const x = g.sx + (g.tx - g.sx) * k;
      const y = g.sy + (g.ty - g.sy) * k - Math.sin(k * Math.PI) * 80;
      // 떨어질 자리 표시
      ctx.globalAlpha = 0.25 + 0.2 * k;
      ctx.fillStyle = C.color;
      ctx.beginPath();
      ctx.arc(g.tx, g.ty, C.radius[0] * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c93f2b';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.color;
      ctx.beginPath();
      ctx.arc(x - 1, y - 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(x - 4, y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};
