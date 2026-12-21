// 시간 멈춤: 곰팡이가 모두 얼어붙고, 그동안 떡은 더 빠르게 공격해요
import { CONFIG } from '../config.js';
import { addRing, addSpark, addFlash } from '../effects.js';

const C = CONFIG.skills.timestop;

export default {
  id: 'timestop',

  init() {},

  activate(game, s) {
    const p = game.player;
    s.active = C.duration;
    game.freezeTimer = Math.max(game.freezeTimer, C.duration); // 곰팡이 정지
    p.hasteTimer = C.duration; // 공격 속도 증가(무기들이 읽어 가요)
    addRing(game, p.x, p.y, 320, C.color);
    addRing(game, p.x, p.y, 200, '#ffffff');
    addSpark(game, p.x, p.y, '#d8f3ff', 24, 340, 4, 0.9);
    addFlash(game, '#d8f3ff', 0.3, 0.35);
  },

  drawIcon(ctx, x, y, r) {
    ctx.strokeStyle = C.color;
    ctx.lineWidth = r * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - r * 0.4);
    ctx.moveTo(x, y);
    ctx.lineTo(x + r * 0.28, y + r * 0.12);
    ctx.stroke();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · ${C.duration}초 동안 곰팡이 정지`;
  },
};
