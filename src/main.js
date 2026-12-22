// 찰떡방위대 · 시작점
// 게임 루프와 화면 상태(타이틀 → 플레이 → 클리어 → 게임오버)를 관리해요.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Pool } from './pool.js';
import { SpatialGrid } from './collision.js';
import { createCamera, snapCamera, updateCamera } from './camera.js';
import {
  createPlayer, updatePlayer, checkPlayerHits, checkEnemyShots, checkHazards, barrierMax,
} from './player.js';
import { updateSynergy, bonusText } from './synergy.js';
import {
  makeEnemy, updateSpawning, updateEnemies, updateEnemyShots, updateHazards, spawnEnemy, clearAllEnemies,
} from './enemies.js';
import { makeBullet, updateWeapons, updateBullets } from './weapons/index.js';
import { updateItems } from './items.js';
import { updateEffects, addText, addSpark } from './effects.js';
import { createGemPool, updateGems, xpNeeded, levelUpEffects, spawnGem } from './xp.js';
import { rollChoices, rollSkillChoices, rollSpecialChoices, applyUpgrade } from './upgrades.js';
import { updateSkills, useSkill } from './skills/index.js';
import { current, setStage, miniBossLevels, parTime } from './stage.js';
import {
  buyGear, sellGear, resetGear, starsFor, grantStageBox, checkGifts, giftText, openBox, equipCosmetic, claimDaily, dailyReady, starsOf, pointsLeft, isStageOpen, skinOpen, totalGearLevels,
} from './meta.js';
import { decadeOf } from './stage.js';
import { WORLD } from './world.js';
import { themeIndex } from './themes.js';
import { STAGES_LAYOUT, drawStageSelect } from './stageUi.js';
import { drawCredits } from './settingsUi.js';
import { uiPrefs } from './uiKit.js';
import { SETTINGS_LAYOUT, drawSettings } from './settingsUi.js';
import {
  CLOSET_LAYOUT, drawCloset, drawWelcome, pageItems, PAGES as CLOSET_PAGES,
} from './closetUi.js';
import { drawUnlock } from './unlockUi.js';
import { availableLangs, getLang, setLang } from './i18n.js';
import { haptics, setVibOn, vibSupported, vibrate } from './haptics.js';
import { GEAR_LAYOUT, CLEAR_LAYOUT, drawGear, drawClear } from './gearUi.js';
import {
  drawGame, drawTitle, TITLE_LAYOUT, HUD_LAYOUT, PAUSE_LAYOUT, GAMEOVER_LAYOUT, LEVELUP_LAYOUT, SKILL_LAYOUT,
} from './render.js';
import { SKINS, skinIndexById } from './skins/index.js';
import { GUIDE_LAYOUT, GUIDE_PAGES } from './guideUi.js';
import { audio, setMusic, setMusicOn, setSfxOn, sfx } from './audio.js';
import {
  loadBestLevel, saveBestLevel, loadBestTime, saveBestTime, loadSkinId, saveSkinId, loadMeta, saveMeta,
  exportCode, importCode, requestPersist, loadShowGear, saveShowGear, loadBigText, saveBigText, loadCalm, saveCalm, loadTutorialDone, saveTutorialDone,
} from './storage.js';

const { width: MW, height: MH } = CONFIG.map; // 맵(넓은 떡판) 크기
const { width: VW, height: VH } = CONFIG.view; // 화면(세로 9:16) 크기
const PERF = CONFIG.performance;
const DEBUG = new URLSearchParams(location.search).has('debug'); // 개발용 기능은 주소 끝에 ?debug 를 붙여야 켜져요
const PAGES = CONFIG.stage.count / CONFIG.stage.blockSize; // 스테이지 고르기 화면 쪽 수

// ---------------- 캔버스 준비(세로 9:16 비율 유지 + 선명하게) ----------------
//  화면에 들어가는 가장 큰 9:16 크기로 맞추고, 남는 공간은 여백(PC는 좌우, 길쭉한 폰은 위아래)으로 둬요.
//  실제 픽셀 수도 화면 크기 × 기기 배율로 다시 맞춰서 흐려지지 않게 해요.
// 귀여운 글씨체(주아체) 조각 파일을 미리 불러와요(없어도 기본 글씨체로 보여요)
if (document.fonts) {
  for (const face of document.fonts) face.load().catch(() => {});
}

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
  input, // 화면에 조이스틱을 그리기 위해 참조
};

