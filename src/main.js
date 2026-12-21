// 찰떡방위대 · 시작점
// 게임 루프와 화면 상태(타이틀 → 플레이 → 클리어 → 게임오버)를 관리해요.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Pool } from './pool.js';
import { SpatialGrid } from './collision.js';
import { createCamera, snapCamera, updateCamera } from './camera.js';
import { createPlayer, updatePlayer, checkPlayerHits } from './player.js';
import {
  makeEnemy, updateSpawning, updateEnemies, spawnEnemy,
} from './enemies.js';
import { makeBullet, updateWeapons, updateBullets } from './weapons/index.js';
import { updateItems } from './items.js';
import { updateEffects, addText } from './effects.js';
import { createGemPool, updateGems, xpNeeded, levelUpEffects } from './xp.js';
import { rollChoices, rollSkillChoices, applyUpgrade } from './upgrades.js';
import { updateSkills, useSkill } from './skills/index.js';
import {
  drawGame, drawTitle, TITLE_LAYOUT, HUD_LAYOUT, PAUSE_LAYOUT, GAMEOVER_LAYOUT, LEVELUP_LAYOUT, SKILL_LAYOUT,
} from './render.js';
import { SKINS, skinIndexById } from './skins/index.js';
import { GUIDE_LAYOUT, GUIDE_PAGES } from './guideUi.js';
import { audio, setMusic, setMusicOn, setSfxOn, sfx } from './audio.js';
import {
  loadBestLevel, saveBestLevel, loadBestTime, saveBestTime, loadSkinId, saveSkinId,
} from './storage.js';

const { width: MW, height: MH } = CONFIG.map; // 맵(넓은 떡판) 크기
const { width: VW, height: VH } = CONFIG.view; // 화면(세로 9:16) 크기
const PERF = CONFIG.performance;

// ---------------- 캔버스 준비(세로 9:16 비율 유지 + 선명하게) ----------------
//  화면에 들어가는 가장 큰 9:16 크기로 맞추고, 남는 공간은 여백(PC는 좌우, 길쭉한 폰은 위아래)으로 둬요.
//  실제 픽셀 수도 화면 크기 × 기기 배율로 다시 맞춰서 흐려지지 않게 해요.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let renderScale = 1; // 게임 좌표 1 = 캔버스 픽셀 renderScale 개

