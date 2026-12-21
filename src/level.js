// 난이도 공식: 살아남은 시간에 따라 곰팡이가 점점 강해지고 많아져요.
// 숫자 자체는 config.js 의 difficulty / spawn 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { current } from './stage.js';

const S = CONFIG.spawn;
// 떡의 레벨이 levelStart 를 넘은 만큼(0 이상)
const D = CONFIG.difficulty;
const over = (level) => Math.max(0, level - D.levelStart);

// 난이도 단계(1부터 시작, 시간에 따라 연속해서 올라감). 예) 45초 → 2.5
export function difficulty(runTime) {
  return 1 + runTime / CONFIG.difficulty.stepSeconds;
}

// 적 등장 간격(시간이 지날수록 짧아짐)
export function spawnInterval(runTime, level = 1) {
  const base = S.baseInterval * S.intervalDecay ** (difficulty(runTime) - 1);
  return Math.max(S.minInterval, base / (1 + D.intervalPerLevel * over(level)));
}

// 한 번에 등장하는 적 수
export function spawnBatch(runTime, level = 1) {
  const n = (S.batchBase + S.batchPerStep * (difficulty(runTime) - 1) + D.countPerLevel * over(level)) * current.countMul;
  return Math.floor(n) + (Math.random() < n - Math.floor(n) ? 1 : 0); // 소수 부분은 확률로 한 마리 더
}

export function enemySpeedMultiplier(runTime, level = 1) {
  return (1 + S.speedPerStep * (difficulty(runTime) - 1)) * (1 + Math.min(D.speedMaxBonus, D.speedPerLevel * over(level))) * current.speedMul;
}

export function enemyHpMultiplier(runTime, level = 1) {
  return (1 + S.hpPerStep * (difficulty(runTime) - 1)) * (1 + D.hpPerLevel * over(level)) * current.hpMul;
}

// 곰팡이가 주는 피해 배율(레벨에 따라서만 올라가요)
export function enemyDamageMultiplier(level = 1) {
  return (1 + Math.min(D.damageMaxBonus, D.damagePerLevel * over(level))) * current.dmgMul;
}

// 생존 시간을 "분:초"로 (예: 75 → "1:15")
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
