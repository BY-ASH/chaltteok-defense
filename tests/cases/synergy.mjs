// 계열 시너지 계산과 보너스
import { ok, section } from '../lib.mjs';
import { createPlayer } from '../../src/player.js';
import { updateSynergy, countClasses, biasFor, classOfCard } from '../../src/synergy.js';

section('계열 세기');
const p = createPlayer(null);
ok(p.synLv.melee === 0 && countClasses(p).ranged === 1, '시작 무기(떡꼬치)는 원거리 1');

section('원거리 1·2단계');
const baseRange = p.rangeMul;
p.upgradeLevels.atkspd = 1;
p.upgradeLevels.shots = 1;
let opened = updateSynergy(p);
ok(opened.length === 1 && opened[0].cls === 'ranged' && opened[0].level === 1, '원거리 3개 → 1단계');
ok(Math.abs(p.rangeMul - baseRange * 1.2) < 1e-9, '사거리 +20%');
ok(updateSynergy(p).length === 0, '같은 단계는 다시 열리지 않음');
const shots = p.extraShots;
p.upgradeLevels.pierce = 1;
p.upgradeLevels.range = 1;
p.upgradeLevels.blast = 1;
opened = updateSynergy(p);
ok(opened.some((o) => o.level === 2) && p.extraShots === shots + 1, '6개 → 2단계(발사체 +1)');

section('탱커 1·2단계');
const q = createPlayer(null);
const hp = q.maxHp;
for (const id of ['ttokpi', 'ssuk', 'regen']) q.upgradeLevels[id] = 1;
updateSynergy(q);
ok(q.maxHp > hp * 1.29, '탱커 1단계: 최대 체력 +30%');
for (const id of ['dodge', 'killheal', 'heal']) q.upgradeLevels[id] = 1;
const sr = q.shieldRegen;
updateSynergy(q);
ok(q.shieldRegen === sr + 3, '탱커 2단계: 보호막 재생');

section('근접 1·2단계');
const r = createPlayer(null);
for (const id of ['kkae', 'critdmg', 'bossbane']) r.upgradeLevels[id] = 1;
updateSynergy(r);
ok(Math.abs(r.meleeMul - 1.2) < 1e-9, '근접 1단계: 공격력 +20%');
for (const id of ['chamgireum', 'meleesize']) r.upgradeLevels[id] = 1;
r.weaponList.push({ id: 'dango', level: 1 });
updateSynergy(r);
ok(r.meleeShock === true, '근접 2단계: 충격파');

section('카드 가중치');
ok(biasFor(p, 'atkspd') > 1 && biasFor(p, 'gomul') === 1, '모은 계열은 더 자주, 공통은 그대로');
ok(classOfCard('skill:giant') === 'tank' && classOfCard('skill:timestop') === null, '스킬 계열');
