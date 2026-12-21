// 거대 떡: 크게 부풀어 부딪힌 곰팡이를 짓누르고, 그동안은 피해를 받지 않아요
//  (부딪힘 판정은 player.js 의 checkPlayerHits, 크게 그리는 건 render.js 의 drawPlayer 에서 해요)
import { CONFIG } from '../config.js';
import { addRing, addSpark, addFlash } from '../effects.js';

const C = CONFIG.skills.giant;

export default {
  id: 'giant',

  init() {},

  activate(game, s) {
    const p = game.player;
    s.active = C.duration;
    p.giantTimer = C.duration;
    addRing(game, p.x, p.y, 140, C.color);
    addRing(game, p.x, p.y, 220, '#ffffff');
    addSpark(game, p.x, p.y, '#ffe08a', 22, 320, 5, 0.8);
    addFlash(game, '#fff3c4', 0.2, 0.3);
  },

  drawIcon(ctx, x, y, r) {
    ctx.fillStyle = C.color;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.12, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.3, y - r * 0.5);
    ctx.lineTo(x, y - r * 0.78);
    ctx.lineTo(x + r * 0.3, y - r * 0.5);
    ctx.stroke();
  },

  describe() {
    return `쿨타임 ${C.cooldown}초 · ${C.duration}초 동안 커지고 무적`;
  },
};
