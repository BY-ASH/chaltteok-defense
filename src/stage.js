// 스테이지: 지금 몇 스테이지인지, 레벨 상한, 곰팡이 강해지는 배율, 필요 경험치 배율을 들고 있어요.
// level.js(곰팡이 배율)와 xp.js(필요 경험치)가 여기 값을 읽어 가요.
import { CONFIG } from './config.js';

const S = CONFIG.stage;

export const current = { stage: 1, cap: 10, hpMul: 1, speedMul: 1, dmgMul: 1, xpMul: 1 };

// 10스테이지 묶음 번호(0부터). 1~10 → 0, 11~20 → 1 …
export function decadeOf(stage) {
  return Math.max(0, Math.min(S.count / 10 - 1, Math.floor((stage - 1) / 10)));
}

// 이 스테이지의 레벨 상한(10 / 20 / … / 100)
export function stageMaxLevel(stage) {
  return (decadeOf(stage) + 1) * S.levelStep;
}

// 작은 왕곰팡이가 나오는 레벨들(상한 10이면 5, 아니면 10마다: 상한 30 → [10, 20])
export function miniBossLevels(cap) {
  if (cap <= S.miniBossEvery) return [Math.floor(cap / 2)];
  const out = [];
  for (let l = S.miniBossEvery; l <= cap - S.miniBossEvery; l += S.miniBossEvery) out.push(l);
  return out;
}

// 이 스테이지로 설정(곰팡이 배율·경험치 배율·레벨 상한)
export function setStage(stage) {
  const n = Math.max(1, Math.min(S.count, Math.floor(stage) || 1));
  current.stage = n;
  current.cap = stageMaxLevel(n);
  current.hpMul = 1 + S.hpPerStage * (n - 1);
  current.speedMul = 1 + S.speedPerStage * (n - 1);
  current.dmgMul = 1 + S.damagePerStage * (n - 1);
  current.xpMul = S.xpMul[decadeOf(n)];
  return current;
}

setStage(1);
