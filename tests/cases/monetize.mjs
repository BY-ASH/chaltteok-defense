// 지급 통로와 광고·결제 자리
import { ok, section } from '../lib.mjs';
import { CONFIG } from '../../src/config.js';
import { normalizeMeta, exportCode, importCode } from '../../src/storage.js';
import { grantReward } from '../../src/rewards.js';
import { adReady, watchAd, buy, owns, restorePurchases, setProvider } from '../../src/monetize.js';

section('지급 통로');
let m = normalizeMeta(null);
grantReward(m, { normal: 2 }, 'stage');
grantReward(m, { gold: 1 }, 'gift');
ok(m.cos.boxes === 2 && m.cos.gold === 1, '상자 지급');
let threw = false;
try { grantReward(m, { normal: 1 }, 'hack'); } catch { threw = true; }
ok(threw && m.cos.boxes === 2, '모르는 지급처는 거부');

section('기본은 꺼짐');
ok(CONFIG.monetize.adsEnabled === false && CONFIG.monetize.iapEnabled === false, '광고·결제 꺼짐(켤 때 이 테스트도 고쳐요)');
setProvider('ads', { show: async () => true });
setProvider('iap', { purchase: async () => true, restore: async () => ['supporter'] });
m = normalizeMeta(null);
ok(!adReady('extraBox') && (await watchAd(m, 'extraBox')) === null, '꺼져 있으면 광고 보상 없음');
ok((await buy(m, 'supporter')) === false && (await restorePurchases(m)) === 0 && m.cos.gold === 0, '꺼져 있으면 결제 없음');

section('켰을 때 동작(가짜 연결)');
CONFIG.monetize.adsEnabled = true;
CONFIG.monetize.iapEnabled = true;
ok((await watchAd(m, 'extraBox')).normal === 1 && m.cos.boxes === 1, '광고를 끝까지 보면 보상');
setProvider('ads', { show: async () => false });
ok((await watchAd(m, 'extraBox')) === null && m.cos.boxes === 1, '중간에 닫으면 보상 없음');
ok((await buy(m, 'supporter')) === true && owns(m, 'supporter') && m.cos.gold === 3, '구매하면 기록과 보상');
ok((await buy(m, 'supporter')) === false && (await restorePurchases(m)) === 0 && m.cos.gold === 3, '두 번 주지 않음');
ok(normalizeMeta(JSON.parse(JSON.stringify(m))).purchases.supporter === true, '저장 후에도 구매 기록 유지');
ok(Object.keys(importCode(exportCode(m)).purchases).length === 0, '백업 코드로는 구매 기록이 옮겨지지 않음');
setProvider('iap', { purchase: async () => { throw new Error('x'); }, restore: async () => [] });
ok((await buy(m, 'noads')) === false && !owns(m, 'noads'), '결제 오류는 무시');
CONFIG.monetize.adsEnabled = false;
CONFIG.monetize.iapEnabled = false;
