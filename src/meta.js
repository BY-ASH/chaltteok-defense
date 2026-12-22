// 영구 능력치(스탯 5 + 장비 5), 별점·포인트 계산, 스킨 봉인, 떡 상자·꾸미기, 떡에게 적용.
// 숫자(레벨당 오르는 값)는 config.js 의 meta / stage / cosmetics 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { saveMeta } from './storage.js';
import { decadeOf, parTime } from './stage.js';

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
  if (time > parTime(stage)) return 1;
  return hits <= CONFIG.stage.parHits[d] ? 3 : 2;
}

// ---------------- 열림 여부 ----------------
export function isStageOpen(meta, stage) {
  return stage <= meta.cleared + 1;
}

export function skinOpen(meta, skin) {
  return meta.cleared >= (skin.unlock || 0);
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

// ---------------- 떡 상자 · 꾸미기 · 오늘의 시루 ----------------
const COS = CONFIG.cosmetics;
export const COSMETICS = COS.items;

export function cosmeticById(id) {
  return COSMETICS.find((c) => c.id === id) || null;
}

// 이 스테이지를 처음 클리어하면 받는 상자: 'normal'(묶음의 3·6·9번째) | 'gold'(10의 배수) | null
export function boxForStage(stage) {
  const k = ((stage - 1) % CONFIG.stage.blockSize) + 1; // 묶음 안의 번째(1~10)
  if (k === CONFIG.stage.blockSize) return 'gold';
  return CONFIG.stage.boxStages.includes(k) ? 'normal' : null;
}

export function grantStageBox(meta, stage) {
  const kind = boxForStage(stage);
  if (kind === 'gold') meta.cos.gold += 1;
  else if (kind === 'normal') meta.cos.boxes += 1;
  return { normal: kind === 'normal' ? 1 : 0, gold: kind === 'gold' ? 1 : 0 };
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

const RARITY_ORDER = ['legend', 'epic', 'rare', 'common']; // 높은 등급부터

// 상자 열기. 반환 { item, isNew, gold } (상자가 없으면 null)
//  천장: 떡 상자는 pity 번 안에 희귀 이상, 황금 상자는 goldPity 번 안에 전설이 한 번은 나와요.
//  겹침 방지: 뽑힌 등급에 아직 없는 것이 있으면 그중에서, 없으면 더 낮은 등급 → 더 높은 등급 순으로 '아직 없는 것'을 찾아요.
//  (전부 모은 뒤에만 겹쳐요. 떡 상자에서는 전설이 안 나와요.)
export function openBox(meta, gold) {
  const cos = meta.cos;
  if (gold ? cos.gold < 1 : cos.boxes < 1) return null;
  if (gold) cos.gold--;
  else cos.boxes--;
  const W = gold ? COS.goldWeights : COS.weights;
  let rarity;
  if (gold && cos.goldPity >= COS.goldPity - 1) rarity = 'legend';
  else if (!gold && cos.pity >= COS.pity - 1) rarity = pickRarity({ rare: W.rare, epic: W.epic });
  else rarity = pickRarity(W);
  if (gold) cos.goldPity = rarity === 'legend' ? 0 : cos.goldPity + 1;
  else cos.pity = rarity === 'common' ? cos.pity + 1 : 0;
  const allowed = RARITY_ORDER.filter((r) => W[r] > 0);
  const lower = allowed.slice(allowed.indexOf(rarity));
  const higher = allowed.slice(0, allowed.indexOf(rarity)).reverse();
  let item = null;
  for (const r of [...lower, ...higher]) {
    const fresh = COSMETICS.filter((c) => c.rarity === r && !cos.owned[c.id]);
    if (fresh.length) {
      item = fresh[Math.floor(Math.random() * fresh.length)];
      break;
    }
  }
  if (!item) { // 전부 모았어요: 뽑힌 등급에서 겹쳐요
    const pool = COSMETICS.filter((c) => c.rarity === rarity);
    item = pool[Math.floor(Math.random() * pool.length)];
  }
  const isNew = !cos.owned[item.id];
  cos.owned[item.id] = true;
  cos.opened++;
  if (!cos.equipped) cos.equipped = item.id; // 처음 얻은 꾸미기는 바로 입혀 줘요
  saveMeta(meta);
  return { item, isNew, gold };
}

// 능력치 글자 (예: '경험치 +8% · 획득 범위 +25')
const STAT_TEXT = {
  xp: (v) => `경험치 +${v}%`,
  armor: (v) => `받는 피해 -${v}%`,
  speed: (v) => `이동 속도 +${v}%`,
  dmg: (v) => `공격력 +${v}%`,
  skillcd: (v) => `스킬 쿨타임 -${v}%`,
  pickup: (v) => `획득 범위 +${v}`,
  crit: (v) => `치명타 +${v}%`,
  levelHeal: (v) => `레벨업 회복 +${v}`,
  hpPct: (v) => `최대 체력 +${v}%`,
  regen: (v) => `체력 회복 +${v}/초`,
};

export function statText(item) {
  if (!item || !item.stat) return '';
  return Object.keys(item.stat).map((k) => STAT_TEXT[k](item.stat[k])).join(' · ');
}

// 입고 있는 꾸미기의 능력치를 떡에게 붙여요(새 판을 시작할 때 createPlayer 가 불러요)
export function applyCosmetic(p, meta) {
  const item = cosmeticById(meta.cos ? meta.cos.equipped : '');
  if (!item || !item.stat) return;
  const s = item.stat;
  if (s.xp) p.xpMul += s.xp / 100;
  if (s.armor) p.armor = Math.min(0.6, p.armor + s.armor / 100);
  if (s.speed) p.speed *= 1 + s.speed / 100;
  if (s.dmg) p.damageMul += s.dmg / 100;
  if (s.skillcd) p.skillCdMul += s.skillcd / 100;
  if (s.pickup) p.pickupRange += s.pickup;
  if (s.crit) p.crit = Math.min(0.6, p.crit + s.crit / 100);
  if (s.levelHeal) p.levelHeal += s.levelHeal;
  if (s.hpPct) {
    p.maxHp = Math.round(p.maxHp * (1 + s.hpPct / 100));
    p.hp = p.maxHp;
  }
  if (s.regen) p.regen += s.regen;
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

// 오늘의 시루 받기: 떡 상자 70% / 황금 상자 30% 중 하나. 연속 접속 3일째·7일째에는 황금 상자를 더 줘요(7일이 지나면 처음부터).
export function claimDaily(meta) {
  if (!dailyReady(meta)) return null;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  meta.daily.streak = meta.daily.last === dayKey(yesterday) ? meta.daily.streak + 1 : 1;
  meta.daily.last = dayKey();
  const gotGold = Math.random() < 0.3;
  if (gotGold) meta.cos.gold += 1;
  else meta.cos.boxes += 1;
  const day = ((meta.daily.streak - 1) % 7) + 1; // 7일 주기
  const bonus = day === 3 || day === 7;
  if (bonus) meta.cos.gold += 1;
  saveMeta(meta);
  return { normal: gotGold ? 0 : 1, gold: (gotGold ? 1 : 0) + (bonus ? 1 : 0), bonus, streak: meta.daily.streak, day };
}

// ---------------- 선물(환영 · 기념) ----------------
// 새로 달성한 기념 선물을 모아서 지급하고 목록을 돌려줘요: [{ id, text, normal, gold }]
export function checkGifts(meta) {
  const out = [];
  const stars = Object.values(meta.stars);
  for (const g of CONFIG.gifts.milestones) {
    if (meta.gifts[g.id]) continue;
    let ok = false;
    if (g.cond === 'stage') ok = meta.cleared >= g.n;
    else if (g.cond === 'star3') ok = stars.some((v) => v >= 3);
    else if (g.cond === 'stars') ok = totalStars(meta) >= g.n;
    else if (g.cond === 'cos') ok = Object.keys(meta.cos.owned).length >= g.n;
    else if (g.cond === 'gearmax') ok = GEAR_ITEMS.some((it) => gearLevel(meta, it.id) >= M.maxLevel);
    else if (g.cond === 'allclear') ok = meta.cleared >= g.n;
    if (!ok) continue;
    meta.gifts[g.id] = true;
    meta.cos.boxes += g.normal;
    meta.cos.gold += g.gold;
    out.push(g);
  }
  if (out.length) saveMeta(meta);
  return out;
}

export function giftText(g) {
  const parts = [];
  if (g.normal) parts.push(`떡 상자 ${g.normal}`);
  if (g.gold) parts.push(`황금 상자 ${g.gold}`);
  return `기념 선물! ${g.text} → ${parts.join(' · ')}`;
}
