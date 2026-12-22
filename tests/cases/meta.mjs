// 별·포인트·장비·저장 형식 이전·스킨 봉인·별점
import { ok, section } from '../lib.mjs';
import { CONFIG } from '../../src/config.js';
import { normalizeMeta } from '../../src/storage.js';
import {
  pointsLeft, starsFor, buyGear, sellGear, resetGear, skinOpen, totalStars, isStageOpen, applyGear, gearLevel,
} from '../../src/meta.js';
import { SKINS } from '../../src/skins/index.js';
import { createPlayer } from '../../src/player.js';

section('별과 포인트');
let m = normalizeMeta(null);
m.stars[1] = 1;
ok(pointsLeft(m) === 5, '별 1개 = 5포인트');
m.stars[1] = 3;
ok(pointsLeft(m) === 8, '별 3개 = 8포인트(차액만 늘어남)');
ok(totalStars(m) === 3, '별 합계');
ok(starsFor(1, 100, 0) === 3 && starsFor(1, 100, 999) === 2 && starsFor(1, 99999, 0) === 1, '별점 기준(빠름+안 맞음/빠름/느림)');

section('장비 강화');
ok(buyGear(m, 'str') && pointsLeft(m) === 7, '구매 → 포인트 -1');
ok(sellGear(m, 'str') && pointsLeft(m) === 8, '판매 → 포인트 환급');
for (let i = 0; i < 100; i++) buyGear(m, 'str');
ok(gearLevel(m, 'str') <= CONFIG.meta.maxLevel, `최대 레벨(${CONFIG.meta.maxLevel}) 넘지 않음`);
ok(pointsLeft(m) >= 0, '포인트가 음수가 되지 않음');
resetGear(m);
ok(Object.keys(m.gear).length === 0 && pointsLeft(m) === 8, '초기화하면 전부 돌아옴');

section('만렙 기준: 50스테이지 올 ★3 = 모든 칸 만렙');
const all = normalizeMeta(null);
for (let s = 1; s <= CONFIG.stage.count; s++) all.stars[s] = 3;
const total = pointsLeft(all);
const need = CONFIG.meta.items.length * CONFIG.meta.maxLevel;
ok(total >= need, `포인트 ${total} ≥ 필요 ${need}`);

section('옛 저장 형식 이전');
const old = normalizeMeta({ cleared: 4, points: 7, gear: { str: 3 }, stage: 5 });
ok(Object.keys(old.stars).length === 4 && old.cleared === 4, '옛 형식 → 별 4개');
const legacy = normalizeMeta({ v: 2, stars: { 1: 3, 40: 2, 60: 3 }, gear: { str: 50, hat: 7 }, stage: 77 });
ok(legacy.stars[60] === undefined && legacy.cleared === 40, '50스테이지 넘는 별은 버림');
ok(legacy.gear.str === 25 && legacy.gear.hat === 4, '장비 레벨 절반으로 이전');
ok(legacy.stage === 50, '스테이지 상한');
ok(normalizeMeta('쓰레기').stage === 1 && normalizeMeta(undefined).cos.boxes === 0, '엉뚱한 입력도 기본값으로');
const noGifts = normalizeMeta({ v: 3, stars: {} });
ok(typeof noGifts.gifts === 'object' && noGifts.cos.goldPity >= 0, '새 필드(gifts, goldPity) 자동 채움');

section('스테이지 열림·스킨 봉인');
const o = normalizeMeta({ cleared: 10 });
ok(isStageOpen(o, 11) && !isStageOpen(o, 12), '클리어한 다음 스테이지까지만 열림');
ok(skinOpen(o, SKINS.find((s) => s.id === 'injeolmi')) && !skinOpen(o, SKINS.find((s) => s.id === 'kkultteok')), '스킨 봉인');
ok(SKINS.length === 12 && SKINS.every((s) => typeof s.draw === 'function'), '스킨 12종, 모두 그릴 수 있음');

section('영구 능력치 적용');
const mm = normalizeMeta(null);
for (let s = 1; s <= 30; s++) mm.stars[s] = 3;
for (let i = 0; i < 20; i++) buyGear(mm, 'str');
const p0 = createPlayer(null);
const p1 = createPlayer(mm);
ok(p1.damageMul > p0.damageMul, '힘을 올리면 공격력이 늘어남');
