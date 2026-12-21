// 아이템: 맵에 무작위로 나타나고, 먹으면 잠깐 스킬이 발동해요.
import { CONFIG } from './config.js';
import { circlesOverlap } from './collision.js';
import { damageEnemy } from './enemies.js';
import { healPlayer } from './player.js';
import { sfx } from './audio.js';
import { addRing, addText } from './effects.js';

const ICFG = CONFIG.items;
const TYPES = ICFG.types;
const TYPE_IDS = Object.keys(TYPES);
const { width: VW, height: VH } = CONFIG.view;
const { width: MW, height: MH } = CONFIG.map;

function pickItemType() {
  const total = TYPE_IDS.reduce((s, id) => s + TYPES[id].weight, 0);
  let roll = Math.random() * total;
  for (const id of TYPE_IDS) {
    roll -= TYPES[id].weight;
    if (roll <= 0) return id;
  }
  return TYPE_IDS[0];
}

// 지금 보이는 화면 안(위쪽 정보 영역·아래쪽 조이스틱 근처 제외)에 나와요.
export function spawnItem(game, typeId = pickItemType()) {
  const m = ICFG.edgeMargin;
  const p = game.player;
  const { x: cx, y: cy } = game.cam;
  // 떡 바로 옆에는 나오지 않게 몇 번 다시 뽑기
  let x;
  let y;
  for (let tries = 0; tries < 8; tries++) {
    x = cx + m + Math.random() * (VW - m * 2);
    y = cy + ICFG.topMargin + Math.random() * (VH - ICFG.topMargin - ICFG.bottomMargin);
    x = Math.max(m, Math.min(MW - m, x));
    y = Math.max(m, Math.min(MH - m, y));
    if (Math.hypot(x - p.x, y - p.y) > 120) break;
  }
  game.items.push({ type: typeId, x, y, r: ICFG.radius, life: ICFG.lifeTime, age: 0 });
}

export function updateItems(game, dt) {
  // 등장
  game.itemTimer -= dt;
  if (game.itemTimer <= 0) {
    game.itemTimer = ICFG.spawnInterval * game.player.itemMul;
    if (game.items.length < ICFG.maxOnMap) spawnItem(game);
  }

  // 시간 흐름 + 획득
  const p = game.player;
  const reach = p.r + p.pickupRange;
  const list = game.items;
  let i = 0;
  while (i < list.length) {
    const it = list[i];
    it.life -= dt;
    it.age += dt;
    let remove = it.life <= 0;
    if (!remove && circlesOverlap(p.x, p.y, reach, it.x, it.y, it.r)) {
      applyItem(game, it.type);
      remove = true;
    }
    if (remove) {
      list[i] = list[list.length - 1];
      list.pop();
    } else {
      i++;
    }
  }
}

// 아이템 효과 발동
export function applyItem(game, typeId) {
  const p = game.player;
  const t = TYPES[typeId];
  sfx(typeId === 'bomb' ? 'boom' : 'item');
  switch (typeId) {
    case 'bomb': {
      // 주변 곰팡이 한 번에 처치
      const list = game.enemies.active;
      const r2 = t.radius * t.radius;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!e.alive) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy <= r2) {
          // 왕곰팡이는 한 방에 안 죽고 체력의 일부만 깎여요
          damageEnemy(game, e, e.boss ? e.maxHp * CONFIG.boss.bombFraction : t.damage);
        }
      }
      addRing(game, p.x, p.y, t.radius, t.color);
      break;
    }
    case 'ice':
      game.freezeTimer = Math.max(game.freezeTimer, t.duration);
      break;
    case 'shield':
      p.shieldTimer = Math.max(p.shieldTimer, t.duration);
      break;
    case 'speed':
      p.speedTimer = Math.max(p.speedTimer, t.duration);
      break;
    case 'rapid': // 공격 속도 증가
      p.rapidTimer = Math.max(p.rapidTimer, t.duration);
      break;
    case 'multi': // 발사체가 세 갈래로
      p.multiTimer = Math.max(p.multiTimer, t.duration);
      break;
    case 'slow': // 끈적한 조청: 곰팡이가 느려짐
      game.slowTimer = Math.max(game.slowTimer, t.duration);
      break;
    case 'magnet': { // 자석: 주변 경험치 구슬을 전부 끌어당겨요
      const gems = game.gems.active;
      const r2 = t.range * t.range;
      for (let i = 0; i < gems.length; i++) {
        const g = gems[i];
        if (!g.alive) continue;
        const dx = g.x - p.x;
        const dy = g.y - p.y;
        if (dx * dx + dy * dy <= r2) {
          g.magnet = true;
          g.pull = Math.max(g.pull, 0.5);
        }
      }
      addRing(game, p.x, p.y, t.range * 0.6, t.color);
      break;
    }
    case 'tteokbokki': { // 떡볶이: 체력을 조금 채우고 한동안 매운맛(공격이 세져요)
      p.spicyTimer = Math.max(p.spicyTimer, t.duration);
      const r = healPlayer(p, (p.maxHp * t.healPct) / 100);
      if (r.hp > 0) addText(game, p.x, p.y - p.r - 30, `+${Math.round(r.hp)}`, '#ff8fab');
      addRing(game, p.x, p.y, 110, t.color);
      break;
    }
    case 'heal': {
      // 체력이 가득하면 넘친 만큼 보호막으로
      const r = healPlayer(p, t.amount);
      if (r.hp > 0) addText(game, p.x, p.y - p.r - 10, `+${Math.round(r.hp)}`, '#ff8fab');
      if (r.barrier > 0) addText(game, p.x, p.y - p.r - (r.hp > 0 ? 30 : 10), `보호막 +${Math.round(r.barrier)}`, '#5fa8e0');
      if (r.hp <= 0 && r.barrier <= 0) addText(game, p.x, p.y - p.r - 10, '보호막 가득!', '#5fa8e0');
      return;
    }
    default:
      return;
  }
  addText(game, p.x, p.y - p.r - 10, `${t.name}!`, '#8a6a5c');
}

export function itemTypeInfo(typeId) {
  return TYPES[typeId];
}
