// 기본 스킨: 찰떡 (하얀 모찌)
import { drawTtokBody, drawTtokFace } from './common.js';

export default {
  id: 'chaltteok',
  unlock: 0, // 이 스테이지를 클리어하면 열려요(0 = 처음부터)
  name: '찰떡',
  description: '하얗고 말랑한 기본 떡',

  draw(ctx, x, y, r, s) {
    const { cy } = drawTtokBody(ctx, x, y, r, {
      body: '#fffafa',
      shade: '#f1e1e6',
      limb: '#f7ecee',
      dust: 'rgba(235, 220, 224, 0.9)',
      shape: 'round',
      squash: s.squash,
      walk: s.walk,
    });
    drawTtokFace(ctx, x, cy, r, s);
  },

  // 발사체: 작은 찰떡 알갱이
  drawBullet(ctx, x, y, r) {
    // 밝은 배경에서도 보이도록 분홍빛 그늘을 크게
    ctx.fillStyle = '#e3bfc7';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.25, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  },
};
