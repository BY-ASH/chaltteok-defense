// 짧은 시각 효과(곰팡이 터짐, 폭탄 파동, 글자 띄우기)
import { CONFIG } from './config.js';

export function addEffect(game, effect) {
  if (game.effects.length >= CONFIG.performance.maxEffects) return;
  effect.t = 0;
  game.effects.push(effect);
}

// 곰팡이가 터질 때 작은 원이 퍼졌다 사라지는 효과
export function addPop(game, x, y, r, color) {
  addEffect(game, { kind: 'pop', x, y, r, color, dur: 0.3 });
}

// 폭탄: 큰 원 파동
export function addRing(game, x, y, maxR, color) {
  addEffect(game, { kind: 'ring', x, y, maxR, color, dur: 0.45 });
}

// 떠오르는 글자 (예: +30, 방어막!)
export function addText(game, x, y, text, color) {
  addEffect(game, { kind: 'text', x, y, text, color, dur: 0.9 });
}

export function updateEffects(game, dt) {
  const list = game.effects;
  let i = 0;
  while (i < list.length) {
    const e = list[i];
    e.t += dt;
    if (e.t >= e.dur) {
      list[i] = list[list.length - 1];
      list.pop();
    } else {
      i++;
    }
  }
}
