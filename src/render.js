// 화면 그리기: 배경, 떡, 곰팡이, 아이템, 효과, HUD, 각 화면(타이틀/일시정지/클리어/게임오버)
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { formatTime } from './level.js';
import { cardInfo, upgradeName } from './upgrades.js';
import { drawWeaponsUnder, drawWeaponsOver } from './weapons/index.js';
import { barrierMax, bodyScale } from './player.js';
import { drawSkillsOver, drawSkillIcon } from './skills/index.js';
import { drawGuide } from './guideUi.js';
import { audio } from './audio.js';
import { drawEnemy } from './enemyArt.js';
import { inView } from './camera.js';
import { stageMaxLevel } from './stage.js';
import { themeOf, themeIndex, buildTile } from './themes.js';
import { drawProps, drawAmbient, drawTitleScene } from './decor.js';
import { drawCardIcon, cardColor } from './icons.js';
import { classOfCard, CLASS_IDS } from './synergy.js';
import { totalGearLevels, skinOpen, starsOf, totalStars, pointsLeft, dailyReady } from './meta.js';
import { drawGearWear } from './gearWear.js';
import { drawStars, drawLock, button as uiButton } from './uiKit.js';
import { t as tr } from './i18n.js';

// W, H = 화면(세로 9:16) 크기. 버튼·HUD는 화면 좌표, 떡·곰팡이는 맵 좌표(카메라만큼 옮겨 그림)
const { width: W, height: H } = CONFIG.view;
const { width: MW, height: MH } = CONFIG.map;
const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

// ---------------- 버튼 위치(화면 좌표, main.js 에서 클릭 판정에 씀) ----------------
//  모바일 엄지로 누르기 편하게 버튼 높이는 64px 이상, 버튼 사이는 넉넉히 띄웠어요.
export const TITLE_LAYOUT = {
  preview: { x: W / 2, y: 350, r: 64 },
  prev: { x: W / 2 - 170, y: 350, r: 36 },
  next: { x: W / 2 + 170, y: 350, r: 36 },
  // 스테이지 고르기(◀ 숫자 ▶): 가운데를 누르면 스테이지 고르기 화면이 열려요
  stagePrev: { x: 104, y: 566, r: 30 },
  stageNext: { x: W - 104, y: 566, r: 30 },
  stageJump: { x: 150, y: 520, w: 240, h: 92 },
  start: { x: W / 2 - 150, y: 656, w: 300, h: 78 },
  gear: { x: W / 2 - 150, y: 752, w: 300, h: 62 },
  // 위쪽 줄: 꾸미기(왼쪽), 도움말·설정(오른쪽 동그라미)
  closet: { x: 28, y: 30, w: 132, h: 52 },
  help: { x: W - 102, y: 56, r: 26 },
  settings: { x: W - 44, y: 56, r: 26 },
};

// 플레이 중 일시정지 버튼(오른쪽 위)
export const HUD_LAYOUT = {
  pause: { x: W - 44, y: 46, r: 28 },
};

// 특수 스킬 버튼(화면 아래쪽 가로 한 줄, 엄지로 누르기 쉽게 지름 84px)
export const SKILL_LAYOUT = {
  slots: [0, 1, 2, 3].map((i) => ({ x: 132 + i * 92, y: H - 64, r: 42 })),
};

export const PAUSE_LAYOUT = {
  resume: { x: W / 2 - 150, y: 590, w: 300, h: 76 },
  title: { x: W / 2 - 130, y: 690, w: 260, h: 64 },
  settings: { x: W / 2 - 130, y: 790, w: 260, h: 60 },
};

// 레벨업 강화 카드 3장(세로로 쌓음). 한 장이 손가락으로 누르기 충분히 크게(460×150)
export const LEVELUP_LAYOUT = {
  cards: [0, 1, 2].map((i) => ({ x: 40, y: 270 + i * 176, w: 460, h: 156 })),
};

export const GAMEOVER_LAYOUT = {
  retry: { x: W / 2 - 150, y: 780, w: 300, h: 76 },
  title: { x: W / 2 - 130, y: 872, w: 260, h: 64 },
};

// ---------------- 배경: 점무늬 바닥(작은 타일을 반복해 채움) ----------------
//  넓은 맵 전체를 한 장으로 만들면 메모리를 많이 써서, 점 하나 크기의 타일을 패턴으로 반복해요.
const patternCache = new Map(); // 테마 + 화면 배율마다 만든 배경 패턴
function floorPattern(ctx, theme) {
  const scale = ctx.getTransform().a; // 지금 화면 배율(선명하게 그리려고)
  const key = `${theme.name}|${scale}`;
  let pat = patternCache.get(key);
  if (!pat) {
    if (patternCache.size > 12) patternCache.clear();
    const { canvas, gap } = buildTile(theme, scale);
    pat = ctx.createPattern(canvas, 'repeat');
    pat.setTransform(new DOMMatrix().scale(gap / canvas.width, (gap * 2) / canvas.height));
    patternCache.set(key, pat);
  }
  return pat;
}

// 맵 바닥 + 바깥 + 테두리(카메라만큼 옮겨진 상태에서 호출)
function drawFloor(ctx, cam, theme) {
  ctx.fillStyle = theme.outside;
  ctx.fillRect(cam.x, cam.y, W, H);
  ctx.fillStyle = floorPattern(ctx, theme);
  ctx.fillRect(0, 0, MW, MH);
  ctx.strokeStyle = theme.edge;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-4, -4, MW + 8, MH + 8, 24);
  ctx.stroke();
}

