// 곰팡이 군단(적): 등장, 이동, 피해 처리
import { CONFIG } from './config.js';
import {
  spawnInterval, spawnBatch, enemySpeedMultiplier, enemyHpMultiplier,
} from './level.js';
import { addPop } from './effects.js';
import { spawnGem } from './xp.js';
import { inView } from './camera.js';

const TYPES = CONFIG.enemies;
const TYPE_IDS = Object.keys(TYPES);
const SIKHYE_SLOW = CONFIG.weapons.sikhye.slow;
const { width: VW, height: VH } = CONFIG.view;

// 가장 큰 적의 반지름(충돌 검사 범위 계산용)
export const MAX_ENEMY_RADIUS = Math.max(...TYPE_IDS.map((id) => TYPES[id].radius));

// 풀에서 쓸 빈 적 객체
export function makeEnemy() {
  return {
    alive: false, type: 'spore', behavior: 'chase', boss: false,
    x: 0, y: 0, vx: 0, vy: 0, r: 10,
    hp: 1, maxHp: 1, speed: 0, damage: 0,
    flash: 0, // 맞았을 때 하얗게 번쩍이는 시간
    orbCD: 0, // 경단에 또 맞기까지 남은 시간
    boomCD: 0, // 송편 부메랑에 또 맞기까지 남은 시간
    slowT: 0, // 식혜 웅덩이 안에 있어서 느려지는 남은 시간
    skillCD: 0, // 스킬(거대 떡)에 또 맞기까지 남은 시간
    phase: 0, // 말랑말랑 흔들림용
    entered: false, // 화면 안으로 한 번이라도 들어왔는지
  };
}

// 지금(생존 시간 기준) 어떤 종류를 뽑을지(가중치 랜덤)
function pickType(runTime) {
  let total = 0;
  const weights = TYPE_IDS.map((id) => {
    const t = TYPES[id];
    const steps = Math.max(0, runTime - t.startTime) / CONFIG.difficulty.stepSeconds;
    const w = runTime >= t.startTime ? t.weight + t.weightPerStep * steps : 0;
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

// 지금 보이는 화면의 가장자리 바로 바깥에서 등장(넓은 맵이라 맵 끝이 아니라 화면 끝 기준)
export function spawnEnemy(game, typeId) {
  if (game.enemies.count >= CONFIG.spawn.maxEnemies) return null;
  const t = TYPES[typeId];
  const e = game.enemies.acquire();
  const margin = t.radius + CONFIG.spawn.spawnMargin;
  const { x: cx, y: cy } = game.cam;

  // 세로 화면이라 위·아래 변이 짧아요. 변 길이에 비례해 고르면 사방에서 고르게 나와요.
  const roll = Math.random() * (VW + VH) * 2;
  if (roll < VW) { e.x = cx + roll; e.y = cy - margin; }
  else if (roll < VW * 2) { e.x = cx + roll - VW; e.y = cy + VH + margin; }
  else if (roll < VW * 2 + VH) { e.x = cx - margin; e.y = cy + roll - VW * 2; }
  else { e.x = cx + VW + margin; e.y = cy + roll - VW * 2 - VH; }

  const runTime = game.runTime;
  e.type = typeId;
  e.boss = false;
  e.behavior = t.behavior;
  e.r = t.radius;
  e.speed = t.speed * enemySpeedMultiplier(runTime);
  e.maxHp = e.hp = t.hp * enemyHpMultiplier(runTime);
  e.damage = t.damage;
  e.flash = 0;
  e.orbCD = 0;
  e.boomCD = 0;
  e.slowT = 0;
  e.skillCD = 0;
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
  game.spawnTimer += spawnInterval(game.runTime);
  const n = spawnBatch(game.runTime);
  for (let i = 0; i < n; i++) spawnEnemy(game, pickType(game.runTime));
}

const nearby = [];

export function updateEnemies(game, dt) {
  const frozen = game.freezeTimer > 0;
  // 조청 아이템: 모든 곰팡이 이동을 느리게(시간을 줄여서 계산)
  if (game.slowTimer > 0) dt *= CONFIG.items.types.slow.enemySpeedMultiplier;
  const p = game.player;
  const sep = CONFIG.spawn.separation;
  const list = game.enemies.active;
  const despawnSq = CONFIG.spawn.despawnDistance ** 2;

  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    if (e.flash > 0) e.flash -= dt;
    if (e.orbCD > 0) e.orbCD -= dt;
    if (e.boomCD > 0) e.boomCD -= dt;
    if (e.slowT > 0) e.slowT -= dt;
    if (e.skillCD > 0) e.skillCD -= dt;
    if (frozen) continue;
    const slow = e.slowT > 0 ? SIKHYE_SLOW : 1; // 식혜 웅덩이에 있으면 느리게
    e.phase += dt * 6;

    if (e.behavior === 'straight') {
      e.x += e.vx * dt * slow;
      e.y += e.vy * dt * slow;
      // 화면을 지나쳐 완전히 나가면 사라짐
      if (inView(game.cam, e.x, e.y)) e.entered = true;
      else if (e.entered && !inView(game.cam, e.x, e.y, 80)) e.alive = false;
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
      e.x += mx * dt * slow;
      e.y += my * dt * slow;
    }
    // 떡에게서 너무 멀어진 적은 정리(계속 쌓여서 느려지는 것 방지)
    const fx = e.x - p.x;
    const fy = e.y - p.y;
    if (fx * fx + fy * fy > despawnSq) e.alive = false;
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
  spawnGem(game, e.x, e.y, TYPES[e.type].xp); // 경험치 구슬 떨구기
}

// 모든 적을 한 번에 없애기(처치 수에는 안 셈, 경험치도 없음)
export function clearAllEnemies(game) {
  for (const e of game.enemies.active) {
    if (e.alive) addPop(game, e.x, e.y, e.r, TYPES[e.type].color);
  }
  game.enemies.clear();
}
