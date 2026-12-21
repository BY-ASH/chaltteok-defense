// 레벨업 강화 카드: 카드 3장 뽑기, 고른 카드 적용.
// 숫자는 config.js 의 upgrades 항목에서 바꿔요.
import { CONFIG } from './config.js';
import { healPlayer } from './player.js';
import { addText } from './effects.js';

const U = CONFIG.upgrades;
const IDS = Object.keys(U.list);

// 등급 뽑기(일반 70 / 희귀 25 / 영웅 5 — config 의 weight 비율)
function rollRarity() {
  const total = U.rarities.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < U.rarities.length; i++) {
    roll -= U.rarities[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

// 이 등급에서 나올 수 있는 강화(최대 횟수 안 넘었고, 이미 뽑힌 것 제외, 값이 0이 아닌 것)
function candidates(player, rarity, taken) {
  return IDS.filter((id) => {
    const def = U.list[id];
    return def.values[rarity] > 0
      && (player.upgradeLevels[id] || 0) < def.maxLevel
      && !taken.includes(id);
  });
}

// 카드 뽑기. 반환: [{ id, rarity, value }, ...] (재사용 배열에 담아요)
export function rollChoices(player, out) {
  out.length = 0;
  const taken = [];
  for (let n = 0; n < U.choices; n++) {
    let rarity = rollRarity();
    let pool = candidates(player, rarity, taken);
    // 그 등급에 후보가 없으면 한 단계씩 낮춰서 찾기
    while (pool.length === 0 && rarity > 0) {
      rarity--;
      pool = candidates(player, rarity, taken);
    }
    if (pool.length === 0) break;
    const id = pool[Math.floor(Math.random() * pool.length)];
    taken.push(id);
    out.push({ id, rarity, value: U.list[id].values[rarity] });
  }
  return out;
}

// 카드 설명 글자 ("최대 체력 +24")
export function cardText(card) {
  return U.list[card.id].text.replace('{v}', card.value);
}

// 고른 카드를 떡에게 적용
export function applyUpgrade(game, card) {
  const p = game.player;
  const v = card.value;
  switch (card.id) {
    case 'ttokpi':
      p.maxHp += v;
      p.hp += v;
      break;
    case 'gomul':
      p.pickupRange += v;
      break;
    case 'chamgireum':
      p.speed *= 1 + v / 100;
      break;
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
