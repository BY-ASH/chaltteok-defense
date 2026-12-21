// 영구 능력치 화면(떡 장비 강화)과 스테이지 클리어 화면 그리기.
// 버튼 자리(GEAR_LAYOUT, CLEAR_LAYOUT)는 main.js 에서 클릭 판정에 써요(화면 좌표 540×960).
import { CONFIG } from './config.js';
import { GEAR_ITEMS, gearLevel, gearText, gearValue, totalGearLevels } from './meta.js';
import { formatTime } from './level.js';

const { width: W, height: H } = CONFIG.view;
const M = CONFIG.meta;
const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

// ---------------- 버튼 위치 ----------------
const ROW_H = 58;
const ROW_STEP = 62;
const STAT_TOP = 188;
const GEAR_TOP = 534;

function rowY(index) {
  // 스탯 5개(0~4), 장비 5개(5~9)
  return index < 5 ? STAT_TOP + index * ROW_STEP : GEAR_TOP + (index - 5) * ROW_STEP;
}

export const GEAR_LAYOUT = {
  rows: GEAR_ITEMS.map((it, i) => ({
    id: it.id,
    y: rowY(i),
    buy: { x: 418, y: rowY(i) + 7, w: 86, h: 44 },
  })),
  back: { x: W / 2 - 150, y: 874, w: 300, h: 64 },
};

export const CLEAR_LAYOUT = {
  next: { x: W / 2 - 160, y: 540, w: 320, h: 76 },
  gear: { x: W / 2 - 160, y: 638, w: 320, h: 70 },
  title: { x: W / 2 - 130, y: 730, w: 260, h: 64 },
};

// ---------------- 그리기 도우미 ----------------
function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(251, 238, 228, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function button(ctx, b, label, color = '#ffb4a2', size = 22) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, size, '#ffffff');
}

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

// ---------------- 떡 장비 강화 화면 ----------------
export function drawGear(ctx, game) {
  const meta = game.meta;
  veil(ctx, 1);
  ctx.fillStyle = '#fbeee4';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '떡 장비 강화', W / 2, 52, 34);
  // 포인트 알약
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 110, 86, 220, 42, 21);
  ctx.fill();
  text(ctx, `★ 포인트  ${meta.points}`, W / 2, 108, 24, '#d99a14');
  text(ctx, `스테이지를 처음 클리어하면 포인트 ${CONFIG.stage.pointsPerClear}개 · 올릴 때마다 ${M.cost}포인트`, W / 2, 143, 13, TEXT_SOFT, 'center', 'normal');

  text(ctx, '몸 스탯  ·  떡의 기본 힘', 28, STAT_TOP - 20, 15, TEXT_SOFT, 'left');
  text(ctx, '떡 장비  ·  특별한 효과', 28, GEAR_TOP - 20, 15, TEXT_SOFT, 'left');

  GEAR_ITEMS.forEach((item, i) => {
    const y = rowY(i);
    const lv = gearLevel(meta, item.id);
    const maxed = lv >= M.maxLevel;
    const flash = game.gearFlash && game.gearFlash.id === item.id ? Math.max(0, game.gearFlash.t) : 0;
    // 바탕
    ctx.fillStyle = flash > 0 ? '#fff7d6' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(20, y, W - 40, ROW_H, 22);
    ctx.fill();
    drawBadge(ctx, item, 54, y + ROW_H / 2, 22);
    // 이름 + 레벨
    text(ctx, item.name, 90, y + 17, 18, TEXT, 'left');
    const nameW = ctx.measureText(item.name).width; // 방금 쓴 글자 폭(바로 옆에 레벨 표시)
    text(ctx, `Lv ${lv} / ${M.maxLevel}`, 90 + nameW + 10, y + 18, 13, item.color, 'left');
    // 효과: 다음 레벨에서 얻는 값(지금 값은 괄호로)
    const nextLine = maxed ? gearText(item, lv) : `▶ ${gearText(item, lv + 1)}`;
    const nowLine = lv > 0 && !maxed ? `  (지금 ${gearValue(item, lv)}${item.unit})` : '';
    text(ctx, `${nextLine}${nowLine}`, 90, y + 38, 13, TEXT, 'left', 'normal');
    // 레벨 막대
    ctx.fillStyle = 'rgba(164,133,122,0.2)';
    ctx.beginPath();
    ctx.roundRect(90, y + 49, 300, 5, 2.5);
    ctx.fill();
    if (lv > 0) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(90, y + 49, Math.max(5, (300 * lv) / M.maxLevel), 5, 2.5);
      ctx.fill();
    }
    // 올리기 버튼
    const b = GEAR_LAYOUT.rows[i].buy;
    const can = !maxed && meta.points >= M.cost;
    ctx.fillStyle = maxed ? '#d9c9bf' : can ? '#ffb4a2' : '#e4d6cd';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 22);
    ctx.fill();
    text(ctx, maxed ? 'MAX' : `+1`, b.x + b.w / 2, b.y + b.h / 2 - (maxed ? 0 : 6), maxed ? 16 : 20, '#ffffff');
    if (!maxed) text(ctx, `${M.cost}포인트`, b.x + b.w / 2, b.y + b.h / 2 + 12, 11, '#ffffff', 'center', 'normal');
  });

  button(ctx, GEAR_LAYOUT.back, game.gearFrom === 'clear' ? '돌아가기' : '타이틀로', '#cbb3a8');
}

// ---------------- 스테이지 클리어 화면 ----------------
export function drawClear(ctx, game) {
  const info = game.clearInfo;
  if (!info) return;
  veil(ctx, 0.82);
  text(ctx, `스테이지 ${info.stage}`, W / 2, 150, 30, TEXT_SOFT);
  text(ctx, info.ending ? '모든 스테이지 클리어!' : '클리어!', W / 2, 218, 54, '#e0a020');
  if (info.ending) text(ctx, '말랑마을을 끝까지 지켜냈어요. 정말 대단해요!', W / 2, 272, 18, TEXT);
  text(ctx, `레벨 ${info.level}   ·   시간 ${formatTime(info.time)}   ·   처치 ${info.kills}`, W / 2, 330, 19);
  if (info.first) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 170, 372, 340, 62, 31);
    ctx.fill();
    text(ctx, `★ 포인트 +${info.gained}  (모두 ${game.meta.points})`, W / 2, 403, 24, '#d99a14');
  } else {
    text(ctx, '이미 클리어한 스테이지라 포인트는 없어요', W / 2, 400, 16, TEXT_SOFT, 'center', 'normal');
  }
  text(ctx, `지금까지 장비·스탯 합계 ${totalGearLevels(game.meta)}레벨`, W / 2, 468, 15, TEXT_SOFT, 'center', 'normal');
  if (info.first && game.meta.points > 0) {
    text(ctx, '포인트로 떡을 더 강하게 만들어 보세요!', W / 2, 500, 16, '#e8a594');
  }
  if (!info.ending) button(ctx, CLEAR_LAYOUT.next, `다음 스테이지 ${info.stage + 1}`);
  button(ctx, CLEAR_LAYOUT.gear, `떡 장비 강화  (포인트 ${game.meta.points})`, '#c3a6ec', 20);
  button(ctx, CLEAR_LAYOUT.title, '타이틀로', '#cbb3a8');
}
