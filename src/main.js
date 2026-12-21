// 찰떡방위대 · 시작점
// 게임 루프와 화면 상태(타이틀 → 플레이 → 클리어 → 게임오버)를 관리해요.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Pool } from './pool.js';
import { SpatialGrid } from './collision.js';
import { createPlayer, updatePlayer, checkPlayerHits } from './player.js';
import {
  makeEnemy, updateSpawning, updateEnemies, clearAllEnemies, spawnEnemy,
} from './enemies.js';
import { makeBullet, updateWeapon, updateBullets } from './weapons.js';
import { updateItems } from './items.js';
import { updateEffects, addText } from './effects.js';
import { updateLevelTimer } from './level.js';
import {
  drawGame, drawTitle, TITLE_LAYOUT, HUD_LAYOUT, PAUSE_LAYOUT, GAMEOVER_LAYOUT,
} from './render.js';
import { SKINS, skinIndexById } from './skins/index.js';
import {
  loadBestLevel, saveBestLevel, loadSkinId, saveSkinId,
} from './storage.js';

const { width: W, height: H } = CONFIG.map;
const PERF = CONFIG.performance;

// ---------------- 캔버스 준비(선명하게 + 창 크기에 맞게) ----------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

function fitCanvas() {
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const scale = Math.min(vw / W, vh / H, 1.5);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
window.visualViewport?.addEventListener('resize', fitCanvas);
fitCanvas();

const input = new Input(canvas);

// ---------------- 게임 상태 ----------------
const game = {
  state: 'title', // title | play | paused | clear | gameover
  time: 0,
  level: 1,
  levelTime: 0,
  kills: 0,
  player: createPlayer(),
  enemies: new Pool(makeEnemy, PERF.enemyPoolSize),
  bullets: new Pool(makeBullet, PERF.bulletPoolSize),
  items: [],
  effects: [],
  grid: new SpatialGrid(W, H, PERF.gridCellSize),
  spawnTimer: 0,
  itemTimer: 0,
  freezeTimer: 0,
  slowTimer: 0,
  clearTimer: 0,
  best: loadBestLevel(),
  newRecord: false,
  skinIndex: skinIndexById(loadSkinId()),
  fps: 60,
  input, // 화면에 조이스틱을 그리기 위해 참조
};

function startLevel() {
  game.levelTime = 0;
  game.spawnTimer = 0.5;
  game.itemTimer = CONFIG.items.firstSpawnDelay;
  game.freezeTimer = 0;
  game.slowTimer = 0;
  game.items.length = 0;
}

function startRun() {
  game.player = createPlayer();
  game.enemies.clear();
  game.bullets.clear();
  game.effects.length = 0;
  game.level = 1;
  game.kills = 0;
  game.newRecord = false;
  input.cancelPointer();
  startLevel();
  game.state = 'play';
}

function recordProgress() {
  if (saveBestLevel(game.level)) game.newRecord = true;
  game.best = loadBestLevel();
}

function changeSkin(step) {
  game.skinIndex = (game.skinIndex + step + SKINS.length) % SKINS.length;
  saveSkinId(SKINS[game.skinIndex].id);
}

function hitCircle(p, c) {
  return Math.hypot(p.x - c.x, p.y - c.y) <= c.r;
}

function hitRect(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

function rebuildGrid() {
  game.grid.clear();
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) if (list[i].alive) game.grid.insert(list[i]);
}

// ---------------- 상태별 업데이트 ----------------
function updateTitle() {
  if (input.wasPressed('ArrowLeft', 'KeyA')) changeSkin(-1);
  if (input.wasPressed('ArrowRight', 'KeyD')) changeSkin(1);
  let start = input.wasPressed('Enter', 'NumpadEnter');
  for (const c of input.clicks) {
    if (hitCircle(c, TITLE_LAYOUT.prev)) changeSkin(-1);
    else if (hitCircle(c, TITLE_LAYOUT.next)) changeSkin(1);
    else if (hitRect(c, TITLE_LAYOUT.start)) start = true;
  }
  if (start) {
    if (input.usingTouch) enterFullscreen();
    startRun();
  }
}

// 모바일: 시작할 때 전체 화면 + 가로 고정 시도(지원하지 않는 기기는 그냥 넘어가요)
function enterFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    }
  } catch {
    /* 무시 */
  }
}

