// 스테이지: 지금 몇 스테이지인지, 레벨 상한, 곰팡이 강해지는 배율, 필요 경험치 배율을 들고 있어요.
// level.js(곰팡이 배율)와 xp.js(필요 경험치)가 여기 값을 읽어 가요.
import { CONFIG } from './config.js';

const S = CONFIG.stage;

export const current = { stage: 1, cap: 30, hpMul: 1, speedMul: 1, dmgMul: 1, xpMul: 1 };

// 스테이지가 속한 구간 정보 { tier, from, index }
function tierOf(stage) {
  let from = 1;
  for (let i = 0; i < S.tiers.length; i++) {
    const t = S.tiers[i];
    if (stage <= t.upTo) return { tier: t, from, index: i };
    from = t.upTo + 1;
  }
  const last = S.tiers[S.tiers.length - 1];
  return { tier: last, from: last.upTo, index: S.tiers.length - 1 };
}

// 이 스테이지의 레벨 상한(30 / 50 / 100)
export function stageMaxLevel(stage) {
  return tierOf(stage).tier.maxLevel;
}

// 작은 왕곰팡이가 나오는 레벨들(예: 상한 30 → [10, 20])
export function miniBossLevels(cap) {
  const out = [];
  for (let l = S.miniBossEvery; l <= cap - S.miniBossEvery; l += S.miniBossEvery) out.push(l);
  return out;
}

// 이 스테이지로 설정(곰팡이 배율·경험치 배율·레벨 상한)
export function setStage(stage) {
  const n = Math.max(1, Math.min(S.count, Math.floor(stage) || 1));
  const { tier, from } = tierOf(n);
  const span = Math.max(1, tier.upTo - from);
  const k = (n - from) / span; // 구간 안에서 0 → 1
  current.stage = n;
  current.cap = tier.maxLevel;
  current.hpMul = 1 + S.hpPerStage * (n - 1);
  current.speedMul = 1 + S.speedPerStage * (n - 1);
  current.dmgMul = 1 + S.damagePerStage * (n - 1);
  current.xpMul = tier.xpMul[0] + (tier.xpMul[1] - tier.xpMul[0]) * k;
  return current;
}

setStage(1);
