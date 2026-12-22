// 영구 능력치 화면(떡 장비 강화)과 스테이지 클리어 화면 그리기.
// 버튼 자리(GEAR_LAYOUT, CLEAR_LAYOUT)는 main.js 에서 클릭 판정에 써요(화면 좌표 540×960).
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { drawGearWear } from './gearWear.js';
import {
  GEAR_ITEMS, gearLevel, gearText, gearValue, pointsLeft, totalStars,
} from './meta.js';
import { formatTime } from './level.js';
import {
  W, H, TEXT, TEXT_SOFT, text, button, veil, fitText, drawStars, drawStar,
} from './uiKit.js';

const M = CONFIG.meta;

const ROW_H = 58;
const ROW_STEP = 62;
const STAT_TOP = 190;
const GEAR_TOP = 536;

function rowY(index) {
  // 스탯 5개(0~4), 장비 5개(5~9)
  return index < 5 ? STAT_TOP + index * ROW_STEP : GEAR_TOP + (index - 5) * ROW_STEP;
}

export const GEAR_LAYOUT = {
  rows: GEAR_ITEMS.map((it, i) => ({
    id: it.id,
    y: rowY(i),
    sell: { x: 372, y: rowY(i) + 7, w: 62, h: 44 },
    buy: { x: 442, y: rowY(i) + 7, w: 62, h: 44 },
  })),
  reset: { x: 336, y: 78, w: 184, h: 44 },
  wear: { x: 120, y: 128, w: 300, h: 34 },
  back: { x: W / 2 - 150, y: 880, w: 300, h: 60 },
};

export const CLEAR_LAYOUT = {
  openBox: { x: W / 2 - 160, y: 546, w: 320, h: 50 },
  next: { x: W / 2 - 160, y: 606, w: 320, h: 66 },
  retry: { x: W / 2 - 160, y: 680, w: 320, h: 54 },
  gear: { x: W / 2 - 160, y: 742, w: 320, h: 54 },
  title: { x: W / 2 - 120, y: 804, w: 240, h: 50 },
};

// 장비 그림(모자·저고리·바지·꽃신·떡메): 둥근 도형만으로
export function drawGearIcon(ctx, id, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (id === 'hat') { // 고깔 모자
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, r * 0.45);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(r * 0.7, r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-r * 0.8, r * 0.3, r * 1.6, r * 0.28, r * 0.14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -r * 0.8, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'shirt') { // 저고리
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 0.55, r * 1.0, r * 1.15, r * 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-r * 0.95, -r * 0.5, r * 0.5, r * 0.32, r * 0.14);
    ctx.roundRect(r * 0.45, -r * 0.5, r * 0.5, r * 0.32, r * 0.14);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, -r * 0.5);
    ctx.lineTo(r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.3, -r * 0.5);
    ctx.stroke();
  } else if (id === 'pants') { // 바지
    ctx.beginPath();
    ctx.roundRect(-r * 0.6, -r * 0.7, r * 1.2, r * 0.4, r * 0.14);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-r * 0.6, -r * 0.4, r * 0.55, r * 1.1, r * 0.2);
    ctx.roundRect(r * 0.05, -r * 0.4, r * 0.55, r * 1.1, r * 0.2);
    ctx.fill();
  } else if (id === 'shoes') { // 꽃신
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, r * 0.5);
    ctx.lineTo(-r * 0.75, -r * 0.1);
    ctx.quadraticCurveTo(-r * 0.2, -r * 0.1, r * 0.15, r * 0.15);
    ctx.quadraticCurveTo(r * 0.5, r * 0.2, r * 0.85, -r * 0.35);
    ctx.quadraticCurveTo(r * 1.0, r * 0.6, r * 0.5, r * 0.62);
    ctx.lineTo(-r * 0.6, r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.2, r * 0.3, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else { // 떡메 방망이
    ctx.fillStyle = '#b08a64';
    ctx.beginPath();
    ctx.roundRect(-r * 0.09, -r * 0.1, r * 0.18, r * 0.95, r * 0.08);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.8, r * 1.24, r * 0.72, r * 0.2);
    ctx.fill();
  }
  ctx.restore();
}

// 한 칸의 아이콘 원(스탯은 글자, 장비는 그림)
function drawBadge(ctx, item, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = item.color;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (item.group === 'stat') text(ctx, item.glyph, x, y + 1, r * 1.05, item.color);
  else drawGearIcon(ctx, item.icon, x, y, r * 0.78, item.color);
}

// 작은 둥근 버튼(+ / −)
function roundBtn(ctx, b, label, enabled, color) {
  ctx.fillStyle = enabled ? color : '#e4d6cd';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 22);
  ctx.fill();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 28, '#ffffff');
}

