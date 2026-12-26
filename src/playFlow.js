// 플레이 중 흐름: 업데이트, 스테이지 클리어, 레벨업 카드, 일시정지, 장비·클리어·게임오버 화면
import { CONFIG } from './config.js';
import { updateCamera } from './camera.js';
import { updatePlayer, checkPlayerHits, checkEnemyShots, checkHazards, barrierMax } from './player.js';
import { updateSynergy, bonusText } from './synergy.js';
import { updateSpawning, updateEnemies, updateEnemyShots, updateHazards, spawnEnemy, clearAllEnemies } from './enemies.js';
import { updateWeapons, updateBullets } from './weapons/index.js';
import { updateItems } from './items.js';
import { addSpark } from './effects.js';
import { updateGems, levelUpEffects } from './xp.js';
import { rollChoices, rollSkillChoices, rollSpecialChoices, applyUpgrade } from './upgrades.js';
import { updateSkills, useSkill } from './skills/index.js';
import { current, miniBossLevels, parTime } from './stage.js';
import { buyGear, sellGear, resetGear, starsFor, grantStageBox, checkGifts, giftText, starsOf, pointsLeft } from './meta.js';
import { decadeOf } from './stage.js';
import { vibrate } from './haptics.js';
import { GEAR_LAYOUT, CLEAR_LAYOUT } from './gearUi.js';
import { HUD_LAYOUT, PAUSE_LAYOUT, GAMEOVER_LAYOUT, LEVELUP_LAYOUT, SKILL_LAYOUT } from './render.js';
import { SKINS } from './skins/index.js';
import { sfx } from './audio.js';
import { saveMeta, saveShowGear, saveTutorialDone } from './storage.js';
import { DEBUG, game, hitCircle, hitRect, input, maxStage, rebuildGrid, recordProgress, startRun, saveProgressNow, endSavedRun, resumeRun } from './gameState.js';
import { openCloset, openSettings } from './screens.js';

// 일시정지 버튼(화면 위쪽 Ⅱ)을 눌렀는지
export function pauseButtonTapped() {
  for (const c of input.clicks) {
    if (hitCircle(c, HUD_LAYOUT.pause)) {
      input.cancelPointer();
      return true;
    }
  }
  return false;
}

export const SKILL_KEYS = [['Digit1', 'Numpad1', 'Space'], ['Digit2', 'Numpad2'], ['Digit3', 'Numpad3'], ['Digit4', 'Numpad4']];

export function handleSkillInput() {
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

export function updatePlay(dt) {
  if (input.wasPressed('KeyP') || input.blurred || pauseButtonTapped()) {
    game.state = 'paused';
    saveProgressNow();
    return;
  }
  game.saveTimer += dt;
  if (game.saveTimer >= CONFIG.resume.autosaveEvery) {
    game.saveTimer = 0;
    saveProgressNow();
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

  // 스테이지 보스를 쓰러뜨렸으면 클리어! (같은 순간에 떡도 쓰러졌다면 클리어로 인정해요)
  if (game.stageCleared) {
    game.player.hp = Math.max(1, game.player.hp);
    finishStage();
    return;
  }

  if (game.player.hp <= 0) {
    recordProgress();
    endTutorial();
    vibrate(220);
    game.state = 'gameover';
    endSavedRun();
    sfx('gameover');
    return;
  }

  // 경험치가 차서 레벨업했으면 강화 카드 고르기(그다음 특수 강화 카드)
  if (game.pendingLevelUps > 0) openCards('level');
  else if (game.pendingSpecial > 0) openCards('special');
}

// 레벨이 오를 때마다 보스 등장 확인: 레벨 10마다 작은 왕곰팡이, 상한 레벨(또는 10분)에 스테이지 보스
export function checkStageEvents() {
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
export function finishStage() {
  const m = game.meta;
  const stage = game.stage;
  endSavedRun(); // 클리어한 판은 이어 할 것이 없어요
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
export function startUnlockFx() {
  game.unlockT0 = game.time;
  game.unlockSfx = false;
  game.state = 'unlock';
}

export function updateUnlock() {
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
export function endTutorial() {
  game.hint = null;
  if (!game.tutorialDone) {
    game.tutorialDone = true;
    saveTutorialDone(true);
  }
}

// 첫 플레이 안내 말풍선(처음 한 판 동안만): 움직이기 → 경험치 → 스킬 버튼
export function updateHints(dt) {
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

export function openGear(from) {
  game.gearFrom = from;
  game.gearFlash = null;
  game.state = 'gear';
  input.cancelPointer();
}

// ---------------- 레벨업 카드 ----------------
// 이번에 고르는 카드 뽑기: 특수 카드(작은 왕곰팡이 보상) / 스킬 해금 레벨이면 스킬 카드 / 아니면 일반 카드
export function rollForLevel() {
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

export function openCards(mode) {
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
  saveProgressNow();
}

// 계열 보너스가 새로 열렸을 때: 가운데 안내 글자 + 아래 말풍선으로 효과를 알려요
export function announceSynergy(o) {
  const c = CONFIG.synergy.classes[o.cls];
  game.banner = { text: `${c.name} ${o.level}단계 열림!`, color: c.color, t: CONFIG.boss.bannerTime, icon: '' };
  game.hint = { text: bonusText(o.cls, o.level), t: 5.5 };
  sfx('unlock');
  vibrate([30, 30, 60]);
}

export function chooseCard(index) {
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
  saveProgressNow();
}

// 시작 화면의 '이어 하기': 안 고른 카드가 있었으면 카드 화면부터(회복 효과는 다시 주지 않아요)
export function continueRun() {
  if (!resumeRun()) return;
  const mode = game.pendingLevelUps > 0 ? 'level' : game.pendingSpecial > 0 ? 'special' : null;
  if (!mode) return;
  game.cardMode = mode;
  game.choices.length = 0;
  rollForLevel();
  game.levelupTimer = CONFIG.xp.levelUpLockout;
  game.state = 'levelup';
}

export function updateLevelUp(dt) {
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
export function updateClear() {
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
export function updateGear(dt) {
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

export function updatePaused() {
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
    saveProgressNow(); // 판은 남겨 둬서 시작 화면에서 이어 할 수 있어요
    game.runActive = false;
    game.state = 'title';
  }
}

export function updateGameOver() {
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
export function updateBlockZones() {
  const zones = input.blockZones;
  zones.length = 0;
  if (game.state !== 'play') return;
  zones.push(HUD_LAYOUT.pause);
  for (let i = 0; i < game.player.skills.length; i++) zones.push(SKILL_LAYOUT.slots[i]);
}
