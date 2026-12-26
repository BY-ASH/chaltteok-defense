// 레벨업 강화 카드: 카드 3장 뽑기, 고른 카드 적용.
//  카드는 두 종류예요 — 능력 강화(config.upgrades.list)와 무기 카드(새 무기 얻기 / 무기 레벨 올리기).
// 숫자는 config.js 의 upgrades · weapons 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { healPlayer, barrierMax } from './player.js';
import { addXp } from './xp.js';
import { addText } from './effects.js';
import { WEAPON_IDS, MAX_WEAPON_LEVEL, giveWeapon, describeWeapon } from './weapons/index.js';
import { SKILL_IDS, giveSkill, describeSkill } from './skills/index.js';
import { biasFor } from './synergy.js';

const U = CONFIG.upgrades;
const STAT_IDS = Object.keys(U.list);
const FALLBACK_IDS = Object.keys(U.fallback);

// 강화 정의(일반 강화 또는 보너스 카드)
function def(id) {
  return U.list[id] || U.fallback[id];
}
const WEAPON_PREFIX = 'weapon:';
const SKILL_PREFIX = 'skill:';
const SPECIAL_PREFIX = 'special:';
const SPECIAL_IDS = Object.keys(U.specials);

export function isWeaponCard(id) {
  return id.startsWith(WEAPON_PREFIX);
}

export function isSkillCard(id) {
  return id.startsWith(SKILL_PREFIX);
}

export function isSpecialCard(id) {
  return id.startsWith(SPECIAL_PREFIX);
}

// 작은 왕곰팡이 보상: 특수 강화 카드 3장(무작위)
export function rollSpecialChoices(out) {
  out.length = 0;
  const ids = SPECIAL_IDS.slice();
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  for (const id of ids.slice(0, U.choices)) {
    out.push({ id: SPECIAL_PREFIX + id, rarity: 2, value: U.specials[id].value, special: true });
  }
  return out;
}

// 스킬 카드 뽑기: 아직 없는 스킬 중에서(특수 카드라 등급 대신 '특수' 표시)
export function rollSkillChoices(player, out) {
  out.length = 0;
  const left = SKILL_IDS.filter((id) => !player.skills.some((s) => s.id === id));
  // 남은 스킬이 카드 칸 수보다 많으면 무작위로 골라요
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [left[i], left[j]] = [left[j], left[i]];
  }
  for (const id of left.slice(0, U.choices)) {
    out.push({ id: SKILL_PREFIX + id, rarity: 2, value: 1, special: true });
  }
  return out;
}

// 등급 뽑기(일반 70 / 희귀 25 / 영웅 5 — config 의 weight 비율)
function rollRarity(luck = 0) {
  const w = U.rarities.map((r, i) => r.weight + luck * (U.luckBonus[i] || 0));
  const total = w.reduce((s, x) => s + x, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < w.length; i++) {
    roll -= w[i];
    if (roll <= 0) return i;
  }
  return 0;
}

// 이 등급에서 나올 수 있는 강화(최대 횟수 안 넘었고, 이미 뽑힌 것 제외, 값이 0이 아닌 것)
function candidates(player, rarity, taken, weaponsOnly) {
  const out = [];
  // 무기 카드: 아직 없거나, 최대 레벨 전인 무기
  for (const wid of WEAPON_IDS) {
    const id = WEAPON_PREFIX + wid;
    const have = player.weapons[wid];
    if ((!have || have.level < MAX_WEAPON_LEVEL) && !taken.includes(id)) out.push(id);
  }
  if (weaponsOnly) return out;
  for (const id of STAT_IDS) {
    const def = U.list[id];
    if (def.values[rarity] > 0
      && (player.upgradeLevels[id] || 0) < def.maxLevel
      && !taken.includes(id)) out.push(id);
  }
  return out;
}

function valueOf(id, rarity) {
  return isWeaponCard(id) ? U.weaponGain[rarity] : def(id).values[rarity];
}