// ---------------- 떡 장비 강화 화면 ----------------
export function drawGear(ctx, game) {
  const meta = game.meta;
  ctx.fillStyle = '#fbeee4';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '떡 장비 강화', W / 2, 40, 32);

  // 미리보기: 장비를 입은 떡
  const skin = SKINS[game.skinIndex];
  const sq = 1 - 0.04 * Math.sin(game.time * 3);
  skin.draw(ctx, 62, 100, 30, { squash: sq, lookX: 0, hurt: false, blink: false, walk: 0 });
  drawGearWear(ctx, 62, 100, 30, meta, { squash: sq }, game.showGear);

  // 포인트 알약 + 전체 초기화
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.roundRect(112, 78, 210, 44, 22);
  ctx.fill();
  text(ctx, `★ 포인트  ${pointsLeft(meta)}`, 217, 101, 22, '#d99a14');
  button(ctx, GEAR_LAYOUT.reset, game.resetArm > 0 ? '정말 초기화?' : '전체 초기화', game.resetArm > 0 ? '#e86a6a' : '#cbb3a8', 17);

  // 장비 보이기 켜기/끄기
  const w = GEAR_LAYOUT.wear;
  button(ctx, w, '', game.showGear ? '#8fd6bc' : '#cbb3a8');
  text(ctx, `장비 입히기   ${game.showGear ? '켜짐' : '꺼짐'}`, w.x + w.w / 2, w.y + w.h / 2 + 1, 16, '#ffffff');

  text(ctx, '몸 스탯  ·  떡의 기본 힘', 28, STAT_TOP - 20, 15, TEXT_SOFT, 'left');
  text(ctx, '떡 장비  ·  특별한 효과', 28, GEAR_TOP - 20, 15, TEXT_SOFT, 'left');
  const left = pointsLeft(meta);

  GEAR_ITEMS.forEach((item, i) => {
    const y = rowY(i);
    const lv = gearLevel(meta, item.id);
    const maxed = lv >= M.maxLevel;
    const flash = game.gearFlash && game.gearFlash.id === item.id ? Math.max(0, game.gearFlash.t) : 0;
    ctx.fillStyle = flash > 0 ? '#fff7d6' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(20, y, W - 40, ROW_H, 22);
    ctx.fill();
    drawBadge(ctx, item, 54, y + ROW_H / 2, 22);
    text(ctx, item.name, 90, y + 17, 18, TEXT, 'left');
    const nameW = ctx.measureText(item.name).width; // 방금 쓴 글자 폭(바로 옆에 레벨 표시)
    text(ctx, `Lv ${lv} / ${M.maxLevel}`, 90 + nameW + 10, y + 18, 13, item.color, 'left');
    // 효과: 다음 레벨에서 얻는 값(지금 값은 괄호로)
    const nextLine = maxed ? gearText(item, lv) : `▶ ${gearText(item, lv + 1)}`;
    const nowLine = lv > 0 && !maxed ? `  (지금 ${gearValue(item, lv)}${item.unit})` : '';
    fitText(ctx, `${nextLine}${nowLine}`, 90, y + 38, 13, TEXT, 270, 'left', 'normal');
    // 레벨 막대
    ctx.fillStyle = 'rgba(164,133,122,0.2)';
    ctx.beginPath();
    ctx.roundRect(90, y + 49, 270, 5, 2.5);
    ctx.fill();
    if (lv > 0) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(90, y + 49, Math.max(5, (270 * lv) / M.maxLevel), 5, 2.5);
      ctx.fill();
    }
    const row = GEAR_LAYOUT.rows[i];
    roundBtn(ctx, row.sell, '−', lv > 0, '#b9a79d');
    roundBtn(ctx, row.buy, '+', !maxed && left >= M.cost, '#ffb4a2');
  });

  button(ctx, GEAR_LAYOUT.back, game.gearFrom === 'clear' ? '돌아가기' : '타이틀로', '#cbb3a8');
}

// 작은 선물 상자 그림(클리어 화면용)
function drawBoxIcon(ctx, x, y, s, gold) {
  if (s <= 0.5) return;
  ctx.fillStyle = gold ? '#f6c85f' : '#ffb4a2';
  ctx.beginPath();
  ctx.roundRect(x - s, y - s * 0.5, s * 2, s * 1.4, s * 0.2);
  ctx.fill();
  ctx.fillStyle = gold ? '#e3a93a' : '#f59a86';
  ctx.beginPath();
  ctx.roundRect(x - s * 1.08, y - s * 0.85, s * 2.16, s * 0.45, s * 0.14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - s * 0.13, y - s * 0.85, s * 0.26, s * 1.75);
}

// ---------------- 스테이지 클리어 화면 ----------------
const CONFETTI = ['#ffb4a2', '#ffe08a', '#b5ead7', '#c3a6ec', '#a8dcf0', '#ffc4d6'];

