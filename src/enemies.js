// 곰팡이 군단(적): 등장, 이동, 피해 처리
import { CONFIG } from './config.js';
import {
  spawnInterval, spawnBatch, enemySpeedMultiplier, enemyHpMultiplier, enemyDamageMultiplier,
} from './level.js';
import { addPop, addRing, addText, addSpark } from './effects.js';
import { spawnGem } from './xp.js';
import { sfx } from './audio.js';
import { inView } from './camera.js';
import { vibrate } from './haptics.js';
import { current, decadeOf } from './stage.js';
import { activeFactions, newestFaction, factionOfType } from './world.js';

const TYPES = CONFIG.enemies;
const TYPE_IDS = Object.keys(TYPES).filter((id) => !TYPES[id].isBoss); // 일반 적(보스 제외)
const BOSS = CONFIG.boss;
const SIKHYE_SLOW = CONFIG.weapons.sikhye.slow;
const { width: VW, height: VH } = CONFIG.view;

// 가장 큰 적의 반지름(충돌 검사 범위 계산용)
export const MAX_ENEMY_RADIUS = Math.max(...TYPE_IDS.map((id) => TYPES[id].radius));

// 풀에서 쓸 빈 적 객체
export function makeEnemy() {
  return {
    alive: false, type: 'spore', behavior: 'chase', boss: false, mini: false, qs: 0,
    bossState: 'chase', stateT: 0, summonT: 0, chargeT: 0, dirX: 0, dirY: 1, // 보스 전용
    x: 0, y: 0, vx: 0, vy: 0, r: 10,
    hp: 1, maxHp: 1, speed: 0, damage: 0,
    flash: 0, // 맞았을 때 하얗게 번쩍이는 시간
    orbCD: 0, // 경단에 또 맞기까지 남은 시간
    boomCD: 0, // 송편 부메랑에 또 맞기까지 남은 시간
    slowT: 0, // 식혜 웅덩이 안에 있어서 느려지는 남은 시간
    skillCD: 0, // 스킬(거대 떡)에 또 맞기까지 남은 시간
    stunT: 0, // 떡메치기·서리 폭풍에 맞아 멈춰 있는 남은 시간
    frostT: 0, // 얼어붙은 모습으로 그리는 남은 시간
    burnT: 0, burnDmg: 0, burnTick: 0, // 불타는 남은 시간 · 한 번에 받는 피해 · 다음 피해까지
    phase: 0, // 말랑말랑 흔들림용
    entered: false, // 화면 안으로 한 번이라도 들어왔는지
    aiT: 0, aiState: 'orbit', ang: 0, // 까치(빙빙 돌다 급강하)·도둑 까치 행동용
    carry: 0, // 도둑 까치가 훔친 경험치(쓰러뜨리면 돌려줘요)
    shotT: 0, // 도깨비불이 다음 불꽃을 쏘기까지
    summonType: 'blob', // 보스가 부르는 졸개 종류
    warn: false, warned: false, // 불꽃을 쏘기 직전 경고(도깨비불)
    skillId: '', skillT: 0, casts: 0, carry2: 0, // 보스 고유 기술
    armorT: 0, armorCD: 0, vulnT: 0, // 돌떡 대왕의 돌 갑옷
  };
}

