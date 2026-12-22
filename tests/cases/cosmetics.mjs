// 꾸미기 능력치와 상자 확률
import { ok, section } from '../lib.mjs';
import { CONFIG } from '../../src/config.js';
import { normalizeMeta } from '../../src/storage.js';
import { COSMETICS, openBox, equipCosmetic, statText } from '../../src/meta.js';
import { createPlayer } from '../../src/player.js';

section('꾸미기 능력치');
const base = createPlayer(null);
function wear(id) {
  const m = normalizeMeta(null);
  m.cos.owned[id] = true;
  equipCosmetic(m, id);
  return createPlayer(m);
}
ok(wear('crown').xpMul > base.xpMul, '금빛 왕관: 경험치 증가');
ok(wear('halo').armor > base.armor, '무지개 후광: 받는 피해 감소');
ok(wear('wings').speed > base.speed, '별빛 날개: 이동 속도');
ok(wear('cape').damageMul > base.damageMul, '별빛 망토: 공격력');
ok(wear('wizardhat').skillCdMul > base.skillCdMul, '마법사 모자: 스킬 쿨타임(값↑ = 빨라짐)');
const moon = wear('moonbunny');
ok(moon.speed > base.speed && moon.pickupRange > base.pickupRange, '달토끼 귀: 이동 + 획득 범위');
ok(wear('phoenix').crit > base.crit, '불꽃 깃털관: 치명타');
ok(wear('galaxy').levelHeal === 10, '은하수 왕관: 레벨업 회복');
const siru = wear('goldsiru');
ok(siru.maxHp > base.maxHp && siru.regen > base.regen, '황금 시루관: 체력 + 회복');
ok(wear('ribbon').maxHp === base.maxHp, '일반 꾸미기는 능력치 없음');
ok(statText(COSMETICS.find((c) => c.id === 'crown')).includes('8'), '능력치 글자');

section('꾸미기 목록 점검');
const rarityCount = {};
for (const c of COSMETICS) rarityCount[c.rarity] = (rarityCount[c.rarity] || 0) + 1;
ok(rarityCount.common === 8 && rarityCount.rare === 7 && rarityCount.epic === 5 && rarityCount.legend === 4, '등급별 8/7/5/4');
ok(new Set(COSMETICS.map((c) => c.id)).size === COSMETICS.length, '아이디가 겹치지 않음');
ok(COSMETICS.filter((c) => c.rarity === 'epic' || c.rarity === 'legend').every((c) => c.stat), '영웅·전설은 모두 능력치가 있음');
ok(COSMETICS.filter((c) => c.rarity === 'common' || c.rarity === 'rare').every((c) => !c.stat), '일반·희귀는 능력치 없음');

section('상자 확률(대략)');
const m = normalizeMeta(null);
m.cos.gold = 3000;
const cnt = { rare: 0, epic: 0, legend: 0 };
for (let i = 0; i < 3000; i++) {
  m.cos.owned = {}; // 매번 새로(겹침 방지 영향 없애기)
  const r = openBox(m, true);
  cnt[r.item.rarity]++;
}
const W = CONFIG.cosmetics.goldWeights;
ok(cnt.legend / 3000 > W.legend / 100 - 0.05, `황금 상자 전설 비율 ≈ ${W.legend}% (실제 ${(cnt.legend / 30).toFixed(1)}%)`);
ok(cnt.common === undefined, '황금 상자에서는 일반이 안 나옴');