game.stage = Math.max(1, Math.min(Math.min(CONFIG.stage.count, game.meta.cleared + 1), game.meta.stage));
if (!skinOpen(game.meta, SKINS[game.skinIndex])) game.skinIndex = 0; // 봉인된 떡이 저장돼 있으면 기본 떡으로
requestPersist(); // 브라우저에게 저장 공간을 지우지 말아 달라고 부탁
saveMeta(game.meta); // 본 저장과 백업 저장을 맞춰 둬요

// 환영 선물: 처음 실행하면 떡 상자 2개 + 황금 상자 1개(한 번만). 환영 화면에서 보여줘요.
if (!game.meta.welcome) {
  game.meta.welcome = true;
  game.meta.cos.boxes += CONFIG.gifts.welcome.normal;
  game.meta.cos.gold += CONFIG.gifts.welcome.gold;
  saveMeta(game.meta);
  game.welcomeShow = true;
}

uiPrefs.big = loadBigText();
uiPrefs.calm = loadCalm();

function startRun() {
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
}

// 최고 기록(레벨·생존 시간) 저장. 새 기록이면 newRecord
function recordProgress() {
  const a = saveBestLevel(game.level);
  const b = saveBestTime(game.runTime);
  if (a || b) game.newRecord = true;
  game.best = loadBestLevel();
  game.bestTime = loadBestTime();
}

// 도전할 수 있는 가장 높은 스테이지(클리어한 다음 스테이지까지)
function maxStage() {
  return Math.min(CONFIG.stage.count, game.meta.cleared + 1);
}

function changeStage(step) {
  game.stage = Math.max(1, Math.min(maxStage(), game.stage + step));
}

function changeSkin(step) {
  game.skinIndex = (game.skinIndex + step + SKINS.length) % SKINS.length;
  const sk = SKINS[game.skinIndex];
  if (skinOpen(game.meta, sk)) saveSkinId(sk.id); // 봉인된 떡은 구경만 하고 저장하진 않아요
}

function say(text, secs = 2.6) {
  game.toast = { text, t: secs };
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
    else if (g.kind === 'quick' && hitRect(c, GUIDE_LAYOUT.prev)) game.guide = { kind: 'story', page: 0 };
    else if (g.kind === 'quick' && hitRect(c, GUIDE_LAYOUT.next)) game.guide = { kind: 'manual', page: 0 };
    else if (multi && hitRect(c, GUIDE_LAYOUT.prev)) g.page = Math.max(0, g.page - 1);
    else if (multi && hitRect(c, GUIDE_LAYOUT.next)) g.page = Math.min(last, g.page + 1);
  }
  if (close) {
    game.guide = null;
    input.cancelPointer();
  }
}

// 스테이지 배경 테마에 맞는 곡 이름(config.world.music)
function stageTrack(stage) {
  return WORLD.music[themeIndex(stage)] || 'main';
}

// 상황에 맞는 음악 고르기: 보스가 있으면 긴장되는 곡, 일시정지·카드 선택 중엔 작게, 게임오버엔 조용히
function updateMusic() {
  const s = game.state;
  if (s === 'gameover') setMusic(null);
  else if (s === 'play' || s === 'levelup' || s === 'paused') {
    setMusic(game.boss && game.boss.alive ? 'boss' : stageTrack(game.stage), s !== 'play'); // 보스가 있으면 보스곡, 아니면 배경 테마별 곡
  } else setMusic('main', s === 'gear' || s === 'clear' || s === 'settings' || s === 'stages' || s === 'closet' || s === 'unlock' || s === 'welcome');
}

