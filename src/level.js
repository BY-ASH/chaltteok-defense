// 레벨(스테이지) 진행과 난이도 공식
// 숫자 자체는 config.js 의 level / spawn 항목에서 바꿔요.
import { CONFIG } from './config.js';

const L = CONFIG.level;
const S = CONFIG.spawn;

// 레벨 N을 클리어하기 위해 버텨야 하는 시간
export function levelDuration(level) {
  return Math.min(L.maxDuration, L.baseDuration + L.durationPerLevel * (level - 1));
}

// 적 등장 간격(레벨이 오를수록 짧아짐)
export function spawnInterval(level) {
  return Math.max(S.minInterval, S.baseInterval * S.intervalDecay ** (level - 1));
}

// 한 번에 등장하는 적 수
export function spawnBatch(level) {
  return Math.floor(S.batchBase + S.batchPerLevel * (level - 1));
}

export function enemySpeedMultiplier(level) {
  return 1 + S.speedPerLevel * (level - 1);
}

export function enemyHpMultiplier(level) {
  return 1 + S.hpPerLevel * (level - 1);
}

// 레벨 시간 흐르게 하기. 클리어 시간이 되면 true
export function updateLevelTimer(game, dt) {
  game.levelTime += dt;
  return game.levelTime >= levelDuration(game.level);
}

export function levelTimeLeft(game) {
  return Math.max(0, levelDuration(game.level) - game.levelTime);
}
