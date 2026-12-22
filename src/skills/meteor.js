// 별똥 소나기: 떡 주위에 별똥별이 쏟아져요(떨어질 자리는 먼저 표시)
import { CONFIG } from '../config.js';
import { addRing, addSpark, addFlash } from '../effects.js';
import { sfx } from '../audio.js';
import { blast, MAP } from './util.js';

const C = CONFIG.skills.meteor;

export default {
  id: 'meteor',

  init(s) {
    s.rocks = [];
    s.timer = 0;
  },

  activate(game, s) {
    s.active = C.duration + C.fall + 0.05;
    s.timer = 0;
    s.rocks.length = 0;
    addRing(game, game.player.x, game.player.y, 160, C.color);
  },

  update(game, dt, s) {
    const p = game.player;
    const spawning = s.active > C.fall + 0.05;
    if (spawning) {
      s.timer -= dt;
      while (s.timer <= 0) {
        s.timer += C.interval;
        const a = Math.random() * Math.PI * 2;
        const d = 50 + Math.random() * (C.spread - 50);
        s.rocks.push({
          x: Math.max(30, Math.min(MAP.width - 30, p.x + Math.cos(a) * d)),
          y: Math.max(30, Math.min(MAP.height - 30, p.y + Math.sin(a) * d)),
          t: 0,
        });
      }
    }
    for (let i = s.rocks.length - 1; i >= 0; i--) {
      const r = s.rocks[i];
      r.t += dt;
      if (r.t < C.fall) continue;
      const R = C.radius * p.rangeMul * p.areaMul;
      blast(game, r.x, r.y, R, C.damage * p.damageMul);
      addRing(game, r.x, r.y, R, C.color);
      addSpark(game, r.x, r.y, '#ffb36b', 12, 280, 5, 0.6);
      addSpark(game, r.x, r.y, '#ffe45c', 6, 200, 3.5, 0.5);
      addFlash(game, '#ffd9b0', 0.06, 0.1);
      sfx('boomSmall');
      s.rocks[i] = s.rocks[s.rocks.length - 1];
      s.rocks.pop();
    }
  },

  drawOver(ctx, game, s) {
    const R = C.radius * game.player.rangeMul;
    for (const r of s.rocks) {
      const k = Math.min(1, r.t / C.fall);
      // 떨어질 자리 표시(점점 진해져요)
      ctx.globalAlpha = 0.15 + 0.3 * k;
      ctx.fillStyle = C.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, R * (0.5 + 0.5 * k), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = C.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, R, 0, Math.PI * 2);
      ctx.stroke();
      // 비스듬히 떨어지는 별똥별
      const hx = r.x + (1 - k) * 220;
      const hy = r.y - (1 - k) * 440;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffb36b';
      ctx.beginPath();
      ctx.moveTo(hx + 90, hy - 180);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(hx, hy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.color;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(hx, hy, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  drawIcon(ctx, x, y, r) {
    ctx.strokeStyle = '#ffb36b';
    ctx.lineWidth = r * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + r * 0.6, y - r * 0.6);
    ctx.lineTo(x - r * 0.05, y + r * 0.05);
    ctx.stroke();
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(x - r * 0.15, y + r * 0.15, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · ${C.duration}초 동안 별똥별이 쏟아져요`;
  },
};
