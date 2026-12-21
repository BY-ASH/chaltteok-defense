// 꾸미기 화면: 오늘의 시루(하루 한 번), 떡 상자 열기, 모은 꾸미기 도감(눌러서 입기/벗기)
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { drawGearWear } from './gearWear.js';
import { drawCosmetic } from './cosmetics.js';
import { COSMETICS, cosmeticById, dailyReady } from './meta.js';
import {
  W, H, TEXT, TEXT_SOFT, text, button, veil, fitText,
} from './uiKit.js';

const RARITY = {
  common: { name: '일반', color: '#a4857a' },
  rare: { name: '희귀', color: '#5fa8e0' },
  epic: { name: '영웅', color: '#e070c0' },
};

export const CLOSET_LAYOUT = {
  dailyBtn: { x: 384, y: 126, w: 124, h: 44 },
  box: { x: 24, y: 210, w: 236, h: 62 },
  gold: { x: 280, y: 210, w: 236, h: 62 },
  cells: COSMETICS.map((c, i) => ({
    id: c.id,
    x: 20 + (i % 4) * 126,
    y: 296 + Math.floor(i / 4) * 170,
    w: 116,
    h: 158,
  })),
  back: { x: W / 2 - 130, y: 878, w: 260, h: 60 },
};

// 선물 상자 그림(황금 상자는 금빛)
function drawBox(ctx, x, y, s, gold, shake = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(shake);
  ctx.fillStyle = gold ? '#f6c85f' : '#ffb4a2';
  ctx.beginPath();
  ctx.roundRect(-s, -s * 0.55, s * 2, s * 1.5, s * 0.2);
  ctx.fill();
  ctx.fillStyle = gold ? '#e3a93a' : '#f59a86';
  ctx.beginPath();
  ctx.roundRect(-s * 1.08, -s * 0.9, s * 2.16, s * 0.5, s * 0.16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-s * 0.14, -s * 0.9, s * 0.28, s * 1.85);
  ctx.beginPath();
  ctx.ellipse(-s * 0.4, -s * 1.05, s * 0.4, s * 0.22, -0.4, 0, Math.PI * 2);
  ctx.ellipse(s * 0.4, -s * 1.05, s * 0.4, s * 0.22, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 떡 캐릭터 + 꾸미기 하나를 입혀서 그리기
function drawWearer(ctx, game, x, y, r, cosId, dim = false) {
  const sk = SKINS[game.skinIndex];
  const st = { squash: 1 - 0.04 * Math.sin(game.time * 3), lookX: 0, hurt: false, blink: false, walk: 0 };
  ctx.save();
  if (dim) {
    if ('filter' in ctx) ctx.filter = 'grayscale(1) brightness(0.9)';
    else ctx.globalAlpha = 0.4;
  }
  sk.draw(ctx, x, y, r, st);
  if (cosId) drawCosmetic(ctx, cosId, x, y, r, st);
  ctx.restore();
}

export function drawCloset(ctx, game) {
  const meta = game.meta;
  const cos = meta.cos;
  ctx.fillStyle = '#fbeee4';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '떡 상자 · 꾸미기', W / 2, 44, 32);

  // 입고 있는 모습
  const sk = SKINS[game.skinIndex];
  const st = { squash: 1 - 0.04 * Math.sin(game.time * 3), lookX: 0, hurt: false, blink: false, walk: 0 };
  sk.draw(ctx, 70, 138, 32, st);
  drawGearWear(ctx, 70, 138, 32, meta, st, game.showGear);

  // 오늘의 시루
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.roundRect(130, 88, 390, 96, 26);
  ctx.fill();
  text(ctx, '오늘의 시루', 150, 112, 20, '#e07a5f', 'left');
  text(ctx, `연속 ${meta.daily.streak}일째 · 3일마다 황금 상자`, 150, 144, 13, TEXT_SOFT, 'left');
  text(ctx, '하루에 한 번 떡 상자를 받아요', 150, 164, 13, TEXT_SOFT, 'left');
  const ready = dailyReady(meta);
  button(ctx, CLOSET_LAYOUT.dailyBtn, ready ? '받기' : '내일 또!', ready ? '#f2b84b' : '#cbb3a8', 18);

  // 상자 열기
  button(ctx, CLOSET_LAYOUT.box, `떡 상자 열기  ${cos.boxes}`, cos.boxes > 0 ? '#ffb4a2' : '#d9cfc8', 19);
  button(ctx, CLOSET_LAYOUT.gold, `황금 상자 열기  ${cos.gold}`, cos.gold > 0 ? '#f2b84b' : '#d9cfc8', 19);
  text(ctx, `희귀 이상 보장까지 ${Math.max(0, CONFIG.cosmetics.pity - cos.pity)}번 · 모은 꾸미기 ${Object.keys(cos.owned).length} / ${COSMETICS.length}`, W / 2, 286, 13, TEXT_SOFT, 'center', 'normal');

  // 도감
  CLOSET_LAYOUT.cells.forEach((c) => {
    const item = cosmeticById(c.id);
    const own = !!cos.owned[c.id];
    const rar = RARITY[item.rarity];
    const worn = cos.equipped === c.id;
    ctx.fillStyle = 'rgba(170, 110, 90, 0.14)';
    ctx.beginPath();
    ctx.roundRect(c.x, c.y + 4, c.w, c.h, 22);
    ctx.fill();
    ctx.fillStyle = own ? 'rgba(255,255,255,0.96)' : 'rgba(228,214,205,0.95)';
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, c.w, c.h, 22);
    ctx.fill();
    if (own) {
      ctx.strokeStyle = rar.color;
      ctx.lineWidth = worn ? 5 : 2.5;
      ctx.stroke();
    }
    drawWearer(ctx, game, c.x + c.w / 2, c.y + 62, 34, c.id, !own);
    if (!own) text(ctx, '?', c.x + c.w / 2, c.y + 58, 26, '#b9a79d');
    fitText(ctx, own ? item.name : '???', c.x + c.w / 2, c.y + 112, 15, own ? TEXT : '#b9a79d', c.w - 12, 'center');
    text(ctx, own ? (worn ? '입는 중 ✓' : rar.name) : rar.name, c.x + c.w / 2, c.y + 136, 13, worn ? '#e07a5f' : rar.color, 'center', 'normal');
  });
  text(ctx, '모은 꾸미기를 누르면 입고, 다시 누르면 벗어요', W / 2, 856, 14, TEXT_SOFT, 'center', 'normal');
  button(ctx, CLOSET_LAYOUT.back, '돌아가기', '#cbb3a8');

  if (game.toast) {
    ctx.fillStyle = 'rgba(107,79,69,0.92)';
    ctx.beginPath();
    ctx.roundRect(30, 18, W - 60, 40, 20);
    ctx.fill();
    text(ctx, game.toast.text, W / 2, 38, 14, '#ffffff');
  }

  // 상자 여는 연출: 흔들리다가 짠! 하고 나타나요
  const u = game.unbox;
  if (u) {
    const age = game.time - u.t0;
    veil(ctx, 0.9);
    const rar = RARITY[u.item.rarity];
    if (age < 1.0) {
      drawBox(ctx, W / 2, 420, 72, u.gold, Math.sin(age * 40) * 0.12 * (1 - age));
      text(ctx, '두근두근…', W / 2, 560, 26, TEXT_SOFT);
    } else {
      const k = Math.min(1, (age - 1.0) * 4);
      for (let i = 0; i < 14; i++) { // 사방으로 퍼지는 반짝이
        const a = (i * Math.PI * 2) / 14 + age;
        const rr = 60 + (age - 1.0) * 110 + (i % 3) * 14;
        ctx.globalAlpha = Math.max(0, 1 - (age - 1.0) / 1.4);
        ctx.fillStyle = i % 2 ? '#ffe08a' : rar.color;
        ctx.beginPath();
        ctx.arc(W / 2 + Math.cos(a) * rr, 420 + Math.sin(a) * rr * 0.8, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = rar.color;
      ctx.globalAlpha = 0.18 * k;
      ctx.beginPath();
      ctx.arc(W / 2, 420, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(W / 2, 430);
      ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
      drawWearer(ctx, game, 0, 0, 80, u.item.id);
      ctx.restore();
      text(ctx, u.item.name, W / 2, 590, 40, TEXT);
      text(ctx, `${rar.name}  ·  ${u.isNew ? '새로운 꾸미기!' : '이미 가지고 있어요'}`, W / 2, 640, 20, rar.color);
      if (age > 1.5) text(ctx, '화면을 누르면 닫혀요', W / 2, 720, 15, TEXT_SOFT, 'center', 'normal');
    }
  }
}
