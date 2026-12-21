// 스킨: 팥떡 (연분홍 + 팥 알갱이)
import { drawTtokBody, drawTtokFace } from './common.js';

const BEANS = [
  { x: -0.62, y: -0.3, rx: 0.09, ry: 0.06, rot: 0.4, color: '#9a4b57' },
  { x: 0.6, y: -0.35, rx: 0.09, ry: 0.06, rot: -0.3, color: '#9a4b57' },
  { x: -0.15, y: -0.7, rx: 0.08, ry: 0.055, rot: 0.1, color: '#9a4b57' },
  { x: 0.4, y: 0.55, rx: 0.08, ry: 0.055, rot: 0.6, color: '#9a4b57' },
  { x: -0.45, y: 0.55, rx: 0.08, ry: 0.055, rot: -0.5, color: '#9a4b57' },
];

export default {
  id: 'pattteok',
  unlock: 10, // 이 스테이지를 클리어하면 열려요(0 = 처음부터)
  name: '팥떡',
  description: '팥알이 콕콕 박힌 분홍 떡',

  draw(ctx, x, y, r, s) {
    const { cy } = drawTtokBody(ctx, x, y, r, {
      body: '#ffdbe1',
      shade: '#f6c0ca',
      shape: 'round',
      squash: s.squash,
      walk: s.walk,
      dots: BEANS,
    });
    drawTtokFace(ctx, x, cy, r, s);
  },

  // 발사체: 팥알
  drawBullet(ctx, x, y, r, angle) {
    ctx.fillStyle = '#8f3f4c';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.1, r * 0.8, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  },
};
