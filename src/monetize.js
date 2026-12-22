// 광고·인앱결제가 들어올 '자리'. 지금은 꺼져 있고(config.monetize), 화면에 아무것도 보이지 않아요.
// 켜려면: ① setProvider 로 실제 광고/결제 연결 끼우기 ② config.monetize 켜기 ③ 화면에 버튼 만들기
//  (자세한 순서는 docs/monetization.md)
//  광고 연결:  { show(placement) → Promise<끝까지 봤으면 true> }
//  결제 연결:  { purchase(productId) → Promise<결제됐으면 true>, restore() → Promise<[productId]> }
import { CONFIG } from './config.js';
import { grantReward } from './rewards.js';
import { saveMeta } from './storage.js';

const providers = { ads: null, iap: null };

export function setProvider(kind, provider) {
  providers[kind] = provider;
}

export function owns(meta, productId) {
  return !!meta.purchases[productId];
}

export function adReady(placement) {
  const M = CONFIG.monetize;
  return M.adsEnabled && !!providers.ads && !!M.ads[placement];
}

// 보상형 광고: 끝까지 봤을 때만 보상. 반환: 받은 보상 또는 null
export async function watchAd(meta, placement) {
  if (!adReady(placement)) return null;
  let watched = false;
  try {
    watched = await providers.ads.show(placement);
  } catch {
    return null;
  }
  if (!watched) return null;
  const got = grantReward(meta, CONFIG.monetize.ads[placement].reward, 'ad');
  saveMeta(meta);
  return got;
}

export function iapReady(productId) {
  const M = CONFIG.monetize;
  return M.iapEnabled && !!providers.iap && !!M.products[productId];
}

// 한 번만 사는 상품을 기록하고 보상을 줘요(이미 있으면 다시 주지 않아요)
function record(meta, productId) {
  if (owns(meta, productId)) return false;
  meta.purchases[productId] = true;
  grantReward(meta, CONFIG.monetize.products[productId].reward, 'purchase');
  return true;
}

export async function buy(meta, productId) {
  if (!iapReady(productId) || owns(meta, productId)) return false;
  let paid = false;
  try {
    paid = await providers.iap.purchase(productId);
  } catch {
    return false;
  }
  if (!paid) return false;
  record(meta, productId);
  saveMeta(meta);
  return true;
}

// 다시 설치했을 때 산 것 되살리기(결제 서비스가 알려주는 목록이 기준)
export async function restorePurchases(meta) {
  if (!CONFIG.monetize.iapEnabled || !providers.iap) return 0;
  let ids = [];
  try {
    ids = await providers.iap.restore();
  } catch {
    return 0;
  }
  let n = 0;
  for (const id of ids) if (CONFIG.monetize.products[id] && record(meta, id)) n++;
  if (n) saveMeta(meta);
  return n;
}