function fitCanvas() {
  // 아이폰 노치·홈바 같은 안전 영역은 body padding(CSS env)으로 빠져 있어요.
  const st = getComputedStyle(document.body);
  const padX = parseFloat(st.paddingLeft) + parseFloat(st.paddingRight);
  const padY = parseFloat(st.paddingTop) + parseFloat(st.paddingBottom);
  const vw = (window.visualViewport?.width || window.innerWidth) - padX;
  const vh = (window.visualViewport?.height || window.innerHeight) - padY;
  const scale = Math.max(0.1, Math.min(vw / VW, vh / VH));
  const cssW = Math.floor(VW * scale);
  const cssH = Math.floor(VH * scale);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const ratio = Math.min(CONFIG.view.maxPixelRatio, window.devicePixelRatio || 1);
  canvas.width = Math.round(cssW * ratio);
  canvas.height = Math.round(cssH * ratio);
  renderScale = canvas.width / VW;
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', () => setTimeout(fitCanvas, 200));
window.visualViewport?.addEventListener('resize', fitCanvas);
fitCanvas();

const input = new Input(canvas);

// ---------------- 게임 상태 ----------------
const game = {
  state: 'title', // title | play | levelup | paused | gameover
  time: 0, // 프로그램이 켜진 뒤 흐른 시간(애니메이션용)
  runTime: 0, // 이번 판에서 살아남은 시간(난이도·기록용)
  level: 1, // 경험치 레벨
  xp: 0,
  xpNeed: xpNeeded(1),
  pendingLevelUps: 0, // 아직 카드를 고르지 않은 레벨업 수
  choices: [], // 지금 보여주는 강화 카드
  resolvingLevel: 1, // 지금 카드를 고르는 중인 레벨
  levelupTimer: 0, // 카드가 뜬 직후 선택을 막는 시간
  kills: 0,
  guide: null, // 시작 화면에서 열린 이야기·설명서 { kind: 'story'|'quick'|'manual', page }
  boss: null, // 지금 싸우는 왕곰팡이(없으면 null)
  bossIndex: 0, // 지금까지 나온 보스 수
  bossKills: 0, // 처치한 보스 수
  nextBossTime: CONFIG.boss.firstTime, // 다음 보스가 나오는 생존 시간
  banner: null, // 화면 가운데 큰 안내 글자 { text, color, t }
  player: createPlayer(),
  enemies: new Pool(makeEnemy, PERF.enemyPoolSize),
  bullets: new Pool(makeBullet, PERF.bulletPoolSize),
  gems: createGemPool(), // 경험치 구슬
  items: [],
  effects: [],
  grid: new SpatialGrid(MW, MH, PERF.gridCellSize),
  cam: createCamera(), // 화면이 맵의 어디를 보고 있는지
  spawnTimer: 0,
  itemTimer: 0,
  freezeTimer: 0,
  slowTimer: 0,
  best: loadBestLevel(),
  bestTime: loadBestTime(),
  newRecord: false,
  skinIndex: skinIndexById(loadSkinId()),
  fps: 60,
  input, // 화면에 조이스틱을 그리기 위해 참조
};

function startRun() {
  game.player = createPlayer();
  game.enemies.clear();
  game.bullets.clear();
  game.gems.clear();
  game.effects.length = 0;
  game.items.length = 0;
  game.runTime = 0;
  game.level = 1;
  game.xp = 0;
  game.xpNeed = xpNeeded(1);
  game.pendingLevelUps = 0;
  game.choices.length = 0;
  game.kills = 0;
  game.boss = null;
  game.bossIndex = 0;
  game.bossKills = 0;
  game.nextBossTime = CONFIG.boss.firstTime;
  game.banner = null;
  game.newRecord = false;
  game.pausedFrom = null;
  game.spawnTimer = 0.5;
  game.itemTimer = CONFIG.items.firstSpawnDelay;
  game.freezeTimer = 0;
  game.slowTimer = 0;
  input.cancelPointer();
  snapCamera(game.cam, game.player);
  game.state = 'play';
}

// 최고 기록(레벨·생존 시간) 저장. 새 기록이면 newRecord
function recordProgress() {
  const a = saveBestLevel(game.level);
  const b = saveBestTime(game.runTime);
  if (a || b) game.newRecord = true;
  game.best = loadBestLevel();
  game.bestTime = loadBestTime();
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
// 이야기·설명서가 열려 있을 때의 입력: ◀ ▶ 쪽 넘기기, 닫기
function updateGuide() {
  const g = game.guide;
  const last = GUIDE_PAGES[g.kind].length - 1;
  const multi = last > 0;
  let close = input.wasPressed('Escape', 'Enter', 'NumpadEnter');
  if (multi && input.wasPressed('ArrowLeft', 'KeyA')) g.page = Math.max(0, g.page - 1);
  if (multi && input.wasPressed('ArrowRight', 'KeyD')) g.page = Math.min(last, g.page + 1);
  const closeBtn = multi ? GUIDE_LAYOUT.close : { ...GUIDE_LAYOUT.close, x: (CONFIG.view.width - GUIDE_LAYOUT.close.w) / 2 };
  for (const c of input.clicks) {
    if (hitRect(c, closeBtn)) close = true;
    else if (multi && hitRect(c, GUIDE_LAYOUT.prev)) g.page = Math.max(0, g.page - 1);
    else if (multi && hitRect(c, GUIDE_LAYOUT.next)) g.page = Math.min(last, g.page + 1);
  }
  if (close) {
    game.guide = null;
    input.cancelPointer();
  }
}

// 소리 켜기/끄기 버튼(타이틀·일시정지 화면). 누르면 true
function handleAudioClicks(L) {
  let hit = false;
  for (const c of input.clicks) {
    if (hitRect(c, L.music)) {
      setMusicOn(!audio.musicOn);
      hit = true;
    } else if (hitRect(c, L.sfx)) {
      setSfxOn(!audio.sfxOn);
      sfx('click');
      hit = true;
    }
  }
  return hit;
}

// 상황에 맞는 음악 고르기: 보스가 있으면 긴장되는 곡, 일시정지·카드 선택 중엔 작게, 게임오버엔 조용히
function updateMusic() {
  const s = game.state;
  if (s === 'gameover') setMusic(null);
  else if (s === 'play' || s === 'levelup' || s === 'paused') {
    setMusic(game.boss && game.boss.alive ? 'boss' : 'main', s !== 'play');
  } else setMusic('main', false);
}

function updateTitle() {
  if (input.clicks.length) sfx('click');
  if (handleAudioClicks(TITLE_LAYOUT)) return;
  if (game.guide) {
    updateGuide();
    return;
  }
  if (input.wasPressed('ArrowLeft', 'KeyA')) changeSkin(-1);
  if (input.wasPressed('ArrowRight', 'KeyD')) changeSkin(1);
  let start = input.wasPressed('Enter', 'NumpadEnter');
  for (const c of input.clicks) {
    if (hitCircle(c, TITLE_LAYOUT.prev)) changeSkin(-1);
    else if (hitCircle(c, TITLE_LAYOUT.next)) changeSkin(1);
    else if (hitRect(c, TITLE_LAYOUT.start)) start = true;
    else if (hitRect(c, TITLE_LAYOUT.story)) game.guide = { kind: 'story', page: 0 };
    else if (hitRect(c, TITLE_LAYOUT.quick)) game.guide = { kind: 'quick', page: 0 };
    else if (hitRect(c, TITLE_LAYOUT.manual)) game.guide = { kind: 'manual', page: 0 };
  }
  if (game.guide) return; // 방금 설명서를 열었으면 이번 프레임엔 시작하지 않아요
  if (start) {
    if (input.usingTouch) enterFullscreen();
    startRun();
  }
}

// 모바일: 시작할 때 전체 화면 + 세로 고정 시도(지원하지 않는 기기는 그냥 넘어가요)
function enterFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => screen.orientation?.lock?.('portrait')).catch(() => {});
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

const SKILL_KEYS = [['Digit1', 'Numpad1', 'Space'], ['Digit2', 'Numpad2'], ['Digit3', 'Numpad3'], ['Digit4', 'Numpad4']];

function handleSkillInput() {
  const n = game.player.skills.length;
  for (let i = 0; i < n; i++) {
    if (input.wasPressed(...SKILL_KEYS[i])) useSkill(game, i);
  }
  for (const c of input.clicks) {
    for (let i = 0; i < n; i++) {
      if (hitCircle(c, SKILL_LAYOUT.slots[i])) useSkill(game, i);
    }
  }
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

  // 특수 스킬: 1·2·3 키(스페이스 = 첫 스킬) 또는 화면 버튼
  handleSkillInput();
  game.runTime += dt;
  if (game.banner && (game.banner.t -= dt) <= 0) game.banner = null;
  updatePlayer(game, dt, input);
  updateCamera(game.cam, game.player, dt);

  rebuildGrid();
  updateSpawning(game, dt);
  updateEnemies(game, dt);
  game.enemies.sweep();

  rebuildGrid();
  updateWeapons(game, dt);
  updateBullets(game, dt);
  checkPlayerHits(game);
  updateItems(game, dt);
  game.enemies.sweep();
  game.bullets.sweep();
  updateGems(game, dt);
  updateSkills(game, dt);

  game.freezeTimer = Math.max(0, game.freezeTimer - dt);
  game.slowTimer = Math.max(0, game.slowTimer - dt);

  if (game.player.hp <= 0) {
    recordProgress();
    game.state = 'gameover';
    sfx('gameover');
    return;
  }

  // 경험치가 차서 레벨업했으면 강화 카드 고르기
  if (game.pendingLevelUps > 0) openLevelUp();
}

// ---------------- 레벨업 카드 ----------------
// 이번에 고르는 레벨에 맞는 카드 뽑기(스킬 해금 레벨이면 스킬 카드, 아니면 일반 카드)
function rollForLevel() {
  const lv = game.level - game.pendingLevelUps + 1;
  game.resolvingLevel = lv;
  const p = game.player;
  if (CONFIG.skills.unlockLevels.includes(lv) && p.skills.length < CONFIG.skills.maxSlots) {
    rollSkillChoices(p, game.choices);
  }
  if (game.choices.length === 0) {
    rollChoices(p, game.choices, lv <= CONFIG.weapons.guaranteeUntilLevel);
  }
}

function openLevelUp() {
  levelUpEffects(game);
  recordProgress();
  game.choices.length = 0;
  rollForLevel();
  game.levelupTimer = CONFIG.xp.levelUpLockout;
  input.cancelPointer(); // 손가락을 떼지 않은 채로 카드가 눌리는 것 방지
  game.state = 'levelup';
}

function chooseCard(index) {
  const card = game.choices[index];
  if (!card) return;
  applyUpgrade(game, card);
  sfx('card');
  game.pendingLevelUps--;
  input.cancelPointer();
  if (game.pendingLevelUps > 0) {
    game.choices.length = 0;
    rollForLevel();
    game.levelupTimer = CONFIG.xp.levelUpLockout;
  } else {
    game.choices.length = 0;
    game.state = 'play';
  }
}

function updateLevelUp(dt) {
  game.levelupTimer = Math.max(0, game.levelupTimer - dt);
  if (game.levelupTimer > 0) return; // 뜬 직후에는 실수로 눌러도 선택 안 됨
  const keys = ['Digit1', 'Digit2', 'Digit3'];
  const numpad = ['Numpad1', 'Numpad2', 'Numpad3'];
  for (let i = 0; i < game.choices.length; i++) {
    if (input.wasPressed(keys[i], numpad[i])) {
      chooseCard(i);
      return;
    }
  }
  for (const c of input.clicks) {
    for (let i = 0; i < game.choices.length; i++) {
      if (hitRect(c, LEVELUP_LAYOUT.cards[i])) {
        chooseCard(i);
        return;
      }
    }
  }
}

function updatePaused() {
  if (input.clicks.length) sfx('click');
  if (handleAudioClicks(PAUSE_LAYOUT)) return;
  let resume = input.wasPressed('KeyP');
  let toTitle = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, PAUSE_LAYOUT.resume)) resume = true;
    else if (hitRect(c, PAUSE_LAYOUT.title)) toTitle = true;
  }
  if (resume || toTitle) input.cancelPointer();
  if (resume) {
    game.state = 'play';
  } else if (toTitle) {
    recordProgress(); // 도중에 나가도 지금까지의 기록은 남겨요
    game.state = 'title';
  }
}

function updateGameOver() {
  if (input.clicks.length) sfx('click');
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

// 버튼 자리를 입력에 알려줘서, 버튼을 누른 손가락이 이동으로 쓰이지 않게 해요(플레이 중에만)
function updateBlockZones() {
  const zones = input.blockZones;
  zones.length = 0;
  if (game.state !== 'play') return;
  zones.push(HUD_LAYOUT.pause);
  for (let i = 0; i < game.player.skills.length; i++) zones.push(SKILL_LAYOUT.slots[i]);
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

  updateBlockZones();
  switch (game.state) {
    case 'title': updateTitle(); break;
    case 'play': updatePlay(dt); break;
    case 'levelup': updateLevelUp(dt); break;
    case 'paused': updatePaused(); break;
    case 'gameover': updateGameOver(); break;
    default: break;
  }
  if (game.state === 'play' || game.state === 'gameover') updateEffects(game, dt);
  updateMusic();

  // 게임 좌표(540×960) → 캔버스 픽셀
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  if (game.state === 'title') drawTitle(ctx, game);
  else drawGame(ctx, game);

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// 개발 중 확인용(브라우저 콘솔에서 game 으로 상태를 볼 수 있어요)
window.game = game;