// 터치·클릭으로 정한 이동 목표 표시(작은 물결 + 점). 도착하면 사라져요.
function drawMoveTarget(ctx, game) {
  const input = game.input;
  const t = input?.mouseTarget;
  if (!t || input.mouseDown) return;
  const k = (game.time * 1.6) % 1;
  ctx.strokeStyle = '#e8a594';
  ctx.globalAlpha = 0.65 * (1 - k);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(t.x, t.y, 10 + k * 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#e8a594';
  ctx.beginPath();
  ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// 타이틀 등 카메라 없는 화면용 바닥
export function drawPlainFloor(ctx, theme) {
  ctx.fillStyle = floorPattern(ctx, theme);
  ctx.fillRect(0, 0, W, H);
}

function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold') {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(tr(str), x, y);
}

// 글자가 칸(maxW)보다 길면 글자 크기를 줄여서 맞춰 그려요
function fitText(ctx, str, x, y, size, color, maxW, align = 'left', weight = 'bold') {
  ctx.font = `${size}px ${FONT}`;
  const w = ctx.measureText(tr(str)).width;
  const fitted = w > maxW ? Math.max(11, Math.floor((size * maxW) / w)) : size;
  text(ctx, str, x, y, fitted, color, align, weight);
}

function roundBar(ctx, x, y, w, h, ratio, back, front) {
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
function eyeBlink(t) {
  return t % 3.4 < 0.13;
}

// ---------------- 떡(플레이어) ----------------
function drawPlayer(ctx, game) {
  const p = game.player;
  const skin = SKINS[game.skinIndex];
  const breathe = 1 - 0.03 * Math.sin(game.time * 3);
  const squash = p.moving ? 1 - 0.08 * Math.abs(Math.sin(p.walkPhase)) : breathe;

  // 속도 버프: 뒤에 잔상 줄
  if (p.speedTimer > 0 && p.moving) {
    ctx.strokeStyle = 'rgba(140, 210, 180, 0.7)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const dir = p.lookX >= 0 ? -1 : 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + dir * p.r * 1.3, p.y + i * 8);
      ctx.lineTo(p.x + dir * p.r * 2.1, p.y + i * 8);
      ctx.stroke();
    }
  }

  // 떡볶이 매운맛: 붉은 기운
  if (p.spicyTimer > 0) {
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(game.time * 14);
    ctx.fillStyle = '#ff6a4a';
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, p.r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 무적 시간에는 깜빡깜빡
  const flicker = p.invincibleTimer > 0 && Math.floor(p.invincibleTimer * 16) % 2 === 0;
  ctx.globalAlpha = flicker ? 0.45 : 1;
  const big = bodyScale(p);
  if (big > 1) { // 거대 떡: 금빛 기운
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = CONFIG.skills.giant.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * big * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = flicker ? 0.45 : 1;
  }
  skin.draw(ctx, p.x, p.y, p.r * big, {
    squash,
    lookX: p.lookX,
    hurt: p.hurtTimer > 0,
    happy: p.cheerTimer > 0, // 레벨업·보상 때 활짝 웃어요
    blink: eyeBlink(game.time),
    walk: p.moving ? p.walkPhase : 0,
  });
  drawGearWear(ctx, p.x, p.y, p.r * big, game.meta, { squash, lookX: p.lookX }, game.showGear);
  ctx.globalAlpha = 1;

  // 보호막: 몸을 감싼 연한 파란 막(체력이 가득할 때 회복해서 얻은 것)
  if (p.barrier > 0) {
    ctx.strokeStyle = 'rgba(127, 196, 240, 0.75)';
    ctx.fillStyle = 'rgba(168, 220, 240, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, p.r * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 방어막
  if (p.shieldTimer > 0) {
    const fading = p.shieldTimer < 1.5 && Math.floor(p.shieldTimer * 8) % 2 === 0;
    ctx.globalAlpha = fading ? 0.15 : 0.3;
    ctx.fillStyle = CONFIG.items.types.shield.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, p.r * 1.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// 왕곰팡이 돌진 경고: 가려는 길이 빨갛게 깜빡여요(맵 좌표로 그림)
function drawBossWarning(ctx, game) {
  const b = game.boss;
  if (b && b.alive && b.bossState === 'cast') { // 고유 기술 준비: 몸 주위에 링 + 기술 이름
    const f = 0.5 + 0.5 * Math.sin(game.time * 22);
    ctx.globalAlpha = 0.4 + 0.4 * f;
    ctx.strokeStyle = '#e0405a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * (1.15 + 0.3 * f), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const fac = CONFIG.world.factions.find((x) => x.boss === b.type || x.mini === b.type);
    text(ctx, `${CONFIG.boss.skills[fac.id].name}!`, b.x, b.y - b.r - 24, 24, '#e0405a');
    return;
  }
  if (!b || !b.alive || b.bossState !== 'telegraph') return;
  const len = 700;
  const w = b.r * 1.6;
  const pulse = 0.25 + 0.2 * Math.sin(game.time * 24);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.dirY, b.dirX));
  ctx.fillStyle = `rgba(230, 80, 110, ${pulse})`;
  ctx.fillRect(0, -w / 2, len, w);
  ctx.restore();
  text(ctx, '!', b.x, b.y - b.r - 24, 40, '#e0405a');
}

// ---------------- 곰팡이 ----------------
// 적이 쏜 것들: 도깨비불의 불꽃(보라), 곰팡이 왕의 포자(초록), 까치 대장의 깃털(검정)
function drawEnemyShots(ctx, game) {
  for (const sh of game.eshots) {
    if (!inView(game.cam, sh.x, sh.y, 30)) continue;
    const f = 0.85 + 0.15 * Math.sin(game.time * 20 + sh.x);
    if (sh.style === 'feather') {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.ang ?? Math.atan2(sh.vy, sh.vx));
      ctx.fillStyle = '#5a5268';
      ctx.beginPath();
      ctx.ellipse(0, 0, sh.r * 1.9, sh.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6f2fa';
      ctx.beginPath();
      ctx.ellipse(sh.r * 0.9, 0, sh.r * 0.7, sh.r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }
    const spore = sh.style === 'spore';
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = spore ? '#b7e3a0' : '#c9a0ff';
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, sh.r * 1.9 * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = spore ? '#7fc46a' : '#9d6bff';
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, sh.r * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spore ? '#e6f7d8' : '#f3e6ff';
    ctx.beginPath();
    ctx.arc(sh.x - sh.r * 0.2, sh.y - sh.r * 0.2, sh.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 보스의 위험 구역: 경고(점점 차오르는 표시) → 터지는 순간의 번쩍임
function drawHazards(ctx, game) {
  for (const h of game.hazards) {
    if (h.kind === 'circle') {
      if (!inView(game.cam, h.x, h.y, h.r + 20)) continue;
      if (!h.boom) {
        const k = Math.min(1, h.t / h.warn);
        const pulse = 0.5 + 0.5 * Math.sin(game.time * 18);
        ctx.globalAlpha = 0.1 + 0.16 * k;
        ctx.fillStyle = h.color;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.28 + 0.2 * k;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r * k, 0, Math.PI * 2); // 차오르는 안쪽 원: 가득 차면 터져요
        ctx.fill();
        ctx.globalAlpha = 0.55 + 0.3 * pulse;
        ctx.strokeStyle = h.fire ? '#e0502a' : '#a07a52';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else {
        const k = h.boomT / 0.35;
        ctx.globalAlpha = 0.5 * (1 - k);
        ctx.fillStyle = h.fire ? '#ffd9a0' : '#fff3d6';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r * (0.9 + 0.2 * k), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (h.kind === 'band' && !h.boom) {
      const k = Math.min(1, h.t / h.warn);
      const pulse = 0.5 + 0.5 * Math.sin(game.time * 16);
      ctx.globalAlpha = 0.12 + 0.12 * k + 0.08 * pulse;
      ctx.fillStyle = h.color;
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = h.color;
      const len = h.horizontal ? h.w : h.h; // 가는 쪽으로 흐르는 화살표
      for (let i = 0; i < 7; i++) {
        const t = ((game.time * 260 + i * (len / 7)) % len) * h.dir + (h.dir < 0 ? len : 0);
        const cx = h.horizontal ? h.x + t : h.x + h.w / 2;
        const cy = h.horizontal ? h.y + h.h / 2 : h.y + t;
        ctx.beginPath();
        if (h.horizontal) {
          ctx.moveTo(cx + h.dir * 16, cy);
          ctx.lineTo(cx - h.dir * 8, cy - 14);
          ctx.lineTo(cx - h.dir * 8, cy + 14);
        } else {
          ctx.moveTo(cx, cy + h.dir * 16);
          ctx.lineTo(cx - 14, cy - h.dir * 8);
          ctx.lineTo(cx + 14, cy - h.dir * 8);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

// 화면 밖에서 벌어지는 일 알림: 구슬을 훔쳐 달아나는 도둑 까치(노랑), 불꽃을 쏘려는 도깨비불(보라)을 화면 가장자리 화살표로
function drawEdgeAlerts(ctx, game) {
  const cam = game.cam;
  const list = game.enemies.active;
  let n = 0;
  for (let i = 0; i < list.length && n < 8; i++) {
    const e = list[i];
    if (!e.alive) continue;
    const thief = e.behavior === 'thief' && e.carry > 0;
    if (!thief && !e.warn) continue;
    if (inView(cam, e.x, e.y, 0)) continue;
    n++;
    const dx = e.x - cam.x - W / 2;
    const dy = e.y - cam.y - H / 2;
    const k = Math.min((W / 2 - 34) / Math.abs(dx || 1), (H / 2 - 130) / Math.abs(dy || 1));
    const ax = W / 2 + dx * k;
    const ay = H / 2 + dy * k;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(game.time * 12);
    ctx.fillStyle = thief ? '#f0b429' : '#a67fe0';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-5, -8);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function drawEnemies(ctx, game) {
  const frozen = game.freezeTimer > 0;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive || !inView(game.cam, e.x, e.y, e.r * 2)) continue; // 화면 밖은 안 그림
    const iced = frozen || e.frostT > 0;
    const variant = e.flash > 0 ? 'flash' : iced ? 'frozen' : 'normal';
    drawEnemy(ctx, e, variant, iced ? 0 : Math.sin(e.phase) * 0.06);
    if (e.burnT > 0) { // 불타는 중
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff8a5c';
      ctx.beginPath();
      ctx.arc(e.x, e.y - e.r * 0.2, e.r * 0.45 + Math.sin(game.time * 20 + e.x) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (e.armorT > 0) { // 돌 갑옷
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#8f836f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(143,131,111,0.28)';
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (e.vulnT > 0) { // 갑옷이 깨진 틈
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(game.time * 14);
      ctx.strokeStyle = '#f0b429';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (e.warn) { // 불꽃을 쏘기 직전
      const f = 0.5 + 0.5 * Math.sin(game.time * 26);
      ctx.globalAlpha = 0.45 + 0.4 * f;
      ctx.strokeStyle = '#a67fe0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * (1.35 + 0.25 * f), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      text(ctx, '!', e.x, e.y - e.r - 14, 22, '#8a50d0');
    }
    if (e.behavior === 'thief' && e.carry > 0) { // 훔친 구슬 보따리
      ctx.fillStyle = '#f0b429';
      ctx.beginPath();
      ctx.arc(e.x, e.y - e.r - 10, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '!', e.x, e.y - e.r - 10, 13, '#ffffff');
    }
  }
}

// ---------------- 경험치 구슬 ----------------
const GEM_TIERS = [
  [2, '#b5ead7', '#8fd6bc'], // 작은 것: 민트
  [6, '#a8c8f0', '#82aee0'], // 중간: 하늘
  [Infinity, '#ffc4d6', '#ff9fb5'], // 큰 것: 분홍
];
function drawGems(ctx, game) {
  const list = game.gems.active;
  const R = CONFIG.xp.gemRadius;
  for (let i = 0; i < list.length; i++) {
    const g = list[i];
    if (!g.alive || !inView(game.cam, g.x, g.y, 20)) continue;
    let tier = GEM_TIERS[0];
    for (let k = 0; k < GEM_TIERS.length; k++) {
      if (g.value < GEM_TIERS[k][0]) { tier = GEM_TIERS[k]; break; }
    }
    const pop = Math.min(1, g.age * 6);
    const bob = g.magnet ? 0 : Math.sin(g.age * 5 + g.x) * 1.5;
    const r = R * pop * (g.value >= 6 ? 1.35 : 1);
    ctx.fillStyle = tier[2];
    ctx.beginPath();
    ctx.roundRect(g.x - r, g.y - r + bob, r * 2, r * 2, r * 0.55);
    ctx.fill();
    ctx.fillStyle = tier[1];
    ctx.beginPath();
    ctx.roundRect(g.x - r * 0.8, g.y - r * 0.85 + bob, r * 1.6, r * 1.45, r * 0.45);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(g.x - r * 0.3, g.y - r * 0.35 + bob, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    if (g.value >= 3) { // 큰 구슬은 분홍 고명이 올라가요
      ctx.fillStyle = '#ff9fb5';
      ctx.beginPath();
      ctx.arc(g.x + r * 0.35, g.y + r * 0.05 + bob, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------------- 발사체 ----------------
function drawBullets(ctx, game) {
  const skin = SKINS[game.skinIndex];
  const list = game.bullets.active;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.alive) skin.drawBullet(ctx, b.x, b.y, b.r, b.angle);
  }
}

// ---------------- 아이템 ----------------
export function drawItemIcon(ctx, type, x, y, r) {
  const info = CONFIG.items.types[type];
  // 바깥 테두리(연하게) + 안쪽 원 + 위쪽 윤기
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = info.color;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.5, r * 0.32, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = r * 0.5;

  switch (type) {
    case 'bomb':
      ctx.fillStyle = '#7a6470';
      ctx.beginPath();
      ctx.arc(x, y + s * 0.2, s * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a6470';
      ctx.beginPath();
      ctx.moveTo(x + s * 0.4, y - s * 0.5);
      ctx.quadraticCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.0, y - s * 0.9);
      ctx.stroke();
      ctx.fillStyle = '#fff3a8';
      ctx.beginPath();
      ctx.arc(x + s * 1.0, y - s * 0.9, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ice':
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s);
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
        ctx.stroke();
      }
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.85, y - s * 0.6);
      ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.6, x, y + s);
      ctx.quadraticCurveTo(x - s * 0.8, y + s * 0.6, x - s * 0.85, y - s * 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'speed':
      for (const off of [-0.35, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(x + (off - 0.3) * s, y - s * 0.6);
        ctx.lineTo(x + (off + 0.3) * s, y);
        ctx.lineTo(x + (off - 0.3) * s, y + s * 0.6);
        ctx.stroke();
      }
      break;
    case 'heal':
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.8);
      ctx.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
      ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
      ctx.fill();
      break;
    case 'rapid':
      // 번개
      ctx.beginPath();
      ctx.moveTo(x + s * 0.25, y - s * 1.0);
      ctx.lineTo(x - s * 0.55, y + s * 0.1);
      ctx.lineTo(x - s * 0.02, y + s * 0.1);
      ctx.lineTo(x - s * 0.25, y + s * 1.0);
      ctx.lineTo(x + s * 0.55, y - s * 0.15);
      ctx.lineTo(x + s * 0.02, y - s * 0.15);
      ctx.closePath();
      ctx.fill();
      break;
    case 'multi':
      // 세 갈래로 퍼지는 알갱이
      for (const a of [-0.6, 0, 0.6]) {
        const ang = a - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x, y + s * 0.7);
        ctx.lineTo(x + Math.cos(ang) * s * 0.75, y + s * 0.7 + Math.sin(ang) * s * 1.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * s * 0.85, y + s * 0.7 + Math.sin(ang) * s * 1.45, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'slow':
      // 조청 방울
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.0);
      ctx.bezierCurveTo(x + s * 0.3, y - s * 0.4, x + s * 0.75, y + s * 0.05, x + s * 0.7, y + s * 0.4);
      ctx.arc(x, y + s * 0.4, s * 0.7, 0, Math.PI);
      ctx.bezierCurveTo(x - s * 0.75, y + s * 0.05, x - s * 0.3, y - s * 0.4, x, y - s * 1.0);
      ctx.fill();
      ctx.fillStyle = info.color;
      ctx.beginPath();
      ctx.arc(x - s * 0.25, y + s * 0.35, s * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'magnet': // 말굽 자석(끝이 하얀 U자)
      ctx.lineWidth = s * 0.6;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y - s * 0.05, s * 0.72, Math.PI, 0);
      ctx.lineTo(x + s * 0.72, y + s * 0.62);
      ctx.moveTo(x - s * 0.72, y - s * 0.05);
      ctx.lineTo(x - s * 0.72, y + s * 0.62);
      ctx.stroke();
      ctx.strokeStyle = '#7a6470';
      ctx.lineWidth = s * 0.62;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * s * 0.72, y + s * 0.3);
        ctx.lineTo(x + sx * s * 0.72, y + s * 0.62);
        ctx.stroke();
      }
      break;
    case 'tteokbokki': // 빨간 양념 위의 하얀 가래떡 토막들
      ctx.fillStyle = '#ffffff';
      for (const [ox, oy, rot] of [[-0.5, 0.05, -0.5], [0.2, -0.45, 0.35], [0.45, 0.35, -0.2]]) {
        ctx.save();
        ctx.translate(x + ox * s * 1.4, y + oy * s * 1.4);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.roundRect(-s * 0.62, -s * 0.28, s * 1.24, s * 0.56, s * 0.26);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#c93f2b';
      ctx.beginPath();
      ctx.arc(x - s * 0.1, y + s * 0.62, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      break;
  }
}

function drawItems(ctx, game) {
  const blinkBefore = CONFIG.items.blinkBefore;
  for (const it of game.items) {
    if (!inView(game.cam, it.x, it.y, it.r * 2)) continue;
    // 사라지기 직전 깜빡임
    if (it.life < blinkBefore && Math.floor(it.life * 8) % 2 === 0) continue;
    const bob = Math.sin(it.age * 4) * 3;
    const pop = Math.min(1, it.age * 5); // 나타날 때 뿅
    // 그림자
    ctx.fillStyle = 'rgba(170, 110, 90, 0.14)';
    ctx.beginPath();
    ctx.ellipse(it.x, it.y + it.r + 4, it.r * 0.8, it.r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    drawItemIcon(ctx, it.type, it.x, it.y + bob, it.r * pop);
  }
}

// ---------------- 효과 ----------------
function drawEffects(ctx, game) {
  for (const e of game.effects) {
    const k = e.t / e.dur;
    ctx.globalAlpha = 1 - k;
    if (e.kind === 'pop') {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * (1 + k * 0.9), 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'ring') {
      const ease = 1 - (1 - k) * (1 - k);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 14 * (1 - k) + 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.maxR * ease, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.kind === 'text') {
      text(ctx, e.text, e.x, e.y - k * 30, 16, e.color);
    } else if (e.kind === 'spark') {
      ctx.fillStyle = e.color;
      const sr = Math.max(0.5, e.size * (1 - k * 0.6));
      ctx.beginPath();
      if (e.star) { // 별 모양 반짝이
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5 + k * 2;
          const rr = i % 2 ? sr * 0.5 : sr * 1.5;
          if (i === 0) ctx.moveTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr);
          else ctx.lineTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr);
        }
        ctx.closePath();
      } else {
        ctx.arc(e.x, e.y, sr, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (e.kind === 'bolt') {
      const pts = e.pts;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) { // 바깥 빛 + 안쪽 흰 줄기
        ctx.strokeStyle = pass === 0 ? e.color : '#ffffff';
        ctx.lineWidth = pass === 0 ? 11 : 4;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- HUD(체력, 레벨, 시간, 버프) — 화면 좌표 ----------------
const BUFF_KEYS = [
  ['shield', (g) => g.player.shieldTimer],
  ['speed', (g) => g.player.speedTimer],
  ['rapid', (g) => g.player.rapidTimer],
  ['multi', (g) => g.player.multiTimer],
  ['ice', (g) => g.freezeTimer],
  ['slow', (g) => g.slowTimer],
  ['tteokbokki', (g) => g.player.spicyTimer],
];

let hudShade = null; // 위쪽 정보 띠 그라데이션(한 번 만들어 재사용)

function drawHud(ctx, game) {
  const p = game.player;

  // 위쪽 정보 띠(배경 위에서도 글자가 잘 보이게 살짝 깔아 줌)
  if (!hudShade) {
    hudShade = ctx.createLinearGradient(0, 0, 0, 190);
    hudShade.addColorStop(0, 'rgba(251, 238, 228, 0.92)');
    hudShade.addColorStop(1, 'rgba(251, 238, 228, 0)');
  }
  ctx.fillStyle = hudShade;
  ctx.fillRect(0, 0, W, 190);

  // 1줄: 체력(왼쪽) · 처치 수(가운데 오른쪽) · 일시정지(오른쪽)
  roundBar(ctx, 20, 30, 230, 24, p.hp / p.maxHp, 'rgba(255,255,255,0.8)', p.hp / p.maxHp > 0.3 ? '#ff9fb5' : '#ff7a8a');
  text(ctx, `${Math.ceil(p.hp)} / ${p.maxHp}`, 135, 42, 14, '#ffffff');
  // 보호막: 체력바 아래에 파란 바
  if (p.barrier > 0) {
    roundBar(ctx, 20, 58, 230, 9, p.barrier / barrierMax(p), 'rgba(255,255,255,0.55)', '#7fc4f0');
    text(ctx, `보호막 ${Math.ceil(p.barrier)}`, 258, 63, 12, '#5fa8e0', 'left');
  }
  text(ctx, `처치 ${game.kills}`, W - 88, 36, 18, TEXT, 'right');
  text(ctx, `스테이지 ${game.stage} · ${formatTime(game.runTime)}`, W - 88, 58, 14, TEXT_SOFT, 'right');

  const pb = HUD_LAYOUT.pause;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a594';
  ctx.beginPath();
  ctx.roundRect(pb.x - 8, pb.y - 9, 5, 18, 2.5);
  ctx.roundRect(pb.x + 3, pb.y - 9, 5, 18, 2.5);
  ctx.fill();

  // 2줄: 레벨 + 경험치 바
  text(ctx, `Lv ${game.level}`, 20, 90, 22, TEXT, 'left');
  text(ctx, `/ ${stageMaxLevel(game.stage)}`, 92, 92, 13, TEXT_SOFT, 'left');
  roundBar(ctx, 138, 84, W - 158, 12, game.level >= stageMaxLevel(game.stage) ? 1 : game.xp / game.xpNeed, 'rgba(255,255,255,0.8)', '#a8d8f0');

  // 계열 칩 3개: 근접 / 원거리 / 탱커(모은 개수와 열린 단계)
  const SY = CONFIG.synergy;
  CLASS_IDS.forEach((cls, i) => {
    const info = SY.classes[cls];
    const n = p.synCounts ? p.synCounts[cls] : 0;
    const lv = p.synLv ? p.synLv[cls] : 0;
    const next = SY.thresholds[Math.min(lv, SY.thresholds.length - 1)];
    const label = lv >= SY.thresholds.length ? `${info.name} ★★` : `${info.name}${lv ? ' ★' : ''} ${n}/${next}`;
    const x = 20 + i * 100;
    ctx.globalAlpha = lv > 0 ? 0.95 : 0.55;
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.roundRect(x, 105, 92, 22, 11);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, label, x + 46, 116, 13, '#ffffff');
  });

  // 3줄: 지속 중인 버프(아이콘 + 남은 초)
  let n = 0;
  for (let i = 0; i < BUFF_KEYS.length; i++) {
    const t = BUFF_KEYS[i][1](game);
    if (t <= 0) continue;
    const x = 36 + n * 74;
    drawItemIcon(ctx, BUFF_KEYS[i][0], x, 138, 15);
    text(ctx, t.toFixed(1), x + 21, 138, 13, TEXT, 'left');
    n++;
  }

  // 4줄: 가진 무기(색 알약 + 이름 + 레벨)
  let wx = 20;
  for (const w of p.weaponList) {
    const def = CONFIG.weapons[w.id];
    const label = `${def.short || def.name} ${w.level}`;
    ctx.font = `13px ${FONT}`;
    const pw = ctx.measureText(label).width + 22;
    ctx.fillStyle = def.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.roundRect(wx, 158, pw, 22, 11);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, label, wx + pw / 2, 169, 13, '#ffffff');
    wx += pw + 6;
  }

  // 보스 체력바(왕곰팡이가 있을 때)
  const boss = game.boss;
  if (boss && boss.alive) {
    const bn = boss.mini ? CONFIG.enemies[boss.type].name : `스테이지 보스 · ${CONFIG.enemies[boss.type].name}`;
    ctx.font = `15px ${FONT}`;
    const pw = ctx.measureText(bn).width + 46;
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; // 이름표
    ctx.beginPath();
    ctx.roundRect(18, 188, pw, 26, 13);
    ctx.fill();
    drawCrownIcon(ctx, 34, 202, 8);
    text(ctx, bn, 48, 202, 15, boss.mini ? '#3f9b8f' : '#8a4a9a', 'left');
    roundBar(ctx, 20, 222, W - 40, 14, boss.hp / boss.maxHp, 'rgba(255,255,255,0.8)', boss.mini ? '#6fc4b8' : '#b479d8');
  }

  if (CONFIG.debug.showFps) {
    text(ctx, `FPS ${Math.round(game.fps)} · 곰팡이 ${game.enemies.count}`, W - 12, H - 14, 11, TEXT_SOFT, 'right', 'normal');
  }
}

// ---------------- 덮개 화면들 ----------------
function veil(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(251, 238, 228, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function button(ctx, b, label, color = '#ffb4a2') {
  uiButton(ctx, b, label, color, 22);
}

function arrowButton(ctx, a, dir) {
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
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
}

// 봉인된 스킨은 흑백으로(canvas filter 를 못 쓰는 기기에서는 흐릿하게)
function drawSkinMaybeLocked(ctx, skin, x, y, r, st, locked) {
  if (!locked) {
    skin.draw(ctx, x, y, r, st);
    return;
  }
  ctx.save();
  if ('filter' in ctx) {
    ctx.filter = 'grayscale(1) brightness(1.06)';
  } else {
    ctx.globalAlpha = 0.4;
  }
  skin.draw(ctx, x, y, r, st);
  ctx.restore();
}

// 동그란 아이콘 버튼('gear' = 톱니바퀴, 그 밖에는 글자)
function roundIconButton(ctx, c, glyph, color) {
  ctx.fillStyle = 'rgba(170, 110, 90, 0.18)';
  ctx.beginPath();
  ctx.arc(c.x, c.y + 3, c.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - c.r * 0.5, c.r * 0.6, c.r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  if (glyph === 'gear') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const rr = i % 2 ? c.r * 0.42 : c.r * 0.6;
      const x = c.x + Math.cos(a) * rr;
      const y = c.y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    text(ctx, glyph, c.x, c.y + 1, c.r * 1.2, '#ffffff');
  }
}

export function drawTitle(ctx, game) {
  drawPlainFloor(ctx, themeOf(game.stage));
  const L = TITLE_LAYOUT;
  const meta = game.meta;

  drawTitleScene(ctx, game.time, L.preview.x, L.preview.y); // 시루 받침 + 김 + 반짝이

  // 제목 양옆에서 통통 뛰는 떡들(꾸밈)
  const open = SKINS.filter((sk) => skinOpen(meta, sk));
  for (const [i, sx] of [[0, 62], [open.length - 1, W - 62]]) {
    const hop = Math.abs(Math.sin(game.time * 3 + i)) * 10;
    open[Math.max(0, i)].draw(ctx, sx, 172 - hop, 24, { squash: 1, lookX: 0, hurt: false, blink: false, walk: 0 });
  }
  text(ctx, '찰떡방위대', W / 2, 168, 62);
  text(ctx, '곰팡이 군단으로부터 떡을 지켜라!', W / 2, 226, 19, TEXT_SOFT);
  roundIconButton(ctx, L.help, '?', '#8fd6bc'); // 도움말
  roundIconButton(ctx, L.settings, 'gear', '#7fb5e8'); // 설정
  uiButton(ctx, L.closet, '꾸미기', '#f29bb8', 20);
  if (dailyReady(meta) || meta.cos.boxes + meta.cos.gold > 0) { // 받을 것이 있으면 빨간 점
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(L.closet.x + L.closet.w - 6, L.closet.y + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    if (meta.cos.opened === 0) { // 아직 한 번도 상자를 안 열었다면 버튼이 콩콩 뛰며 눈길을 끌어요
      const k = (game.time * 1.4) % 1;
      ctx.globalAlpha = 0.6 * (1 - k);
      ctx.strokeStyle = '#ff7aa5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(L.closet.x - 6 - k * 10, L.closet.y - 6 - k * 10, L.closet.w + 12 + k * 20, L.closet.h + 12 + k * 20, 32);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // 스킨 고르기(열리지 않은 떡은 이름만 보이고 흑백)
  const skin = SKINS[game.skinIndex];
  const locked = !skinOpen(meta, skin);
  const squash = 1 - 0.05 * Math.sin(game.time * 3);
  drawSkinMaybeLocked(ctx, skin, L.preview.x, L.preview.y, L.preview.r, {
    squash, lookX: 0, hurt: false, blink: eyeBlink(game.time), walk: 0,
  }, locked);
  if (!locked) drawGearWear(ctx, L.preview.x, L.preview.y, L.preview.r, meta, { squash }, game.showGear);
  if (locked) drawLock(ctx, L.preview.x + 56, L.preview.y - 48, 15, '#a4857a');
  arrowButton(ctx, L.prev, -1);
  arrowButton(ctx, L.next, 1);
  text(ctx, skin.name, W / 2, 448, 24, locked ? '#a4857a' : TEXT);
  text(ctx, locked ? `스테이지 ${skin.unlock}을 클리어하면 열려요` : `${skin.description}  (${game.skinIndex + 1}/${SKINS.length})`, W / 2, 478, 14, locked ? '#d9785f' : TEXT_SOFT, 'center', 'normal');

  // 스테이지 고르기
  const maxStage = Math.min(CONFIG.stage.count, meta.cleared + 1);
  const stars = starsOf(meta, game.stage);
  text(ctx, `스테이지 ${game.stage}`, W / 2, 546, 36, '#e07a5f');
  drawStars(ctx, W / 2, 582, 9, stars);
  text(ctx, `레벨 ${stageMaxLevel(game.stage)}까지  ·  ${themeOf(game.stage).name}`, W / 2, 606, 14, TEXT_SOFT, 'center', 'normal');
  ctx.globalAlpha = game.stage > 1 ? 1 : 0.35;
  arrowButton(ctx, L.stagePrev, -1);
  ctx.globalAlpha = game.stage < maxStage ? 1 : 0.35;
  arrowButton(ctx, L.stageNext, 1);
  ctx.globalAlpha = 1;

  const touch = game.input?.usingTouch;
  uiButton(ctx, L.start, touch ? '시작하기' : 'Enter  시작', locked ? '#cbb3a8' : '#ffb4a2', 24);
  const pts = pointsLeft(meta);
  uiButton(ctx, L.gear, pts > 0 ? `떡 장비 강화  ★${pts}` : '떡 장비 강화', pts > 0 ? '#f2b84b' : '#d9a86c', 21);

  if (meta.cleared > 0) {
    text(ctx, `클리어한 스테이지 ${meta.cleared} / ${CONFIG.stage.count}  ·  모은 별 ★${totalStars(meta)}  ·  장비 ${totalGearLevels(meta)}레벨`, W / 2, 900, 14, '#e8a594');
  } else {
    text(ctx, '처음이라면 위쪽 ? 버튼을 눌러 보세요!', W / 2, 900, 15, TEXT_SOFT, 'center', 'normal');
  }
  if (game.toast) {
    ctx.fillStyle = 'rgba(107,79,69,0.92)';
    ctx.beginPath();
    ctx.roundRect(30, 262, W - 60, 44, 22);
    ctx.fill();
    text(ctx, game.toast.text, W / 2, 285, 14, '#ffffff');
  }

  if (game.guide) drawGuide(ctx, game);
}

export function drawGame(ctx, game) {
  // 1) 맵(카메라만큼 옮겨서 그림)
  const cam = game.cam;
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawFloor(ctx, cam, themeOf(game.stage));
  drawProps(ctx, cam, themeIndex(game.stage)); // 테마 소품(절구·팥 더미 …)
  drawMoveTarget(ctx, game);
  drawWeaponsUnder(ctx, game); // 식혜 웅덩이
  drawGems(ctx, game);
  drawItems(ctx, game);
  drawBossWarning(ctx, game);
  drawHazards(ctx, game);
  drawEnemies(ctx, game);
  drawEnemyShots(ctx, game);
  drawPlayer(ctx, game);
  drawBullets(ctx, game);
  drawWeaponsOver(ctx, game); // 경단, 송편 부메랑
  drawSkillsOver(ctx, game); // 꽃잎 회오리
  drawEffects(ctx, game);
  ctx.restore();

  drawAmbient(ctx, game.time, themeIndex(game.stage)); // 둥둥 떠다니는 가루
  drawEdgeAlerts(ctx, game); // 화면 밖 알림(도둑 까치·불꽃 도깨비불)

  // 2) 화면 전체 색 효과
  if (game.flash) {
    ctx.globalAlpha = game.flash.alpha * (1 - game.flash.t / game.flash.dur);
    ctx.fillStyle = game.flash.color;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (game.freezeTimer > 0) {
    ctx.fillStyle = 'rgba(168, 220, 240, 0.15)';
    ctx.fillRect(0, 0, W, H);
  }
  if (game.slowTimer > 0) {
    ctx.fillStyle = 'rgba(227, 183, 127, 0.12)';
    ctx.fillRect(0, 0, W, H);
  }

  // 3) UI(화면 좌표 그대로)
  drawHud(ctx, game);
  drawBanner(ctx, game);
  drawHint(ctx, game);
  drawSkillButtons(ctx, game);
  if (game.state === 'play') drawStick(ctx, game);

  const touch = game.input?.usingTouch;
  if (game.state === 'levelup') {
    drawLevelUp(ctx, game);
  } else if (game.state === 'paused') {
    veil(ctx);
    text(ctx, '일시정지', W / 2, 250, 46);
    drawUpgradeSummary(ctx, game);
    button(ctx, PAUSE_LAYOUT.resume, touch ? '계속하기' : 'P  계속하기');
    button(ctx, PAUSE_LAYOUT.title, touch ? '타이틀로' : 'Esc  타이틀로', '#cbb3a8');
    button(ctx, PAUSE_LAYOUT.settings, '설정', '#7fb5e8');
  } else if (game.state === 'gameover') {
    veil(ctx, 0.75);
    text(ctx, '말랑…', W / 2, 220, 40);
    text(ctx, '떡이 쓰러졌어요', W / 2, 270, 36);
    text(ctx, `스테이지 ${game.stage}   ·   생존 ${formatTime(game.runTime)}   ·   레벨 ${game.level} / ${stageMaxLevel(game.stage)}`, W / 2, 350, 20);
    text(ctx, `곰팡이 처치 ${game.kills}${game.bossKills > 0 ? `  ·  왕곰팡이 ${game.bossKills}` : ''}`, W / 2, 388, 19);
    text(ctx, '같은 스테이지를 처음부터 다시 도전해요 (장비는 그대로)', W / 2, 450, 15, TEXT_SOFT);
    drawUpgradeSummary(ctx, game, 235);
    button(ctx, GAMEOVER_LAYOUT.retry, touch ? '다시 시작' : 'Enter  다시 시작');
    button(ctx, GAMEOVER_LAYOUT.title, touch ? '타이틀로' : 'Esc  타이틀로', '#cbb3a8');
  }
}

// 이번 판에 고른 강화 목록(일시정지·게임오버 화면): 3칸으로 촘촘하게
function drawUpgradeSummary(ctx, game, offset = 0) {
  // 무기 레벨도 함께 보여줘요(시작 무기 떡꼬치 포함), 스킬은 '스킬' 표시
  const lv = { ...game.player.upgradeLevels };
  for (const w of game.player.weaponList) lv[`weapon:${w.id}`] = w.level;
  const rank = (id) => (id.startsWith('weapon:') ? 0 : id.startsWith('skill:') ? 1 : 2);
  const ids = Object.keys(lv).sort((a, b) => rank(a) - rank(b));
  if (ids.length === 0) return;
  const top = 290 + offset;
  text(ctx, '내 강화', W / 2, top, 16, TEXT_SOFT);
  const colW = 160;
  const x0 = W / 2 - colW;
  ids.forEach((id, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const label = id.startsWith('skill:') ? upgradeName(id) : `${upgradeName(id)} ${lv[id]}`;
    fitText(ctx, label, x0 + col * colW, top + 30 + row * 24, 15, TEXT, colW - 8, 'center');
  });
}

// 레벨업 화면: 강화 카드 3장
function drawLevelUp(ctx, game) {
  veil(ctx, 0.72);
  const bonus = game.cardMode === 'special';
  const skillTime = !bonus && game.choices[0]?.special;
  text(ctx, bonus ? '보스 보상!' : `레벨 ${game.resolvingLevel}!`, W / 2, 150, 52, bonus ? '#3f9b8f' : '#ff8fab');
  const head = bonus ? '★ 특수 강화 카드를 하나 골라 주세요 ★' : skillTime ? '★ 특수 스킬을 하나 골라 주세요 ★' : '강화 카드를 하나 골라 주세요';
  text(ctx, head, W / 2, 205, 18, bonus || skillTime ? '#e0a020' : TEXT_SOFT, 'center', bonus || skillTime ? 'bold' : 'normal');
  const more = bonus ? game.pendingSpecial - 1 : game.pendingLevelUps - 1;
  if (more > 0) {
    text(ctx, `이어서 ${bonus ? '보상' : '레벨업'} ${more}번 더!`, W / 2, 235, 14, '#e8a594');
  }
  const rarities = CONFIG.upgrades.rarities;
  const locked = game.levelupTimer > 0;
  const keys = !game.input?.usingTouch;
  game.choices.forEach((card, i) => {
    const b = LEVELUP_LAYOUT.cards[i];
    const info = cardInfo(card, game.player);
    const rar = card.special ? CONFIG.upgrades.special : rarities[card.rarity];
    ctx.globalAlpha = locked ? 0.6 : 1;
    // 카드 바탕 + 등급 색 테두리(영웅은 더 굵게)
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 26);
    ctx.fill();
    ctx.strokeStyle = rar.color;
    ctx.lineWidth = card.special ? 7 : 3 + card.rarity * 2;
    ctx.stroke();
    // 왼쪽 그림 칸(등급 색 링 + 카드 그림)
    const ix = b.x + 66;
    const iy = b.y + b.h / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(ix, iy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha *= 0.22;
    ctx.fillStyle = rar.color;
    ctx.beginPath();
    ctx.arc(ix, iy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = locked ? 0.6 : 1;
    drawCardIcon(ctx, card.id, ix, iy, 36, cardColor(card.id, rar.color));
    if (card.special || card.rarity === 2) { // 영웅·특수 카드는 반짝이가 맴돌아요
      for (let k = 0; k < 3; k++) {
        const a = game.time * 1.6 + (k * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath();
        ctx.arc(ix + Math.cos(a) * 52, iy + Math.sin(a) * 52, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 글자
    text(ctx, info.name, b.x + 128, b.y + 42, 28, TEXT, 'left');
    text(ctx, `${rar.name} · ${info.kind}`, b.x + b.w - 22, b.y + 36, 15, rar.color, 'right');
    fitText(ctx, info.text, b.x + 128, b.y + 90, 19, TEXT, b.w - 156);
    fitText(ctx, info.sub, b.x + 128, b.y + 126, 14, TEXT_SOFT, b.w - 156, 'left', 'normal');
    const cls = classOfCard(card.id); // 계열 칩(근접·원거리·탱커)
    if (cls) {
      const ci = CONFIG.synergy.classes[cls];
      ctx.fillStyle = ci.color;
      ctx.beginPath();
      ctx.roundRect(b.x + b.w - 176, b.y + 14, 58, 22, 11);
      ctx.fill();
      text(ctx, ci.name, b.x + b.w - 147, b.y + 25, 13, '#ffffff');
    }
    if (keys) text(ctx, `[${i + 1}]`, b.x + b.w - 24, b.y + b.h - 26, 18, TEXT_SOFT, 'right');
    ctx.globalAlpha = 1;
  });
}

// 작은 왕관 그림
function drawCrownIcon(ctx, x, y, s) {
  ctx.fillStyle = '#f0c24a';
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.6);
  ctx.lineTo(x - s * 1.05, y - s * 0.6);
  ctx.lineTo(x - s * 0.45, y - s * 0.1);
  ctx.lineTo(x, y - s * 0.9);
  ctx.lineTo(x + s * 0.45, y - s * 0.1);
  ctx.lineTo(x + s * 1.05, y - s * 0.6);
  ctx.lineTo(x + s, y + s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9fb5';
  for (const dx of [-0.6, 0, 0.6]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + s * 0.2, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 화면 가운데 큰 안내 글자(보스 등장·처치): 톡 튀어나왔다가 사라져요
function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b) return;
  const age = CONFIG.boss.bannerTime - b.t;
  const pop = Math.min(1, age * 6);
  const fade = Math.min(1, b.t / 0.6);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(W / 2, 380);
  ctx.scale(0.7 + 0.3 * pop + 0.04 * Math.sin(game.time * 12), 0.7 + 0.3 * pop);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.roundRect(-230, -44, 460, 88, 44);
  ctx.fill();
  if (b.icon === 'crown') { // 보스 이름표: 색 테두리 + 왕관
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 5;
    ctx.stroke();
    drawCrownIcon(ctx, -188, -2, 17);
    text(ctx, b.text, 16, 0, 32, b.color);
  } else {
    text(ctx, b.text, 0, 0, 34, b.color);
  }
  ctx.restore();
}

// 첫 플레이 안내 말풍선(화면 아래쪽, 조이스틱 위)
function drawHint(ctx, game) {
  const h = game.hint;
  if (!h || game.state !== 'play') return;
  const a = Math.min(1, h.t / 0.5);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.roundRect(30, 640, W - 60, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#ffb4a2';
  ctx.beginPath();
  ctx.arc(60, 669, 9, 0, Math.PI * 2);
  ctx.fill();
  fitText(ctx, h.text, 82, 669, 16, TEXT, W - 130, 'left');
  ctx.globalAlpha = 1;
}

// 특수 스킬 버튼: 준비되면 반짝, 쿨타임 중엔 어둡게 + 남은 초, 발동 중엔 링으로 남은 시간
function drawSkillButtons(ctx, game) {
  const list = game.player.skills;
  const keyHint = !game.input?.usingTouch;
  for (let i = 0; i < list.length; i++) {
    const sk = list[i];
    const b = SKILL_LAYOUT.slots[i];
    const C = CONFIG.skills[sk.id];
    const ready = sk.cd <= 0 && sk.active <= 0;
    // 바탕
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    // 아이콘
    ctx.globalAlpha = ready || sk.active > 0 ? 1 : 0.45;
    drawSkillIcon(ctx, sk.id, b.x, b.y - 2, b.r * 0.8);
    ctx.globalAlpha = 1;
    // 테두리: 준비되면 색 + 깜빡, 발동 중엔 남은 시간만큼 채움
    ctx.lineWidth = 6;
    if (sk.active > 0) {
      ctx.strokeStyle = C.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 3, -Math.PI / 2, -Math.PI / 2 + Math.min(1, sk.active / C.duration) * Math.PI * 2);
      ctx.stroke();
    } else if (ready) {
      ctx.strokeStyle = C.color;
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(game.time * 6);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      // 쿨타임: 어두운 부채꼴이 줄어듦 + 남은 초
      ctx.fillStyle = 'rgba(107, 79, 69, 0.38)';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + (sk.cd / C.cooldown) * Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      text(ctx, `${Math.ceil(sk.cd)}`, b.x, b.y, 26, '#ffffff');
    }
    if (keyHint) text(ctx, `[${i + 1}]`, b.x, b.y + b.r + 9, 12, TEXT_SOFT);
  }
}

// 터치 조이스틱(화면 좌표): 누른 자리에 받침, 손가락 쪽으로 손잡이.
// 손대기 전에는 왼쪽 아래 기본 자리에 흐릿하게 보여서 어디를 누르면 되는지 알려줘요.
function drawStick(ctx, game) {
  const input = game.input;
  const s = input?.stick;
  if (!s) return;
  const T = CONFIG.touch;
  const R = T.stickRadius;
  if (!s.active) {
    if (!input.usingTouch) return;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(T.homeX, T.homeY, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232,165,148,0.55)';
    ctx.beginPath();
    ctx.arc(T.homeX, T.homeY, R * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  const dx = s.x - s.ax;
  const dy = s.y - s.ay;
  const d = Math.hypot(dx, dy);
  const k = d > R ? R / d : 1;
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(s.ax, s.ay, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232,165,148,0.6)';
  ctx.beginPath();
  ctx.arc(s.ax + dx * k, s.ay + dy * k, R * 0.42, 0, Math.PI * 2);
  ctx.fill();
}
