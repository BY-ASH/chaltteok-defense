// 특수 스킬 모음. 레벨업 카드로 얻고, 버튼·단축키로 써요(쿨타임).
//  - 새 스킬: 이 폴더에 파일 하나(id / init / activate / update / drawOver / drawIcon / describe)를 만들고
//    아래 MODULES 에 넣은 뒤, config.js 의 skills 에 항목을 추가하면 돼요.
//  - 스킬 상태는 떡(player.skills)에 들어 있어서, 새 판을 시작하면 자동으로 처음 상태가 돼요.
import { CONFIG } from '../config.js';
import { sfx } from '../audio.js';
import petals from './petals.js';
import timestop from './timestop.js';
import giant from './giant.js';
import mallet from './mallet.js';
import firework from './firework.js';
import lightning from './lightning.js';
import meteor from './meteor.js';
import nectar from './nectar.js';
import vortex from './vortex.js';
import frost from './frost.js';

const MODULES = [petals, timestop, giant, mallet, firework, lightning, meteor, nectar, vortex, frost];
const BY_ID = {};
for (const m of MODULES) BY_ID[m.id] = m;

const SKILL_SFX = { petals: 'skillPetals', timestop: 'skillTime', giant: 'skillGiant', mallet: 'skillMallet',
  firework: 'skillFirework', lightning: 'skillBolt', meteor: 'skillMeteor', nectar: 'skillNectar', vortex: 'skillVortex', frost: 'skillFrost',
};

export const SKILL_IDS = MODULES.map((m) => m.id);

// 스킬 얻기(빈 칸이 있고 아직 없을 때)
export function giveSkill(p, id) {
  if (p.skills.length >= CONFIG.skills.maxSlots || p.skills.some((s) => s.id === id)) return null;
  const mod = BY_ID[id];
  const s = { id, mod, cd: CONFIG.skills.firstCooldown, active: 0 };
  mod.init(s);
  p.skills.push(s);
  return s;
}

// 단축키·버튼으로 쓰기. 쓸 수 있으면 true
export function useSkill(game, slot) {
  const s = game.player.skills[slot];
  if (!s || s.cd > 0 || s.active > 0) return false;
  s.mod.activate(game, s);
  sfx(SKILL_SFX[s.id]);
  s.cd = CONFIG.skills[s.id].cooldown;
  return true;
}

// 쿨타임·지속 시간 흐르게 + 발동 중인 스킬 효과
export function updateSkills(game, dt) {
  const list = game.player.skills;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (s.cd > 0) s.cd = Math.max(0, s.cd - dt * game.player.skillCdMul);
    if (s.active > 0) {
      s.mod.update?.(game, dt, s);
      s.active = Math.max(0, s.active - dt);
    }
  }
}

export function drawSkillsOver(ctx, game) {
  const list = game.player.skills;
  for (let i = 0; i < list.length; i++) if (list[i].active > 0) list[i].mod.drawOver?.(ctx, game, list[i]);
}

// 버튼 아이콘 그리기
export function drawSkillIcon(ctx, id, x, y, r) {
  BY_ID[id].drawIcon(ctx, x, y, r);
}

export function describeSkill(id) {
  return BY_ID[id].describe();
}
