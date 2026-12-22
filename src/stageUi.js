// 스테이지 고르기 화면: 10스테이지씩 한 쪽(테마 배경), 칸마다 별과 잠금이 보여요.
import { CONFIG } from './config.js';
import { themeOf } from './themes.js';
import { drawPlainFloor } from './render.js';
import { stageMaxLevel } from './stage.js';
import {
  starsOf, isStageOpen, totalStars, boxForStage,
} from './meta.js';
import { W, text, button, veil, drawStars, drawLock } from './uiKit.js';

const PAGES = CONFIG.stage.count / CONFIG.stage.blockSize;

export const STAGES_LAYOUT = {
  prev: { x: 52, y: 150, r: 32 },
  next: { x: W - 52, y: 150, r: 32 },
  cells: Array.from({ length: 10 }, (_, i) => ({
    n: i,
    x: 20 + (i % 5) * 104,
    y: 262 + Math.floor(i / 5) * 146,
    w: 94,
    h: 130,
  })),
  back: { x: W / 2 - 130, y: 872, w: 260, h: 64 },
};

function arrow(ctx, a, dir, on) {
  ctx.globalAlpha = on ? 1 : 0.3;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a594';
  ctx.beginPath();
  ctx.moveTo(a.x + dir * a.r * 0.35, a.y);
  ctx.lineTo(a.x - dir * a.r * 0.2, a.y - a.r * 0.38);
  ctx.lineTo(a.x - dir * a.r * 0.2, a.y + a.r * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawStageSelect(ctx, game) {
  const page = game.stagePage; // 0~4 (10스테이지씩)
  const first = page * 10 + 1;
  const theme = themeOf(first);
  drawPlainFloor(ctx, theme);
  veil(ctx, 0.3);
  text(ctx, '스테이지 고르기', W / 2, 60, 34);
  text(ctx, `${theme.name} · ${themeOf(first + 5).name}`, W / 2, 132, 24, '#e07a5f');
  text(ctx, `스테이지 ${first}~${first + 9}  ·  레벨 ${stageMaxLevel(first)}까지`, W / 2, 168, 15, '#a4857a', 'center', 'normal');
  text(ctx, `${page + 1} / ${PAGES}`, W / 2, 200, 14, '#a4857a', 'center', 'normal');
  arrow(ctx, STAGES_LAYOUT.prev, -1, page > 0);
  arrow(ctx, STAGES_LAYOUT.next, 1, page < PAGES - 1);

  STAGES_LAYOUT.cells.forEach((c, i) => {
    const n = first + i;
    const open = isStageOpen(game.meta, n);
    const stars = starsOf(game.meta, n);
    const sel = n === game.stage;
    ctx.fillStyle = 'rgba(170, 110, 90, 0.16)';
    ctx.beginPath();
    ctx.roundRect(c.x, c.y + 4, c.w, c.h, 24);
    ctx.fill();
    ctx.fillStyle = open ? 'rgba(255,255,255,0.95)' : 'rgba(228,214,205,0.95)';
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, c.w, c.h, 24);
    ctx.fill();
    if (open) { // 위쪽 테마 색 띠
      ctx.fillStyle = themeOf(n).swatch;
      ctx.beginPath();
      ctx.roundRect(c.x + 8, c.y + 8, c.w - 16, 26, 13);
      ctx.fill();
    }
    if (sel) {
      ctx.strokeStyle = '#ff8a7a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 24);
      ctx.stroke();
    }
    const gift = boxForStage(n); // 처음 클리어하면 받는 상자(떡 상자: 3·6·9번째, 황금 상자: 10의 배수)
    if (gift) {
      const got = stars > 0;
      ctx.globalAlpha = got ? 0.35 : 1;
      const gx = c.x + c.w - 20;
      const gy = c.y + 21;
      ctx.fillStyle = gift === 'gold' ? '#f6c85f' : '#ffb4a2';
      ctx.beginPath();
      ctx.roundRect(gx - 9, gy - 5, 18, 14, 3);
      ctx.fill();
      ctx.fillStyle = gift === 'gold' ? '#e3a93a' : '#f59a86';
      ctx.fillRect(gx - 10, gy - 8, 20, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - 1.5, gy - 8, 3, 17);
      ctx.globalAlpha = 1;
    }
    if (open) {
      text(ctx, `${n}`, c.x + c.w / 2, c.y + 66, 34, '#6b4f45');
      drawStars(ctx, c.x + c.w / 2, c.y + 106, 9, stars);
      if (stars === 0) text(ctx, '새 도전!', c.x + c.w / 2, c.y + 21, 13, '#d9785f');
      else if (n % 10 === 0) text(ctx, '보스 ★', c.x + c.w / 2, c.y + 21, 13, '#a4857a');
    } else {
      text(ctx, `${n}`, c.x + c.w / 2, c.y + 50, 28, '#b9a79d');
      drawLock(ctx, c.x + c.w / 2, c.y + 92, 14, '#b9a79d');
    }
  });

  text(ctx, `모은 별  ★ ${totalStars(game.meta)} / ${CONFIG.stage.count * 3}`, W / 2, 704, 20, '#d99a14');
  text(ctx, '숫자를 누르면 그 스테이지로 도전해요', W / 2, 744, 15, '#a4857a', 'center', 'normal');
  text(ctx, '★1 클리어 · ★2 기준 시간 안에 · ★3 기준 시간 안에 + 적게 맞기', W / 2, 774, 13, '#a4857a', 'center', 'normal');
  text(ctx, `별이 늘어날 때마다 포인트를 더 받아요 (★1 ${CONFIG.stage.starPoints[1]} · ★2 ${CONFIG.stage.starPoints[2]} · ★3 ${CONFIG.stage.starPoints[3]}개)`, W / 2, 800, 13, '#a4857a', 'center', 'normal');
  button(ctx, STAGES_LAYOUT.back, '돌아가기', '#cbb3a8');
}
