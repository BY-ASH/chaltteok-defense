// 자동 공격: 가장 가까운 곰팡이를 조준해 발사체를 쏴요.
import { CONFIG } from './config.js';
import { circlesOverlap } from './collision.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from './enemies.js';

const WCFG = CONFIG.weapon;
const { width: W, height: H } = CONFIG.map;

export function makeBullet() {
  return { alive: false, x: 0, y: 0, vx: 0, vy: 0, r: 5, angle: 0, life: 0, damage: 0 };
}

// 가장 가까운 적(사거리 안). 없으면 null
export function findNearestEnemy(game, x, y, range) {
  let best = null;
  let bestD = range * range;
  const list = game.enemies.active;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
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

export function updateWeapon(game, dt) {
  const p = game.player;
  p.fireTimer -= dt;
  if (p.fireTimer > 0) return;

  const target = findNearestEnemy(game, p.x, p.y, WCFG.range);
  if (!target) {
    p.fireTimer = 0; // 적이 보이면 바로 쏠 수 있게 대기
    return;
  }
  const ITEMS = CONFIG.items.types;
  p.fireTimer = WCFG.fireInterval / (p.rapidTimer > 0 ? ITEMS.rapid.fireRateMultiplier : 1);

  const base = Math.atan2(target.y - p.y, target.x - p.x);
  const n = WCFG.projectiles + (p.multiTimer > 0 ? ITEMS.multi.extraProjectiles : 0);
  for (let i = 0; i < n; i++) {
    const ang = base + (i - (n - 1) / 2) * WCFG.spreadAngle;
    const b = game.bullets.acquire();
    b.x = p.x;
    b.y = p.y;
    b.vx = Math.cos(ang) * WCFG.bulletSpeed;
    b.vy = Math.sin(ang) * WCFG.bulletSpeed;
    b.angle = ang;
    b.r = WCFG.bulletRadius;
    b.life = WCFG.bulletLife;
    b.damage = WCFG.damage;
  }
}

const nearby = [];

export function updateBullets(game, dt) {
  const list = game.bullets.active;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (!b.alive) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
      b.alive = false;
      continue;
    }
    // 근처 칸의 적만 검사
    game.grid.query(b.x, b.y, b.r + MAX_ENEMY_RADIUS, nearby);
    for (let k = 0; k < nearby.length; k++) {
      const e = nearby[k];
      if (e.alive && circlesOverlap(b.x, b.y, b.r, e.x, e.y, e.r)) {
        damageEnemy(game, e, b.damage);
        b.alive = false;
        break;
      }
    }
  }
}
