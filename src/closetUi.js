// 꾸미기 화면: 오늘의 시루(하루 한 번), 떡 상자 열기, 모은 꾸미기 도감(2쪽, 눌러서 입기/벗기), 환영 선물 화면
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { drawGearWear } from './gearWear.js';
import { drawCosmetic } from './cosmetics.js';
import { COSMETICS, cosmeticById, dailyReady, statText } from './meta.js';
import {
  W, H, TEXT, TEXT_SOFT, text, button, veil, fitText,
} from './uiKit.js';

export const RARITY = {
  common: { name: '일반', color: '#a4857a' },
  rare: { name: '희귀', color: '#5fa8e0' },
  epic: { name: '영웅', color: '#e070c0' },
  legend: { name: '전설', color: '#f2a900' },
};

export const PAGE_SIZE = 12;
export const PAGES = Math.ceil(COSMETICS.length / PAGE_SIZE);

export const CLOSET_LAYOUT = {
  dailyBtn: { x: 384, y: 126, w: 124, h: 44 },
  box: { x: 24, y: 206, w: 236, h: 60 },
  gold: { x: 280, y: 206, w: 236, h: 60 },
  cells: Array.from({ length: PAGE_SIZE }, (_, i) => ({
    slot: i,
    x: 20 + (i % 4) * 126,
    y: 318 + Math.floor(i / 4) * 158,
    w: 116,
    h: 148,
  })),
  pagePrev: { x: 150, y: 820, r: 22 },
  pageNext: { x: 390, y: 820, r: 22 },
  back: { x: W / 2 - 130, y: 872, w: 260, h: 60 },
  welcomeGo: { x: W / 2 - 150, y: 640, w: 300, h: 72 },
  welcomeLater: { x: W / 2 - 100, y: 730, w: 200, h: 52 },
};

// 이 쪽의 꾸미기 목록
export function pageItems(page) {
  return COSMETICS.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
}