// 지금(스테이지·생존 시간 기준) 어떤 종류를 뽑을지(가중치 랜덤)
//  이 스테이지에 나오는 진영(곰팡이·쥐·굳은 떡·까치·도깨비불)의 적만 나오고, 가장 새로 등장한 진영이 조금 더 자주 나와요.
function pickType(runTime, stage) {
  const act = activeFactions(stage);
  const newest = newestFaction(stage);
  let total = 0;
  const weights = TYPE_IDS.map((id) => {
    const t = TYPES[id];
    const fac = act.find((f) => f.id === factionOfType(id));
    if (!fac) return 0;
    const steps = Math.max(0, runTime - t.startTime) / CONFIG.difficulty.stepSeconds;
    let w = runTime >= t.startTime ? t.weight + t.weightPerStep * steps : 0;
    if (fac === newest && act.length > 1) w *= fac.newestBoost;
    total += w;
    return w;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < TYPE_IDS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return TYPE_IDS[i];
  }
  return 'spore';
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
  e.frostT = 0;
  e.burnT = 0;
  e.phase = Math.random() * Math.PI * 2;
  e.entered = false;
  e.carry = 0;
  e.warn = false;
  e.warned = false;
  e.aiT = 1.2 + Math.random() * 1.6;
  e.aiState = e.behavior === 'thief' ? 'player' : 'orbit';
  e.ang = Math.atan2(e.y - game.player.y, e.x - game.player.x);
  e.dirX = Math.random() < 0.5 ? 1 : -1; // 까치가 도는 방향
  e.dirY = 0;
  e.shotT = 1 + Math.random() * 1.5;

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
  // 대기 중인 보스(작은 왕곰팡이·스테이지 보스)가 있고 지금 보스가 없으면 등장(한 번에 한 마리)
  if (!game.boss && game.bossQueue.length) spawnBoss(game, game.bossQueue.shift());

  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  game.spawnTimer += spawnInterval(game.runTime, game.level) * (game.boss ? BOSS.spawnSlow : 1);
  const n = spawnBatch(game.runTime, game.level);
  for (let i = 0; i < n; i++) spawnEnemy(game, pickType(game.runTime, current.stage));
}

// ---------------- 보스: 왕곰팡이 ----------------
function showBanner(game, text, color, icon = '') {
  game.banner = { text, color, t: BOSS.bannerTime, icon };
}

// 화면 위쪽 바깥에서 등장. kind: 'mini'(작은 왕곰팡이) | 'stage'(스테이지 보스)
export function spawnBoss(game, kind = 'stage') {
  const mini = kind === 'mini';
  const fac = newestFaction(current.stage); // 이 스테이지에서 가장 새로 등장한 진영이 보스를 보내요
  const typeId = mini ? fac.mini : fac.boss;
  const t = TYPES[typeId];
  const e = game.enemies.acquire();
  e.type = typeId;
  e.summonType = fac.summon;
  e.boss = true;
  e.mini = mini;
  e.behavior = 'chase';
  e.r = t.radius;
  e.x = game.cam.x + 120 + Math.random() * (CONFIG.view.width - 240);
  e.y = Math.max(t.radius, game.cam.y - t.radius - 30);
  e.vx = e.vy = 0;
  e.speed = t.speed;
  const grow = (mini ? 1 + BOSS.hpPerMini * game.miniIndex : 1) * BOSS.hpByDecade[decadeOf(current.stage)]; // 작은 왕곰팡이는 나올 때마다 조금씩 단단해져요
  e.maxHp = e.hp = t.hp * grow * enemyHpMultiplier(0, game.level);
  e.damage = t.damage * enemyDamageMultiplier(game.level) * BOSS.damageByDecade[decadeOf(current.stage)];
  e.flash = 0;
  e.orbCD = e.boomCD = e.slowT = e.skillCD = e.stunT = e.frostT = e.burnT = 0;
  e.phase = 0;
  e.entered = true;
  e.bossState = 'chase';
  e.stateT = 0;
  const cfg = mini ? BOSS.mini : BOSS;
  const sk = BOSS.skills[fac.id];
  e.skillId = sk ? sk.id : '';
  e.skillT = sk ? sk.every * 0.6 * (mini ? BOSS.miniSkill.everyMul : 1) : 999;
  e.casts = 0;
  e.carry = 0;
  e.armorT = 0;
  e.vulnT = 0;
  e.armorCD = sk && sk.armorEvery && !mini ? sk.armorEvery * 0.7 : 999;
  e.summonT = cfg.summon.every * 0.6;
  e.chargeT = cfg.charge.every * 0.8;
  game.boss = e;
  if (mini) game.miniIndex++;
  else game.stageBossSpawned = true;
  showBanner(game, mini ? `${t.name} 등장!` : `${t.name} 등장!!`, mini ? '#3f9b8f' : '#c0507a', 'crown');
  sfx('bossAppear');
  vibrate(mini ? [50, 40, 80] : [80, 50, 120, 50, 160]);
  addRing(game, e.x, e.y, mini ? 120 : 160, t.color);
  return e;
}

// 왕곰팡이 움직임: 따라오기 → 졸개 소환 → (경고) 돌진
function updateBoss(game, e, dt, slow) {
  const p = game.player;
  const half = e.r;
  const B = e.mini ? BOSS.mini : BOSS; // 작은 왕곰팡이는 소환·돌진이 약해요
  if (e.bossState === 'chase') {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * e.speed * dt * slow;
    e.y += (dy / d) * e.speed * dt * slow;
    e.summonT -= dt;
    e.chargeT -= dt;
    e.skillT -= dt;
    updateArmor(game, e, dt);
    if (e.summonT <= 0) {
      e.summonT = B.summon.every;
      for (let i = 0; i < B.summon.count; i++) {
        const m = spawnEnemy(game, e.summonType);
        if (!m) break;
        const a = (i / B.summon.count) * Math.PI * 2 + Math.random();
        m.x = e.x + Math.cos(a) * (e.r + 16);
        m.y = e.y + Math.sin(a) * (e.r + 16);
      }
      addRing(game, e.x, e.y, e.r + 50, '#c3a6ec');
    }
    if (e.chargeT <= 0) {
      e.bossState = 'telegraph';
      e.stateT = B.charge.telegraph;
      sfx('bossWarn');
    } else if (e.skillT <= 0 && e.skillId) { // 고유 기술: 제자리에서 힘을 모은 뒤 발동
      e.bossState = 'cast';
      e.stateT = BOSS.skills[factionIdOf(e)].cast;
      sfx('bossWarn');
    }
  } else if (e.bossState === 'cast') {
    e.stateT -= dt;
    updateArmor(game, e, dt);
    if (e.stateT <= 0) {
      fireBossSkill(game, e);
      e.bossState = 'chase';
      const sk = BOSS.skills[factionIdOf(e)];
      e.skillT = sk.every * (e.mini ? BOSS.miniSkill.everyMul : 1);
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
      e.stateT = B.charge.duration;
    }
  } else {
    e.x += e.dirX * B.charge.speed * dt * slow;
    e.y += e.dirY * B.charge.speed * dt * slow;
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.bossState = 'chase';
      e.chargeT = B.charge.every;
    }
  }
  // 맵 밖으로 못 나가게
  e.x = Math.max(half, Math.min(CONFIG.map.width - half, e.x));
  e.y = Math.max(half, Math.min(CONFIG.map.height - half, e.y));
}

