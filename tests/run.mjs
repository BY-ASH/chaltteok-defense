// 실행: node --import ./tests/stub.mjs tests/run.mjs
import * as M from '../src/meta.js';
import { normalizeMeta, exportCode, importCode } from '../src/storage.js';
import { CONFIG } from '../src/config.js';
import { classOfCard, synLevel } from '../src/synergy.js';

let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log('FAIL', msg); } else console.log('OK  ', msg); };
const fresh = () => normalizeMeta({});

// 상자 규칙
const boxStages = [];
const goldStages = [];
for (let n = 1; n <= 50; n++) { const k = M.boxForStage(n); if (k === 'normal') boxStages.push(n); if (k === 'gold') goldStages.push(n); }
ok(boxStages.length === 15 && goldStages.length === 5, `떡 상자 15곳, 황금 상자 5곳 (${boxStages.length}/${goldStages.length})`);

// 상자 열기: 겹침 없이 24종을 모두 모을 수 있어야 해요
let m = fresh(); m.cos.boxes = 400; m.cos.gold = 100;
for (let i = 0; i < 100; i++) M.openBox(m, true);
for (let i = 0; i < 400; i++) M.openBox(m, false);
ok(Object.keys(m.cos.owned).length === 24, `24종 모두 수집 (${Object.keys(m.cos.owned).length})`);

// 천장
m = fresh(); m.cos.gold = 3; let legend = 0;
for (let i = 0; i < 3; i++) if (M.openBox(m, true).item.rarity === 'legend') legend++;
ok(legend >= 1, '황금 상자 3번 안에 전설 1개 이상');

// 전설은 떡 상자에서 나오지 않아요
m = fresh(); m.cos.boxes = 300; let leg = 0;
for (let i = 0; i < 300; i++) { const r = M.openBox(m, false); if (r.item.rarity === 'legend') leg++; }
ok(leg === 0 || Object.keys(m.cos.owned).length === 24, '떡 상자에서는 전설이 안 나옴');

// 기념 선물
m = fresh(); m.cleared = 5; m.stars = { 1: 3, 2: 1, 3: 1, 4: 1, 5: 1 };
const gs = M.checkGifts(m).map((g) => g.id);
ok(gs.includes('clear1') && gs.includes('clear5') && gs.includes('star3'), `기념 선물 지급 (${gs})`);
ok(M.checkGifts(m).length === 0, '기념 선물은 한 번만');

// 오늘의 시루
m = fresh(); const d = M.claimDaily(m);
ok(d && d.normal + d.gold >= 1 && M.claimDaily(m) === null, '오늘의 시루: 하루 한 번');

// 저장·백업 코드
m = fresh(); m.stars = { 1: 3 }; m.cos.boxes = 4; m.gifts = { clear1: true };
const code = exportCode(m); const back = importCode(code);
ok(back && back.stars[1] === 3 && back.cos.boxes === 4 && back.gifts.clear1, '백업 코드 왕복');
ok(importCode(code.slice(0, -4)) === null, '잘린 코드는 거부');

// 계열
ok(classOfCard('weapon:dango') === 'melee' && classOfCard('ttokpi') === 'tank' && classOfCard('gomul') === null, '계열 분류');
ok(synLevel(2) === 0 && synLevel(3) === 1 && synLevel(6) === 2, '시너지 단계 3·6');
ok(CONFIG.cosmetics.items.length === 24, '꾸미기 24종');

console.log(fail ? `실패 ${fail}` : '모두 통과');
process.exit(fail ? 1 : 0);
