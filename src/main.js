// 게임 루프와 뒤로 가기 처리(진입점). 상태·화면별 코드는 gameState / screens / playFlow 에 있어요
import { updateEffects } from './effects.js';
import { drawStageSelect } from './stageUi.js';
import { drawCredits, CREDITS_LAYOUT } from './settingsUi.js';
import { drawSettings } from './settingsUi.js';
import { drawCloset, drawWelcome } from './closetUi.js';
import { drawUnlock } from './unlockUi.js';
import { drawGear, drawClear } from './gearUi.js';
import { drawGame, drawTitle } from './render.js';
import { DEBUG, PERF, ctx, game, input, renderScale, say, startRun, saveProgressNow, hitRect } from './gameState.js';
import { updateCloset, updateMusic, updateSettings, updateStages, updateTitle, updateWelcome } from './screens.js';
import { chooseCard, finishStage, updateBlockZones, updateClear, updateGameOver, updateGear, updateLevelUp, updatePaused, updatePlay, updateUnlock } from './playFlow.js';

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
      if (input.clicks.some((c) => hitRect(c, CREDITS_LAYOUT.privacy))) {
        input.cancelPointer();
        location.href = './privacy.html'; // 개인정보 안내 페이지(돌아가기 링크가 있어요)
        break;
      }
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

// 다른 앱으로 가거나 창을 닫을 때 하던 판을 저장해요
document.addEventListener('visibilitychange', () => { if (document.hidden) saveProgressNow(); });
window.addEventListener('pagehide', saveProgressNow);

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