// 보스를 쓰러뜨렸을 때: 큰 보상.
//  작은 왕곰팡이 → 특수 강화 카드 / 스테이지 보스 → 스테이지 클리어
function onBossKilled(game, e) {
  game.boss = null;
  game.bossKills++;
  const mini = e.mini;
  const gems = mini ? BOSS.mini.rewardGems : BOSS.rewardGems;
  const base = mini ? BOSS.mini.rewardGemValue : BOSS.rewardGemValue;
  const value = Math.round(base * (1 + 0.04 * game.level));
  for (let i = 0; i < gems; i++) {
    const a = (i / gems) * Math.PI * 2;
    spawnGem(game, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, value);
  }
  if (BOSS.healDrop) {
    game.items.push({ type: 'heal', x: e.x, y: e.y, r: CONFIG.items.radius, life: CONFIG.items.lifeTime * 2, age: 0 });
  }
  if (e.carry > 0) { // 까치 대장이 빨아들인 구슬을 돌려줘요
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      spawnGem(game, e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 50, e.carry / 10);
    }
    e.carry = 0;
  }
  addRing(game, e.x, e.y, mini ? 160 : 220, '#ffcf8a');
  sfx('bossDie');
  if (mini) {
    game.pendingSpecial++; // 레벨업 카드와 별개로 '특수 강화 카드'를 골라요
    addText(game, e.x, e.y - e.r, `${TYPES[e.type].name} 처치!`, '#3f9b8f');
    showBanner(game, '특수 강화 카드를 얻어요!', '#e0a020');
  } else {
    game.stageCleared = true; // main.js 가 알아채고 클리어 화면으로 가요
    addText(game, e.x, e.y - e.r, `${TYPES[e.type].name} 처치!`, '#e0a020');
    showBanner(game, '스테이지 클리어!', '#e0a020');
  }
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
    if (e.frostT > 0) e.frostT -= dt;
    if (e.burnT > 0) { // 불타는 중: 0.5초마다 피해(멈춰 있어도 계속 타요)
      e.burnT -= dt;
      e.burnTick -= dt;
      if (e.burnTick <= 0) {
        e.burnTick += 0.5;
        if (Math.random() < 0.6) addSpark(game, e.x + (Math.random() - 0.5) * e.r, e.y - e.r * 0.4, '#ff8a5c', 1, 40, 2.8, 0.4);
        damageEnemy(game, e, e.burnDmg);
        if (!e.alive) continue;
      }
    }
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
        // 날쌘 곰팡이·도깨비불: 다가오면서 좌우로 흔들려요
        const w = Math.sin(e.phase * 0.7) * TYPES[e.type].zigzag * e.speed;
        mx += (-dy / d) * w;
        my += (dx / d) * w;
      } else if (e.behavior === 'swoop') {
        // 까치: 떡 주위를 빙빙 돌다가 갑자기 급강하
        e.aiT -= dt;
        if (e.aiState === 'orbit') {
          e.ang += dt * 1.5 * e.dirX;
          const tx = p.x + Math.cos(e.ang) * 250;
          const ty = p.y + Math.sin(e.ang) * 250;
          const td = Math.hypot(tx - e.x, ty - e.y) || 1;
          mx = ((tx - e.x) / td) * e.speed * 1.2;
          my = ((ty - e.y) / td) * e.speed * 1.2;
          if (e.aiT <= 0) { // 급강하 시작: 이때의 떡 쪽으로 곧장
            e.aiState = 'dive';
            e.aiT = 0.75;
            e.vx = dx / d;
            e.vy = dy / d;
          }
        } else {
          mx = e.vx * e.speed * 2.7;
          my = e.vy * e.speed * 2.7;
          if (e.aiT <= 0) {
            e.aiState = 'orbit';
            e.aiT = 1.6 + Math.random() * 1.6;
            e.ang = Math.atan2(e.y - p.y, e.x - p.x);
          }
        }
      } else if (e.behavior === 'thief') {
        // 떡 도둑 까치: 경험치 구슬을 훔쳐서 달아나요(쓰러뜨리면 돌려줘요)
        if (e.carry > 0) {
          mx = (-dx / d) * e.speed * 1.2;
          my = (-dy / d) * e.speed * 1.2;
          if (d > 850) e.alive = false; // 멀리 달아나면 구슬도 잃어요
        } else {
          e.aiT -= dt;
          if (e.aiT <= 0) { // 가까운 구슬 찾기(0.3초마다)
            e.aiT = 0.3;
            e.aiState = 'player';
            let best = 650 * 650;
            const gl = game.gems.active;
            for (let k = 0; k < gl.length; k++) {
              const g = gl[k];
              if (!g.alive) continue;
              const gd = (g.x - e.x) ** 2 + (g.y - e.y) ** 2;
              if (gd < best) {
                best = gd;
                e.dirX = g.x;
                e.dirY = g.y;
                e.aiState = 'gem';
              }
            }
          }
          if (e.aiState === 'gem') {
            const gx = e.dirX - e.x;
            const gy = e.dirY - e.y;
            const gd = Math.hypot(gx, gy) || 1;
            mx = (gx / gd) * e.speed * 1.1;
            my = (gy / gd) * e.speed * 1.1;
            if (gd < 24) { // 도착: 근처 구슬을 낚아채요
              const gl = game.gems.active;
              for (let k = 0; k < gl.length; k++) {
                const g = gl[k];
                if (g.alive && (g.x - e.x) ** 2 + (g.y - e.y) ** 2 < 900) {
                  e.carry += g.value;
                  g.alive = false;
                  break;
                }
              }
              e.aiState = 'player';
              e.aiT = 0;
              if (e.carry > 0) {
                addText(game, e.x, e.y - e.r - 8, '구슬 도둑!', '#7a6d8c');
                sfx('alert');
              }
            }
          }
        }
      } else if (e.behavior === 'shooter') {
        // 불꽃 도깨비불: 적당히 떨어져서 불꽃을 쏴요
        const S = TYPES[e.type].shoot;
        if (d > S.hold) {
          // 다가오기(기본 이동)
        } else if (d < S.hold * 0.7) {
          mx = (-dx / d) * e.speed;
          my = (-dy / d) * e.speed;
        } else {
          mx = (-dy / d) * e.speed * 0.7;
          my = (dx / d) * e.speed * 0.7;
        }
        e.shotT -= dt;
        e.warn = e.shotT < 0.6 && d < 640; // 쏘기 직전: 몸이 부풀며 깜빡이고 경고 표시가 떠요
        if (e.warn && !e.warned) {
          e.warned = true;
          if (inView(game.cam, e.x, e.y, 40)) sfx('alert');
        }
        if (e.shotT <= 0 && d < 640 && inView(game.cam, e.x, e.y, 40)) {
          e.shotT = S.every * (0.8 + Math.random() * 0.4);
          e.warned = false;
          e.warn = false;
          fireShot(game, e, dx / d, dy / d, S);
        }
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
  const pl = game.player;
  if (pl) {
    if (pl.crit > 0 && Math.random() < pl.crit) amount *= pl.critMul; // 치명타(기본 2배)
    if (pl.bigMul !== 1 && (e.boss || e.r >= 18)) amount *= pl.bigMul; // 곰팡이 사냥꾼
    if (pl.spicyTimer > 0) amount *= CONFIG.items.types.tteokbokki.damageMul; // 떡볶이 매운맛
  }
  if (e.boss) { // 돌떡 대왕: 돌 갑옷 중엔 피해가 줄고, 갑옷이 깨진 틈엔 더 아파요
    const sk = BOSS.skills.stale;
    if (e.armorT > 0) amount *= sk.armorMul;
    else if (e.vulnT > 0) amount *= sk.vulnMul;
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
  addSpark(game, e.x, e.y, '#fff3c4', e.boss ? 10 : 3, e.boss ? 260 : 150, 3, 0.45, true); // 퐁! 하고 별이 튀어요
  if (e.boss) {
    onBossKilled(game, e);
    return;
  }
  spawnGem(game, e.x, e.y, TYPES[e.type].xp / current.countMul); // 경험치 구슬 떨구기(적이 많은 만큼 한 마리 값은 작아요)
  if (e.carry > 0) { // 도둑 까치가 훔친 구슬을 돌려줘요
    spawnGem(game, e.x, e.y, e.carry);
    addText(game, e.x, e.y - e.r - 8, '구슬을 되찾았어요!', '#e0a020');
    e.carry = 0;
  }
  const kp = game.player;
  if (kp.killHeal > 0 && kp.hp > 0) kp.hp = Math.min(kp.maxHp, kp.hp + kp.killHeal);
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
  game.eshots.length = 0;
  game.hazards.length = 0;
}

// ---------------- 도깨비불이 쏘는 불꽃 ----------------
const MAX_SHOTS = 80;

function fireShot(game, e, ux, uy, S) {
  if (game.eshots.length >= MAX_SHOTS) return;
  const ratio = e.damage / TYPES[e.type].damage; // 스테이지·레벨에 따라 세진 만큼 불꽃도 세져요
  game.eshots.push({ x: e.x, y: e.y, vx: ux * S.speed, vy: uy * S.speed, r: 9, life: S.life, dmg: S.damage * ratio, style: 'fire' });
}

function pushShot(game, x, y, ang, speed, dmg, style, r = 8, life = 4) {
  if (game.eshots.length >= MAX_SHOTS) return;
  game.eshots.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r, life, dmg, style, ang });
}

