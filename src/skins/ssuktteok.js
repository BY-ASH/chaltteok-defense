// 스킨: 쑥떡 (파스텔 연두)
import { drawTtokBody, drawTtokFace } from './common.js';

const SPECKS = [
  { x: -0.55, y: 0.35, rx: 0.05, ry: 0.035, color: '#94c172' },
  { x: 0.5, y: -0.45, rx: 0.045, ry: 0.03, color: '#94c172' },
  { x: 0.15, y: 0.55, rx: 0.05, ry: 0.03, color: '#94c172' },
  { x: -0.2, y: -0.6, rx: 0.04, ry: 0.03, color: '#94c172' },
];

export default {
  id: 'ssuktteok',
  unlock: 3, // 이 스테이지를 클리어하면 열려요(0 = 처음부터)
  name: '쑥떡',
  description: '향긋한 연두색 떡',

  draw(ctx, x, y, r, s) {
    const { cy } = drawTtokBody(ctx, x, y, r, {
      body: '#d7efbb',
      shade: '#bde0a0',
      shape: 'round',
      squash: s.squash,
      walk: s.walk,
      dots: SPECKS,
    });
    drawTtokFace(ctx, x, cy, r, s);
  },

  // 발사체: 쑥잎 조각(날아가는 방향으로 회전)
  drawBullet(ctx, x, y, r, angle) {
    ctx.fillStyle = '#86bf62';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.7, angle, 0, Math.PI * 2);
    ctx.fill();
  },
};
