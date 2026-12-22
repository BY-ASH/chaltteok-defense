// 경험치: 곰팡이를 쓰러뜨리면 경험치 구슬이 떨어지고, 가까이 가면 빨려 들어와요.
// 경험치가 차면 레벨업(강화 카드 선택).
import { CONFIG } from './config.js';
import { Pool } from './pool.js';
import { addRing, addText } from './effects.js';
import { sfx } from './audio.js';
import { current } from './stage.js';

const X = CONFIG.xp;

export function makeGem() {
  return { alive: false, x: 0, y: 0, value: 1, age: 0, magnet: false, pull: 0 };
}

export function createGemPool() {
  return new Pool(makeGem, X.maxGems);
}

// 레벨 N 에서 다음 레벨까지 필요한 경험치(스테이지가 올라가면 조금 더 필요해요)
export function xpNeeded(level) {
  return Math.round((X.base + X.linear * (level - 1) ** X.power) * current.xpMul);
}

// 경험치 얻기. 이 스테이지의 상한 레벨에 닿으면 더는 오르지 않아요(스테이지 보스 차례)
export function addXp(game, amount) {
  if (game.level >= current.cap) {
    game.xp = 0;
    return;
  }
  game.xp += amount * X.gainMul * (game.player ? game.player.xpMul : 1);
  while (game.xp >= game.xpNeed && game.level < current.cap) {
    game.xp -= game.xpNeed;
    game.level++;
    game.xpNeed = xpNeeded(game.level);
    game.pendingLevelUps++;
  }
  if (game.level >= current.cap) game.xp = 0;
}

// 곰팡이가 쓰러진 자리에 구슬 떨구기. 구슬이 너무 많으면 바로 경험치로 넣어요(손해 없음)
export function spawnGem(game, x, y, value) {
  const O = X.opening; // 처음 몇 스테이지의 첫 30초는 구슬이 넉넉해요
  if (game.runTime < O.time && current.stage <= O.maxStage) value *= O.mul;
  if (game.gems.count >= X.maxGems) {
    addXp(game, value);
    return;
  }
  const g = game.gems.acquire();
  g.x = x + (Math.random() - 0.5) * 14;
  g.y = y + (Math.random() - 0.5) * 14;
  g.value = value;
  g.age = 0;
  g.magnet = false;
  g.pull = 0;
}

// 구슬 움직이기: 획득 범위에 들어오면 떡 쪽으로 점점 빨라지며 날아와요
export function updateGems(game, dt) {
  const p = game.player;
  const reach = p.r + p.pickupRange + X.gemMagnet;
  const reach2 = reach * reach;
  const grab = p.r + 6;
  const list = game.gems.active;
  for (let i = 0; i < list.length; i++) {
    const g = list[i];
    if (!g.alive) continue;
    g.age += dt;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const d2 = dx * dx + dy * dy;
    if (!g.magnet && d2 < reach2) g.magnet = true;
    if (!g.magnet) continue;
    g.pull = Math.min(1, g.pull + dt * 4);
    const d = Math.sqrt(d2) || 1;
    const step = Math.min(d, X.gemSpeed * (0.35 + 0.65 * g.pull) * dt);
    g.x += (dx / d) * step;
    g.y += (dy / d) * step;
    if (d - step <= grab) {
      g.alive = false;
      addXp(game, g.value);
      sfx('gem');
    }
  }
  game.gems.sweep();
}

// 레벨업 순간의 효과(파동 + 글자 + 약간 회복)
export function levelUpEffects(game) {
  const p = game.player;
  addRing(game, p.x, p.y, 120, '#ffcf8a');
  addText(game, p.x, p.y - p.r - 14, 'LEVEL UP!', '#ff8fab');
  sfx('levelup');
  p.cheerTimer = 1.2;
  if (X.levelUpHeal + p.levelHeal > 0) p.hp = Math.min(p.maxHp, p.hp + X.levelUpHeal + p.levelHeal);
}
