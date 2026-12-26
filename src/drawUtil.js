// 화면 그리기 공용 도구: 글자, 칸에 맞춘 글자, 막대, 덮개, 버튼
import { button as uiButton } from './uiKit.js';

// 글자 도구는 uiKit 것을 같이 써요('글씨 크게'가 모든 화면에 똑같이 적용되도록)
export { text, fitText, worldText, veil } from './uiKit.js';

export function roundBar(ctx, x, y, w, h, ratio, back, front) {
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  if (ratio > 0) {
    ctx.fillStyle = front;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.min(1, ratio)), h, h / 2);
    ctx.fill();
  }
}

// 3.4초마다 한 번 눈을 깜빡여요
export function eyeBlink(t) {
  return t % 3.4 < 0.13;
}

// ---------------- 덮개 화면들 ----------------
export function button(ctx, b, label, color = '#ffb4a2') {
  uiButton(ctx, b, label, color, 22);
}