// 일시정지 버튼(화면 위쪽 Ⅱ)을 눌렀는지
function pauseButtonTapped() {
  for (const c of input.clicks) {
    if (hitCircle(c, HUD_LAYOUT.pause)) {
      input.cancelPointer();
      return true;
    }
  }
  return false;
}

function updatePlay(dt) {
  if (input.wasPressed('KeyP') || input.blurred || pauseButtonTapped()) {
    game.state = 'paused';
    return;
  }
  // 성능 시험: F2 로 곰팡이 100마리
  if (CONFIG.debug.stressKey && input.wasPressed('F2')) {
    for (let i = 0; i < 100; i++) spawnEnemy(game, i % 3 === 0 ? 'spore' : 'blob');
  }

  updatePlayer(game, dt, input);

  rebuildGrid();
  updateSpawning(game, dt);
  updateEnemies(game, dt);
  game.enemies.sweep();

  rebuildGrid();
  updateWeapon(game, dt);
  updateBullets(game, dt);
  checkPlayerHits(game);
  updateItems(game, dt);
  game.enemies.sweep();
  game.bullets.sweep();

  game.freezeTimer = Math.max(0, game.freezeTimer - dt);
  game.slowTimer = Math.max(0, game.slowTimer - dt);

  if (game.player.hp <= 0) {
    recordProgress();
    game.state = 'gameover';
    return;
  }

  if (updateLevelTimer(game, dt)) {
    // 레벨 클리어
    clearAllEnemies(game);
    game.bullets.clear();
    game.items.length = 0;
    const p = game.player;
    p.hp = Math.min(p.maxHp, p.hp + CONFIG.level.clearHeal);
    addText(game, p.x, p.y - p.r - 10, `+${CONFIG.level.clearHeal}`, '#ff8fab');
    game.clearTimer = CONFIG.level.clearDelay;
    game.state = 'clear';
  }
}

function updateClear(dt) {
  if (input.wasPressed('KeyP') || input.blurred || pauseButtonTapped()) {
    game.state = 'paused';
    game.pausedFrom = 'clear';
    return;
  }
  updatePlayer(game, dt, input); // 쉬는 동안에도 움직일 수 있어요
  game.clearTimer -= dt;
  if (game.clearTimer <= 0) {
    game.level++;
    recordProgress();
    startLevel();
    game.state = 'play';
  }
}

function updatePaused() {
  let resume = input.wasPressed('KeyP');
  let toTitle = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, PAUSE_LAYOUT.resume)) resume = true;
    else if (hitRect(c, PAUSE_LAYOUT.title)) toTitle = true;
  }
  if (resume || toTitle) input.cancelPointer();
  if (resume) {
    game.state = game.pausedFrom || 'play';
    game.pausedFrom = null;
  } else if (toTitle) {
    game.pausedFrom = null;
    game.state = 'title';
  }
}

function updateGameOver() {
  let retry = input.wasPressed('Enter', 'NumpadEnter');
  let toTitle = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, GAMEOVER_LAYOUT.retry)) retry = true;
    else if (hitRect(c, GAMEOVER_LAYOUT.title)) toTitle = true;
  }
  if (retry) startRun();
  else if (toTitle) {
    input.cancelPointer();
    game.state = 'title';
  }
}

// ---------------- 게임 루프 ----------------
let last = performance.now();
let fpsTime = 0;
let fpsFrames = 0;

function frame(now) {
  const dt = Math.min(PERF.maxFrameTime, (now - last) / 1000);
  last = now;
  game.time += dt;

  // FPS 측정(0.5초마다 갱신)
  fpsTime += (now - (frame.prev || now)) / 1000;
  frame.prev = now;
  fpsFrames++;
  if (fpsTime >= 0.5) {
    game.fps = fpsFrames / fpsTime;
    fpsTime = 0;
    fpsFrames = 0;
  }

  switch (game.state) {
    case 'title': updateTitle(); break;
    case 'play': updatePlay(dt); break;
    case 'clear': updateClear(dt); break;
    case 'paused': updatePaused(); break;
    case 'gameover': updateGameOver(); break;
    default: break;
  }
  if (game.state !== 'paused' && game.state !== 'title') updateEffects(game, dt);

  if (game.state === 'title') drawTitle(ctx, game);
  else drawGame(ctx, game);

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// 개발 중 확인용(브라우저 콘솔에서 game 으로 상태를 볼 수 있어요)
window.game = game;
