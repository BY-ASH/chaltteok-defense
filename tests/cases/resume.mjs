// 이어 하기: 하던 판의 성장을 저장했다가 되살려요
import { ok, section } from '../lib.mjs';
import { createPlayer } from '../../src/player.js';
import { giveWeapon } from '../../src/weapons/index.js';
import { giveSkill } from '../../src/skills/index.js';
import { snapshot, restore } from '../../src/resume.js';
import { saveRun, loadRun, clearRun } from '../../src/storage.js';

const list = () => { const a = []; a.clear = () => { a.length = 0; }; return a; };
const newGame = () => ({
  stage: 1, skinIndex: 0, runTime: 0, level: 1, xp: 0, xpNeed: 5, hits: 0, kills: 0, bossKills: 0, bossCheckLevel: 1,
  miniIndex: 0, stageBossQueued: false, stageBossSpawned: false, pendingLevelUps: 0, pendingSpecial: 0,
  bossQueue: [], boss: null, spawnTimer: 0.5, player: createPlayer(null), gems: list(),
});

section('이어 하기');
const a = newGame();
Object.assign(a, { stage: 3, runTime: 134.5, level: 6, xp: 7, kills: 80, hits: 2, bossCheckLevel: 6, pendingLevelUps: 1 });
a.player.hp = 42;
a.player.damageMul = 1.5;
a.player.upgradeLevels = { power: 2 };
giveWeapon(a.player, 'dango', 3);
giveSkill(a.player, 'frost').cd = 4;

const saved = JSON.parse(JSON.stringify(snapshot(a)));
const b = newGame();
restore(b, saved);
ok(b.stage === 3 && b.level === 6 && b.xp === 7 && b.runTime === 134.5 && b.kills === 80 && b.hits === 2, '판 진행이 그대로');
ok(b.pendingLevelUps === 1 && b.xpNeed > 0, '안 고른 카드와 다음 레벨 경험치');
ok(b.player.hp === 42 && b.player.damageMul === 1.5 && b.player.upgradeLevels.power === 2, '떡 능력치');
ok(b.player.weapons.dango?.level === 3 && b.player.weaponList.length === a.player.weaponList.length, '무기와 레벨');
ok(typeof b.player.weapons.dango.mod.update === 'function', '무기가 다시 동작');
ok(b.player.skills.length === 1 && b.player.skills[0].id === 'frost' && b.player.skills[0].cd === 4, '스킬과 남은 시간');
ok(b.player.invincibleTimer >= 2 && b.spawnTimer >= 2, '이어 하면 잠깐 숨 돌릴 시간');

section('싸우던 보스');
const c = newGame();
c.boss = { mini: true };
c.miniIndex = 1;
const d = newGame();
restore(d, JSON.parse(JSON.stringify(snapshot(c))));
ok(d.boss === null && d.bossQueue[0] === 'mini' && d.miniIndex === 0, '작은 보스는 다시 나와요');
c.boss = { mini: false };
c.stageBossQueued = c.stageBossSpawned = true;
const e = newGame();
restore(e, JSON.parse(JSON.stringify(snapshot(c))));
ok(e.bossQueue[0] === 'stage' && e.stageBossQueued && !e.stageBossSpawned, '스테이지 보스도 다시 나와요');

section('저장소');
clearRun();
ok(loadRun() === null, '저장이 없으면 null');
saveRun(snapshot(a));
ok(loadRun()?.level === 6, '저장하고 불러오기');
localStorage.setItem('chaltteok.run', '{깨진');
ok(loadRun() === null, '깨진 저장은 무시');
localStorage.setItem('chaltteok.run', JSON.stringify({ v: 1, stage: 999, player: {} }));
ok(loadRun() === null, '이상한 값은 무시');
saveRun(snapshot(a));
clearRun();
ok(loadRun() === null, '지우기');
