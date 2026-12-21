// 번개: 곰팡이 여러 마리에게 번개가 연달아 내리꽂혀요
import { CONFIG } from '../config.js';
import { addBolt, addRing, addSpark, addFlash } from '../effects.js';
import { damageEnemy } from '../enemies.js';
import { sfx } from '../audio.js';
import { randomTargets, blast } from './util.js';

const C = CONFIG.skills.lightning;
const picked = [];
const one = [];

export default {
  id: 'lightning',

  init(s) {
    s.targets = [];
    s.fired = 0;
  },

  activate(game, s) {
    s.active = C.strikes * C.interval + 0.5;
    s.fired = 0;
    randomTargets(game, C.strikes, C.range, picked);
    s.targets = picked.slice();
    addFlash(game, '#fff6b0', 0.12, 0.3);
    addRing(game, game.player.x, game.player.y, 140, C.color);
  },

  update(game, dt, s) {
    const elapsed = C.strikes * C.interval + 0.5 - s.active;
    while (s.fired < C.strikes && elapsed >= s.fired * C.interval) {
      let e = s.targets[s.fired];
      s.fired++;
      if (!e || !e.alive) { // 이미 쓰러졌으면 다른 곰팡이를 노려요
        randomTargets(game, 1, C.range, one);
        e = one[0];
      }
      if (!e) continue;
      const x = e.x;
      const y = e.y;
      const p = game.player;
      addBolt(game, x + (Math.random() - 0.5) * 80, y - 480, x, y, C.color);
      addSpark(game, x, y, C.color, 12, 260, 4);
      addSpark(game, x, y, '#ffffff', 5, 160, 3);
      addRing(game, x, y, C.chain * p.rangeMul, '#fff6b0');
      addFlash(game, '#fffbe0', 0.07, 0.18);
      sfx('zap');
      // 번개를 맞은 곰팡이는 크게, 주변은 절반 피해
      const dmg = C.damage * p.damageMul;
      damageEnemy(game, e, dmg);
      if (e.alive && !e.boss) e.stunT = Math.max(e.stunT, C.stun);
      blast(game, x, y, C.chain * p.rangeMul, dmg * 0.5);
    }
  },

  drawIcon(ctx, x, y, r) {
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.moveTo(x + r * 0.15, y - r * 0.75);
    ctx.lineTo(x - r * 0.45, y + r * 0.1);
    ctx.lineTo(x - r * 0.05, y + r * 0.1);
    ctx.lineTo(x - r * 0.2, y + r * 0.78);
    ctx.lineTo(x + r * 0.5, y - r * 0.15);
    ctx.lineTo(x + r * 0.08, y - r * 0.15);
    ctx.closePath();
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · 번개 ${C.strikes}번 · 맞으면 잠깐 멈춰요`;
  },
};
