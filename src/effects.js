// 짧은 시각 효과(곰팡이 터짐, 폭탄 파동, 글자 띄우기)
import { CONFIG } from './config.js';
import { uiPrefs } from './uiKit.js';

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

// 반짝이는 작은 알갱이들이 사방으로 튀어요(스킬을 화려하게)
export function addSpark(game, x, y, color, n = 12, speed = 240, size = 4, dur = 0.6, star = false) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    addEffect(game, {
      kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color,
      size: size * (0.6 + Math.random() * 0.8), dur: dur * (0.6 + Math.random() * 0.6), star,
    });
  }
}

// 번개 줄기: 위에서 아래로 꺾이며 내려오는 선
export function addBolt(game, x1, y1, x2, y2, color) {
  const pts = [x1, y1];
  const n = 7;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const j = (Math.random() - 0.5) * 46;
    pts.push(x1 + (x2 - x1) * k + nx * j, y1 + (y2 - y1) * k + ny * j);
  }
  pts.push(x2, y2);
  addEffect(game, { kind: 'bolt', pts, color, dur: 0.28 });
}

// 화면 전체가 잠깐 번쩍(색, 시간, 진하기)
export function addFlash(game, color, dur = 0.18, alpha = 0.45) {
  if (uiPrefs.calm) return; // 번쩍임 줄이기
  game.flash = { color, dur, alpha, t: 0 };
}

export function updateEffects(game, dt) {
  if (game.flash && (game.flash.t += dt) >= game.flash.dur) game.flash = null;
  const list = game.effects;
  let i = 0;
  while (i < list.length) {
    const e = list[i];
    e.t += dt;
    if (e.kind === 'spark') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= 0.94;
      e.vy *= 0.94;
    }
    if (e.t >= e.dur) {
      list[i] = list[list.length - 1];
      list.pop();
    } else {
      i++;
    }
  }
}
