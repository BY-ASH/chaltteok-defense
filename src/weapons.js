// 자동 공격: 가장 가까운 곰팡이를 조준해 발사체를 쏴요.
import { CONFIG } from './config.js';
import { circlesOverlap } from './collision.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from './enemies.js';
import { inView } from './camera.js';

const WCFG = CONFIG.weapon;
const MAX_HITS = 16;

export function makeBullet() {
  return {
    alive: false, x: 0, y: 0, vx: 0, vy: 0, r: 5, angle: 0, life: 0, damage: 0,
    pierce: 0, // 앞으로 더 뚫을 수 있는 수
    hits: new Array(MAX_HITS).fill(null), hitN: 0, // 이미 맞힌 적(같은 적을 또 때리지 않게)
  };
}

// 가장 가까운 적(사거리 안 + 화면에 보이는 적만). 없으면 null
// 세로 화면은 좌우가 좁아서, 안 보이는 적을 쏘면 허공에 쏘는 것처럼 보여요.
export function findNearestEnemy(game, x, y, range) {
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

export function updateWeapon(game, dt) {
  const p = game.player;
  p.fireTimer -= dt;
  if (p.fireTimer > 0) return;

  const range = WCFG.range * p.rangeMul;
  const target = findNearestEnemy(game, p.x, p.y, range);
  if (!target) {
    p.fireTimer = 0; // 적이 보이면 바로 쏠 수 있게 대기
    return;
  }
  const ITEMS = CONFIG.items.types;
  const rapid = p.rapidTimer > 0 ? ITEMS.rapid.fireRateMultiplier : 1;
  p.fireTimer = WCFG.fireInterval / (p.fireRateMul * rapid);

  const base = Math.atan2(target.y - p.y, target.x - p.x);
  const n = WCFG.projectiles + p.extraShots + (p.multiTimer > 0 ? ITEMS.multi.extraProjectiles : 0);
  for (let i = 0; i < n; i++) {
    const ang = base + (i - (n - 1) / 2) * WCFG.spreadAngle;
    const b = game.bullets.acquire();
    b.x = p.x;
    b.y = p.y;
    b.vx = Math.cos(ang) * WCFG.bulletSpeed;
    b.vy = Math.sin(ang) * WCFG.bulletSpeed;
    b.angle = ang;
    b.r = WCFG.bulletRadius;
    b.life = WCFG.bulletLife * p.rangeMul;
    b.damage = WCFG.damage * p.damageMul;
    b.pierce = p.pierce;
    b.hitN = 0;
  }
}

const nearby = [];

function alreadyHit(b, e) {
  for (let i = 0; i < b.hitN; i++) if (b.hits[i] === e) return true;
  return false;
}

export function updateBullets(game, dt) {
  const list = game.bullets.active;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (!b.alive) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    // 다 날아갔거나 화면 밖으로 나가면 정리
    if (b.life <= 0 || !inView(game.cam, b.x, b.y, 40)) {
      b.alive = false;
      continue;
    }
    // 근처 칸의 적만 검사
    game.grid.query(b.x, b.y, b.r + MAX_ENEMY_RADIUS, nearby);
    for (let k = 0; k < nearby.length; k++) {
      const e = nearby[k];
      if (e.alive && circlesOverlap(b.x, b.y, b.r, e.x, e.y, e.r)) {
        if (b.hitN > 0 && alreadyHit(b, e)) continue; // 뚫고 가는 중인 적은 또 안 때림
        damageEnemy(game, e, b.damage);
        if (b.pierce > 0) {
          b.pierce--;
          if (b.hitN < MAX_HITS) b.hits[b.hitN++] = e;
        } else {
          b.alive = false;
          break;
        }
      }
    }
  }
}
