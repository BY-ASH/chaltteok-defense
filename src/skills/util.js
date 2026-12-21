// 스킬 공용 도우미: 화면 안의 곰팡이 고르기, 범위 피해
import { CONFIG } from '../config.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { inView } from '../camera.js';

const cand = [];
const near = [];

// 떡에서 range 안, 지금 화면 안에 있는 살아 있는 곰팡이를 무작위로 n마리(중복 없음)
export function randomTargets(game, n, range, out) {
  out.length = 0;
  cand.length = 0;
  const p = game.player;
  const r2 = range * range;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive || !inView(game.cam, e.x, e.y, 0)) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    if (dx * dx + dy * dy <= r2) cand.push(e);
  }
  for (let i = 0; i < n && cand.length; i++) {
    const k = Math.floor(Math.random() * cand.length);
    out.push(cand[k]);
    cand[k] = cand[cand.length - 1];
    cand.pop();
  }
  return out;
}

// (x, y) 중심 반지름 R 안의 곰팡이에게 피해. 맞힌 수를 돌려줘요. onHit(e) 로 추가 효과를 넣을 수 있어요
export function blast(game, x, y, R, dmg, onHit) {
  game.grid.query(x, y, R + MAX_ENEMY_RADIUS, near);
  let hit = 0;
  for (let i = 0; i < near.length; i++) {
    const e = near[i];
    if (!e.alive) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    if (dx * dx + dy * dy > (R + e.r * 0.5) ** 2) continue;
    hit++;
    damageEnemy(game, e, dmg);
    if (onHit && e.alive) onHit(e);
  }
  return hit;
}

export const MAP = CONFIG.map;
