// 스테이지·경험치·카드·설정값 점검
import { ok, section } from '../lib.mjs';
import { CONFIG } from '../../src/config.js';
import { decadeOf, parTime, stageMaxLevel, miniBossLevels, setStage, current } from '../../src/stage.js';
import { xpNeeded } from '../../src/xp.js';
import { rollChoices } from '../../src/upgrades.js';
import { createPlayer } from '../../src/player.js';
import { WEAPON_IDS } from '../../src/weapons/index.js';
import { SKILL_IDS } from '../../src/skills/index.js';

section('스테이지 구조');
ok(CONFIG.stage.count === 50, '스테이지 50개');
ok(stageMaxLevel(1) === 10 && stageMaxLevel(10) === 10 && stageMaxLevel(11) === 20 && stageMaxLevel(50) === 50, '10스테이지마다 레벨 상한 +10');
ok(decadeOf(1) === 0 && decadeOf(10) === 0 && decadeOf(11) === 1 && decadeOf(50) === 4, '묶음 번호');
ok(parTime(1) > 0 && parTime(50) > 0, '기준 시간');
ok(miniBossLevels(10).length >= 1 && miniBossLevels(50).every((l) => l % 10 === 0), '작은 보스 레벨');
setStage(25);
ok(current.cap === 30 && current.hpMul > 1, '스테이지가 올라가면 적이 강해짐');
setStage(1);

section('경험치 곡선');
let prev = 0;
let mono = true;
for (let lv = 1; lv <= 50; lv++) {
  const n = xpNeeded(lv);
  if (!(n > prev)) mono = false;
  prev = n;
}
ok(mono, '레벨이 오를수록 필요 경험치가 늘어남');

section('강화 카드');
const p = createPlayer(null);
let allOk = true;
for (let i = 0; i < 300; i++) {
  const out = [];
  rollChoices(p, out, i % 5 === 0);
  const ids = out.map((c) => c.id);
  if (out.length !== 3 || new Set(ids).size !== 3) allOk = false;
}
ok(allOk, '카드는 항상 3장, 겹치지 않음');
ok(WEAPON_IDS.length === 6 && SKILL_IDS.length === 10, '무기 6종 · 스킬 10종 등록');
const listIds = Object.keys(CONFIG.upgrades.list);
ok(listIds.length >= 24, `강화 카드 ${listIds.length}종`);
ok(listIds.every((id) => CONFIG.upgrades.list[id].values.length === 3), '모든 카드에 일반/희귀/영웅 값');

section('계열 설정 빈틈 점검');
const S = CONFIG.synergy;
ok(WEAPON_IDS.every((id) => S.weapons[id]), '모든 무기에 계열이 있음');
ok(SKILL_IDS.filter((id) => id !== 'timestop').every((id) => S.skills[id]), '시간 멈춤 외 모든 스킬에 계열이 있음');
ok(Object.keys(S.cards).every((id) => CONFIG.upgrades.list[id]), '계열 카드 이름이 실제 카드와 맞음');
