// 세계관: 지금은 '떡' 하나. 이름·적 종류(진영)·배경음 목록을 config.world 에서 읽어요.
// 나중에 '빵' 같은 새 세계관을 만들 때는 config 에 world 묶음을 더하고 여기서 고르게 하면 돼요.
import { CONFIG } from './config.js';

export const WORLD = CONFIG.world;
export const FACTIONS = WORLD.factions;

// 이 스테이지에 나오는 진영들(쌓여서 나와요: 41스테이지면 곰팡이·쥐·굳은 떡·까치·도깨비불 모두)
export function activeFactions(stage) {
  return FACTIONS.filter((f) => stage >= f.from);
}

// 이 스테이지에서 가장 새로 등장한 진영(보스 종류, 등장 비율 강조에 써요)
export function newestFaction(stage) {
  const a = activeFactions(stage);
  return a[a.length - 1];
}

export function factionOfType(typeId) {
  return CONFIG.enemies[typeId].faction || 'mold';
}