function updateTitle() {
  if (input.clicks.length) sfx('click');
  if (game.welcomeShow) { // 처음 접속: 환영 선물 화면
    game.welcomeShow = false;
    game.welcomeT0 = game.time;
    game.state = 'welcome';
    sfx('levelup');
    vibrate([40, 40, 80]);
    return;
  }
  if (game.guide) {
    updateGuide();
    return;
  }
  if (input.wasPressed('ArrowLeft', 'KeyA')) changeSkin(-1);
  if (input.wasPressed('ArrowRight', 'KeyD')) changeSkin(1);
  if (input.wasPressed('ArrowDown', 'KeyS')) changeStage(-1);
  if (input.wasPressed('ArrowUp', 'KeyW')) changeStage(1);
  let start = input.wasPressed('Enter', 'NumpadEnter');
  for (const c of input.clicks) {
    if (hitCircle(c, TITLE_LAYOUT.prev)) changeSkin(-1);
    else if (hitCircle(c, TITLE_LAYOUT.next)) changeSkin(1);
    else if (hitCircle(c, TITLE_LAYOUT.stagePrev)) changeStage(-1);
    else if (hitCircle(c, TITLE_LAYOUT.stageNext)) changeStage(1);
    else if (hitRect(c, TITLE_LAYOUT.stageJump)) openStages();
    else if (hitCircle(c, TITLE_LAYOUT.settings)) openSettings('title');
    else if (hitRect(c, TITLE_LAYOUT.closet)) openCloset('title');
    else if (hitRect(c, TITLE_LAYOUT.gear)) openGear('title');
    else if (hitRect(c, TITLE_LAYOUT.start)) start = true;
    else if (hitCircle(c, TITLE_LAYOUT.help)) game.guide = { kind: 'quick', page: 0 };
  }
  if (game.guide || game.state !== 'title') return; // 방금 다른 화면을 열었으면 이번 프레임엔 시작하지 않아요
  if (start) {
    const sk = SKINS[game.skinIndex];
    if (!skinOpen(game.meta, sk)) { // 봉인된 떡으로는 시작할 수 없어요
      say(`아직 봉인된 떡이에요! 스테이지 ${sk.unlock}을 클리어하면 열려요`);
      return;
    }
    if (input.usingTouch) enterFullscreen();
    startRun();
  }
}

function openStages() {
  game.stagePage = decadeOf(game.stage);
  game.state = 'stages';
  input.cancelPointer();
}

function updateStages() {
  let back = input.wasPressed('Escape');
  if (input.wasPressed('ArrowLeft', 'KeyA')) game.stagePage = Math.max(0, game.stagePage - 1);
  if (input.wasPressed('ArrowRight', 'KeyD')) game.stagePage = Math.min(PAGES - 1, game.stagePage + 1);
  for (const c of input.clicks) {
    if (hitCircle(c, STAGES_LAYOUT.prev)) game.stagePage = Math.max(0, game.stagePage - 1);
    else if (hitCircle(c, STAGES_LAYOUT.next)) game.stagePage = Math.min(PAGES - 1, game.stagePage + 1);
    else if (hitRect(c, STAGES_LAYOUT.back)) back = true;
    else {
      for (const cell of STAGES_LAYOUT.cells) {
        if (!hitRect(c, cell)) continue;
        const n = game.stagePage * 10 + cell.n + 1;
        if (isStageOpen(game.meta, n)) {
          game.stage = n;
          back = true;
        }
      }
    }
  }
  if (back) {
    input.cancelPointer();
    game.state = 'title';
  }
}

function openCloset(from = 'title', auto = null) {
  game.unbox = null;
  game.closetFrom = from;
  game.autoOpen = auto;
  game.state = 'closet';
  input.cancelPointer();
}

function updateWelcome() {
  let go = false;
  let later = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, CLOSET_LAYOUT.welcomeGo)) go = true;
    else if (hitRect(c, CLOSET_LAYOUT.welcomeLater)) later = true;
  }
  if (input.wasPressed('Enter', 'Space')) go = true;
  if (go) openCloset('title');
  else if (later) {
    input.cancelPointer();
    game.state = 'title';
  }
}

// 상자를 열고 연출을 시작해요(없으면 안내). 기념 선물이 생겼으면 알려요.
function startUnbox(gold) {
  const r = openBox(game.meta, gold);
  if (!r) {
    say(gold ? '황금 상자가 없어요. 10스테이지마다 받아요' : '떡 상자가 없어요. 3·6·9번째 스테이지를 처음 깨면 받아요');
    return;
  }
  game.unbox = { ...r, t0: game.time };
  sfx(r.item.rarity === 'legend' || r.item.rarity === 'epic' ? 'unlock' : 'levelup');
  vibrate([40, 40, 80]);
  const gs = checkGifts(game.meta);
  if (gs.length) game.toastQueue = gs.map(giftText);
}

