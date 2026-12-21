// 꿀 약: 체력을 크게 채우고 잠깐 안전해져요(하트가 피어올라요)
import { CONFIG } from '../config.js';
import { healPlayer } from '../player.js';
import { addRing, addSpark, addText, addFlash } from '../effects.js';

const C = CONFIG.skills.nectar;

function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
  ctx.fill();
}

export default {
  id: 'nectar',

  init(s) {
    s.hearts = [];
    s.spawn = 0;
  },

  activate(game, s) {
    const p = game.player;
    s.active = C.duration;
    s.hearts.length = 0;
    const r = healPlayer(p, (p.maxHp * C.heal) / 100);
    p.invincibleTimer = Math.max(p.invincibleTimer, C.safe);
    addText(game, p.x, p.y - p.r - 18, r.hp > 0 ? `체력 +${Math.round(r.hp)}` : `보호막 +${Math.round(r.barrier)}`, '#ff7aa5');
    addRing(game, p.x, p.y, 130, C.color);
    addSpark(game, p.x, p.y, '#ffd0e0', 16, 180, 4);
    addFlash(game, '#ffe0ec', 0.2, 0.25);
  },

  update(game, dt, s) {
    const p = game.player;
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.spawn += 0.07;
      s.hearts.push({ x: p.x + (Math.random() - 0.5) * 70, y: p.y + 10, t: 0, s: 5 + Math.random() * 5 });
    }
    for (let i = s.hearts.length - 1; i >= 0; i--) {
      const h = s.hearts[i];
      h.t += dt;
      if (h.t > 0.9) {
        s.hearts[i] = s.hearts[s.hearts.length - 1];
        s.hearts.pop();
      }
    }
  },

  drawOver(ctx, game, s) {
    const p = game.player;
    const a = Math.min(1, s.active / 0.5);
    ctx.globalAlpha = 0.22 * a;
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1.9 + 0.15 * Math.sin(game.time * 9)), 0, Math.PI * 2);
    ctx.fill();
    for (const h of s.hearts) {
      ctx.globalAlpha = Math.max(0, 1 - h.t / 0.9);
      ctx.fillStyle = h.s > 8 ? '#ff7aa5' : '#ffb0cc';
      heart(ctx, h.x + Math.sin(h.t * 6) * 6, h.y - h.t * 90, h.s);
    }
    ctx.globalAlpha = 1;
  },

  drawIcon(ctx, x, y, r) {
    ctx.fillStyle = '#ff7aa5';
    heart(ctx, x, y - r * 0.05, r * 0.5);
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · 체력 ${C.heal}% 회복 · 잠깐 무적`;
  },
};
