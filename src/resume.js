// 이어 하기: 하던 판의 '떡의 성장'만 담아 두었다가 되살려요. 곰팡이·구슬·총알은 새로 나와요.
import { giveWeapon, WEAPON_IDS } from './weapons/index.js';
import { giveSkill, SKILL_IDS } from './skills/index.js';
import { xpNeeded } from './xp.js';
import { SKINS, skinIndexById } from './skins/index.js';

const RUN_KEYS = ['stage', 'runTime', 'level', 'xp', 'hits', 'kills', 'bossKills', 'bossCheckLevel', 'miniIndex',
  'stageBossQueued', 'stageBossSpawned', 'pendingLevelUps', 'pendingSpecial'];
const GRACE = 2; // 이어 한 직후 숨 돌리는 시간(초)

export function snapshot(game) {
  const { weapons, weaponList, skills, ...player } = game.player;
  const data = { v: 1, skin: SKINS[game.skinIndex].id, bossQueue: [...game.bossQueue] };
  for (const k of RUN_KEYS) data[k] = game[k];
  // 싸우던 보스는 처음 체력으로 다시 나오게 대기 줄 맨 앞에 넣어요
  if (game.boss) {
    data.bossQueue.unshift(game.boss.mini ? 'mini' : 'stage');
    if (game.boss.mini) data.miniIndex--;
    else data.stageBossSpawned = false;
  }
  data.player = player;
  data.weapons = weaponList.map((w) => ({ id: w.id, level: w.level }));
  data.skills = skills.map((s) => ({ id: s.id, cd: s.cd }));
  return data;
}

// startRun() 으로 새 판을 차린 다음에 불러요
export function restore(game, data) {
  for (const k of RUN_KEYS) game[k] = data[k];
  game.xpNeed = xpNeeded(game.level);
  game.skinIndex = skinIndexById(data.skin);
  game.bossQueue.length = 0;
  game.bossQueue.push(...data.bossQueue);
  const p = Object.assign(game.player, data.player, { weapons: {}, weaponList: [], skills: [] });
  for (const w of data.weapons) if (WEAPON_IDS.includes(w.id)) giveWeapon(p, w.id, w.level);
  for (const s of data.skills) {
    const skill = SKILL_IDS.includes(s.id) && giveSkill(p, s.id);
    if (skill) skill.cd = s.cd;
  }
  p.invincibleTimer = Math.max(p.invincibleTimer, GRACE);
  game.spawnTimer = GRACE;
  game.gems.clear(); // 새 판 시작 선물 구슬은 다시 주지 않아요
}