// 꾸미기 화면: 오늘의 시루 받기, 상자 열기, 꾸미기 입기/벗기
function updateCloset() {
  if (game.autoOpen) { // 클리어 화면에서 '상자 바로 열기'로 왔어요
    const gold = game.autoOpen === 'gold';
    game.autoOpen = null;
    startUnbox(gold);
    return;
  }
  if (game.unbox) { // 상자 연출 중: 충분히 보여 준 뒤 누르면 닫혀요
    if (game.time - game.unbox.t0 > 1.5 && (input.clicks.length || input.wasPressed('Enter', 'Escape', 'Space'))) {
      game.unbox = null;
      if (game.toastQueue && game.toastQueue.length) say(game.toastQueue.shift(), 4);
    }
    return;
  }
  let back = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, CLOSET_LAYOUT.back)) back = true;
    else if (hitCircle(c, CLOSET_LAYOUT.pagePrev)) game.closetPage = Math.max(0, game.closetPage - 1);
    else if (hitCircle(c, CLOSET_LAYOUT.pageNext)) game.closetPage = Math.min(CLOSET_PAGES - 1, game.closetPage + 1);
    else if (hitRect(c, CLOSET_LAYOUT.dailyBtn)) {
      const r = claimDaily(game.meta);
      if (r) {
        sfx('card');
        vibrate(40);
        say(`${r.gold && !r.normal ? '황금 상자' : r.normal ? '떡 상자' : '상자'}를 받았어요!${r.bonus ? ` (연속 ${r.day}일 보너스로 황금 상자 +1!)` : ''}`, 3.5);
      } else say('오늘은 이미 받았어요. 내일 또 만나요!');
    } else if (hitRect(c, CLOSET_LAYOUT.box)) startUnbox(false);
    else if (hitRect(c, CLOSET_LAYOUT.gold)) startUnbox(true);
    else {
      const items = pageItems(game.closetPage);
      for (const cell of CLOSET_LAYOUT.cells) {
        const item = items[cell.slot];
        if (item && hitRect(c, cell) && equipCosmetic(game.meta, item.id)) sfx('click');
      }
    }
  }
  if (back) {
    input.cancelPointer();
    game.state = game.closetFrom === 'clear' ? 'clear' : 'title';
  }
}

function openSettings(from) {
  game.settingsFrom = from;
  game.state = 'settings';
  input.cancelPointer();
}

// 백업 코드 복사(클립보드가 안 되면 코드를 띄워서 직접 복사)
async function copyBackupCode() {
  const code = exportCode(game.meta);
  try {
    await navigator.clipboard.writeText(code);
    say('백업 코드를 복사했어요! 메모장이나 카톡 "나에게"에 붙여 두세요', 3.5);
  } catch {
    window.prompt('아래 코드를 전부 선택해서 복사해 두세요', code);
    say('백업 코드를 확인했어요', 2.5);
  }
}

// 백업 코드로 기록 되살리기
function restoreBackupCode() {
  const code = window.prompt('복사해 둔 백업 코드를 붙여 넣어 주세요');
  if (code === null) return;
  const m = importCode(code);
  if (!m) {
    say('코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요', 3.5);
    return;
  }
  const ok = window.confirm(`이 코드로 기록을 바꿀까요?\n클리어 ${m.cleared}스테이지 · 장비 ${totalGearLevels(m)}레벨\n지금 기록은 사라져요.`);
  if (!ok) return;
  Object.assign(game.meta, m);
  saveMeta(game.meta);
  game.stage = Math.max(1, Math.min(game.meta.cleared + 1, game.meta.stage));
  if (!skinOpen(game.meta, SKINS[game.skinIndex])) game.skinIndex = 0;
  say('기록을 되살렸어요!', 3);
}

