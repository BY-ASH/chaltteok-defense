// 시작 화면·스테이지 고르기·꾸미기·환영·설정·도움말 화면의 업데이트(클릭 처리)
import { CONFIG } from './config.js';
import { checkGifts, giftText, openBox, equipCosmetic, claimDaily, isStageOpen, skinOpen, totalGearLevels } from './meta.js';
import { decadeOf } from './stage.js';
import { WORLD } from './world.js';
import { themeIndex } from './themes.js';
import { STAGES_LAYOUT } from './stageUi.js';
import { uiPrefs } from './uiKit.js';
import { SETTINGS_LAYOUT } from './settingsUi.js';
import { CLOSET_LAYOUT, pageItems, PAGES as CLOSET_PAGES } from './closetUi.js';
import { availableLangs, getLang, setLang } from './i18n.js';
import { haptics, setVibOn, vibSupported, vibrate } from './haptics.js';
import { TITLE_LAYOUT, titleButtons } from './render.js';
import { SKINS } from './skins/index.js';
import { GUIDE_LAYOUT, guidePages } from './guideUi.js';
import { audio, setMusic, setMusicOn, setSfxOn, sfx } from './audio.js';
import { saveMeta, exportCode, importCode, saveShowGear, saveBigText, saveCalm, saveTutorialDone } from './storage.js';
import { PAGES, changeSkin, changeStage, ctx, game, hitCircle, hitRect, input, say, startRun } from './gameState.js';
import { continueRun } from './playFlow.js';
import { openGear } from './playFlow.js';

// ---------------- 상태별 업데이트 ----------------
// 이야기·설명서가 열려 있을 때의 입력: ◀ ▶ 쪽 넘기기, 닫기
export function updateGuide() {
  const g = game.guide;
  const last = guidePages(ctx, g.kind).length - 1;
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
export function stageTrack(stage) {
  return WORLD.music[themeIndex(stage)] || 'main';
}

// 상황에 맞는 음악 고르기: 보스가 있으면 긴장되는 곡, 일시정지·카드 선택 중엔 작게, 게임오버엔 조용히
export function updateMusic() {
  const s = game.state;
  if (s === 'gameover') setMusic(null);
  else if (s === 'play' || s === 'levelup' || s === 'paused') {
    setMusic(game.boss && game.boss.alive ? 'boss' : stageTrack(game.stage), s !== 'play'); // 보스가 있으면 보스곡, 아니면 배경 테마별 곡
  } else setMusic('main', s === 'gear' || s === 'clear' || s === 'settings' || s === 'stages' || s === 'closet' || s === 'unlock' || s === 'welcome');
}

export function updateTitle() {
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
  const L = titleButtons(game);
  const enter = input.wasPressed('Enter', 'NumpadEnter');
  let resume = enter && !!game.savedRun;
  let start = enter && !game.savedRun;
  for (const c of input.clicks) {
    if (hitCircle(c, TITLE_LAYOUT.prev)) changeSkin(-1);
    else if (hitCircle(c, TITLE_LAYOUT.next)) changeSkin(1);
    else if (hitCircle(c, TITLE_LAYOUT.stagePrev)) changeStage(-1);
    else if (hitCircle(c, TITLE_LAYOUT.stageNext)) changeStage(1);
    else if (hitRect(c, TITLE_LAYOUT.stageJump)) openStages();
    else if (hitCircle(c, TITLE_LAYOUT.settings)) openSettings('title');
    else if (hitRect(c, TITLE_LAYOUT.closet)) openCloset('title');
    else if (hitRect(c, L.gear)) openGear('title');
    else if (L.resume && hitRect(c, L.resume)) resume = true;
    else if (hitRect(c, L.start)) start = true;
    else if (hitCircle(c, TITLE_LAYOUT.help)) game.guide = { kind: 'quick', page: 0 };
  }
  if (game.guide || game.state !== 'title') return; // 방금 다른 화면을 열었으면 이번 프레임엔 시작하지 않아요
  if (resume) {
    if (input.usingTouch) enterFullscreen();
    continueRun();
    return;
  }
  if (start) {
    const sk = SKINS[game.skinIndex];
    if (!skinOpen(game.meta, sk)) { // 봉인된 떡으로는 시작할 수 없어요
      say(`아직 봉인된 떡이에요! 스테이지 ${sk.unlock} 클리어하면 열려요`);
      return;
    }
    if (input.usingTouch) enterFullscreen();
    startRun();
  }
}

export function openStages() {
  game.stagePage = decadeOf(game.stage);
  game.state = 'stages';
  input.cancelPointer();
}

export function updateStages() {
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

export function openCloset(from = 'title', auto = null) {
  game.unbox = null;
  game.closetFrom = from;
  game.autoOpen = auto;
  game.state = 'closet';
  input.cancelPointer();
}

export function updateWelcome() {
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
export function startUnbox(gold) {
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
export function updateCloset() {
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

export function openSettings(from) {
  game.settingsFrom = from;
  game.state = 'settings';
  input.cancelPointer();
}

// 백업 코드 복사(클립보드가 안 되면 코드를 띄워서 직접 복사)
export async function copyBackupCode() {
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
export function restoreBackupCode() {
  const code = window.prompt('복사해 둔 백업 코드를 붙여 넣어 주세요');
  if (code === null) return;
  const m = importCode(code);
  if (!m) {
    say('코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요', 3.5);
    return;
  }
  const ok = window.confirm(`이 코드로 기록을 바꿀까요?\n클리어 ${m.cleared}스테이지 · 장비 ${totalGearLevels(m)}레벨\n지금 기록은 사라져요.`);
  if (!ok) return;
  const bought = game.meta.purchases; // 이 기기의 구매 기록은 그대로
  Object.assign(game.meta, m);
  game.meta.purchases = bought;
  saveMeta(game.meta);
  game.stage = Math.max(1, Math.min(game.meta.cleared + 1, game.meta.stage));
  if (!skinOpen(game.meta, SKINS[game.skinIndex])) game.skinIndex = 0;
  say('기록을 되살렸어요!', 3);
}

export function updateSettings() {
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
export function enterFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => screen.orientation?.lock?.('portrait')).catch(() => {});
    }
  } catch {
    /* 무시 */
  }
}
