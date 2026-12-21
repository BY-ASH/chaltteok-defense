// 서리 폭풍: 차가운 바람이 퍼지며 곰팡이를 꽁꽁 얼려요(보스는 느려져요)
import { CONFIG } from '../config.js';
import { addRing, addSpark, addFlash } from '../effects.js';
import { blast } from './util.js';

const C = CONFIG.skills.frost;

export default {
  id: 'frost',

  init(s) {
    s.t = 0;
  },

  activate(game, s) {
    const p = game.player;
    s.active = C.duration;
    s.t = 0;
    const R = C.radius * p.rangeMul;
    blast(game, p.x, p.y, R, C.damage * p.damageMul, (e) => {
      if (e.boss) {
        e.slowT = Math.max(e.slowT, C.freeze); // 보스는 얼지 않고 느려져요
      } else {
        e.stunT = Math.max(e.stunT, C.freeze);
      }
      e.frostT = C.freeze;
    });
    addRing(game, p.x, p.y, R, C.color);
    addRing(game, p.x, p.y, R * 0.65, '#ffffff');
    addSpark(game, p.x, p.y, '#ffffff', 22, 380, 4, 0.9);
    addSpark(game, p.x, p.y, C.color, 18, 300, 5, 0.9);
    addFlash(game, '#d8f3ff', 0.25, 0.35);
  },

  update(game, dt, s) {
    s.t += dt;
    // 눈송이가 흩날려요
    const p = game.player;
    if (Math.random() < dt * 40) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * C.radius * p.rangeMul;
      addSpark(game, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, '#ffffff', 1, 30, 3, 0.7);
    }
  },

  drawOver(ctx, game, s) {
    const p = game.player;
    const R = C.radius * p.rangeMul;
    const k = Math.min(1, s.t / (C.duration * 0.6));
    const ease = 1 - (1 - k) * (1 - k);
    const fade = Math.min(1, s.active / 0.4);
    ctx.globalAlpha = 0.16 * fade;
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R * ease, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.85 * fade;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8 * (1 - k * 0.6);
    ctx.beginPath();
    ctx.arc(p.x, p.y, R * ease, 0, Math.PI * 2);
    ctx.stroke();
    // 얼음 결정 줄기
    ctx.strokeStyle = C.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + 0.2;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * R * ease * 0.55, p.y + Math.sin(a) * R * ease * 0.55);
      ctx.lineTo(p.x + Math.cos(a) * R * ease, p.y + Math.sin(a) * R * ease);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  drawIcon(ctx, x, y, r) {
    ctx.strokeStyle = C.color;
    ctx.lineWidth = r * 0.13;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
      ctx.lineTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · 곰팡이를 ${C.freeze}초 얼려요`;
  },
};