function updateSettings() {
  const L = SETTINGS_LAYOUT;
  let back = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, L.back)) back = true;
    else if (availableLangs().length > 1 && hitRect(c, L.lang)) { // 언어 바꾸기(번역표가 채워진 언어끼리 돌아가요)
      const list = availableLangs();
      setLang(list[(list.findIndex((x) => x.id === getLang()) + 1) % list.length].id);
    } else if (hitRect(c, L.music)) setMusicOn(!audio.musicOn);
    else if (hitRect(c, L.sfx)) {
      setSfxOn(!audio.sfxOn);
      sfx('click');
    } else if (hitRect(c, L.vib)) {
      if (vibSupported()) setVibOn(!haptics.on);
      else say('이 기기는 진동을 지원하지 않아요');
    } else if (hitRect(c, L.wear)) {
      game.showGear = !game.showGear;
      saveShowGear(game.showGear);
    } else if (hitRect(c, L.big)) {
      uiPrefs.big = !uiPrefs.big;
      saveBigText(uiPrefs.big);
    } else if (hitRect(c, L.calm)) {
      uiPrefs.calm = !uiPrefs.calm;
      saveCalm(uiPrefs.calm);
    } else if (hitRect(c, L.credits)) {
      game.state = 'credits';
      input.cancelPointer();
    } else if (hitRect(c, L.tutorial)) {
      game.tutorialDone = false;
      saveTutorialDone(false);
      say('다음 판 처음에 안내가 다시 나와요');
    } else if (hitRect(c, L.exportBtn)) copyBackupCode();
    else if (hitRect(c, L.importBtn)) restoreBackupCode();
  }
  if (back) {
    input.cancelPointer();
    game.state = game.settingsFrom === 'paused' ? 'paused' : 'title';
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
  // 성능 시험(주소 끝에 ?debug 를 붙였을 때만): F2 로 적 100마리
  if (DEBUG && input.wasPressed('F2')) {
    for (let i = 0; i < 100; i++) spawnEnemy(game, i % 3 === 0 ? 'spore' : 'blob');
  }

  // 특수 스킬: 1·2·3 키(스페이스 = 첫 스킬) 또는 화면 버튼
  handleSkillInput();
  game.runTime += dt;
  checkStageEvents();
  updateHints(dt);
  if (game.player.spicyTimer > 0 && Math.random() < dt * 12) {
    addSpark(game, game.player.x + (Math.random() - 0.5) * 40, game.player.y - 10, '#ff8a5c', 1, 70, 3.5, 0.5);
  }
  if (game.banner && (game.banner.t -= dt) <= 0) game.banner = null;
  updatePlayer(game, dt, input);
  updateCamera(game.cam, game.player, dt);

  rebuildGrid();
  updateSpawning(game, dt);
  updateEnemies(game, dt);
  updateEnemyShots(game, dt);
  updateHazards(game, dt);
  game.enemies.sweep();

  rebuildGrid();
  updateWeapons(game, dt);
  updateBullets(game, dt);
  checkPlayerHits(game);
  checkEnemyShots(game);
  checkHazards(game);
  updateItems(game, dt);
  game.enemies.sweep();
  game.bullets.sweep();
  updateGems(game, dt);
  updateSkills(game, dt);

  game.freezeTimer = Math.max(0, game.freezeTimer - dt);
  game.slowTimer = Math.max(0, game.slowTimer - dt);

  if (game.player.hp <= 0) {
    recordProgress();
    endTutorial();
    vibrate(220);
    game.state = 'gameover';
    sfx('gameover');
    return;
  }

  // 스테이지 보스를 쓰러뜨렸으면 클리어!
  if (game.stageCleared) {
    finishStage();
    return;
  }

  // 경험치가 차서 레벨업했으면 강화 카드 고르기(그다음 특수 강화 카드)
  if (game.pendingLevelUps > 0) openCards('level');
  else if (game.pendingSpecial > 0) openCards('special');
}

// 레벨이 오를 때마다 보스 등장 확인: 레벨 10마다 작은 왕곰팡이, 상한 레벨(또는 10분)에 스테이지 보스
function checkStageEvents() {
  while (game.bossCheckLevel < game.level) {
    game.bossCheckLevel++;
    const lv = game.bossCheckLevel;
    if (miniBossLevels(current.cap).includes(lv)) game.bossQueue.push('mini');
    if (lv >= current.cap && !game.stageBossQueued) {
      game.bossQueue.push('stage');
      game.stageBossQueued = true;
    }
  }
  if (!game.stageBossQueued && game.runTime >= CONFIG.stage.timeLimit) {
    game.bossQueue.push('stage');
    game.stageBossQueued = true;
    game.banner = { text: '시간이 다 됐어요!', color: '#c0507a', t: CONFIG.boss.bannerTime };
  }
}

