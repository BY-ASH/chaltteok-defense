// 곰팡이 군단(적): 등장, 이동, 피해 처리
import { CONFIG } from './config.js';
import {
  spawnInterval, spawnBatch, enemySpeedMultiplier, enemyHpMultiplier,
} from './level.js';
import { addPop } from './effects.js';

const TYPES = CONFIG.enemies;
const TYPE_IDS = Object.keys(TYPES);
const { width: W, height: H } = CONFIG.map;

// 가장 큰 적의 반지름(충돌 검사 범위 계산용)
export const MAX_ENEMY_RADIUS = Math.max(...TYPE_IDS.map((id) => TYPES[id].radius));

// 풀에서 쓸 빈 적 객체
export function makeEnemy() {
  return {
    alive: false, type: 'spore', behavior: 'chase',
    x: 0, y: 0, vx: 0, vy: 0, r: 10,
    hp: 1, maxHp: 1, speed: 0, damage: 0,
    flash: 0, // 맞았을 때 하얗게 번쩍이는 시간
    phase: 0, // 말랑말랑 흔들림용
    entered: false, // 맵 안으로 한 번이라도 들어왔는지
  };
}

// 현재 레벨에서 어떤 종류를 뽑을지(가중치 랜덤)
function pickType(level) {
  let total = 0;
  const weights = TYPE_IDS.map((id) => {
    const t = TYPES[id];
    const w = level >= t.startLevel ? t.weight + t.weightPerLevel * (level - t.startLevel) : 0;
    total += w;
    return w;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < TYPE_IDS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return TYPE_IDS[i];
  }
  return TYPE_IDS[0];
}

// 화면 가장자리 바깥에서 등장
export function spawnEnemy(game, typeId) {
  if (game.enemies.count >= CONFIG.spawn.maxEnemies) return null;
  const t = TYPES[typeId];
  const e = game.enemies.acquire();
  const margin = t.radius + 6;

  const side = Math.floor(Math.random() * 4);
  if (side === 0) { e.x = Math.random() * W; e.y = -margin; }
  else if (side === 1) { e.x = W + margin; e.y = Math.random() * H; }
  else if (side === 2) { e.x = Math.random() * W; e.y = H + margin; }
  else { e.x = -margin; e.y = Math.random() * H; }

  const level = game.level;
  e.type = typeId;
  e.behavior = t.behavior;
  e.r = t.radius;
  e.speed = t.speed * enemySpeedMultiplier(level);
  e.maxHp = e.hp = t.hp * enemyHpMultiplier(level);
  e.damage = t.damage;
  e.flash = 0;
  e.phase = Math.random() * Math.PI * 2;
  e.entered = false;

  if (e.behavior === 'straight') {
    // 등장할 때 떡 쪽을 향해 출발하고, 이후로는 방향을 바꾸지 않아요
    const base = Math.atan2(game.player.y - e.y, game.player.x - e.x);
    const ang = base + (Math.random() * 2 - 1) * (t.aimSpread || 0);
    e.vx = Math.cos(ang) * e.speed;
    e.vy = Math.sin(ang) * e.speed;
  } else {
    e.vx = e.vy = 0;
  }
  return e;
}

export function updateSpawning(game, dt) {
  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  game.spawnTimer += spawnInterval(game.level);
  const n = spawnBatch(game.level);
  for (let i = 0; i < n; i++) spawnEnemy(game, pickType(game.level));
}

const nearby = [];

export function updateEnemies(game, dt) {
  const frozen = game.freezeTimer > 0;
  // 조청 아이템: 모든 곰팡이 이동을 느리게(시간을 줄여서 계산)
  if (game.slowTimer > 0) dt *= CONFIG.items.types.slow.enemySpeedMultiplier;
  const p = game.player;
  const sep = CONFIG.spawn.separation;
  const list = game.enemies.active;

  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    if (e.flash > 0) e.flash -= dt;
    if (frozen) continue;
    e.phase += dt * 6;

    if (e.behavior === 'straight') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const inside = e.x > 0 && e.x < W && e.y > 0 && e.y < H;
      if (inside) e.entered = true;
      // 맵을 지나쳐 완전히 나가면 사라짐
      const out = 80;
      if (e.entered && (e.x < -out || e.x > W + out || e.y < -out || e.y > H + out)) {
        e.alive = false;
      }
    } else {
      // 추적형: 떡을 향해 이동
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      let mx = (dx / d) * e.speed;
      let my = (dy / d) * e.speed;

      // 서로 겹치지 않게 살짝 밀어내기
      if (sep > 0) {
        game.grid.query(e.x, e.y, e.r * 2, nearby);
        for (let k = 0; k < nearby.length; k++) {
          const o = nearby[k];
          if (o === e || !o.alive || o.behavior === 'straight') continue;
          const ox = e.x - o.x;
          const oy = e.y - o.y;
          const min = e.r + o.r;
          const dd = ox * ox + oy * oy;
          if (dd > 0.0001 && dd < min * min) {
            const dist = Math.sqrt(dd);
            const push = ((min - dist) / min) * e.speed * sep * 2;
            mx += (ox / dist) * push;
            my += (oy / dist) * push;
          }
        }
      }
      e.x += mx * dt;
      e.y += my * dt;
    }
  }
}

// 적에게 피해 주기. 쓰러뜨리면 true
export function damageEnemy(game, e, amount) {
  if (!e.alive) return false;
  e.hp -= amount;
  e.flash = 0.08;
  if (e.hp <= 0) {
    killEnemy(game, e);
    return true;
  }
  return false;
}

export function killEnemy(game, e) {
  e.alive = false;
  game.kills++;
  addPop(game, e.x, e.y, e.r, TYPES[e.type].color);
}

// 레벨 클리어 등에서 모든 적을 한 번에 없애기(처치 수에는 안 셈)
export function clearAllEnemies(game) {
  for (const e of game.enemies.active) {
    if (e.alive) addPop(game, e.x, e.y, e.r, TYPES[e.type].color);
  }
  game.enemies.clear();
}
