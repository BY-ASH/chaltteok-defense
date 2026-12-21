// 무기들이 함께 쓰는 도우미
import { CONFIG } from '../config.js';
import { inView } from '../camera.js';

// 공격 속도 배율: 강화 카드(공격 속도) × 연사 아이템. 쿨타임을 이 값으로 나눠요.
export function cooldownScale(p) {
  const rapid = p.rapidTimer > 0 ? CONFIG.items.types.rapid.fireRateMultiplier : 1;
  const haste = p.hasteTimer > 0 ? CONFIG.skills.timestop.haste : 1; // 시간 멈춤 스킬
  return p.fireRateMul * rapid * haste;
}

// 가장 가까운 적(사거리 안 + 화면에 보이는 적만). 없으면 null
// 세로 화면은 좌우가 좁아서, 안 보이는 적을 쏘면 허공에 쏘는 것처럼 보여요.
export function findNearestEnemy(game, x, y, range) {
  // 보스가 사거리 안에 보이면 보스부터 집중해서 노려요(졸개에 묻혀 보스를 못 때리는 일을 막아요)
  const b = game.boss;
  if (b && b.alive && inView(game.cam, b.x, b.y, b.r * 0.5)) {
    const bx = b.x - x;
    const by = b.y - y;
    if (bx * bx + by * by <= (range + b.r) * (range + b.r)) return b;
  }
  let best = null;
  let bestD = range * range;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive || !inView(game.cam, e.x, e.y, e.r * 0.5)) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}
