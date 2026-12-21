// 곰팡이 군단(적): 등장, 이동, 피해 처리
import { CONFIG } from './config.js';
import {
  spawnInterval, spawnBatch, enemySpeedMultiplier, enemyHpMultiplier, enemyDamageMultiplier,
} from './level.js';
import { addPop, addRing, addText } from './effects.js';
import { spawnGem } from './xp.js';
import { sfx } from './audio.js';
import { inView } from './camera.js';

const TYPES = CONFIG.enemies;
const TYPE_IDS = Object.keys(TYPES).filter((id) => !TYPES[id].isBoss); // 일반 곰팡이(보스 제외)
const BOSS = CONFIG.boss;
const SIKHYE_SLOW = CONFIG.weapons.sikhye.slow;
const { width: VW, height: VH } = CONFIG.view;

// 가장 큰 적의 반지름(충돌 검사 범위 계산용)
export const MAX_ENEMY_RADIUS = Math.max(...TYPE_IDS.map((id) => TYPES[id].radius));

// 풀에서 쓸 빈 적 객체
export function makeEnemy() {
  return {
    alive: false, type: 'spore', behavior: 'chase', boss: false, qs: 0,
    bossState: 'chase', stateT: 0, summonT: 0, chargeT: 0, dirX: 0, dirY: 1, // 보스 전용
    x: 0, y: 0, vx: 0, vy: 0, r: 10,
    hp: 1, maxHp: 1, speed: 0, damage: 0,
    flash: 0, // 맞았을 때 하얗게 번쩍이는 시간
    orbCD: 0, // 경단에 또 맞기까지 남은 시간
    boomCD: 0, // 송편 부메랑에 또 맞기까지 남은 시간
    slowT: 0, // 식혜 웅덩이 안에 있어서 느려지는 남은 시간
    skillCD: 0, // 스킬(거대 떡)에 또 맞기까지 남은 시간
    stunT: 0, // 떡메치기에 맞아 멈춰 있는 남은 시간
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
  e.speed = t.speed * enemySpeedMultiplier(runTime, game.level);
  e.maxHp = e.hp = t.hp * enemyHpMultiplier(runTime, game.level);
  e.damage = t.damage * enemyDamageMultiplier(game.level);
  e.flash = 0;
  e.orbCD = 0;
  e.boomCD = 0;
  e.slowT = 0;
  e.skillCD = 0;
  e.stunT = 0;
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
  // 보스 등장 시간이 되면 왕곰팡이 등장(한 번에 한 마리)
  if (!game.boss && game.runTime >= game.nextBossTime) spawnBoss(game);

  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  game.spawnTimer += spawnInterval(game.runTime, game.level) * (game.boss ? BOSS.spawnSlow : 1);
  const n = spawnBatch(game.runTime, game.level);
  for (let i = 0; i < n; i++) spawnEnemy(game, pickType(game.runTime));
}

// ---------------- 보스: 왕곰팡이 ----------------
function showBanner(game, text, color) {
  game.banner = { text, color, t: BOSS.bannerTime };
}

// 화면 위쪽 바깥에서 등장. 나올 때마다 체력이 더 많아져요
export function spawnBoss(game) {
  const t = TYPES.boss;
  const e = game.enemies.acquire();
  e.type = 'boss';
  e.boss = true;
  e.behavior = 'chase';
  e.r = t.radius;
  e.x = game.cam.x + 120 + Math.random() * (CONFIG.view.width - 240);
  e.y = Math.max(t.radius, game.cam.y - t.radius - 30);
  e.vx = e.vy = 0;
  e.speed = t.speed;
  e.maxHp = e.hp = t.hp * (1 + BOSS.hpPerBoss * game.bossIndex) * enemyHpMultiplier(0, game.level);
  e.damage = t.damage * enemyDamageMultiplier(game.level);
  e.flash = 0;
  e.orbCD = e.boomCD = e.slowT = e.skillCD = 0;
  e.phase = 0;
  e.entered = true;
  e.bossState = 'chase';
  e.stateT = 0;
  e.summonT = BOSS.summon.every * 0.6;
  e.chargeT = BOSS.charge.every * 0.8;
  game.boss = e;
  game.bossIndex++;
  game.nextBossTime = Infinity; // 처치할 때까지 다음 보스는 안 나와요
  showBanner(game, '왕곰팡이 등장!!', '#c0507a');
  sfx('bossAppear');
  addRing(game, e.x, e.y, 160, '#b99edf');
  return e;
}

// 왕곰팡이 움직임: 따라오기 → 졸개 소환 → (경고) 돌진
function updateBoss(game, e, dt, slow) {
  const p = game.player;
  const half = e.r;
  if (e.bossState === 'chase') {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * e.speed * dt * slow;
    e.y += (dy / d) * e.speed * dt * slow;
    e.summonT -= dt;
    e.chargeT -= dt;
    if (e.summonT <= 0) {
      e.summonT = BOSS.summon.every;
      for (let i = 0; i < BOSS.summon.count; i++) {
        const m = spawnEnemy(game, BOSS.summon.type);
        if (!m) break;
        const a = (i / BOSS.summon.count) * Math.PI * 2 + Math.random();
        m.x = e.x + Math.cos(a) * (e.r + 16);
        m.y = e.y + Math.sin(a) * (e.r + 16);
      }
      addRing(game, e.x, e.y, e.r + 50, '#c3a6ec');
    }
    if (e.chargeT <= 0) {
      e.bossState = 'telegraph';
      e.stateT = BOSS.charge.telegraph;
      sfx('bossWarn');
    }
  } else if (e.bossState === 'telegraph') {
    // 경고 동안 떡 쪽을 조준(마지막 0.25초는 방향 고정 → 피할 틈)
    e.stateT -= dt;
    if (e.stateT > 0.25) {
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.dirX = dx / d;
      e.dirY = dy / d;
    }
    if (e.stateT <= 0) {
      e.bossState = 'charge';
      e.stateT = BOSS.charge.duration;
    }
  } else {
    e.x += e.dirX * BOSS.charge.speed * dt * slow;
    e.y += e.dirY * BOSS.charge.speed * dt * slow;
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.bossState = 'chase';
      e.chargeT = BOSS.charge.every;
    }
  }
  // 맵 밖으로 못 나가게
  e.x = Math.max(half, Math.min(CONFIG.map.width - half, e.x));
  e.y = Math.max(half, Math.min(CONFIG.map.height - half, e.y));
}

