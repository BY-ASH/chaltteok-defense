// 게임 하나의 상태(game), 캔버스·입력 준비, 여러 화면이 함께 쓰는 작은 도우미들
import { grantReward } from './rewards.js';
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Pool } from './pool.js';
import { SpatialGrid } from './collision.js';
import { createCamera, snapCamera } from './camera.js';
import { createPlayer } from './player.js';
import { makeEnemy } from './enemies.js';
import { makeBullet } from './weapons/index.js';
import { createGemPool, xpNeeded, spawnGem } from './xp.js';
import { setStage } from './stage.js';
import { skinOpen } from './meta.js';
import { uiPrefs } from './uiKit.js';
import { SKINS, skinIndexById } from './skins/index.js';
import { loadBestLevel, saveBestLevel, loadBestTime, saveBestTime, loadSkinId, saveSkinId, loadMeta, saveMeta, requestPersist, loadShowGear, loadBigText, loadCalm, loadTutorialDone, saveRun, loadRun, clearRun } from './storage.js';
import { snapshot, restore } from './resume.js';

const { width: MW, height: MH } = CONFIG.map; // 맵(넓은 떡판) 크기
const { width: VW, height: VH } = CONFIG.view; // 화면(세로 9:16) 크기
export const PERF = CONFIG.performance;
export const DEBUG = new URLSearchParams(location.search).has('debug'); // 개발용 기능은 주소 끝에 ?debug 를 붙여야 켜져요
export const PAGES = CONFIG.stage.count / CONFIG.stage.blockSize; // 스테이지 고르기 화면 쪽 수

// ---------------- 캔버스 준비(세로 9:16 비율 유지 + 선명하게) ----------------
//  화면에 들어가는 가장 큰 9:16 크기로 맞추고, 남는 공간은 여백(PC는 좌우, 길쭉한 폰은 위아래)으로 둬요.
//  실제 픽셀 수도 화면 크기 × 기기 배율로 다시 맞춰서 흐려지지 않게 해요.
// 귀여운 글씨체(주아체) 조각 파일을 미리 불러와요(없어도 기본 글씨체로 보여요)
if (document.fonts) {
  for (const face of document.fonts) face.load().catch(() => {});
}

export const canvas = document.getElementById('game');
export const ctx = canvas.getContext('2d');
export let renderScale = 1; // 게임 좌표 1 = 캔버스 픽셀 renderScale 개

