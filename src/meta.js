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

// ---------------- 떡 상자 · 꾸미기 · 오늘의 시루 ----------------
const COS = CONFIG.cosmetics;
export const COSMETICS = COS.items;

export function cosmeticById(id) {
  return COSMETICS.find((c) => c.id === id) || null;
}

// 스테이지를 클리어했을 때 받는 상자(떡 상자 1개, 별 3개면 황금 상자도 1개)
export function grantClearBoxes(meta, stars) {
  meta.cos.boxes += 1;
  if (stars >= 3) meta.cos.gold += 1;
  return { normal: 1, gold: stars >= 3 ? 1 : 0 };
}

function pickRarity(weights) {
  const ids = Object.keys(weights);
  let roll = Math.random() * ids.reduce((s, k) => s + weights[k], 0);
  for (const id of ids) {
    roll -= weights[id];
    if (roll <= 0) return id;
  }
  return ids[0];
}

// 상자 열기. 반환 { item, isNew, gold } (상자가 없으면 null)
//  천장: 일반 상자를 pity 번 열 동안 희귀 이상이 안 나오면 다음 상자는 희귀 이상이에요.
//  같은 등급 중 아직 없는 것을 먼저 뽑아서, 가진 걸 또 뽑는 일은 그 등급을 다 모은 뒤에만 생겨요.
export function openBox(meta, gold) {
  const cos = meta.cos;
  if (gold ? cos.gold < 1 : cos.boxes < 1) return null;
  if (gold) cos.gold--;
  else cos.boxes--;
  let rarity;
  if (gold) rarity = pickRarity(COS.goldWeights);
  else if (cos.pity >= COS.pity - 1) rarity = pickRarity({ rare: COS.weights.rare, epic: COS.weights.epic });
  else rarity = pickRarity(COS.weights);
  cos.pity = rarity === 'common' ? cos.pity + 1 : 0;
  const pool = COSMETICS.filter((c) => c.rarity === rarity);
  const fresh = pool.filter((c) => !cos.owned[c.id]);
  const list = fresh.length ? fresh : pool;
  const item = list[Math.floor(Math.random() * list.length)];
  const isNew = !cos.owned[item.id];
  cos.owned[item.id] = true;
  cos.opened++;
  if (!cos.equipped) cos.equipped = item.id; // 처음 얻은 꾸미기는 바로 입혀 줘요
  saveMeta(meta);
  return { item, isNew, gold };
}

// 꾸미기 입기/벗기(이미 입고 있으면 벗어요)
export function equipCosmetic(meta, id) {
  if (!meta.cos.owned[id]) return false;
  meta.cos.equipped = meta.cos.equipped === id ? '' : id;
  saveMeta(meta);
  return true;
}

function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dailyReady(meta) {
  return meta.daily.last !== dayKey();
}

// 오늘의 시루 받기: 떡 상자 1개, 연속 3일마다 황금 상자도 1개. 어제도 받았으면 연속 접속이 이어져요.
export function claimDaily(meta) {
  if (!dailyReady(meta)) return null;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  meta.daily.streak = meta.daily.last === dayKey(yesterday) ? meta.daily.streak + 1 : 1;
  meta.daily.last = dayKey();
  meta.cos.boxes += 1;
  const bonus = meta.daily.streak % 3 === 0;
  if (bonus) meta.cos.gold += 1;
  saveMeta(meta);
  return { normal: 1, gold: bonus ? 1 : 0, streak: meta.daily.streak };
}
