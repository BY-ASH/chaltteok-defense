// 화면 그리기 공용 도구: 글자, 칸에 맞춘 글자, 막대, 덮개, 버튼
import { CONFIG } from './config.js';
import { button as uiButton } from './uiKit.js';
import { t as tr } from './i18n.js';

const { width: W, height: H } = CONFIG.view;
const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

export function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold') {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(tr(str), x, y);
}

// 글자가 칸(maxW)보다 길면 글자 크기를 줄여서 맞춰 그려요
export function fitText(ctx, str, x, y, size, color, maxW, align = 'left', weight = 'bold') {
  ctx.font = `${size}px ${FONT}`;
  const w = ctx.measureText(tr(str)).width;
  const fitted = w > maxW ? Math.max(11, Math.floor((size * maxW) / w)) : size;
  text(ctx, str, x, y, fitted, color, align, weight);
}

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
export function veil(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(251, 238, 228, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

export function button(ctx, b, label, color = '#ffb4a2') {
  uiButton(ctx, b, label, color, 22);
}
