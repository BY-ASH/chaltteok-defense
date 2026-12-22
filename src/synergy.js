// 계열 시너지: 근접 / 원거리 / 탱커. 같은 계열의 무기·스킬·카드를 모을수록 보너스가 열려요(3개 → 1단계, 6개 → 2단계).
import { CONFIG } from './config.js';

const S = CONFIG.synergy;
export const CLASS_IDS = Object.keys(S.classes);

// 항목(카드 id)의 계열: 'melee' | 'ranged' | 'tank' | null(공통)
export function classOfCard(id) {
  if (id.startsWith('weapon:')) return S.weapons[id.slice(7)] || null;
  if (id.startsWith('skill:')) return S.skills[id.slice(6)] || null;
  if (id.startsWith('special:')) return null;
  return S.cards[id] || null;
}

// 지금 떡이 모은 계열별 개수 { melee, ranged, tank }
export function countClasses(p) {
  const n = { melee: 0, ranged: 0, tank: 0 };
  for (const w of p.weaponList) if (S.weapons[w.id]) n[S.weapons[w.id]]++;
  for (const sk of p.skills) if (S.skills[sk.id]) n[S.skills[sk.id]]++;
  for (const id of Object.keys(p.upgradeLevels)) {
    if (id.startsWith('weapon:') || id.startsWith('skill:')) continue; // 위에서 셌어요
    if (p.upgradeLevels[id] > 0 && S.cards[id]) n[S.cards[id]]++;
  }
  return n;
}

export function synLevel(count) {
  return S.thresholds.filter((t) => count >= t).length;
}

// 카드를 고른 뒤(또는 무기·스킬을 얻은 뒤) 불러요. 새로 열린 단계의 보너스를 적용하고 [{ cls, level }] 를 돌려줘요.
export function updateSynergy(p) {
  p.synCounts = countClasses(p);
  if (!p.synLv) p.synLv = { melee: 0, ranged: 0, tank: 0 };
  const opened = [];
  for (const cls of CLASS_IDS) {
    const lv = synLevel(p.synCounts[cls]);
    while (p.synLv[cls] < lv) {
      p.synLv[cls]++;
      applyBonus(p, cls, p.synLv[cls]);
      opened.push({ cls, level: p.synLv[cls] });
    }
  }
  return opened;
}

function applyBonus(p, cls, level) {
  if (cls === 'melee') {
    if (level === 1) p.meleeMul *= 1.2;
    else p.meleeShock = true;
  } else if (cls === 'ranged') {
    if (level === 1) p.rangeMul *= 1.2;
    else {
      p.extraShots += 1;
      p.pierce += 1;
      p.fireRateMul += 0.1;
    }
  } else if (level === 1) {
    const add = Math.round(p.maxHp * 0.3);
    p.maxHp += add;
    p.hp += add;
  } else {
    p.shieldRegen += 3;
  }
}

export function bonusText(cls, level) {
  const c = S.classes[cls];
  return `${c.name} ${level}단계: ${level === 1 ? c.b1 : c.b2}`;
}

// 카드 뽑기 가중치: 이미 모은 계열의 항목이 조금 더 자주 나와요(빌드가 자연스럽게 만들어져요)
export function biasFor(p, id) {
  const cls = classOfCard(id);
  if (!cls || !p.synCounts) return 1;
  return 1 + Math.min(1, p.synCounts[cls] * S.biasPerItem);
}