// 스테이지 클리어: 별(1~3) 계산 → 별이 늘면 포인트 차액 지급 → 새로 열린 스킨·요리 안내 → 클리어 화면
function finishStage() {
  const m = game.meta;
  const stage = game.stage;
  const d = decadeOf(stage);
  const stars = starsFor(stage, game.runTime, game.hits);
  const oldStars = starsOf(m, stage);
  const before = pointsLeft(m);
  const openedBefore = m.cleared;
  if (stars > oldStars) m.stars[stage] = stars;
  const boxes = oldStars === 0 ? grantStageBox(m, stage) : { normal: 0, gold: 0 }; // 처음 클리어하는 3·6·9번째(떡 상자), 10의 배수(황금 상자)
  m.cleared = Math.max(m.cleared, stage);
  const gifts = checkGifts(m); // 기념 선물
  const gained = pointsLeft(m) - before;
  const ending = stage >= CONFIG.stage.count;
  m.stage = ending ? stage : Math.min(CONFIG.stage.count, stage + 1);
  saveMeta(m);
  recordProgress();
  clearAllEnemies(game);
  // 이번에 새로 열린 스킨(화려한 봉인 해제 연출을 먼저 보여줘요)
  const unlocks = [];
  game.unlockQueue = SKINS.filter((sk) => sk.unlock > openedBefore && sk.unlock <= m.cleared);
  for (const sk of game.unlockQueue) unlocks.push(`새 떡이 열렸어요: ${sk.name}!`);
  game.clearInfo = {
    stage, stars, oldStars, gained, ending, level: game.level, time: game.runTime, kills: game.kills, hits: game.hits,
    parTime: parTime(stage), parHits: CONFIG.stage.parHits[d], unlocks, boxes, gifts: gifts.map(giftText), t0: game.time,
  };
  endTutorial();
  sfx('levelup');
  vibrate([60, 60, 60, 60, 160]);
  if (game.unlockQueue.length) startUnlockFx();
  else game.state = 'clear';
  input.cancelPointer();
}

// 스킨 봉인 해제 연출 시작(소리·진동은 '번쩍'하는 순간에 맞춰요)
function startUnlockFx() {
  game.unlockT0 = game.time;
  game.unlockSfx = false;
  game.state = 'unlock';
}

function updateUnlock() {
  const age = game.time - game.unlockT0;
  if (!game.unlockSfx && age > 1.1) {
    game.unlockSfx = true;
    sfx('unlock');
    vibrate([40, 40, 40, 40, 120]);
  }
  if (age > 2.2 && (input.clicks.length || input.wasPressed('Enter', 'Space', 'Escape'))) {
    game.unlockQueue.shift();
    input.cancelPointer();
    if (game.unlockQueue.length) startUnlockFx();
    else {
      game.state = 'clear';
      game.clearInfo.t0 = game.time; // 클리어 화면의 별 연출은 이때부터
    }
  }
}

// 첫 플레이 안내는 한 판을 마치면 끝나요
function endTutorial() {
  game.hint = null;
  if (!game.tutorialDone) {
    game.tutorialDone = true;
    saveTutorialDone(true);
  }
}

// 첫 플레이 안내 말풍선(처음 한 판 동안만): 움직이기 → 경험치 → 스킬 버튼
function updateHints(dt) {
  if (game.hint && (game.hint.t -= dt) <= 0) game.hint = null;
  if (game.tutorialDone) return;
  const t = game.runTime;
  const show = (text, secs) => {
    game.hint = { text, t: secs };
    game.hintStep++;
  };
  if (game.hintStep === 0 && t > 0.8) {
    show(input.usingTouch ? '화면 아래를 누른 채 끌면 움직여요 (톡 터치하면 그곳으로)' : '방향키 · WASD · 마우스로 움직여요', 6);
  } else if (game.hintStep === 1 && t > 10) {
    show('곰팡이를 잡으면 구슬이 나와요. 먹으면 레벨업!', 5);
  } else if (game.hintStep === 2 && game.player.skills.length > 0) {
    show(input.usingTouch ? '화면 아래 둥근 버튼으로 스킬을 써요!' : '1 · 2 · 3 · 4 키로 스킬을 써요!', 6);
  }
}

function openGear(from) {
  game.gearFrom = from;
  game.gearFlash = null;
  game.state = 'gear';
  input.cancelPointer();
}