// 선물 상자 그림(황금 상자는 금빛)
export function drawBox(ctx, x, y, s, gold, shake = 0) {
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

  // 입고 있는 모습 + 능력치
  const sk = SKINS[game.skinIndex];
  const st = { squash: 1 - 0.04 * Math.sin(game.time * 3), lookX: 0, hurt: false, blink: false, walk: 0 };
  sk.draw(ctx, 70, 132, 32, st);
  drawGearWear(ctx, 70, 132, 32, meta, st, game.showGear);
  const worn = cosmeticById(cos.equipped);
  if (worn && worn.stat) fitText(ctx, statText(worn), 70, 184, 11, '#e07a5f', 104, 'center', 'normal');

  // 오늘의 시루
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.roundRect(130, 88, 390, 96, 26);
  ctx.fill();
  text(ctx, '오늘의 시루', 150, 112, 20, '#e07a5f', 'left');
  text(ctx, `연속 ${meta.daily.streak}일째 · 3일, 7일째는 황금 상자 보너스`, 150, 142, 12, TEXT_SOFT, 'left', 'normal', 226);
  text(ctx, '떡 상자 70% · 황금 상자 30%', 150, 164, 13, TEXT_SOFT, 'left', 'normal', 226);
  const ready = dailyReady(meta);
  button(ctx, CLOSET_LAYOUT.dailyBtn, ready ? '받기' : '내일 또!', ready ? '#f2b84b' : '#cbb3a8', 18);

  // 상자 열기
  button(ctx, CLOSET_LAYOUT.box, `떡 상자 열기  ${cos.boxes}`, cos.boxes > 0 ? '#ffb4a2' : '#d9cfc8', 19);
  button(ctx, CLOSET_LAYOUT.gold, `황금 상자 열기  ${cos.gold}`, cos.gold > 0 ? '#f2b84b' : '#d9cfc8', 19);
  text(ctx, `떡 상자 희귀 이상 보장까지 ${Math.max(0, CONFIG.cosmetics.pity - cos.pity)}번 · 황금 상자 전설 보장까지 ${Math.max(0, CONFIG.cosmetics.goldPity - cos.goldPity)}번`, W / 2, 288, 12, TEXT_SOFT, 'center', 'normal');
  text(ctx, `모은 꾸미기 ${Object.keys(cos.owned).length} / ${COSMETICS.length}  ·  전설은 황금 상자에서만 나와요`, W / 2, 306, 13, '#e07a5f', 'center', 'normal');

  // 도감(쪽 나누기)
  const items = pageItems(game.closetPage);
  CLOSET_LAYOUT.cells.forEach((c, i) => {
    const item = items[i];
    if (!item) return;
    const own = !!cos.owned[item.id];
    const rar = RARITY[item.rarity];
    const isWorn = cos.equipped === item.id;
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
      ctx.lineWidth = isWorn ? 5 : item.rarity === 'legend' ? 4 : 2.5;
      ctx.stroke();
    }
    drawWearer(ctx, game, c.x + c.w / 2, c.y + 58, 32, item.id, !own);
    if (!own) text(ctx, '?', c.x + c.w / 2, c.y + 54, 24, '#b9a79d');
    if (own && item.rarity === 'legend') { // 전설: 반짝이
      for (let k = 0; k < 3; k++) {
        const a = game.time * 1.5 + (k * Math.PI * 2) / 3 + i;
        ctx.fillStyle = '#ffd24a';
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(c.x + c.w / 2 + Math.cos(a) * 46, c.y + 54 + Math.sin(a) * 32, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    fitText(ctx, own ? item.name : '???', c.x + c.w / 2, c.y + 106, 15, own ? TEXT : '#b9a79d', c.w - 12, 'center');
    if (own && item.stat) fitText(ctx, statText(item), c.x + c.w / 2, c.y + 126, 11, isWorn ? '#e07a5f' : rar.color, c.w - 10, 'center', 'normal');
    else text(ctx, own ? (isWorn ? '입는 중 ✓' : rar.name) : rar.name, c.x + c.w / 2, c.y + 128, 13, isWorn ? '#e07a5f' : rar.color, 'center', 'normal');
  });
  // 쪽 넘기기
  for (const [a, dir, on] of [[CLOSET_LAYOUT.pagePrev, -1, game.closetPage > 0], [CLOSET_LAYOUT.pageNext, 1, game.closetPage < PAGES - 1]]) {
    ctx.globalAlpha = on ? 1 : 0.3;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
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
  text(ctx, `${game.closetPage + 1} / ${PAGES}`, W / 2, 820, 17, TEXT_SOFT);
  button(ctx, CLOSET_LAYOUT.back, '돌아가기', '#cbb3a8');

  if (game.toast) {
    ctx.fillStyle = 'rgba(107,79,69,0.92)';
    ctx.beginPath();
    ctx.roundRect(24, 273, W - 48, 42, 21); // 제목·버튼을 가리지 않게 보장 안내 글 위에
    ctx.fill();
    fitText(ctx, game.toast.text, W / 2, 295, 14, '#ffffff', W - 70, 'center');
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
      const n = u.item.rarity === 'legend' ? 26 : 14;
      for (let i = 0; i < n; i++) { // 사방으로 퍼지는 반짝이(전설은 더 많이)
        const a = (i * Math.PI * 2) / n + age;
        const rr = 60 + (age - 1.0) * 110 + (i % 3) * 14;
        ctx.globalAlpha = Math.max(0, 1 - (age - 1.0) / 1.4);
        ctx.fillStyle = i % 2 ? '#ffe08a' : rar.color;
        ctx.beginPath();
        ctx.arc(W / 2 + Math.cos(a) * rr, 420 + Math.sin(a) * rr * 0.8, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.18 * k;
      ctx.fillStyle = rar.color;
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
      text(ctx, `${rar.name}  ·  ${u.isNew ? '새로운 꾸미기!' : '이미 가지고 있어요'}`, W / 2, 636, 20, rar.color);
      if (u.item.stat) text(ctx, statText(u.item), W / 2, 674, 17, '#e07a5f');
      if (age > 1.5) text(ctx, '화면을 누르면 닫혀요', W / 2, 740, 15, TEXT_SOFT, 'center', 'normal');
    }
  }
}

// 환영 선물 화면(처음 접속할 때 한 번)
export function drawWelcome(ctx, game) {
  const age = game.time - game.welcomeT0;
  ctx.fillStyle = '#fff6ee';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 360);
  ctx.rotate(age * 0.2);
  for (let i = 0; i < 14; i++) { // 빛줄기
    ctx.globalAlpha = i % 2 ? 0.08 : 0.14;
    ctx.fillStyle = i % 2 ? '#ffe9b8' : '#ffd0e0';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 640, (i * Math.PI * 2) / 14, ((i + 0.55) * Math.PI * 2) / 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  const pop = Math.min(1, age * 2.5);
  text(ctx, '환영해요!', W / 2, 130, 52 * (0.7 + 0.3 * pop), '#e07a5f');
  text(ctx, '말랑마을에 오신 걸 환영해요. 선물이 도착했어요!', W / 2, 190, 17, TEXT_SOFT);
  // 선물 상자 3개가 통통 튀어요
  const G = CONFIG.gifts.welcome;
  const list = [...Array(G.normal).fill(false), ...Array(G.gold).fill(true)];
  list.forEach((gold, i) => {
    const x = W / 2 + (i - (list.length - 1) / 2) * 150;
    const bounce = Math.abs(Math.sin(age * 4 + i)) * 18;
    drawBox(ctx, x, 400 - bounce, 54, gold, Math.sin(age * 5 + i) * 0.06);
  });
  text(ctx, `떡 상자 ${G.normal}개 · 황금 상자 ${G.gold}개`, W / 2, 520, 26, TEXT);
  text(ctx, '꾸미기에서 열어 보세요. 입을 수 있는 귀여운 꾸미기가 나와요!', W / 2, 566, 15, TEXT_SOFT, 'center', 'normal');
  button(ctx, CLOSET_LAYOUT.welcomeGo, '열어 보러 가기', '#ffb4a2', 26);
  button(ctx, CLOSET_LAYOUT.welcomeLater, '나중에', '#cbb3a8', 20);
}