// 보스를 쓰러뜨렸을 때: 큰 보상
function onBossKilled(game, e) {
  const n = game.bossIndex; // 이미 +1 된 상태라 '몇 번째 보스'
  game.boss = null;
  game.bossKills++;
  game.nextBossTime = game.runTime + BOSS.interval;
  const value = Math.round(BOSS.rewardGemValue * (1 + 0.5 * (n - 1)));
  for (let i = 0; i < BOSS.rewardGems; i++) {
    const a = (i / BOSS.rewardGems) * Math.PI * 2;
    spawnGem(game, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, value);
  }
  if (BOSS.healDrop) {
    game.items.push({ type: 'heal', x: e.x, y: e.y, r: CONFIG.items.radius, life: CONFIG.items.lifeTime * 2, age: 0 });
  }
  addRing(game, e.x, e.y, 220, '#ffcf8a');
  addText(game, e.x, e.y - e.r, '왕곰팡이 처치!', '#e0a020');
  showBanner(game, '왕곰팡이를 물리쳤어요!', '#e0a020');
  sfx('bossDie');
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
    if (e.stunT > 0) {
      e.stunT -= dt;
      continue; // 떡메치기에 맞아 잠깐 멈춤
    }
    if (frozen) continue;
    const slow = e.slowT > 0 ? SIKHYE_SLOW : 1; // 식혜 웅덩이에 있으면 느리게
    e.phase += dt * 6;

    if (e.boss) {
      updateBoss(game, e, dt, slow);
      continue; // 왕곰팡이는 멀어져도 사라지지 않아요
    }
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
      if (e.behavior === 'zigzag') {
        // 날쌘 곰팡이: 다가오면서 좌우로 흔들려요
        const w = Math.sin(e.phase * 0.7) * TYPES[e.type].zigzag * e.speed;
        mx += (-dy / d) * w;
        my += (dx / d) * w;
      }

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
  const crit = game.player ? game.player.crit : 0;
  if (crit > 0 && Math.random() < crit) { // 치명타: 피해 2배
    amount *= 2;
  }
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
  sfx('kill');
  addPop(game, e.x, e.y, e.r, TYPES[e.type].color);
  if (e.boss) {
    onBossKilled(game, e);
    return;
  }
  spawnGem(game, e.x, e.y, TYPES[e.type].xp); // 경험치 구슬 떨구기
  const split = TYPES[e.type].split;
  if (split) { // 분열 곰팡이: 작은 곰팡이로 갈라져요
    for (let i = 0; i < split.count; i++) {
      const m = spawnEnemy(game, split.type);
      if (!m) break;
      const a = (i / split.count) * Math.PI * 2 + Math.random();
      m.x = e.x + Math.cos(a) * 16;
      m.y = e.y + Math.sin(a) * 16;
      m.entered = true;
    }
  }
}

// 모든 적을 한 번에 없애기(처치 수에는 안 셈, 경험치도 없음)
export function clearAllEnemies(game) {
  for (const e of game.enemies.active) {
    if (e.alive) addPop(game, e.x, e.y, e.r, TYPES[e.type].color);
  }
  game.enemies.clear();
}
