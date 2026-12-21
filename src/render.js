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
import { totalGearLevels } from './meta.js';

// W, H = 화면(세로 9:16) 크기. 버튼·HUD는 화면 좌표, 떡·곰팡이는 맵 좌표(카메라만큼 옮겨 그림)
const { width: W, height: H } = CONFIG.view;
const { width: MW, height: MH } = CONFIG.map;
const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

// ---------------- 버튼 위치(화면 좌표, main.js 에서 클릭 판정에 씀) ----------------
//  모바일 엄지로 누르기 편하게 버튼 높이는 64px 이상, 버튼 사이는 넉넉히 띄웠어요.
export const TITLE_LAYOUT = {
  preview: { x: W / 2, y: 350, r: 64 },
  prev: { x: W / 2 - 170, y: 350, r: 36 },
  next: { x: W / 2 + 170, y: 350, r: 36 },
  // 스테이지 고르기(◀ 숫자 ▶): 가운데를 누르면 도전할 수 있는 가장 높은 스테이지로
  stagePrev: { x: 120, y: 548, r: 32 },
  stageNext: { x: W - 120, y: 548, r: 32 },
  stageJump: { x: 170, y: 508, w: 200, h: 80 },
  start: { x: W / 2 - 150, y: 614, w: 300, h: 76 },
  gear: { x: W / 2 - 150, y: 708, w: 300, h: 64 },
  // 이야기 · 조작법 · 설명서 (시작 화면에서 열려요)
  story: { x: 28, y: 794, w: 148, h: 60 },
  quick: { x: 196, y: 794, w: 148, h: 60 },
  manual: { x: 364, y: 794, w: 148, h: 60 },
  // 소리 켜기/끄기(위쪽)
  music: { x: 28, y: 40, w: 236, h: 58 },
  sfx: { x: 276, y: 40, w: 236, h: 58 },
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
  music: { x: 28, y: 800, w: 236, h: 58 },
  sfx: { x: 276, y: 800, w: 236, h: 58 },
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
let bgPattern = null;
let bgPatternScale = 0;
function floorPattern(ctx) {
  const scale = ctx.getTransform().a; // 지금 화면 배율(선명하게 그리려고)
  if (bgPattern && bgPatternScale === scale) return bgPattern;
  const gap = CONFIG.map.dotGap;
  const c = document.createElement('canvas');
  c.width = Math.ceil(gap * scale);
  c.height = Math.ceil(gap * 2 * scale);
  const g = c.getContext('2d');
  g.scale(c.width / gap, c.height / (gap * 2));
  g.fillStyle = CONFIG.map.background;
  g.fillRect(0, 0, gap, gap * 2);
  g.fillStyle = CONFIG.map.dotColor;
  // 지그재그 점: 윗줄은 가운데, 아랫줄은 양 끝(이웃 타일과 이어져 한 점이 됨)
  for (const [x, y] of [[gap / 2, gap / 2], [0, gap * 1.5], [gap, gap * 1.5]]) {
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
  bgPattern = ctx.createPattern(c, 'repeat');
  bgPattern.setTransform(new DOMMatrix().scale(gap / c.width, (gap * 2) / c.height));
  bgPatternScale = scale;
  return bgPattern;
}

// 맵 바닥 + 바깥 + 테두리(카메라만큼 옮겨진 상태에서 호출)
function drawFloor(ctx, cam) {
  ctx.fillStyle = CONFIG.map.outside;
  ctx.fillRect(cam.x, cam.y, W, H);
  ctx.fillStyle = floorPattern(ctx);
  ctx.fillRect(0, 0, MW, MH);
  ctx.strokeStyle = CONFIG.map.edgeColor;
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
function drawPlainFloor(ctx) {
  ctx.fillStyle = floorPattern(ctx);
  ctx.fillRect(0, 0, W, H);
}

function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// 글자가 칸(maxW)보다 길면 글자 크기를 줄여서 맞춰 그려요
function fitText(ctx, str, x, y, size, color, maxW, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const w = ctx.measureText(str).width;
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
    blink: eyeBlink(game.time),
    walk: p.moving ? p.walkPhase : 0,
  });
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
function drawEnemies(ctx, game) {
  const frozen = game.freezeTimer > 0;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive || !inView(game.cam, e.x, e.y, e.r * 2)) continue; // 화면 밖은 안 그림
    const iced = frozen || e.frostT > 0;
    const variant = e.flash > 0 ? 'flash' : iced ? 'frozen' : 'normal';
    drawEnemy(ctx, e, variant, iced ? 0 : Math.sin(e.phase) * 0.06);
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
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(0.5, e.size * (1 - k * 0.6)), 0, Math.PI * 2);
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
    const label = `${def.name} ${w.level}`;
    ctx.font = `bold 13px ${FONT}`;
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
    text(ctx, boss.mini ? '작은 왕곰팡이' : '스테이지 보스 · 왕곰팡이', 20, 203, 15, boss.mini ? '#3f9b8f' : '#8a4a9a', 'left');
    roundBar(ctx, 20, 214, W - 40, 14, boss.hp / boss.maxHp, 'rgba(255,255,255,0.8)', boss.mini ? '#6fc4b8' : '#b479d8');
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
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 22, '#ffffff');
}

