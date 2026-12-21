// 화면 그리기: 배경, 떡, 곰팡이, 아이템, 효과, HUD, 각 화면(타이틀/일시정지/클리어/게임오버)
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { levelDuration, levelTimeLeft } from './level.js';
import { drawEnemy } from './enemyArt.js';

const { width: W, height: H } = CONFIG.map;
const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

// 타이틀 화면 버튼 위치(main.js 에서 클릭 판정에 씀)
export const TITLE_LAYOUT = {
  preview: { x: W / 2, y: 300, r: 52 },
  prev: { x: W / 2 - 150, y: 300, r: 30 },
  next: { x: W / 2 + 150, y: 300, r: 30 },
  start: { x: W / 2 - 110, y: 420, w: 220, h: 56 },
};

// 플레이 중 일시정지 버튼(모바일용, PC에서도 클릭 가능)
export const HUD_LAYOUT = {
  pause: { x: 252, y: 27, r: 18 },
};

export const PAUSE_LAYOUT = {
  resume: { x: W / 2 - 110, y: H / 2 + 10, w: 220, h: 54 },
  title: { x: W / 2 - 90, y: H / 2 + 80, w: 180, h: 44 },
};

export const GAMEOVER_LAYOUT = {
  retry: { x: W / 2 - 230, y: H / 2 + 50, w: 220, h: 54 },
  title: { x: W / 2 + 10, y: H / 2 + 50, w: 220, h: 54 },
};

