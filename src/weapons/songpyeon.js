// 송편 부메랑: 곰팡이 쪽으로 날아갔다가 돌아오며 길 위의 곰팡이를 모두 뚫어요
import { CONFIG } from '../config.js';
import { circlesOverlap } from '../collision.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { inView } from '../camera.js';
import { cooldownScale, findNearestEnemy } from './common.js';

const C = CONFIG.weapons.songpyeon;
const MAX_COUNT = Math.max(...C.count);
const nearby = [];

export default {
  id: 'songpyeon',

  describe(level) {
    const i = level - 1;
    return `부메랑 ${C.count[i]}개 · 공격력 ${C.damage[i]} · ${C.cooldown[i]}초마다`;
  },

  init(w) {
    w.timer = 0.8;
    w.rangs = Array.from({ length: MAX_COUNT + 2 }, () => ({
      alive: false, x: 0, y: 0, vx: 0, vy: 0, back: false, dist: 0, spin: 0, dmg: 0,
    }));
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;
    const maxDist = C.distance * p.rangeMul;

    // 새로 던지기
    w.timer -= dt;
    if (w.timer <= 0) {
      const target = findNearestEnemy(game, p.x, p.y, maxDist + 80);
      if (target) {
        const n = C.count[i];
        const base = Math.atan2(target.y - p.y, target.x - p.x);
        for (let k = 0; k < n; k++) {
          const r = w.rangs.find((q) => !q.alive);
          if (!r) break;
          const ang = base + (k - (n - 1) / 2) * 0.5;
          r.alive = true;
          r.x = p.x;
          r.y = p.y;
          r.vx = Math.cos(ang) * C.speed;
          r.vy = Math.sin(ang) * C.speed;
          r.back = false;
          r.dist = 0;
          r.spin = Math.random() * 6;
          r.dmg = C.damage[i] * p.damageMul;
        }
        w.timer = C.cooldown[i] / cooldownScale(p);
      } else {
        w.timer = 0.3;
      }
    }

    // 날아가기 → 돌아오기 + 닿은 곰팡이 때리기
    const cd = C.hitCooldown / cooldownScale(p);
    for (let k = 0; k < w.rangs.length; k++) {
      const r = w.rangs[k];
      if (!r.alive) continue;
      r.spin += dt * 14;
      if (!r.back) {
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.dist += C.speed * dt;
        if (r.dist >= maxDist) r.back = true;
      } else {
        const dx = p.x - r.x;
        const dy = p.y - r.y;
        const d = Math.hypot(dx, dy) || 1;
        const step = Math.min(d, C.backSpeed * dt);
        r.x += (dx / d) * step;
        r.y += (dy / d) * step;
        if (d - step < p.r + 6) {
          r.alive = false; // 받았어요!
          continue;
        }
      }
      game.grid.query(r.x, r.y, C.radius + MAX_ENEMY_RADIUS, nearby);
      for (let m = 0; m < nearby.length; m++) {
        const e = nearby[m];
        if (e.alive && e.boomCD <= 0 && circlesOverlap(r.x, r.y, C.radius, e.x, e.y, e.r * 0.9)) {
          damageEnemy(game, e, r.dmg);
          e.boomCD = cd;
        }
      }
    }
  },

  // 떡 위에 그려요: 반달 모양 송편이 빙글빙글
  drawOver(ctx, game, w) {
    const R = C.radius;
    for (let k = 0; k < w.rangs.length; k++) {
      const r = w.rangs[k];
      if (!r.alive || !inView(game.cam, r.x, r.y, 30)) continue;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.spin);
      ctx.fillStyle = '#9fd8bd'; // 그늘
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = C.color;
      ctx.beginPath();
      ctx.arc(0, -1, R * 0.88, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      // 송편 주름
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-R * 0.8, 1);
      ctx.lineTo(R * 0.8, 1);
      ctx.stroke();
      ctx.fillStyle = '#fff6c8'; // 깨소금
      ctx.beginPath();
      ctx.arc(-R * 0.25, R * 0.45, 1.8, 0, Math.PI * 2);
      ctx.arc(R * 0.3, R * 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },
};
