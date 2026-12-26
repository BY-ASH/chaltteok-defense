// 맵 위에 그리는 것들: 바닥, 떡, 곰팡이, 구슬, 아이템, 효과, 보스 경고·위험 구역
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { bodyScale } from './player.js';
import { drawEnemy } from './enemyArt.js';
import { inView } from './camera.js';
import { buildTile } from './themes.js';
import { drawGearWear } from './gearWear.js';
import { patternCache } from './layouts.js';
import { eyeBlink, worldText as text } from './drawUtil.js';

const { width: W, height: H } = CONFIG.view;
const { width: MW, height: MH } = CONFIG.map;

export function floorPattern(ctx, theme) {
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
export function drawFloor(ctx, cam, theme) {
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
export function drawMoveTarget(ctx, game) {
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

// ---------------- 떡(플레이어) ----------------
export function drawPlayer(ctx, game) {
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
export function drawBossWarning(ctx, game) {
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
export function drawEnemyShots(ctx, game) {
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
export function drawHazards(ctx, game) {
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
export function drawEdgeAlerts(ctx, game) {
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

export function drawEnemies(ctx, game) {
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
export const GEM_TIERS = [
  [2, '#b5ead7', '#8fd6bc'], // 작은 것: 민트
  [6, '#a8c8f0', '#82aee0'], // 중간: 하늘
  [Infinity, '#ffc4d6', '#ff9fb5'], // 큰 것: 분홍
];
export function drawGems(ctx, game) {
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
export function drawBullets(ctx, game) {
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

export function drawItems(ctx, game) {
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
export function drawEffects(ctx, game) {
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