// ---------------- 배경(한 번만 그려서 재사용) ----------------
let bgCache = null;
function background() {
  if (bgCache) return bgCache;
  const dpr = window.devicePixelRatio || 1;
  const c = document.createElement('canvas');
  c.width = W * dpr;
  c.height = H * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = CONFIG.map.background;
  g.fillRect(0, 0, W, H);
  g.fillStyle = CONFIG.map.dotColor;
  const gap = CONFIG.map.dotGap;
  for (let y = gap / 2, row = 0; y < H; y += gap, row++) {
    for (let x = (row % 2 ? gap : gap / 2); x < W; x += gap) {
      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  bgCache = c;
  return c;
}

function text(ctx, str, x, y, size, color = TEXT, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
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
  skin.draw(ctx, p.x, p.y, p.r, {
    squash,
    lookX: p.lookX,
    hurt: p.hurtTimer > 0,
    blink: eyeBlink(game.time),
    walk: p.moving ? p.walkPhase : 0,
  });
  ctx.globalAlpha = 1;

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

// ---------------- 곰팡이 ----------------
function drawEnemies(ctx, game) {
  const frozen = game.freezeTimer > 0;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    const variant = e.flash > 0 ? 'flash' : frozen ? 'frozen' : 'normal';
    drawEnemy(ctx, e, variant, frozen ? 0 : Math.sin(e.phase) * 0.06);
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
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- HUD(체력, 레벨, 시간, 버프) ----------------
function drawHud(ctx, game) {
  const p = game.player;

  // 체력
  roundBar(ctx, 20, 18, 200, 18, p.hp / p.maxHp, 'rgba(255,255,255,0.7)', p.hp / p.maxHp > 0.3 ? '#ff9fb5' : '#ff7a8a');
  text(ctx, `${Math.ceil(p.hp)} / ${p.maxHp}`, 120, 27, 12, '#ffffff');

  // 레벨 + 남은 시간
  const dur = levelDuration(game.level);
  const left = levelTimeLeft(game);
  text(ctx, `레벨 ${game.level}`, W / 2, 20, 20);
  roundBar(ctx, W / 2 - 150, 36, 300, 10, game.levelTime / dur, 'rgba(255,255,255,0.7)', '#ffcf8a');
  text(ctx, `${Math.ceil(left)}초 버티기`, W / 2, 58, 12, TEXT_SOFT);

  // 일시정지 버튼
  const pb = HUD_LAYOUT.pause;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a594';
  ctx.beginPath();
  ctx.roundRect(pb.x - 6, pb.y - 7, 4, 14, 2);
  ctx.roundRect(pb.x + 2, pb.y - 7, 4, 14, 2);
  ctx.fill();

  // 처치 수 · 최고 기록
  text(ctx, `처치 ${game.kills}`, W - 20, 22, 16, TEXT, 'right');
  text(ctx, `최고 레벨 ${game.best}`, W - 20, 44, 12, TEXT_SOFT, 'right');

  // 지속 중인 버프
  const buffs = [];
  if (p.shieldTimer > 0) buffs.push(['shield', p.shieldTimer]);
  if (p.speedTimer > 0) buffs.push(['speed', p.speedTimer]);
  if (p.rapidTimer > 0) buffs.push(['rapid', p.rapidTimer]);
  if (p.multiTimer > 0) buffs.push(['multi', p.multiTimer]);
  if (game.freezeTimer > 0) buffs.push(['ice', game.freezeTimer]);
  if (game.slowTimer > 0) buffs.push(['slow', game.slowTimer]);
  buffs.forEach(([type, t], i) => {
    const x = 36 + i * 64;
    drawItemIcon(ctx, type, x, H - 34, 16);
    text(ctx, `${t.toFixed(1)}`, x + 22, H - 34, 13, TEXT, 'left');
  });

  if (CONFIG.debug.showFps) {
    text(ctx, `FPS ${Math.round(game.fps)} · 곰팡이 ${game.enemies.count}`, W - 14, H - 16, 11, TEXT_SOFT, 'right', 'normal');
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
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff');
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
  ctx.drawImage(background(), 0, 0, W, H);
  const L = TITLE_LAYOUT;

  text(ctx, '찰떡방위대', W / 2, 120, 64);
  text(ctx, '곰팡이 군단으로부터 떡을 지켜라!', W / 2, 178, 18, TEXT_SOFT);

  // 스킨 고르기
  const skin = SKINS[game.skinIndex];
  const squash = 1 - 0.05 * Math.sin(game.time * 3);
  skin.draw(ctx, L.preview.x, L.preview.y, L.preview.r, {
    squash, lookX: 0, hurt: false, blink: eyeBlink(game.time), walk: 0,
  });
  arrowButton(ctx, L.prev, -1);
  arrowButton(ctx, L.next, 1);
  text(ctx, skin.name, W / 2, 378, 22);
  text(ctx, `${skin.description}  (${game.skinIndex + 1}/${SKINS.length})`, W / 2, 400, 13, TEXT_SOFT, 'center', 'normal');

  const touch = game.input?.usingTouch;
  button(ctx, L.start, touch ? '시작하기' : 'Enter  시작');

  if (touch) {
    text(ctx, '이동: 화면을 누른 채 끌기(조이스틱)     공격: 자동', W / 2, 520, 14, TEXT_SOFT, 'center', 'normal');
    text(ctx, '떡 고르기: ◀ ▶ 터치     일시정지: 위쪽 Ⅱ 버튼', W / 2, 544, 14, TEXT_SOFT, 'center', 'normal');
  } else {
    text(ctx, '이동: 방향키 / WASD / 마우스 클릭·드래그     공격: 자동', W / 2, 520, 14, TEXT_SOFT, 'center', 'normal');
    text(ctx, '떡 고르기: ← →     일시정지: P', W / 2, 544, 14, TEXT_SOFT, 'center', 'normal');
  }
  if (game.best > 0) text(ctx, `최고 기록: 레벨 ${game.best}`, W / 2, 590, 16, '#e8a594');
}

export function drawGame(ctx, game) {
  ctx.drawImage(background(), 0, 0, W, H);
  drawItems(ctx, game);
  drawEnemies(ctx, game);
  drawPlayer(ctx, game);
  drawBullets(ctx, game);
  drawEffects(ctx, game);

  // 얼음: 화면 전체에 차가운 빛
  if (game.freezeTimer > 0) {
    ctx.fillStyle = 'rgba(168, 220, 240, 0.15)';
    ctx.fillRect(0, 0, W, H);
  }
  // 조청: 화면 전체에 달콤한 호박색 빛
  if (game.slowTimer > 0) {
    ctx.fillStyle = 'rgba(227, 183, 127, 0.12)';
    ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, game);
  if (game.state === 'play' || game.state === 'clear') drawStick(ctx, game);

  const touch = game.input?.usingTouch;
  if (game.state === 'paused') {
    veil(ctx);
    text(ctx, '일시정지', W / 2, H / 2 - 50, 44);
    button(ctx, PAUSE_LAYOUT.resume, touch ? '계속하기' : 'P  계속하기');
    button(ctx, PAUSE_LAYOUT.title, touch ? '타이틀로' : 'Esc  타이틀로', '#cbb3a8');
  } else if (game.state === 'clear') {
    const k = Math.min(1, (CONFIG.level.clearDelay - game.clearTimer) * 4);
    ctx.globalAlpha = k;
    veil(ctx, 0.35);
    text(ctx, `레벨 ${game.level} 클리어!`, W / 2, H / 2 - 16, 48);
    text(ctx, `체력 +${CONFIG.level.clearHeal}   ·   다음 레벨 준비 중…`, W / 2, H / 2 + 34, 16, TEXT_SOFT, 'center', 'normal');
    ctx.globalAlpha = 1;
  } else if (game.state === 'gameover') {
    veil(ctx, 0.7);
    text(ctx, '말랑… 떡이 쓰러졌어요', W / 2, H / 2 - 90, 40);
    text(ctx, `도달 레벨 ${game.level}   ·   곰팡이 처치 ${game.kills}`, W / 2, H / 2 - 30, 20);
    if (game.newRecord) {
      text(ctx, '★ 새 최고 기록! ★', W / 2, H / 2 + 10, 20, '#ff8fab');
    } else {
      text(ctx, `최고 기록: 레벨 ${game.best}`, W / 2, H / 2 + 10, 16, TEXT_SOFT);
    }
    button(ctx, GAMEOVER_LAYOUT.retry, touch ? '다시 시작' : 'Enter  다시 시작');
    button(ctx, GAMEOVER_LAYOUT.title, touch ? '떡 바꾸기' : 'Esc  떡 바꾸기', '#cbb3a8');
  }
}

// 터치 조이스틱: 누른 자리에 받침, 손가락 쪽으로 손잡이
function drawStick(ctx, game) {
  const s = game.input?.stick;
  if (!s || !s.active) return;
  const R = CONFIG.touch.stickRadius;
  const dx = s.x - s.ax;
  const dy = s.y - s.ay;
  const d = Math.hypot(dx, dy);
  const k = d > R ? R / d : 1;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(s.ax, s.ay, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232,165,148,0.55)';
  ctx.beginPath();
  ctx.arc(s.ax + dx * k, s.ay + dy * k, R * 0.42, 0, Math.PI * 2);
  ctx.fill();
}
