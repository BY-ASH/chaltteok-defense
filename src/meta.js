// 영구 능력치(스탯 5 + 장비 5), 별점·포인트 계산, 스킨·요리 봉인, 떡에게 적용.
// 숫자(레벨당 오르는 값)는 config.js 의 meta / stage / dishes 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { saveMeta } from './storage.js';
import { decadeOf } from './stage.js';

const M = CONFIG.meta;
export const GEAR_ITEMS = M.items;
export const DISHES = CONFIG.dishes;

export function gearLevel(meta, id) {
  return Math.max(0, Math.min(M.maxLevel, Math.floor(meta.gear[id]) || 0));
}

// 글자에 넣을 값(소수점 정리). 예) 힘 Lv 3 → 4.5
export function gearValue(item, level) {
  const v = item.per * level;
  return Number.isInteger(v) ? v : Math.round(v * 100) / 100;
}

export function gearText(item, level) {
  return item.text.replace('{v}', gearValue(item, level));
}

export function totalGearLevels(meta) {
  return GEAR_ITEMS.reduce((s, it) => s + gearLevel(meta, it.id), 0);
}

// ---------------- 별과 포인트 ----------------
export function starsOf(meta, stage) {
  return meta.stars[stage] || 0;
}

export function totalStars(meta) {
  return Object.keys(meta.stars).reduce((s, k) => s + meta.stars[k], 0);
}

// 별로 번 포인트 - 장비에 쓴 포인트
export function pointsLeft(meta) {
  let earned = 0;
  for (const k of Object.keys(meta.stars)) earned += CONFIG.stage.starPoints[meta.stars[k]] || 0;
  return Math.max(0, earned - totalGearLevels(meta) * M.cost);
}

// 이번 클리어의 별 수(1~3): 기준 시간 안이면 ★2, 거기에 맞은 횟수까지 적으면 ★3
export function starsFor(stage, time, hits) {
  const d = decadeOf(stage);
  if (time > CONFIG.stage.parTime[d]) return 1;
  return hits <= CONFIG.stage.parHits[d] ? 3 : 2;
}

// ---------------- 열림 여부 ----------------
export function isStageOpen(meta, stage) {
  return stage <= meta.cleared + 1;
}

export function skinOpen(meta, skin) {
  return meta.cleared >= (skin.unlock || 0);
}

export function dishOpen(meta, dish) {
  return meta.cleared >= dish.unlock;
}

// ---------------- 포인트로 올리기 / 내리기 / 초기화 ----------------
export function buyGear(meta, id) {
  if (!GEAR_ITEMS.some((it) => it.id === id)) return false;
  if (gearLevel(meta, id) >= M.maxLevel || pointsLeft(meta) < M.cost) return false;
  meta.gear[id] = gearLevel(meta, id) + 1;
  saveMeta(meta);
  return true;
}

// 한 칸 내리기(쓴 포인트는 그대로 돌아와요)
export function sellGear(meta, id) {
  const lv = gearLevel(meta, id);
  if (lv <= 0) return false;
  if (lv === 1) delete meta.gear[id];
  else meta.gear[id] = lv - 1;
  saveMeta(meta);
  return true;
}

export function resetGear(meta) {
  meta.gear = {};
  saveMeta(meta);
}

// ---------------- 새 판을 시작할 때 떡에게 적용(createPlayer 가 부름) ----------------
export function applyGear(p, meta) {
  const lv = (id) => gearLevel(meta, id);
  const per = (id) => GEAR_ITEMS.find((it) => it.id === id).per * lv(id);
  p.damageMul += per('str') / 100;
  p.speed *= 1 + per('agi') / 100;
  p.maxHp += per('vit');
  p.hp = p.maxHp;
  p.crit = Math.min(0.6, p.crit + per('luck') / 100);
  p.luck = lv('luck'); // 좋은 카드(희귀·영웅)가 나올 확률에 더해져요
  p.xpMul += per('wis') / 100;
  p.barrier = Math.min(p.maxHp * CONFIG.player.barrierMaxRatio, (p.maxHp * per('hat')) / 100);
  p.armor = Math.min(0.6, p.armor + per('shirt') / 100);
  p.regen += per('pants');
  p.pickupRange += per('shoes');
  p.fireRateMul += per('weapon') / 100;
}

// 오늘의 떡 요리 효과(한 판 동안)
export function applyDish(p, dish) {
  if (!dish) return;
  if (dish.hp) {
    p.maxHp += dish.hp;
    p.hp = p.maxHp;
  }
  if (dish.barrierPct) p.barrier = Math.min(p.maxHp * CONFIG.player.barrierMaxRatio, p.barrier + (p.maxHp * dish.barrierPct) / 100);
  if (dish.dmg) p.damageMul += dish.dmg / 100;
  if (dish.crit) p.crit = Math.min(0.6, p.crit + dish.crit / 100);
  if (dish.xp) p.xpMul += dish.xp / 100;
  if (dish.speedPct) p.speed *= 1 + dish.speedPct / 100;
  if (dish.pickup) p.pickupRange += dish.pickup;
  if (dish.armor) p.armor = Math.min(0.6, p.armor + dish.armor / 100);
  if (dish.regen) p.regen += dish.regen;
}
