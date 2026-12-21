// 영구 능력치(스탯 5 + 장비 5): 레벨 계산, 설명 글자, 포인트로 올리기, 떡에게 적용.
// 숫자(레벨당 오르는 값)는 config.js 의 meta 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { saveMeta } from './storage.js';

const M = CONFIG.meta;
export const GEAR_ITEMS = M.items;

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

// 포인트로 한 칸 올리기. 올렸으면 true
export function buyGear(meta, id) {
  const item = GEAR_ITEMS.find((it) => it.id === id);
  if (!item) return false;
  if (gearLevel(meta, id) >= M.maxLevel || meta.points < M.cost) return false;
  meta.points -= M.cost;
  meta.gear[id] = gearLevel(meta, id) + 1;
  saveMeta(meta);
  return true;
}

export function totalGearLevels(meta) {
  return GEAR_ITEMS.reduce((s, it) => s + gearLevel(meta, it.id), 0);
}

// 새 판을 시작할 때 영구 능력치를 떡에게 넣어요(createPlayer 가 부름)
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
