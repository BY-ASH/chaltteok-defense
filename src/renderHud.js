// 게임 중 화면 위에 얹는 것들: HUD, 레벨업 카드, 안내 글자, 스킬 버튼, 조이스틱
import { CONFIG } from './config.js';
import { formatTime } from './level.js';
import { cardInfo, upgradeName } from './upgrades.js';
import { barrierMax } from './player.js';
import { drawSkillIcon } from './skills/index.js';
import { stageMaxLevel } from './stage.js';
import { drawCardIcon, cardColor } from './icons.js';
import { classOfCard, CLASS_IDS } from './synergy.js';
import { HUD_LAYOUT, LEVELUP_LAYOUT, SKILL_LAYOUT } from './layouts.js';
import { drawItemIcon } from './renderWorld.js';
import { fitText, roundBar, text, veil } from './drawUtil.js';
import { scaled } from './uiKit.js';

const { width: W, height: H } = CONFIG.view;
const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

// ---------------- HUD(체력, 레벨, 시간, 버프) — 화면 좌표 ----------------
export const BUFF_KEYS = [
  ['shield', (g) => g.player.shieldTimer],
  ['speed', (g) => g.player.speedTimer],
  ['rapid', (g) => g.player.rapidTimer],
  ['multi', (g) => g.player.multiTimer],
  ['ice', (g) => g.freezeTimer],
  ['slow', (g) => g.slowTimer],
  ['tteokbokki', (g) => g.player.spicyTimer],
];

export let hudShade = null; // 위쪽 정보 띠 그라데이션(한 번 만들어 재사용)

export function drawHud(ctx, game) {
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
    ctx.font = `${scaled(13)}px ${FONT}`;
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
    ctx.font = `${scaled(15)}px ${FONT}`;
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

// 이번 판에 고른 강화 목록(일시정지·게임오버 화면): 3칸으로 촘촘하게
export function drawUpgradeSummary(ctx, game, offset = 0) {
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
export function drawLevelUp(ctx, game) {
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
export function drawCrownIcon(ctx, x, y, s) {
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
export function drawBanner(ctx, game) {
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
export function drawHint(ctx, game) {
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
export function drawSkillButtons(ctx, game) {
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
export function drawStick(ctx, game) {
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