// 이미 모은 계열의 항목에 가중치를 더해서 고르기(가중치가 없으면 균등)
function pickWeighted(pool, player) {
  const w = pool.map((id) => biasFor(player, id));
  let roll = Math.random() * w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= w[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// 카드 뽑기. 반환: [{ id, rarity, value }, ...] (재사용 배열에 담아요)
//  forceWeapon: 첫 장은 꼭 무기 카드로(초반에 무기를 만나게)
export function rollChoices(player, out, forceWeapon = false) {
  out.length = 0;
  const taken = [];
  for (let n = 0; n < U.choices; n++) {
    let rarity = rollRarity(player.luck);
    const weaponsOnly = forceWeapon && n === 0;
    let pool = candidates(player, rarity, taken, weaponsOnly);
    // 그 등급에 후보가 없으면 한 단계씩 낮춰서 찾기
    while (pool.length === 0 && rarity > 0) {
      rarity--;
      pool = candidates(player, rarity, taken, weaponsOnly);
    }
    if (pool.length === 0 && weaponsOnly) pool = candidates(player, rarity, taken, false);
    if (pool.length === 0) break;
    const id = pickWeighted(pool, player);
    taken.push(id);
    out.push({ id, rarity, value: valueOf(id, rarity) });
  }
  // 고를 카드가 모자라면(전부 최대치) 보너스 카드로 채워요 → 카드가 0장이 되는 일은 없어요
  for (const id of FALLBACK_IDS) {
    if (out.length >= U.choices) break;
    if (taken.includes(id)) continue;
    const rarity = rollRarity(player.luck);
    taken.push(id);
    out.push({ id, rarity, value: valueOf(id, rarity) });
  }
  return out;
}

// 카드 설명 글자 ("최대 체력 +24")
export function cardText(card) {
  return def(card.id).text.replace('{v}', card.value);
}

// 강화 이름("떡피", "경단")
export function upgradeName(id) {
  if (isSpecialCard(id)) return U.specials[id.slice(SPECIAL_PREFIX.length)].name;
  if (isSkillCard(id)) return CONFIG.skills[id.slice(SKILL_PREFIX.length)].name;
  return isWeaponCard(id) ? CONFIG.weapons[id.slice(WEAPON_PREFIX.length)].name : def(id).name;
}

// 카드에 그릴 내용: { name, kind, text(큰 글자), sub(작은 글자) }
export function cardInfo(card, player) {
  if (isSpecialCard(card.id)) {
    const d = U.specials[card.id.slice(SPECIAL_PREFIX.length)];
    return { name: d.name, kind: '보스 보상', text: d.text.replace('{v}', card.value), sub: '작은 왕곰팡이를 쓰러뜨려서 받았어요' };
  }
  if (isSkillCard(card.id)) {
    const sid = card.id.slice(SKILL_PREFIX.length);
    const keyNo = SKILL_IDS.length ? player.skills.length + 1 : 1;
    return {
      name: CONFIG.skills[sid].name,
      kind: '스킬',
      text: CONFIG.skills[sid].desc,
      sub: `${describeSkill(sid)} · 스킬 ${keyNo}번 칸`,
    };
  }
  if (isWeaponCard(card.id)) {
    const wid = card.id.slice(WEAPON_PREFIX.length);
    const W = CONFIG.weapons[wid];
    const have = player.weapons[wid];
    if (!have) {
      const lv = Math.min(MAX_WEAPON_LEVEL, card.value);
      return { name: W.name, kind: '무기', text: `새 무기! ${W.desc}`, sub: `Lv ${lv} · ${describeWeapon(wid, lv)}` };
    }
    const next = Math.min(MAX_WEAPON_LEVEL, have.level + card.value);
    return {
      name: W.name,
      kind: '무기',
      text: `무기 레벨 Lv ${have.level} → Lv ${next}`,
      sub: describeWeapon(wid, next),
    };
  }
  const have = player.upgradeLevels[card.id] || 0;
  return {
    name: def(card.id).name,
    kind: def(card.id).kind,
    text: cardText(card),
    sub: have > 0 ? `현재 Lv ${have} → Lv ${have + 1}` : '처음 얻는 강화',
  };
}

// 고른 카드를 떡에게 적용
export function applyUpgrade(game, card) {
  const p = game.player;
  const v = card.value;
  if (isSpecialCard(card.id)) {
    applySpecial(game, card.id.slice(SPECIAL_PREFIX.length), v);
    return;
  }
  if (isSkillCard(card.id)) {
    giveSkill(p, card.id.slice(SKILL_PREFIX.length));
    p.upgradeLevels[card.id] = 1;
    return;
  }
  if (isWeaponCard(card.id)) {
    const wid = card.id.slice(WEAPON_PREFIX.length);
    p.upgradeLevels[card.id] = giveWeapon(p, wid, v).level;
    return;
  }
  switch (card.id) {
    case 'ttokpi':
      p.maxHp += v;
      p.hp += v;
      break;
    case 'gomul':
      p.pickupRange += v;
      break;
    case 'chamgireum':
      p.speed = Math.min(CONFIG.player.speed * 2, p.speed * (1 + v / 100)); // 기본 속도의 2배까지
      break;
    case 'ssuk':
      p.armor = Math.min(0.6, p.armor + v / 100);
      break;
    case 'kkae':
      p.crit = Math.min(0.6, p.crit + v / 100);
      break;
    case 'skillcd':
      p.skillCdMul += v / 100;
      break;
    case 'regen':
      p.regen += v;
      break;
    case 'dodge':
      p.invMul += v / 100;
      break;
    case 'gain':
      p.xpMul += v / 100;
      break;
    case 'killheal':
      p.killHeal += v;
      break;
    case 'critdmg':
      p.critMul += v / 100;
      break;
    case 'shieldregen':
      p.shieldRegen += v;
      break;
    case 'bossbane':
      p.bigMul += v / 100;
      break;
    case 'itemrate':
      p.itemMul = Math.max(0.3, p.itemMul - v / 100);
      break;
    case 'meleesize':
      p.meleeRange += v / 100;
      break;
    case 'blast':
      p.areaMul += v / 100;
      break;
    case 'thorns':
      p.thorns += v;
      break;
    case 'levelbarrier':
      p.levelBarrier += v;
      break;
    case 'xpbag': // 보너스: 경험치를 한 번에 (레벨업이 이어질 수 있어요)
      addXp(game, (game.xpNeed * v) / 100 / (CONFIG.xp.gainMul * p.xpMul));
      break;
    case 'barrier': { // 보너스: 보호막
      p.barrier = Math.min(barrierMax(p), p.barrier + (p.maxHp * v) / 100);
      break;
    }
    case 'gomyeong':
      p.damageMul += v / 100;
      break;
    case 'atkspd':
      p.fireRateMul += v / 100;
      break;
    case 'shots':
      p.extraShots += v;
      break;
    case 'pierce':
      p.pierce += v;
      break;
    case 'range':
      p.rangeMul += v / 100;
      break;
    case 'heal': {
      // 체력이 가득하면 넘친 만큼 보호막으로
      const r = healPlayer(p, (p.maxHp * v) / 100);
      if (r.barrier > 0) addText(game, p.x, p.y - p.r - 10, `보호막 +${Math.round(r.barrier)}`, '#5fa8e0');
      break;
    }
    default:
      return;
  }
  p.upgradeLevels[card.id] = (p.upgradeLevels[card.id] || 0) + 1;
}

// 특수 강화 카드 효과(한 번만 적용, 횟수 기록은 안 해요)
function applySpecial(game, id, v) {
  const p = game.player;
  switch (id) {
    case 'hp':
      p.maxHp += v;
      p.hp = p.maxHp;
      break;
    case 'atk':
      p.damageMul += v / 100;
      break;
    case 'spd':
      p.fireRateMul += v / 100;
      break;
    case 'weapon':
      for (const w of p.weaponList.slice()) giveWeapon(p, w.id, v);
      break;
    case 'skill':
      for (const s of p.skills) s.cd = 0;
      p.skillCdMul += v / 100;
      break;
    case 'guard':
      p.armor = Math.min(0.6, p.armor + v / 100);
      p.barrier = barrierMax(p);
      break;
    case 'xp':
      addXp(game, (game.xpNeed * v) / 100 / (CONFIG.xp.gainMul * p.xpMul));
      break;
    default:
      break;
  }
  addText(game, p.x, p.y - p.r - 14, U.specials[id].name, '#e0a020');
}
