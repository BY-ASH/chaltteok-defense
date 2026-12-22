// 떡메치기: 커다란 떡메로 땅을 세 번 내리쳐요. 충격파가 퍼지며 주변을 크게 때리고 잠깐 멈추게 해요
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { addRing, addSpark, addFlash } from '../effects.js';
import { sfx } from '../audio.js';

const C = CONFIG.skills.mallet;
const GAP = 0.3; // 내리치는 간격(초)
const WAVE = 0.5; // 충격파가 퍼지는 시간
const nearby = [];

export default {
  id: 'mallet',

  init(s) {
    s.next = 0; // 다음에 내리칠 번호
    s.waves = [];
  },

  activate(game, s) {
    s.active = C.duration;
    s.next = 0;
    s.waves.length = 0;
  },

  update(game, dt, s) {
    const p = game.player;
    const elapsed = C.duration - s.active;
    if (s.next < C.hits && elapsed >= s.next * GAP) {
      s.next++;
      s.waves.push({ t: 0 });
      const R = C.radius * p.rangeMul * p.meleeRange;
      const dmg = C.damage * p.damageMul * p.meleeMul;
      game.grid.query(p.x, p.y, R + MAX_ENEMY_RADIUS, nearby);
      for (let i = 0; i < nearby.length; i++) {
        const e = nearby[i];
        if (!e.alive) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy > (R + e.r * 0.5) ** 2) continue;
        damageEnemy(game, e, dmg);
        if (e.alive && !e.boss) e.stunT = C.stun; // 왕곰팡이는 멈추지 않아요
      }
      addRing(game, p.x, p.y, R, C.color);
      addRing(game, p.x, p.y, R * 0.6, '#ffffff');
      addSpark(game, p.x, p.y, '#e8d2b4', 18, 340, 5, 0.7);
      addFlash(game, '#fff0d8', 0.1, 0.2);
      sfx('boomSmall');
    }
    for (let i = 0; i < s.waves.length; i++) s.waves[i].t += dt;
  },

  // 떡 위에 그려요: 퍼져 나가는 충격파 + 떡메
  drawOver(ctx, game, s) {
    const p = game.player;
    const R = C.radius * p.rangeMul * p.meleeRange;
    for (const w of s.waves) {
      const k = Math.min(1, w.t / WAVE);
      if (k >= 1) continue;
      ctx.strokeStyle = C.color;
      ctx.globalAlpha = 0.8 * (1 - k);
      ctx.lineWidth = 14 * (1 - k) + 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (0.15 + 0.85 * k), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8d2b4';
      ctx.globalAlpha = 0.18 * (1 - k);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (0.15 + 0.85 * k), 0, Math.PI * 2);
      ctx.fill();
    }
    // 떡메: 내리칠 때마다 위에서 쿵
    const elapsed = C.duration - s.active;
    const phase = (elapsed % GAP) / GAP;
    if (s.next <= C.hits && elapsed < C.hits * GAP) {
      const drop = phase < 0.35 ? 1 - phase / 0.35 : 0;
      ctx.save();
      ctx.translate(p.x + 34, p.y - 30 - drop * 46);
      ctx.rotate(-0.5 + drop * 0.5);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#b08a64';
      ctx.fillRect(-4, -4, 8, 54);
      ctx.fillStyle = '#c9a27e';
      ctx.beginPath();
      ctx.roundRect(-20, -26, 40, 28, 8);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },

  drawIcon(ctx, x, y, r) {
    ctx.fillStyle = '#b08a64';
    ctx.fillRect(x - r * 0.07, y - r * 0.1, r * 0.14, r * 0.75);
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.roundRect(x - r * 0.45, y - r * 0.55, r * 0.9, r * 0.5, r * 0.14);
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · 충격파 ${C.hits}번 · 곰팡이를 멈춰요`;
  },
};