// ---------------- 레벨업 카드 ----------------
// 이번에 고르는 카드 뽑기: 특수 카드(작은 왕곰팡이 보상) / 스킬 해금 레벨이면 스킬 카드 / 아니면 일반 카드
function rollForLevel() {
  if (game.cardMode === 'special') {
    rollSpecialChoices(game.choices);
    return;
  }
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

function openCards(mode) {
  game.cardMode = mode;
  if (mode === 'level') {
    levelUpEffects(game);
    const pl = game.player;
    if (pl.levelBarrier > 0) pl.barrier = Math.min(barrierMax(pl), pl.barrier + (pl.maxHp * pl.levelBarrier) / 100); // 레벨업 방패 카드
    recordProgress();
  } else {
    sfx('levelup');
  }
  game.choices.length = 0;
  rollForLevel();
  game.levelupTimer = CONFIG.xp.levelUpLockout;
  input.cancelPointer(); // 손가락을 떼지 않은 채로 카드가 눌리는 것 방지
  game.state = 'levelup';
}

// 계열 보너스가 새로 열렸을 때: 가운데 안내 글자 + 아래 말풍선으로 효과를 알려요
function announceSynergy(o) {
  const c = CONFIG.synergy.classes[o.cls];
  game.banner = { text: `${c.name} ${o.level}단계 열림!`, color: c.color, t: CONFIG.boss.bannerTime, icon: '' };
  game.hint = { text: bonusText(o.cls, o.level), t: 5.5 };
  sfx('unlock');
  vibrate([30, 30, 60]);
}

function chooseCard(index) {
  const card = game.choices[index];
  if (!card) return;
  applyUpgrade(game, card);
  for (const o of updateSynergy(game.player)) announceSynergy(o);
  sfx('card');
  const special = game.cardMode === 'special';
  if (special) game.pendingSpecial--;
  else game.pendingLevelUps--;
  const more = special ? game.pendingSpecial > 0 : game.pendingLevelUps > 0;
  input.cancelPointer();
  game.choices.length = 0;
  if (more) {
    rollForLevel();
    game.levelupTimer = CONFIG.xp.levelUpLockout;
  } else {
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

// 스테이지 클리어 화면: 다음 스테이지 / 장비 강화 / 타이틀
function updateClear() {
  if (input.clicks.length) sfx('click');
  const info = game.clearInfo;
  let next = !info.ending && input.wasPressed('Enter', 'NumpadEnter');
  let toTitle = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (!info.ending && hitRect(c, CLEAR_LAYOUT.next)) next = true;
    else if (info.stars < 3 && hitRect(c, CLEAR_LAYOUT.retry)) {
      game.stage = info.stage;
      startRun();
      return;
    }
    else if (info.boxes && (info.boxes.normal || info.boxes.gold) && hitRect(c, CLEAR_LAYOUT.openBox)) {
      openCloset('clear', info.boxes.gold ? 'gold' : 'normal');
      return;
    } else if (hitRect(c, CLEAR_LAYOUT.gear)) {
      openGear('clear');
      return;
    } else if (hitRect(c, CLEAR_LAYOUT.title)) toTitle = true;
  }
  if (next) {
    game.stage = Math.min(CONFIG.stage.count, info.stage + 1);
    startRun();
  } else if (toTitle) {
    game.stage = Math.min(maxStage(), game.meta.stage);
    input.cancelPointer();
    game.state = 'title';
  }
}

// 떡 장비 강화 화면: 포인트로 + / −, 전체 초기화, 장비 입히기 켜기/끄기
function updateGear(dt) {
  if (game.gearFlash) game.gearFlash.t -= dt;
  if (game.resetArm > 0) game.resetArm -= dt;
  let back = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, GEAR_LAYOUT.back)) {
      back = true;
      continue;
    }
    if (hitRect(c, GEAR_LAYOUT.wear)) {
      game.showGear = !game.showGear;
      saveShowGear(game.showGear);
      continue;
    }
    if (hitRect(c, GEAR_LAYOUT.reset)) {
      if (game.resetArm > 0) { // 두 번째 누름: 전부 되돌리기
        resetGear(game.meta);
        game.resetArm = 0;
        sfx('card');
      } else {
        game.resetArm = 3;
      }
      continue;
    }
    game.resetArm = 0;
    for (const row of GEAR_LAYOUT.rows) {
      if (hitRect(c, row.buy)) {
        if (buyGear(game.meta, row.id)) {
          sfx('card');
          game.gearFlash = { id: row.id, t: 0.35 };
        } else sfx('click');
      } else if (hitRect(c, row.sell)) {
        if (sellGear(game.meta, row.id)) {
          sfx('click');
          game.gearFlash = { id: row.id, t: 0.35 };
        }
      }
    }
  }
  if (back) {
    input.cancelPointer();
    game.state = game.gearFrom === 'clear' ? 'clear' : 'title';
  }
}