export function fitCanvas() {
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

export const input = new Input(canvas);

// ---------------- 게임 상태 ----------------
export const game = {
  state: 'title', // title | welcome | stages | settings | closet | unlock | play | levelup | paused | clear | gear | gameover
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
  bossQueue: [], // 나올 차례를 기다리는 보스('mini' | 'stage')
  miniIndex: 0, // 이번 스테이지에서 나온 작은 왕곰팡이 수
  bossKills: 0, // 처치한 보스 수
  bossCheckLevel: 1, // 보스 등장 레벨을 여기까지 확인했어요
  stageBossQueued: false, // 스테이지 보스를 대기열에 넣었는지
  stageBossSpawned: false,
  stageCleared: false, // 스테이지 보스를 쓰러뜨렸어요 → 클리어 화면으로
  pendingSpecial: 0, // 아직 고르지 않은 특수 강화 카드 수
  cardMode: 'level', // 지금 카드가 레벨업 카드('level')인지 특수 카드('special')인지
  meta: loadMeta(), // 영구 능력치·클리어 기록·포인트
  stage: 1, // 지금 도전하는 스테이지
  clearInfo: null, // 클리어 화면에 보여줄 내용
  gearFrom: 'title', // 장비 화면에서 돌아갈 곳
  gearFlash: null,
  unlockQueue: [], // 봉인이 풀린 스킨들(연출을 차례로 보여줘요)
  unlockT0: 0,
  unbox: null, // 떡 상자를 여는 중 { item, isNew, gold, t0 }
  closetPage: 0, // 꾸미기 도감 쪽(0부터)
  closetFrom: 'title', // 꾸미기 화면에서 돌아갈 곳
  autoOpen: null, // 클리어 화면의 '상자 바로 열기'로 들어오면 'normal' | 'gold'
  welcomeT0: 0,
  stagePage: 0, // 스테이지 고르기 화면에서 보고 있는 쪽(10스테이지씩)
  settingsFrom: 'title', // 설정 화면에서 돌아갈 곳
  toast: null, // 잠깐 뜨는 안내 { text, t }
  resetArm: 0, // 장비 전체 초기화를 한 번 눌렀을 때 남은 확인 시간
  showGear: loadShowGear(), // 장비를 떡에게 입혀서 보여줄지
  hits: 0, // 이번 판에서 맞은 횟수(별점 ★3 기준)
  hint: null, // 첫 플레이 안내 말풍선 { text, t }
  hintStep: 0,
  tutorialDone: loadTutorialDone(),
  banner: null, // 화면 가운데 큰 안내 글자 { text, color, t }
  player: createPlayer(null),
  enemies: new Pool(makeEnemy, PERF.enemyPoolSize),
  bullets: new Pool(makeBullet, PERF.bulletPoolSize),
  eshots: [], // 도깨비불·보스가 쏜 불꽃·포자·깃털들
  hazards: [], // 보스의 위험 구역(경고 후 터지는 바닥 표시)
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
  runActive: false, // 저장해 둘 판이 진행 중인지
  savedRun: loadRun(), // 이어 할 수 있는 판(없으면 null)
  input, // 화면에 조이스틱을 그리기 위해 참조
};

game.stage = Math.max(1, Math.min(Math.min(CONFIG.stage.count, game.meta.cleared + 1), game.meta.stage));
if (!skinOpen(game.meta, SKINS[game.skinIndex])) game.skinIndex = 0; // 봉인된 떡이 저장돼 있으면 기본 떡으로
requestPersist(); // 브라우저에게 저장 공간을 지우지 말아 달라고 부탁
saveMeta(game.meta); // 본 저장과 백업 저장을 맞춰 둬요

// 환영 선물: 처음 실행하면 떡 상자 2개 + 황금 상자 1개(한 번만). 환영 화면에서 보여줘요.
if (!game.meta.welcome) {
  game.meta.welcome = true;
  grantReward(game.meta, CONFIG.gifts.welcome, 'welcome');
  saveMeta(game.meta);
  game.welcomeShow = true;
}

uiPrefs.big = loadBigText();
uiPrefs.calm = loadCalm();

export function startRun() {
  setStage(game.stage);
  game.player = createPlayer(game.meta);
  game.hits = 0;
  game.hint = null;
  game.hintStep = 0;
  game.enemies.clear();
  game.eshots.length = 0;
  game.hazards.length = 0;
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
  game.bossQueue.length = 0;
  game.miniIndex = 0;
  game.bossKills = 0;
  game.bossCheckLevel = 1;
  game.stageBossQueued = false;
  game.stageBossSpawned = false;
  game.stageCleared = false;
  game.pendingSpecial = 0;
  game.cardMode = 'level';
  game.clearInfo = null;
  game.meta.stage = game.stage;
  saveMeta(game.meta);
  game.banner = null;
  game.newRecord = false;
  game.pausedFrom = null;
  game.spawnTimer = 0.5;
  game.itemTimer = CONFIG.items.firstSpawnDelay;
  game.freezeTimer = 0;
  game.slowTimer = 0;
  input.cancelPointer();
  snapCamera(game.cam, game.player);
  const O = CONFIG.xp.opening; // 처음 몇 스테이지: 시작하자마자 주변에 구슬을 깔아 줘서 바로 먹는 재미를 줘요
  if (game.stage <= O.maxStage) {
    for (let i = 0; i < O.startGems; i++) {
      const a = (i / O.startGems) * Math.PI * 2 + Math.random();
      const d = 90 + Math.random() * 110;
      spawnGem(game, game.player.x + Math.cos(a) * d, game.player.y + Math.sin(a) * d, 1.5);
    }
  }
  game.state = 'play';
  game.runActive = true;
  game.saveTimer = 0;
  saveProgressNow(); // 새로 시작하면 예전에 저장한 판은 이 판으로 바뀌어요
}

// 하던 판 저장(진행 중일 때만). 앱이 닫혀도 이어 할 수 있어요.
export function saveProgressNow() {
  if (!game.runActive) return;
  game.savedRun = snapshot(game);
  saveRun(game.savedRun);
}

// 판이 끝났으면(클리어·게임 오버) 저장을 지워요
export function endSavedRun() {
  game.runActive = false;
  game.savedRun = null;
  clearRun();
}

// 저장해 둔 판 이어 하기
export function resumeRun() {
  const data = loadRun();
  if (!data) {
    game.savedRun = null;
    return false;
  }
  game.stage = data.stage;
  startRun();
  restore(game, data);
  setStage(game.stage);
  snapCamera(game.cam, game.player);
  saveProgressNow();
  return true;
}

// 최고 기록(레벨·생존 시간) 저장. 새 기록이면 newRecord
export function recordProgress() {
  const a = saveBestLevel(game.level);
  const b = saveBestTime(game.runTime);
  if (a || b) game.newRecord = true;
  game.best = loadBestLevel();
  game.bestTime = loadBestTime();
}

// 도전할 수 있는 가장 높은 스테이지(클리어한 다음 스테이지까지)
export function maxStage() {
  return Math.min(CONFIG.stage.count, game.meta.cleared + 1);
}

export function changeStage(step) {
  game.stage = Math.max(1, Math.min(maxStage(), game.stage + step));
}

export function changeSkin(step) {
  game.skinIndex = (game.skinIndex + step + SKINS.length) % SKINS.length;
  const sk = SKINS[game.skinIndex];
  if (skinOpen(game.meta, sk)) saveSkinId(sk.id); // 봉인된 떡은 구경만 하고 저장하진 않아요
}

export function say(text, secs = 2.6) {
  game.toast = { text, t: secs };
}

export function hitCircle(p, c) {
  return Math.hypot(p.x - c.x, p.y - c.y) <= c.r;
}

export function hitRect(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

export function rebuildGrid() {
  game.grid.clear();
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) if (list[i].alive) game.grid.insert(list[i]);
}
