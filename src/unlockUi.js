// 스킨 봉인 해제 연출: 흑백 실루엣에 자물쇠 → 번쩍! 하고 색이 번지며 살아나요(빛줄기·파동·꽃가루·반짝이)
import { SKINS } from './skins/index.js';
import { drawGearWear } from './gearWear.js';
import { W, H, TEXT, TEXT_SOFT, text, drawLock } from './uiKit.js';

const CONF = ['#ffb4a2', '#ffe08a', '#b5ead7', '#c3a6ec', '#a8dcf0', '#ffc4d6'];
const CX = W / 2;
const CY = 400;

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawUnlock(ctx, game) {
  const skin = game.unlockQueue[0];
  if (!skin) return;
  const age = game.time - game.unlockT0;
  const reveal = Math.min(1, Math.max(0, (age - 1.1) / 0.9)); // 1.1~2.0초: 색이 아래에서 위로 번져요
  const burst = age - 1.1; // 번쩍 순간부터의 시간

  // 바탕 + 빛줄기
  ctx.fillStyle = '#fff6ee';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(age * 0.25);
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    ctx.globalAlpha = (0.08 + 0.14 * reveal) * (i % 2 ? 0.6 : 1);
    ctx.fillStyle = i % 2 ? '#ffe9b8' : '#ffd0e0';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 640, (i * Math.PI * 2) / rays, ((i + 0.55) * Math.PI * 2) / rays);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // 번쩍 + 퍼지는 파동
  if (burst > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.9 - burst * 3)})`;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const k = burst - i * 0.18;
      if (k < 0 || k > 1.2) continue;
      ctx.globalAlpha = Math.max(0, 0.7 - k * 0.6);
      ctx.strokeStyle = CONF[(i * 2) % CONF.length];
      ctx.lineWidth = 10 - i * 2;
      ctx.beginPath();
      ctx.arc(CX, CY, 60 + k * 330, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 떡: 흑백 실루엣 → 색 (reveal 만큼 아래에서 위로)
  const sq = 1 - 0.04 * Math.sin(game.time * 3);
  const st = { squash: sq, lookX: 0, hurt: false, blink: false, walk: 0, happy: reveal >= 1 };
  const scale = 0.85 + 0.15 * Math.min(1, age / 0.9) + 0.05 * Math.sin(Math.max(0, burst) * 9) * Math.max(0, 1 - burst);
  const R = 96 * scale;
  ctx.save();
  if ('filter' in ctx) ctx.filter = 'grayscale(1) brightness(0.95)';
  else ctx.globalAlpha = 0.45;
  skin.draw(ctx, CX, CY, R, st);
  ctx.restore();
  if (reveal > 0) {
    ctx.save();
    ctx.beginPath();
    const top = CY + R - (R * 2.6 * reveal);
    ctx.rect(CX - R * 2, top, R * 4, R * 3);
    ctx.clip();
    skin.draw(ctx, CX, CY, R, st);
    ctx.restore();
  }
  // 자물쇠: 흔들리다가 번쩍하면 사라져요
  if (burst < 0.15) {
    ctx.save();
    ctx.translate(CX, CY - R * 0.1);
    ctx.rotate(age < 1.1 ? Math.sin(age * 38) * 0.12 * Math.min(1, age) : 0);
    drawLock(ctx, 0, 0, 36, '#8c7a70');
    ctx.restore();
  }

  // 꽃가루·반짝이
  if (burst > 0) {
    for (let i = 0; i < 46; i++) {
      const a = (i * 2.399963) % (Math.PI * 2);
      const sp = 140 + (i % 7) * 60;
      const t = burst;
      const x = CX + Math.cos(a) * sp * t;
      const y = CY + Math.sin(a) * sp * t * 0.85 + 260 * t * t * 0.5;
      ctx.globalAlpha = Math.max(0, 1 - t / 2.4);
      ctx.fillStyle = CONF[i % CONF.length];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 5 + i);
      if (i % 3 === 0) star(ctx, 0, 0, 9);
      else {
        ctx.beginPath();
        ctx.roundRect(-6, -4, 12, 8, 4);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // 맴도는 반짝이
    for (let i = 0; i < 6; i++) {
      const a = game.time * 1.4 + (i * Math.PI * 2) / 6;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(game.time * 5 + i);
      ctx.fillStyle = '#ffd24a';
      star(ctx, CX + Math.cos(a) * (R * 1.7), CY + Math.sin(a) * (R * 1.2), 8);
    }
    ctx.globalAlpha = 1;
  }

  // 글자
  const head = Math.min(1, Math.max(0, (age - 0.2) * 3));
  ctx.save();
  ctx.translate(CX, 150);
  ctx.scale(0.7 + 0.3 * head, 0.7 + 0.3 * head);
  text(ctx, burst > 0 ? '봉인 해제!' : '봉인된 떡이…', 0, 0, 44, burst > 0 ? '#e07a5f' : TEXT_SOFT);
  ctx.restore();
  if (burst > 0.3) {
    const k = Math.min(1, (burst - 0.3) * 3);
    ctx.save();
    ctx.translate(CX, 650);
    ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
    ctx.globalAlpha = k;
    text(ctx, skin.name, 0, 0, 52, TEXT);
    text(ctx, skin.description, 0, 52, 19, TEXT_SOFT, 'center', 'normal');
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (age > 2.2) text(ctx, '화면을 누르면 계속해요', CX, 850, 17, TEXT_SOFT, 'center', 'normal');
}