// 음악·효과음 켜기/끄기 버튼(켜짐 = 민트, 꺼짐 = 회색)
function audioButtons(ctx, L) {
  button(ctx, L.music, audio.musicOn ? '음악  켜짐' : '음악  꺼짐', audio.musicOn ? '#8fd6bc' : '#cbb3a8');
  button(ctx, L.sfx, audio.sfxOn ? '효과음  켜짐' : '효과음  꺼짐', audio.sfxOn ? '#8fd6bc' : '#cbb3a8');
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

export function drawTitle(ctx, game) {
  drawPlainFloor(ctx);
  const L = TITLE_LAYOUT;

  text(ctx, '찰떡방위대', W / 2, 168, 62);
  text(ctx, '곰팡이 군단으로부터 떡을 지켜라!', W / 2, 226, 19, TEXT_SOFT);

  // 스킨 고르기
  const skin = SKINS[game.skinIndex];
  const squash = 1 - 0.05 * Math.sin(game.time * 3);
  skin.draw(ctx, L.preview.x, L.preview.y, L.preview.r, {
    squash, lookX: 0, hurt: false, blink: eyeBlink(game.time), walk: 0,
  });
  arrowButton(ctx, L.prev, -1);
  arrowButton(ctx, L.next, 1);
  text(ctx, skin.name, W / 2, 448, 24);
  text(ctx, `${skin.description}  (${game.skinIndex + 1}/${SKINS.length})`, W / 2, 478, 14, TEXT_SOFT, 'center', 'normal');

  // 스테이지 고르기
  const maxStage = Math.min(CONFIG.stage.count, game.meta.cleared + 1);
  const done = game.stage <= game.meta.cleared;
  text(ctx, `스테이지 ${game.stage}`, W / 2, 536, 32, '#e07a5f');
  text(ctx, `${done ? '클리어함 ★' : '새 도전!'}  ·  레벨 ${stageMaxLevel(game.stage)}까지`, W / 2, 570, 14, TEXT_SOFT, 'center', 'normal');
  ctx.globalAlpha = game.stage > 1 ? 1 : 0.35;
  arrowButton(ctx, L.stagePrev, -1);
  ctx.globalAlpha = game.stage < maxStage ? 1 : 0.35;
  arrowButton(ctx, L.stageNext, 1);
  ctx.globalAlpha = 1;

  const touch = game.input?.usingTouch;
  button(ctx, L.start, touch ? '시작하기' : 'Enter  시작');
  const pts = game.meta.points;
  button(ctx, L.gear, pts > 0 ? `떡 장비 강화  ★${pts}` : '떡 장비 강화', pts > 0 ? '#f2b84b' : '#d9a86c', 21);
  audioButtons(ctx, L);

  // 이야기·설명서 버튼
  button(ctx, L.story, '이야기', '#c3a6ec');
  button(ctx, L.quick, '조작법', '#8fd6bc');
  button(ctx, L.manual, '설명서', '#7fb5e8');
  text(ctx, '처음이라면 "조작법"을 먼저 눌러 보세요!', W / 2, 880, 15, TEXT_SOFT, 'center', 'normal');
  if (game.meta.cleared > 0) {
    text(ctx, `클리어한 스테이지 ${game.meta.cleared} / ${CONFIG.stage.count}  ·  장비 합계 ${totalGearLevels(game.meta)}레벨`, W / 2, 918, 16, '#e8a594');
  }

  if (game.guide) drawGuide(ctx, game);
}

export function drawGame(ctx, game) {
  // 1) 맵(카메라만큼 옮겨서 그림)
  const cam = game.cam;
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawFloor(ctx, cam);
  drawMoveTarget(ctx, game);
  drawWeaponsUnder(ctx, game); // 식혜 웅덩이
  drawGems(ctx, game);
  drawItems(ctx, game);
  drawBossWarning(ctx, game);
  drawEnemies(ctx, game);
  drawPlayer(ctx, game);
  drawBullets(ctx, game);
  drawWeaponsOver(ctx, game); // 경단, 송편 부메랑
  drawSkillsOver(ctx, game); // 꽃잎 회오리
  drawEffects(ctx, game);
  ctx.restore();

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
    audioButtons(ctx, PAUSE_LAYOUT);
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
    // 왼쪽 등급 색 띠
    ctx.fillStyle = rar.color;
    ctx.beginPath();
    ctx.roundRect(b.x + 14, b.y + 18, 8, b.h - 36, 4);
    ctx.fill();
    // 글자
    text(ctx, info.name, b.x + 44, b.y + 44, 30, TEXT, 'left');
    text(ctx, `${rar.name} · ${info.kind}`, b.x + b.w - 24, b.y + 38, 16, rar.color, 'right');
    fitText(ctx, info.text, b.x + 44, b.y + 92, 20, TEXT, b.w - 70);
    fitText(ctx, info.sub, b.x + 44, b.y + 128, 15, TEXT_SOFT, b.w - 70, 'left', 'normal');
    if (keys) text(ctx, `[${i + 1}]`, b.x + b.w - 24, b.y + b.h - 26, 18, TEXT_SOFT, 'right');
    ctx.globalAlpha = 1;
  });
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
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.beginPath();
  ctx.roundRect(-230, -44, 460, 88, 44);
  ctx.fill();
  text(ctx, b.text, 0, 0, 34, b.color);
  ctx.restore();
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
