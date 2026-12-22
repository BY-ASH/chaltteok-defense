// 불꽃놀이: 곰팡이들 머리 위로 불꽃을 쏘아 올려 펑펑 터뜨려요
import { CONFIG } from '../config.js';
import { addRing, addSpark, addFlash } from '../effects.js';
import { sfx } from '../audio.js';
import { randomTargets, blast, MAP } from './util.js';

const C = CONFIG.skills.firework;
const COLORS = ['#ffb36b', '#ff8fab', '#ffe45c', '#8fdcff', '#b5ead7', '#d6c3f2'];
const picked = [];

export default {
  id: 'firework',

  init(s) {
    s.rockets = [];
    s.fired = 0;
  },

  activate(game, s) {
    s.active = C.duration + C.flight + 0.1;
    s.fired = 0;
    s.rockets.length = 0;
    const p = game.player;
    addRing(game, p.x, p.y, 120, C.color);
    addSpark(game, p.x, p.y, C.color, 14, 200, 4);
  },

  update(game, dt, s) {
    const p = game.player;
    const elapsed = C.duration + C.flight + 0.1 - s.active;
    // 정해진 간격으로 불꽃 발사
    while (s.fired < C.rockets && elapsed >= (s.fired * C.duration) / C.rockets) {
      s.fired++;
      randomTargets(game, 1, 480, picked);
      let tx;
      let ty;
      if (picked.length) {
        tx = picked[0].x;
        ty = picked[0].y;
      } else { // 곰팡이가 없으면 떡 주위 아무 데나
        const a = Math.random() * Math.PI * 2;
        const d = 120 + Math.random() * 200;
        tx = Math.max(20, Math.min(MAP.width - 20, p.x + Math.cos(a) * d));
        ty = Math.max(20, Math.min(MAP.height - 20, p.y + Math.sin(a) * d));
      }
      s.rockets.push({ sx: p.x, sy: p.y - 10, tx, ty, t: 0, c: COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
    // 날아가다 터뜨리기
    for (let i = s.rockets.length - 1; i >= 0; i--) {
      const r = s.rockets[i];
      r.t += dt;
      if (r.t < C.flight) continue;
      blast(game, r.tx, r.ty, C.radius * p.rangeMul * p.areaMul, C.damage * p.damageMul);
      addRing(game, r.tx, r.ty, C.radius * p.rangeMul * p.areaMul, r.c);
      addSpark(game, r.tx, r.ty, r.c, 16, 300, 4.5, 0.7);
      addSpark(game, r.tx, r.ty, '#ffffff', 6, 180, 3);
      addFlash(game, '#fff0d0', 0.08, 0.12);
      sfx('boomSmall');
      s.rockets[i] = s.rockets[s.rockets.length - 1];
      s.rockets.pop();
    }
  },

  drawOver(ctx, game, s) {
    for (const r of s.rockets) {
      const k = Math.min(1, r.t / C.flight);
      const x = r.sx + (r.tx - r.sx) * k;
      const y = r.sy + (r.ty - r.sy) * k - Math.sin(k * Math.PI) * 90; // 포물선
      ctx.strokeStyle = r.c;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - (r.tx - r.sx) * 0.08, y - (r.ty - r.sy) * 0.08 + 14);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = r.c;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  drawIcon(ctx, x, y, r) {
    ctx.strokeStyle = C.color;
    ctx.lineWidth = r * 0.12;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
      ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe45c';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · 불꽃 ${C.rockets}발 · 터지며 피해`;
  },
};
