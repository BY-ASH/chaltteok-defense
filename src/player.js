// 플레이어(떡): 이동, 체력, 피격, 버프 시간
import { CONFIG } from './config.js';
import { circlesOverlap } from './collision.js';
import { MAX_ENEMY_RADIUS, damageEnemy } from './enemies.js';
import { giveStartWeapons } from './weapons/index.js';
import { sfx } from './audio.js';
import { applyGear, applyCosmetic } from './meta.js';
import { vibrate } from './haptics.js';
import { updateSynergy } from './synergy.js';
import { addRing, addSpark } from './effects.js';

const PCFG = CONFIG.player;
const { width: W, height: H } = CONFIG.map;

export function createPlayer(meta = null) {
  const p = {
    x: W / 2,
    y: H / 2,
    r: PCFG.radius,
    hp: PCFG.maxHp,
    maxHp: PCFG.maxHp,
    barrier: 0, // 보호막(체력보다 먼저 닳음). 체력이 가득할 때 회복하면 생겨요
    speed: PCFG.speed,
    pickupRange: PCFG.pickupRange, // 아이템·경험치 획득 범위
    // 레벨업 강화로 올라가는 능력치(처음엔 기본값)
    damageMul: 1, // 공격력 배율
    fireRateMul: 1, // 공격 속도 배율
    extraShots: 0, // 추가 발사체 수
    pierce: 0, // 관통(몇 마리를 더 뚫는지)
    rangeMul: 1, // 사거리 배율
    upgradeLevels: {}, // 강화별로 몇 번 골랐는지
    invincibleTimer: 0,
    shieldTimer: 0,
    speedTimer: 0,
    rapidTimer: 0, // 연사 아이템
    multiTimer: 0, // 세 갈래 아이템
    hurtTimer: 0, // 맞은 표정 유지 시간
    lookX: 0, // 바라보는 방향(-1 ~ 1)
    moving: false,
    walkPhase: 0,
    regen: 0, // 초당 체력 회복
    armor: 0, // 받는 피해 감소 비율(0~0.6)
    crit: 0, // 치명타 확률(0~0.6)
    invMul: 1, // 맞은 뒤 무적 시간 배율
    xpMul: 1, // 경험치 배율
    skillCdMul: 1, // 스킬 쿨타임이 흐르는 속도 배율
    skills: [], // 가진 특수 스킬(칸 순서대로)
    hasteTimer: 0, // 시간 멈춤 동안 공격이 빨라지는 남은 시간
    giantTimer: 0, // 거대 떡 남은 시간
    weapons: {}, // 가진 무기(이름으로 찾기)
    weaponList: [], // 가진 무기(순서대로 돌리기)
  };
  p.killHeal = 0; // 곰팡이 한 마리를 잡을 때 회복하는 체력
  p.critMul = 2; // 치명타 피해 배율
  p.shieldRegen = 0; // 5초에 최대 체력의 몇 %씩 보호막이 차오르는지
  p.bigMul = 1; // 보스·큰 곰팡이에게 주는 피해 배율
  p.itemMul = 1; // 아이템 등장 간격 배율(작을수록 자주)
  p.cheerTimer = 0; // 기쁜 표정을 짓는 남은 시간(레벨업·보상)
  p.synCounts = { melee: 0, ranged: 0, tank: 0 }; // 계열별로 모은 개수
  p.synLv = { melee: 0, ranged: 0, tank: 0 }; // 계열별 열린 단계
  p.meleeMul = 1; // 근접 무기·스킬 공격력 배율(근접 1단계)
  p.meleeShock = false; // 근접 2단계: 맞으면 주변을 밀쳐내요
  p.meleeRange = 1; // 근접 범위 배율(넓은 휘두르기 카드)
  p.areaMul = 1; // 폭발·웅덩이 범위 배율(큰 폭발 카드)
  p.thorns = 0; // 맞으면 주변 적에게 주는 피해(가시 갑옷 카드)
  p.levelBarrier = 0; // 레벨업할 때 보호막(레벨업 방패 카드)
  p.levelHeal = 0; // 레벨업 때 더 회복하는 체력(꾸미기 능력치)
  p.spicyTimer = 0; // 떡볶이 아이템(매운맛) 남은 시간
  p.luck = 0; // 영구 능력치 '행운' 레벨(좋은 카드 확률)
  giveStartWeapons(p);
  updateSynergy(p); // 시작 무기(떡꼬치=원거리)도 센다
  if (meta) {
    applyGear(p, meta); // 영구 능력치(스탯·장비) 적용
    applyCosmetic(p, meta); // 입고 있는 꾸미기(영웅·전설)의 능력치
  }
  return p;
}

// 보호막이 최대 얼마까지 쌓일 수 있는지
export function barrierMax(p) {
  return p.maxHp * PCFG.barrierMaxRatio;
}

