// 진동(햅틱): 맞을 때·보스가 나올 때·클리어할 때 폰이 살짝 울려요. 켜기/끄기는 설정 화면에서.
// (아이폰 Safari 처럼 진동을 지원하지 않는 기기에서는 아무 일도 일어나지 않아요)
import { loadVibOn, saveVibOn } from './storage.js';

export const haptics = { on: loadVibOn() };

export function vibSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function setVibOn(on) {
  haptics.on = on;
  saveVibOn(on);
  if (on) vibrate(30);
}

// ms 또는 [울림, 쉼, 울림…] 패턴
export function vibrate(pattern) {
  if (!haptics.on || !vibSupported()) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // 화면을 한 번 만지기 전에는 브라우저가 진동을 막아요
  try {
    navigator.vibrate(pattern);
  } catch {
    /* 무시 */
  }
}
