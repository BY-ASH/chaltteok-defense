// 화면 그리기의 중심: 타이틀 화면과 게임 한 프레임(맵 → UI 순서). 세부는 renderWorld / renderHud / drawUtil / layouts 로 나눠 두었어요
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { formatTime } from './level.js';
import { drawWeaponsUnder, drawWeaponsOver } from './weapons/index.js';
import { drawSkillsOver } from './skills/index.js';
import { drawGuide } from './guideUi.js';
import { stageMaxLevel } from './stage.js';
import { themeOf, themeIndex } from './themes.js';
import { drawProps, drawAmbient, drawTitleScene } from './decor.js';
import { totalGearLevels, skinOpen, starsOf, totalStars, pointsLeft, dailyReady } from './meta.js';
import { drawGearWear } from './gearWear.js';
import { drawStars, drawLock, button as uiButton } from './uiKit.js';
import { GAMEOVER_LAYOUT, PAUSE_LAYOUT, TITLE_LAYOUT } from './layouts.js';
import { drawBossWarning, drawBullets, drawEdgeAlerts, drawEffects, drawEnemies, drawEnemyShots, drawFloor, drawGems, drawHazards, drawItems, drawMoveTarget, drawPlainFloor, drawPlayer } from './renderWorld.js';
import { button, eyeBlink, text, veil } from './drawUtil.js';
import { drawBanner, drawHint, drawHud, drawLevelUp, drawSkillButtons, drawStick, drawUpgradeSummary } from './renderHud.js';
export * from './layouts.js';
export { drawItemIcon, drawPlainFloor } from './renderWorld.js';

const { width: W, height: H } = CONFIG.view;
const TEXT = '#6b4f45';
const TEXT_SOFT = '#a4857a';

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

// 하던 판이 있으면 '이어 하기'가 큰 버튼이 되고, 나머지는 아래로 내려가요
export function titleButtons(game) {
  return game.savedRun ? TITLE_LAYOUT.saved : TITLE_LAYOUT;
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
  const B = titleButtons(game);
  if (B.resume) {
    const run = game.savedRun;
    const sec = Math.floor(run.runTime);
    uiButton(ctx, B.resume, '이어 하기', '#ffb4a2', 24);
    text(ctx, `스테이지 ${run.stage}  ·  레벨 ${run.level}  ·  ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, W / 2, B.infoY, 14, TEXT_SOFT, 'center', 'normal');
    uiButton(ctx, B.start, '새로 시작', locked ? '#cbb3a8' : '#c9b2a6', 20);
  } else {
    uiButton(ctx, B.start, touch ? '시작하기' : 'Enter  시작', locked ? '#cbb3a8' : '#ffb4a2', 24);
  }
  const pts = pointsLeft(meta);
  uiButton(ctx, B.gear, pts > 0 ? `떡 장비 강화  ★${pts}` : '떡 장비 강화', pts > 0 ? '#f2b84b' : '#d9a86c', 21);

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
