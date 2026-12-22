// 경단: 떡 주위를 빙글빙글 도는 경단이 닿는 곰팡이를 때려요
import { CONFIG } from '../config.js';
import { circlesOverlap } from '../collision.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { inView } from '../camera.js';
import { cooldownScale } from './common.js';

const C = CONFIG.weapons.dango;
const MAX_ORBS = Math.max(...C.orbs);
const nearby = [];

export default {
  id: 'dango',

  describe(level) {
    const i = level - 1;
    return `경단 ${C.orbs[i]}개 · 공격력 ${C.damage[i]}`;
  },

  init(w) {
    w.angle = 0;
    w.n = 0;
    w.x = new Array(MAX_ORBS).fill(0);
    w.y = new Array(MAX_ORBS).fill(0);
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;
    const scale = cooldownScale(p);
    w.angle += C.spin * (1 + (scale - 1) * 0.5) * dt; // 공격 속도가 빨라지면 조금 더 빨리 돌아요
    w.n = C.orbs[i];
    const R = C.radius * p.rangeMul * p.meleeRange;
    const dmg = C.damage[i] * p.damageMul * p.meleeMul;
    const cd = C.hitCooldown / scale;
    for (let k = 0; k < w.n; k++) {
      const a = w.angle + (k * Math.PI * 2) / w.n;
      const ox = p.x + Math.cos(a) * R;
      const oy = p.y + Math.sin(a) * R;
      w.x[k] = ox;
      w.y[k] = oy;
      game.grid.query(ox, oy, C.orbRadius + MAX_ENEMY_RADIUS, nearby);
      for (let m = 0; m < nearby.length; m++) {
        const e = nearby[m];
        if (e.alive && e.orbCD <= 0 && circlesOverlap(ox, oy, C.orbRadius, e.x, e.y, e.r * 0.9)) {
          damageEnemy(game, e, dmg);
          e.orbCD = cd;
        }
      }
    }
  },

  // 떡 위에 그려요
  drawOver(ctx, game, w) {
    for (let k = 0; k < w.n; k++) {
      const x = w.x[k];
      const y = w.y[k];
      if (!inView(game.cam, x, y, 30)) continue;
      const r = C.orbRadius;
      ctx.fillStyle = 'rgba(170, 110, 90, 0.14)';
      ctx.beginPath();
      ctx.ellipse(x, y + r + 3, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2a0b8'; // 그늘
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CONFIG.weapons.dango.color;
      ctx.beginPath();
      ctx.arc(x - r * 0.08, y - r * 0.1, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.35, y - r * 0.42, r * 0.3, r * 0.17, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};