// 체력 회복. 체력이 가득 차서 넘친 만큼은 보호막으로 바뀌어요(보호막 한도까지).
// 반환: { hp: 실제 회복된 체력, barrier: 새로 생긴 보호막 }
const healResult = { hp: 0, barrier: 0 };
export function healPlayer(p, amount) {
  const room = p.maxHp - p.hp;
  const toHp = Math.min(room, amount);
  p.hp += toHp;
  const overflow = amount - toHp;
  const toBarrier = Math.max(0, Math.min(overflow, barrierMax(p) - p.barrier));
  p.barrier += toBarrier;
  healResult.hp = toHp;
  healResult.barrier = toBarrier;
  return healResult;
}

export function currentSpeed(p) {
  const mult = p.speedTimer > 0 ? CONFIG.items.types.speed.multiplier : 1;
  const giant = p.giantTimer > 0 ? CONFIG.skills.giant.speedMul : 1;
  return p.speed * mult * giant;
}

// 지금 떡을 그리는 크기 배율(거대 떡 스킬 중에는 커져요)
export function bodyScale(p) {
  return p.giantTimer > 0 ? CONFIG.skills.giant.scale : 1;
}

export function updatePlayer(game, dt, input) {
  const p = game.player;
  let mx = 0;
  let my = 0;

  // 우선순위: 키보드 → 터치 조이스틱 → 마우스
  const key = input.keyboardMove();
  const stick = input.stickMove();
  let mouseLeft = Infinity; // 마우스 목표까지 남은 거리
  if (key.x !== 0 || key.y !== 0) {
    // 키보드를 누르면 마우스 목표는 취소
    input.clearMouseTarget();
    mx = key.x;
    my = key.y;
  } else if (stick.x !== 0 || stick.y !== 0) {
    // 조이스틱을 쓰는 동안은 '톡 터치' 목표를 지워요
    input.clearMouseTarget();
    mx = stick.x;
    my = stick.y;
  } else if (input.mouseDown || input.mouseTarget || input.tapScreen) {
    // 모바일 '톡 터치': 그 자리를 맵 좌표로 바꿔서 목표로 삼아요(손가락을 떼도 도착할 때까지 이동)
    if (input.tapScreen && !input.mouseDown) {
      input.mouseTarget = { x: input.tapScreen.x + game.cam.x, y: input.tapScreen.y + game.cam.y };
      input.tapScreen = null;
    }
    // 마우스는 화면 좌표 → 맵 좌표로 바꿔서 목표로 삼아요.
    // 누르고 있는 동안은 카메라가 움직여도 커서 쪽을 계속 따라가게 매 프레임 다시 계산
    if (input.mouseDown) {
      if (!input.mouseTarget) input.mouseTarget = { x: 0, y: 0 };
      input.mouseTarget.x = input.mouseScreen.x + game.cam.x;
      input.mouseTarget.y = input.mouseScreen.y + game.cam.y;
    }
    const dx = input.mouseTarget.x - p.x;
    const dy = input.mouseTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > PCFG.mouseStopDistance) {
      mx = dx / d;
      my = dy / d;
      mouseLeft = d;
    } else if (!input.mouseDown) {
      input.mouseTarget = null; // 도착
    }
  }

  const sp = currentSpeed(p);
  // 마우스 목표를 지나치지 않게 마지막 걸음은 남은 거리만큼만
  const step = Math.min(sp * dt, mouseLeft);
  p.x += mx * step;
  p.y += my * step;

  // 맵(넓은 떡판) 밖으로 못 나가게
  p.x = Math.max(p.r, Math.min(W - p.r, p.x));
  p.y = Math.max(p.r, Math.min(H - p.r, p.y));

  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    p.walkPhase += dt * 14;
    const dirX = mx / Math.hypot(mx, my);
    p.lookX += (dirX - p.lookX) * Math.min(1, dt * 10);
  } else {
    p.walkPhase = 0;
  }

  // 시간 줄이기
  p.invincibleTimer = Math.max(0, p.invincibleTimer - dt);
  if (p.regen > 0 && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
  if (p.shieldRegen > 0 && p.hp > 0) {
    p.barrier = Math.min(barrierMax(p), p.barrier + ((p.maxHp * p.shieldRegen) / 100 / 5) * dt);
  }
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  p.speedTimer = Math.max(0, p.speedTimer - dt);
  p.rapidTimer = Math.max(0, p.rapidTimer - dt);
  p.multiTimer = Math.max(0, p.multiTimer - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  p.hasteTimer = Math.max(0, p.hasteTimer - dt);
  p.spicyTimer = Math.max(0, p.spicyTimer - dt);
  p.cheerTimer = Math.max(0, p.cheerTimer - dt);
  if (p.giantTimer > 0) {
    p.giantTimer -= dt;
    // 작아지는 순간에 곰팡이 한가운데일 수 있으니 잠깐 무적
    if (p.giantTimer <= 0) p.invincibleTimer = Math.max(p.invincibleTimer, 0.8);
  }
}

// 떡이 피해를 받는 공통 처리(보호막 → 체력, 잠깐 무적, 맞은 횟수, 소리·진동)
export function damagePlayer(game, rawDamage) {
  const p = game.player;
  let dmg = rawDamage * (1 - p.armor);
  const absorbed = Math.min(p.barrier, dmg);
  p.barrier -= absorbed;
  dmg -= absorbed;
  p.hp = Math.max(0, p.hp - dmg);
  p.invincibleTimer = PCFG.invincibleTime * p.invMul;
  p.hurtTimer = 0.4;
  game.hits = (game.hits || 0) + 1; // 맞은 횟수(별점 ★3 기준)
  sfx('hurt');
  vibrate(40);
  if (p.meleeShock || p.thorns > 0) reactToHit(game, p); // 근접 2단계 충격파 · 가시 갑옷
}

// 도깨비불이 쏜 불꽃과 부딪혔는지(무적·방어막·거대 떡 중에는 불꽃만 사라져요)
export function checkEnemyShots(game) {
  const p = game.player;
  const list = game.eshots;
  let i = 0;
  while (i < list.length) {
    const sh = list[i];
    const dx = sh.x - p.x;
    const dy = sh.y - p.y;
    const reach = p.r * 0.85 + sh.r;
    if (dx * dx + dy * dy <= reach * reach) {
      list[i] = list[list.length - 1];
      list.pop();
      if (p.giantTimer > 0 || p.invincibleTimer > 0 || p.shieldTimer > 0) continue;
      damagePlayer(game, sh.dmg);
    } else {
      i++;
    }
  }
}

// 맞았을 때 주변 적에게 반응: 근접 2단계는 밀쳐내고, 가시 갑옷은 피해를 줘요
function reactToHit(game, p) {
  const R = 150;
  game.grid.query(p.x, p.y, R + MAX_ENEMY_RADIUS, hitNear);
  for (let i = 0; i < hitNear.length; i++) {
    const e = hitNear[i];
    if (!e.alive) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > R + e.r * 0.5) continue;
    if (p.thorns > 0) damageEnemy(game, e, p.thorns * p.damageMul);
    if (p.meleeShock && e.alive && !e.boss) {
      e.x += (dx / d) * 70;
      e.y += (dy / d) * 70;
      e.stunT = Math.max(e.stunT, 0.35);
    }
  }
  if (p.meleeShock) {
    addRing(game, p.x, p.y, R, '#ff8a7a');
    addSpark(game, p.x, p.y, '#ffd0c4', 8, 220, 4, 0.5);
  }
}