// 불꽃 움직이기(얼음·시간 멈춤 동안은 멈춰요). 떡과 부딪히면 player.js checkEnemyShots 가 처리해요
export function updateEnemyShots(game, dt) {
  if (game.freezeTimer > 0) return;
  const list = game.eshots;
  let i = 0;
  while (i < list.length) {
    const sh = list[i];
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.life -= dt;
    if (sh.life <= 0) {
      list[i] = list[list.length - 1];
      list.pop();
    } else {
      i++;
    }
  }
}

// ---------------- 보스 고유 기술 ----------------
function factionIdOf(e) {
  return CONFIG.world.factions.find((f) => f.boss === e.type || f.mini === e.type).id;
}

// 돌떡 대왕의 돌 갑옷: 일정 간격으로 갑옷을 두르고(피해 크게 감소), 풀리면 잠깐 약해져요
function updateArmor(game, e, dt) {
  if (e.skillId !== 'slam' || e.mini) return;
  const sk = BOSS.skills.stale;
  if (e.armorT > 0) {
    e.armorT -= dt;
    if (e.armorT <= 0) {
      e.vulnT = sk.vulnTime;
      addText(game, e.x, e.y - e.r - 10, '갑옷이 깨졌어요!', '#e0a020');
      addRing(game, e.x, e.y, e.r * 1.6, '#e0a020');
      addSpark(game, e.x, e.y, '#d9cfc0', 14, 260, 5, 0.7);
      sfx('boom');
    }
  } else if (e.vulnT > 0) {
    e.vulnT -= dt;
  } else {
    e.armorCD -= dt;
    if (e.armorCD <= 0) {
      e.armorT = sk.armorTime;
      e.armorCD = sk.armorEvery;
      addText(game, e.x, e.y - e.r - 10, '돌 갑옷!', '#8f836f');
      addRing(game, e.x, e.y, e.r * 1.4, '#a89c88');
    }
  }
}

