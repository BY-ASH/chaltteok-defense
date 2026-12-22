// 가래떡 구이: 구운 가래떡을 크게 휘둘러 가까운 적을 쓸어요(레벨 5는 두 번 휘둘러요)
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { addSpark } from '../effects.js';
import { sfx } from '../audio.js';
import { cooldownScale, findNearestEnemy } from './common.js';

const C = CONFIG.weapons.garae;
const SWING = 0.28; // 한 번 휘두르는 데 걸리는 시간
const nearby = [];

export default {
  id: 'garae',

  describe(level) {
    const i = level - 1;
    return `${C.swings[i] > 1 ? '두 번 ' : ''}휘두르기 · 공격력 ${C.damage[i]} · 거리 ${C.reach[i]} · ${C.cooldown[i]}초마다`;
  },

  init(w) {
    w.timer = 0.8;
    w.swing = null; // { ang, t, half, R }
    w.second = null;
  },

  swingAt(game, w, ang) {
    const p = game.player;
    const i = w.level - 1;
    const R = C.reach[i] * p.rangeMul * p.meleeRange;
    const half = C.arc[i];
    const dmg = C.damage[i] * p.damageMul * p.meleeMul;
    game.grid.query(p.x, p.y, R + MAX_ENEMY_RADIUS, nearby);
    for (let m = 0; m < nearby.length; m++) {
      const e = nearby[m];
      if (!e.alive) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > R + e.r * 0.5) continue;
      let da = Math.atan2(dy, dx) - ang;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > half) continue;
      damageEnemy(game, e, dmg);
      if (e.alive && !e.boss && d > 0) { // 살짝 밀어내요
        e.x += (dx / d) * C.push;
        e.y += (dy / d) * C.push;
      }
    }
    addSpark(game, p.x + Math.cos(ang) * R * 0.8, p.y + Math.sin(ang) * R * 0.8, '#fff3c4', 5, 160, 3, 0.4, true);
    sfx('shoot');
    w.swing = { ang, t: 0, half, R };
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;
    if (w.swing) {
      w.swing.t += dt;
      if (w.swing.t >= SWING) w.swing = null;
    }
    if (w.second) { // 두 번째 휘두르기(레벨 5): 반대쪽으로 한 번 더
      w.second.wait -= dt;
      if (w.second.wait <= 0 && !w.swing) {
        const a = w.second.ang;
        w.second = null;
        this.swingAt(game, w, a);
      }
    }
    w.timer -= dt;
    if (w.timer > 0) return;
    const target = findNearestEnemy(game, p.x, p.y, C.reach[i] * p.rangeMul * 1.25);
    if (!target) {
      w.timer = 0.2;
      return;
    }
    const ang = Math.atan2(target.y - p.y, target.x - p.x);
    this.swingAt(game, w, ang);
    if (C.swings[i] > 1) w.second = { ang: ang + Math.PI, wait: 0.3 }; // 두 번째는 반대쪽으로
    w.timer = C.cooldown[i] / cooldownScale(p);
  },

  // 떡 위에 그려요: 휘두르는 호 + 가래떡
  drawOver(ctx, game, w) {
    const p = game.player;
    const s = w.swing;
    if (!s) return;
    const k = Math.min(1, s.t / SWING);
    const sweep = s.ang - s.half + s.half * 2 * k;
    ctx.globalAlpha = 0.45 * (1 - k * 0.6);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, s.R, s.ang - s.half, sweep);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(sweep);
    ctx.fillStyle = '#c98f4a'; // 구운 자국
    ctx.beginPath();
    ctx.roundRect(s.R * 0.2, -9, s.R * 0.8, 18, 9);
    ctx.fill();
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.roundRect(s.R * 0.2, -7, s.R * 0.8, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#b9772f';
    for (const x of [0.4, 0.6, 0.8]) {
      ctx.fillRect(s.R * x, -7, 5, 12);
    }
    ctx.restore();
  },
};
