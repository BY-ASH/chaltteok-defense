// 화면들이 함께 쓰는 그리기 도구: 글자, 말랑한 버튼, 켜기/끄기 알약, 별, 자물쇠
import { CONFIG } from './config.js';

import { t as tr } from './i18n.js';

export const W = CONFIG.view.width;
export const H = CONFIG.view.height;
export const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const TEXT = '#6b4f45';
export const TEXT_SOFT = '#a4857a';

// 보기 설정(설정 화면): 글씨 크게 · 번쩍임 줄이기
export const uiPrefs = { big: false, calm: false };
export function scaled(size) {
  return uiPrefs.big && size < 26 ? Math.round(size * 1.14) : size;
}

// 정한 크기 그대로 쓰기(아래 text·fitText 가 크기를 정한 뒤 불러요)
function put(ctx, str, x, y, size, color, align) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(tr(str), x, y);
}

// '글씨 크게'일 때의 크기. 키운 글이 maxW(없으면 화면 끝)를 넘으면 원래 크기까지만 줄여요
function roomySize(ctx, str, x, size, align, maxW) {
  const big = scaled(size);
  if (big === size) return size;
  const room = maxW ?? (align === 'left' ? W - 12 - x : align === 'right' ? x - 12 : 2 * Math.min(x, W - x) - 24);
  ctx.font = `${big}px ${FONT}`;
  const w = ctx.measureText(tr(str)).width;
  return w > room ? Math.max(size, Math.floor((big * room) / w)) : big;
}

export function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold', maxW = undefined) {
  put(ctx, str, x, y, roomySize(ctx, str, x, size, align, maxW), color, align);
}

// 맵 위 글자(피해량·보스 기술 이름): 맵 좌표라서 화면 끝을 따지지 않아요
export function worldText(ctx, str, x, y, size, color = TEXT, align = 'center') {
  put(ctx, str, x, y, scaled(size), color, align);
}

export function veil(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(251, 238, 228, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

// 말랑한 알약 버튼: 아래에 살짝 그림자, 위쪽에 윤기 한 줄
export function button(ctx, b, label, color = '#ffb4a2', size = 22, textColor = '#ffffff') {
  ctx.fillStyle = 'rgba(170, 110, 90, 0.18)';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y + 4, b.w, b.h, b.h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.roundRect(b.x + b.h * 0.35, b.y + b.h * 0.12, b.w - b.h * 0.7, b.h * 0.22, b.h * 0.11);
  ctx.fill();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, size, textColor, 'center', 'bold', b.w - 24);
}

// 켜짐/꺼짐 알약(켜짐 = 민트, 꺼짐 = 회색)
export function toggle(ctx, b, label, on, note = '') {
  button(ctx, b, '', on ? '#8fd6bc' : '#cbb3a8');
  text(ctx, label, b.x + 30, b.y + b.h / 2 + 1, 20, '#ffffff', 'left');
  text(ctx, note || (on ? '켜짐' : '꺼짐'), b.x + b.w - 30, b.y + b.h / 2 + 1, 18, '#ffffff', 'right');
}

// 별(5각) 하나
export function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// 별 3개 줄(채워진 개수만 금색)
export function drawStars(ctx, x, y, r, count) {
  for (let i = 0; i < 3; i++) drawStar(ctx, x + (i - 1) * r * 2.3, y, r, i < count ? '#f6b93b' : '#e2d6cf');
}

// 자물쇠
export function drawLock(ctx, x, y, s, color = '#a4857a') {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.28;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.25, s * 0.5, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.7, y - s * 0.2, s * 1.4, s * 1.05, s * 0.2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y + s * 0.3, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

// 한 줄(maxW)에 들어가게 글자 크기를 줄여서 쓰기
export function fitText(ctx, str, x, y, size, color, maxW, align = 'left', weight = 'bold') {
  let s = scaled(size);
  ctx.font = `${s}px ${FONT}`;
  const w = ctx.measureText(tr(str)).width;
  if (w > maxW) s = Math.max(9, Math.floor((s * maxW) / w));
  put(ctx, str, x, y, s, color, align);
}