// 위험 구역(경고가 뜬 뒤 터져요). kind: 'circle' | 'band' | 'call'(시간이 되면 함수를 실행)
function addHazard(game, h) {
  if (game.hazards.length >= 40) return;
  h.t = 0;
  h.boom = false;
  h.boomT = 0;
  h.hit = false;
  game.hazards.push(h);
}

function ringShots(game, e, sk, offset) {
  const n = Math.max(6, Math.round(sk.count * (e.mini ? BOSS.miniSkill.countMul + 0.2 : 1)));
  for (let i = 0; i < n; i++) {
    pushShot(game, e.x, e.y, offset + (i / n) * Math.PI * 2, sk.speed, e.damage * sk.damage, 'spore', 9, 4.2);
  }
  addRing(game, e.x, e.y, e.r + 40, '#9fd48c');
}

function fireBossSkill(game, e) {
  const p = game.player;
  const sk = BOSS.skills[factionIdOf(e)];
  const mm = e.mini ? BOSS.miniSkill.countMul : 1;
  e.casts++;
  sfx('bossWarn');
  switch (sk.id) {
    case 'sporeburst': { // 포자 폭발: 사방으로 포자 고리(두 번째 고리는 어긋나게)
      ringShots(game, e, sk, Math.random() * 6.28);
      if (!e.mini) {
        const off = Math.random() * 6.28;
        addHazard(game, { kind: 'call', warn: 0.55, fn: () => { if (e.alive) ringShots(game, e, sk, off); } });
      }
      break;
    }
    case 'ratwave': { // 쥐떼 행렬: 경고 띠가 뜬 뒤 쥐들이 한 줄로 쏟아져요
      const horizontal = Math.random() < 0.5;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const n = Math.max(4, Math.round(sk.count * mm));
      const cam = game.cam;
      const band = sk.band;
      const h = {
        kind: 'band', warn: sk.warn, horizontal, dir, color: '#e0405a',
        x: horizontal ? cam.x : Math.max(cam.x + band, Math.min(cam.x + VW - band, p.x)) - band / 2,
        y: horizontal ? Math.max(cam.y + 200, Math.min(cam.y + VH - 120, p.y)) - band / 2 : cam.y,
        w: horizontal ? VW : band, h: horizontal ? band : VH,
      };
      h.onBoom = () => {
        for (let i = 0; i < n; i++) {
          const r = spawnEnemy(game, 'ratdash');
          if (!r) break;
          const along = horizontal ? h.y + (i + 0.5) * (band / n) : h.x + (i + 0.5) * (band / n);
          const start = horizontal ? (dir > 0 ? cam.x - 60 - (i % 3) * 30 : cam.x + VW + 60 + (i % 3) * 30) : (dir > 0 ? cam.y - 60 - (i % 3) * 30 : cam.y + VH + 60 + (i % 3) * 30);
          r.x = horizontal ? start : along;
          r.y = horizontal ? along : start;
          r.vx = horizontal ? dir * sk.speed : 0;
          r.vy = horizontal ? 0 : dir * sk.speed;
          r.entered = false;
        }
        sfx('bossWarn');
      };
      addHazard(game, h);
      break;
    }
    case 'slam': { // 내리치기: 둥근 경고 뒤 충격파(연달아 세 번, 자리가 조금씩 달라요)
      const n = Math.max(1, Math.round(sk.slams * (e.mini ? 0.67 : 1)));
      for (let i = 0; i < n; i++) {
        addHazard(game, {
          kind: 'circle', warn: sk.warn + i * 0.6, r: sk.radius,
          x: p.x + (i ? (Math.random() - 0.5) * 220 : 0), y: p.y + (i ? (Math.random() - 0.5) * 220 : 0),
          dmg: e.damage * sk.damage, color: '#c9a27e', shake: true,
        });
      }
      break;
    }
    case 'feathers': { // 깃털 폭풍(+ 몇 번에 한 번은 화면의 구슬을 빨아들여요)
      if (!e.mini && e.casts % sk.stealEvery === 0) {
        stealGems(game, e, sk);
        break;
      }
      for (let v = 0; v < sk.volleys; v++) {
        addHazard(game, {
          kind: 'call', warn: v * 0.55,
          fn: () => {
            if (!e.alive) return;
            const base = Math.atan2(p.y - e.y, p.x - e.x);
            const n = Math.max(5, Math.round(sk.count * mm));
            for (let i = 0; i < n; i++) {
              const a = base + (i / (n - 1) - 0.5) * sk.spread;
              pushShot(game, e.x, e.y, a, sk.speed, e.damage * sk.damage, 'feather', 8, 3.6);
            }
            addRing(game, e.x, e.y, e.r + 30, '#6d6580');
          },
        });
      }
      break;
    }
    case 'firerain': { // 불꽃 비: 바닥에 불 자리가 표시된 뒤 불덩이가 떨어져요
      const n = Math.max(4, Math.round(sk.count * mm));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * sk.spread;
        addHazard(game, {
          kind: 'circle', warn: sk.warn + Math.random() * 0.5, r: sk.radius,
          x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, dmg: e.damage * sk.damage, color: '#ff6f4d', fire: true,
        });
      }
      break;
    }
    default:
      break;
  }
}