function updatePaused() {
  if (input.clicks.length) sfx('click');
  let resume = input.wasPressed('KeyP');
  let toTitle = input.wasPressed('Escape');
  for (const c of input.clicks) {
    if (hitRect(c, PAUSE_LAYOUT.resume)) resume = true;
    else if (hitRect(c, PAUSE_LAYOUT.title)) toTitle = true;
    else if (hitRect(c, PAUSE_LAYOUT.settings)) {
      openSettings('paused');
      return;
    }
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
    case 'clear': updateClear(); break;
    case 'stages': updateStages(); break;
    case 'settings': updateSettings(); break;
    case 'closet': updateCloset(); break;
    case 'welcome': updateWelcome(); break;
    case 'credits':
      if (input.wasPressed('Escape', 'Enter') || input.clicks.length) {
        input.cancelPointer();
        game.state = 'settings';
      }
      break;
    case 'unlock': updateUnlock(); break;
    case 'gear': updateGear(dt); break;
    case 'gameover': updateGameOver(); break;
    default: break;
  }
  if (game.state === 'play' || game.state === 'gameover') updateEffects(game, dt);
  if (game.toast && (game.toast.t -= dt) <= 0) game.toast = null;
  updateMusic();

  // 게임 좌표(540×960) → 캔버스 픽셀
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'gear') drawGear(ctx, game);
  else if (game.state === 'stages') drawStageSelect(ctx, game);
  else if (game.state === 'settings') drawSettings(ctx, game);
  else if (game.state === 'closet') drawCloset(ctx, game);
  else if (game.state === 'welcome') drawWelcome(ctx, game);
  else if (game.state === 'credits') drawCredits(ctx);
  else if (game.state === 'unlock') drawUnlock(ctx, game);
  else {
    drawGame(ctx, game);
    if (game.state === 'clear') drawClear(ctx, game);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// 개발 중 확인용: 주소 끝에 ?debug 를 붙이면 콘솔에서 game 으로 상태를 볼 수 있고,
// 화면 없이 게임 규칙만 한 걸음씩 돌려 볼 수도 있어요(예: __dbg.step(1/60))
// ---------------- 뒤로 가기(안드로이드 뒤로 버튼·브라우저 뒤로) ----------------
//  게임 중이면 일시정지, 일시정지 중이면 계속하기, 다른 화면이면 한 단계 뒤로, 시작 화면에서는 두 번 눌러야 종료돼요.
let backArmedAt = -9999;
history.replaceState({ chal: 0 }, '');
history.pushState({ chal: 1 }, '');

function pressKey(code) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code }));
  setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code })), 60);
}

window.addEventListener('popstate', () => {
  const s = game.state;
  if (s === 'title' && !game.guide) {
    if (performance.now() - backArmedAt < 2000) {
      history.back(); // 두 번째: 정말 나가요
      return;
    }
    backArmedAt = performance.now();
    say('한 번 더 누르면 종료돼요', 2);
    history.pushState({ chal: 1 }, '');
    return;
  }
  history.pushState({ chal: 1 }, ''); // 다음 뒤로 가기도 가로채요
  if (s === 'play') game.state = 'paused';
  else if (s === 'paused') game.state = 'play';
  else if (s === 'levelup') return; // 카드를 고르는 중에는 무시
  else pressKey('Escape'); // 설정·장비·꾸미기·스테이지 고르기·도움말 …: 기존 '뒤로' 동작
  input.cancelPointer();
});

if (DEBUG) {
  window.game = game;
  window.__dbg = { startRun, step: (dt) => updatePlay(dt), chooseCard, levelUpStep: (dt) => updateLevelUp(dt), finishStage };
}
