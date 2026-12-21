// 무기 모음. 떡이 가진 무기들을 한꺼번에 움직이고 그려요.
//  - 새 무기: 이 폴더에 파일 하나(id / init / update / drawUnder·drawOver) 만들고
//    아래 MODULES 에 넣은 뒤, config.js 의 weapons 에 항목을 추가하면 돼요.
//  - 무기 상태는 떡(player.weaponList)에 들어 있어서, 새 판을 시작하면 자동으로 처음 상태가 돼요.
import { CONFIG } from '../config.js';
import skewer, { makeBullet, updateBullets } from './skewer.js';
import dango from './dango.js';
import sikhye from './sikhye.js';
import songpyeon from './songpyeon.js';
import sauce from './sauce.js';
import garae from './garae.js';

export { makeBullet, updateBullets };

const MODULES = [skewer, dango, sikhye, songpyeon, sauce, garae];
const BY_ID = {};
for (const m of MODULES) BY_ID[m.id] = m;

export const WEAPON_IDS = MODULES.map((m) => m.id);
export const MAX_WEAPON_LEVEL = CONFIG.weapons.maxLevel;

// 무기를 얻거나(없을 때) 무기 레벨 올리기(있을 때). gain 만큼 오르고 최대 레벨까지
export function giveWeapon(p, id, gain = 1) {
  const have = p.weapons[id];
  if (have) {
    have.level = Math.min(MAX_WEAPON_LEVEL, have.level + gain);
    return have;
  }
  const w = { id, level: Math.min(MAX_WEAPON_LEVEL, gain), mod: BY_ID[id] };
  w.mod.init(w);
  p.weapons[id] = w;
  p.weaponList.push(w);
  return w;
}

// 떡이 처음 가지고 시작하는 무기 준비
export function giveStartWeapons(p) {
  for (const id of CONFIG.weapons.startWeapons) giveWeapon(p, id, 1);
}

// 가진 무기 모두 공격(자동)
export function updateWeapons(game, dt) {
  const list = game.player.weaponList;
  for (let i = 0; i < list.length; i++) list[i].mod.update(game, dt, list[i]);
}

// 맵 바닥 쪽(곰팡이·떡 아래)에 그리는 것: 식혜 웅덩이
export function drawWeaponsUnder(ctx, game) {
  const list = game.player.weaponList;
  for (let i = 0; i < list.length; i++) list[i].mod.drawUnder?.(ctx, game, list[i]);
}

// 떡 위에 그리는 것: 경단, 송편 부메랑
export function drawWeaponsOver(ctx, game) {
  const list = game.player.weaponList;
  for (let i = 0; i < list.length; i++) list[i].mod.drawOver?.(ctx, game, list[i]);
}

// 카드·화면에 보여줄 설명(레벨별 세기)
export function describeWeapon(id, level) {
  return BY_ID[id].describe(level);
}