// 떡 조각 꽃가루가 떨어져요(결정된 움직임이라 가벼워요)
function drawConfetti(ctx, t) {
  for (let i = 0; i < 34; i++) {
    const seed = i * 97.13;
    const x = (seed * 7.7) % W;
    const speed = 50 + (i % 5) * 18;
    const y = ((t * speed + seed * 3.1) % (H + 40)) - 20;
    ctx.save();
    ctx.translate(x + Math.sin(t * 1.5 + i) * 14, y);
    ctx.rotate(t * 2 + i);
    ctx.fillStyle = CONFETTI[i % CONFETTI.length];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    if (i % 3 === 0) ctx.arc(0, 0, 6, 0, Math.PI * 2);
    else ctx.roundRect(-6, -4, 12, 8, 4);
    ctx.fill();
    ctx.restore();
  }
}

export function drawClear(ctx, game) {
  const info = game.clearInfo;
  if (!info) return;
  const age = game.time - info.t0;
  veil(ctx, 0.84);
  drawConfetti(ctx, age);
  text(ctx, `스테이지 ${info.stage}`, W / 2, 100, 28, TEXT_SOFT);
  text(ctx, info.ending ? '모든 스테이지 클리어!' : '클리어!', W / 2, 160, 52, '#e0a020');
  if (info.ending) text(ctx, '말랑마을을 끝까지 지켜냈어요. 정말 대단해요!', W / 2, 212, 17, TEXT);

  // 별: 하나씩 톡톡 나타나요
  for (let i = 0; i < 3; i++) {
    const appear = Math.min(1, Math.max(0, (age - 0.3 - i * 0.35) * 5));
    const on = i < info.stars;
    const x = W / 2 + (i - 1) * 92;
    const y = 270 - (i === 1 ? 14 : 0);
    const pop = on ? 0.4 + 0.6 * appear + 0.15 * Math.sin(appear * Math.PI) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pop, pop);
    drawStar(ctx, 0, 0, 38, on ? '#f6b93b' : '#e2d6cf');
    ctx.restore();
  }
  text(ctx, `레벨 ${info.level}   ·   시간 ${formatTime(info.time)}   ·   처치 ${info.kills}`, W / 2, 336, 18);
  text(ctx, `★2  ${formatTime(info.parTime)} 안에 클리어 ${info.stars >= 2 ? '✓' : ''}`, W / 2, 368, 15, info.stars >= 2 ? '#d99a14' : TEXT_SOFT, 'center', 'normal');
  text(ctx, `★3  맞은 횟수 ${info.parHits}회 이하 (이번 ${info.hits}회) ${info.stars >= 3 ? '✓' : ''}`, W / 2, 394, 15, info.stars >= 3 ? '#d99a14' : TEXT_SOFT, 'center', 'normal');

  if (info.gained > 0) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 170, 418, 340, 52, 26);
    ctx.fill();
    text(ctx, `★ 포인트 +${info.gained}  (모두 ${pointsLeft(game.meta)})`, W / 2, 445, 22, '#d99a14');
  } else {
    text(ctx, info.oldStars >= 3 ? '이미 별 3개를 모았어요!' : `이전 기록(★${info.oldStars})보다 별이 늘면 포인트를 더 받아요`, W / 2, 444, 15, TEXT_SOFT, 'center', 'normal');
  }
  let ny = 490;
  const lines = [...info.unlocks, ...(info.gifts || [])].slice(0, 3); // 새로 열린 스킨·기념 선물 안내(최대 3줄)
  for (const line of lines) {
    fitText(ctx, line, W / 2, ny, 15, '#e07a5f', W - 50, 'center');
    ny += 23;
  }
  const hasBox = info.boxes && (info.boxes.normal || info.boxes.gold);
  if (hasBox) { // 상자 그림이 톡 나타나고 바로 열 수 있어요
    const pop = Math.min(1, Math.max(0, (age - 1.2) * 4));
    drawBoxIcon(ctx, W / 2 - 128, 571, 15 * pop, !!info.boxes.gold);
    button(ctx, CLEAR_LAYOUT.openBox, info.boxes.gold ? '황금 상자 바로 열기' : '떡 상자 바로 열기', info.boxes.gold ? '#f2b84b' : '#ffb4a2', 19);
  }

  if (!info.ending) button(ctx, CLEAR_LAYOUT.next, `다음 스테이지 ${info.stage + 1}`);
  if (info.stars < 3) button(ctx, CLEAR_LAYOUT.retry, `다시 도전 (별 모으기)`, '#8fd6bc', 20);
  button(ctx, CLEAR_LAYOUT.gear, `떡 장비 강화  (포인트 ${pointsLeft(game.meta)})`, '#c3a6ec', 19);
  button(ctx, CLEAR_LAYOUT.title, '타이틀로', '#cbb3a8', 19);
  text(ctx, `모은 별 ★ ${totalStars(game.meta)} / ${CONFIG.stage.count * 3}`, W / 2, 880, 14, TEXT_SOFT, 'center', 'normal');
}
