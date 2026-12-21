// 떡꼬치: 가장 가까운 곰팡이를 향해 알갱이를 쏴요(기본 무기)
import { CONFIG } from '../config.js';
import { circlesOverlap } from '../collision.js';
import { damageEnemy, MAX_ENEMY_RADIUS } from '../enemies.js';
import { inView } from '../camera.js';
import { cooldownScale, findNearestEnemy } from './common.js';
import { sfx } from '../audio.js';

const C = CONFIG.weapons.skewer;
const MAX_HITS = 16;

// 발사체(풀에서 재사용)
export function makeBullet() {
  return {
    alive: false, x: 0, y: 0, vx: 0, vy: 0, r: 5, angle: 0, life: 0, damage: 0,
    pierce: 0, // 앞으로 더 뚫을 수 있는 수
    hits: new Array(MAX_HITS).fill(null), hitN: 0, // 이미 맞힌 적(같은 적을 또 때리지 않게)
  };
}

export default {
  id: 'skewer',

  // 카드에 보여줄 레벨별 설명
  describe(level) {
    const i = level - 1;
    return `공격력 ${C.damage[i]} · 발사체 ${C.projectiles[i]}개 · 간격 ${C.interval[i]}초`;
  },

  init(w) {
    w.timer = 0;
  },

  update(game, dt, w) {
    const p = game.player;
    const i = w.level - 1;
    w.timer -= dt;
    if (w.timer > 0) return;

    const range = C.range * p.rangeMul;
    const target = findNearestEnemy(game, p.x, p.y, range);
    if (!target) {
      w.timer = 0; // 적이 보이면 바로 쏠 수 있게 대기
      return;
    }
    const ITEMS = CONFIG.items.types;
    w.timer = C.interval[i] / cooldownScale(p);

    sfx('shoot');
    const base = Math.atan2(target.y - p.y, target.x - p.x);
    const n = C.projectiles[i] + p.extraShots + (p.multiTimer > 0 ? ITEMS.multi.extraProjectiles : 0);
    for (let k = 0; k < n; k++) {
      const ang = base + (k - (n - 1) / 2) * C.spreadAngle;
      const b = game.bullets.acquire();
      b.x = p.x;
      b.y = p.y;
      b.vx = Math.cos(ang) * C.bulletSpeed;
      b.vy = Math.sin(ang) * C.bulletSpeed;
      b.angle = ang;
      b.r = C.bulletRadius;
      b.life = C.bulletLife * p.rangeMul;
      b.damage = C.damage[i] * p.damageMul;
      b.pierce = p.pierce;
      b.hitN = 0;
    }
  },
};

const nearby = [];

function alreadyHit(b, e) {
  for (let i = 0; i < b.hitN; i++) if (b.hits[i] === e) return true;
  return false;
}

// 발사체 움직이기 + 맞았는지 검사(떡꼬치 무기가 있든 없든 날아가던 건 끝까지 가요)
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