// 까치 대장: 화면의 경험치 구슬 일부를 빨아들여요(쓰러뜨리면 돌려줘요)
function stealGems(game, e, sk) {
  const list = game.gems.active;
  let total = 0;
  let n = 0;
  for (let i = 0; i < list.length && n < 40; i++) {
    const g = list[i];
    if (!g.alive || Math.random() > sk.stealShare) continue;
    total += g.value;
    n++;
    g.alive = false;
    addSpark(game, g.x, g.y, '#ffe08a', 1, 60, 3, 0.5);
  }
  e.carry += total;
  addRing(game, e.x, e.y, e.r + 80, '#ffe08a');
  addText(game, e.x, e.y - e.r - 12, n > 0 ? '구슬을 빨아들여요!' : '깃털 폭풍!', '#7a6d8c');
  sfx('alert');
}

export function updateHazards(game, dt) {
  if (game.freezeTimer > 0) return;
  const list = game.hazards;
  let i = 0;
  while (i < list.length) {
    const h = list[i];
    h.t += dt;
    let remove = false;
    if (h.kind === 'call') {
      if (h.t >= h.warn) {
        h.fn();
        remove = true;
      }
    } else if (!h.boom) {
      if (h.t >= h.warn) {
        h.boom = true;
        if (h.onBoom) h.onBoom();
        if (h.kind === 'circle') {
          addRing(game, h.x, h.y, h.r, h.color);
          addSpark(game, h.x, h.y, h.fire ? '#ffb36b' : '#d9cfc0', h.fire ? 10 : 12, 240, 4, 0.55);
          sfx(h.fire ? 'boomSmall' : 'boom');
        }
      }
    } else {
      h.boomT += dt;
      if (h.boomT > 0.35) remove = true;
    }
    if (remove) {
      list[i] = list[list.length - 1];
      list.pop();
    } else {
      i++;
    }
  }
}
