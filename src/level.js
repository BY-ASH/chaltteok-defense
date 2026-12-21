// 난이도 공식: 살아남은 시간에 따라 곰팡이가 점점 강해지고 많아져요.
// 숫자 자체는 config.js 의 difficulty / spawn 항목에서 바꿔요.
import { CONFIG } from './config.js';

const S = CONFIG.spawn;

// 난이도 단계(1부터 시작, 시간에 따라 연속해서 올라감). 예) 45초 → 2.5
export function difficulty(runTime) {
  return 1 + runTime / CONFIG.difficulty.stepSeconds;
}

// 적 등장 간격(시간이 지날수록 짧아짐)
export function spawnInterval(runTime) {
  return Math.max(S.minInterval, S.baseInterval * S.intervalDecay ** (difficulty(runTime) - 1));
}

// 한 번에 등장하는 적 수
export function spawnBatch(runTime) {
  return Math.floor(S.batchBase + S.batchPerStep * (difficulty(runTime) - 1));
}

export function enemySpeedMultiplier(runTime) {
  return 1 + S.speedPerStep * (difficulty(runTime) - 1);
}

export function enemyHpMultiplier(runTime) {
  return 1 + S.hpPerStep * (difficulty(runTime) - 1);
}

// 생존 시간을 "분:초"로 (예: 75 → "1:15")
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