const hitNear = [];

// 보스의 위험 구역(바닥 표시)이 터질 때 그 안에 있으면 피해
export function checkHazards(game) {
  const p = game.player;
  const list = game.hazards;
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    if (h.kind !== 'circle' || !h.boom || h.hit) continue;
    h.hit = true;
    const dx = h.x - p.x;
    const dy = h.y - p.y;
    const reach = h.r * 0.95 + p.r * 0.4;
    if (dx * dx + dy * dy > reach * reach) continue;
    if (p.giantTimer > 0 || p.invincibleTimer > 0 || p.shieldTimer > 0) continue;
    damagePlayer(game, h.dmg);
  }
}

const nearby = [];

// 곰팡이와 부딪혔는지 검사. 맞으면 체력 감소 + 잠깐 무적
export function checkPlayerHits(game) {
  const p = game.player;
  if (p.giantTimer > 0) {
    slam(game);
    return; // 거대 떡 동안은 피해 없음
  }
  if (p.invincibleTimer > 0 || p.shieldTimer > 0) return;
  game.grid.query(p.x, p.y, p.r + MAX_ENEMY_RADIUS, nearby);
  for (let i = 0; i < nearby.length; i++) {
    const e = nearby[i];
    // 겉모습보다 판정을 조금 작게(억울한 피격 줄이기)
    if (e.alive && circlesOverlap(p.x, p.y, p.r * 0.8, e.x, e.y, e.r * 0.85)) {
      damagePlayer(game, e.damage); // 보호막이 있으면 먼저 닳고, 남은 피해만 체력이 깎여요
      return;
    }
  }
}

// 거대 떡: 부딪힌 곰팡이를 짓눌러요(같은 곰팡이는 slamCooldown 마다)
const slamNear = [];
function slam(game) {
  const p = game.player;
  const C = CONFIG.skills.giant;
  const R = p.r * C.scale;
  const dmg = C.slamDamage * p.damageMul;
  game.grid.query(p.x, p.y, R + MAX_ENEMY_RADIUS, slamNear);
  for (let i = 0; i < slamNear.length; i++) {
    const e = slamNear[i];
    if (e.alive && e.skillCD <= 0 && circlesOverlap(p.x, p.y, R, e.x, e.y, e.r * 0.9)) {
      damageEnemy(game, e, dmg);
      e.skillCD = C.slamCooldown;
    }
  }
}
