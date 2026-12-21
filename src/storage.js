// 브라우저 저장소(localStorage): 최고 레벨·최고 생존 시간과 마지막으로 고른 스킨만 저장해요.
// (한 판 안에서만 성장하는 게임이라 능력치는 저장하지 않아요)

const KEY_BEST = 'chaltteok.bestLevel';
const KEY_TIME = 'chaltteok.bestTime';
const KEY_SKIN = 'chaltteok.skin';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // 저장소를 못 쓰는 환경이어도 게임은 계속돼요
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* 무시 */
  }
}

export function loadBestLevel() {
  return Number(read(KEY_BEST)) || 0;
}

// 기록을 넘었으면 저장하고 true를 돌려줘요
export function saveBestLevel(level) {
  if (level > loadBestLevel()) {
    write(KEY_BEST, level);
    return true;
  }
  return false;
}

export function loadBestTime() {
  return Number(read(KEY_TIME)) || 0;
}

// 최고 생존 시간(초) 기록. 넘었으면 저장하고 true
export function saveBestTime(seconds) {
  const t = Math.floor(seconds);
  if (t > loadBestTime()) {
    write(KEY_TIME, t);
    return true;
  }
  return false;
}

export function loadSkinId() {
  return read(KEY_SKIN);
}

export function saveSkinId(id) {
  write(KEY_SKIN, id);
}

// ---------------- 소리 설정(켜기/끄기) ----------------
const KEY_MUSIC = 'chaltteok.musicOn';
const KEY_SFX = 'chaltteok.sfxOn';

export function loadMusicOn() {
  return read(KEY_MUSIC) !== '0'; // 처음에는 켜짐
}

export function saveMusicOn(on) {
  write(KEY_MUSIC, on ? '1' : '0');
}

export function loadSfxOn() {
  return read(KEY_SFX) !== '0';
}

export function saveSfxOn(on) {
  write(KEY_SFX, on ? '1' : '0');
}

// ---------------- 진행 상황(클리어한 스테이지·포인트·장비 레벨) ----------------
//  JSON 하나로 저장해요: { cleared: 가장 높이 클리어한 스테이지, points: 남은 포인트, gear: { 아이템: 레벨 }, stage: 마지막으로 고른 스테이지 }
const KEY_META = 'chaltteok.meta';

export function loadMeta() {
  const base = { cleared: 0, points: 0, gear: {}, stage: 1 };
  try {
    const raw = read(KEY_META);
    if (!raw) return base;
    const m = JSON.parse(raw);
    return {
      cleared: Math.max(0, Math.floor(Number(m.cleared)) || 0),
      points: Math.max(0, Math.floor(Number(m.points)) || 0),
      gear: m.gear && typeof m.gear === 'object' ? m.gear : {},
      stage: Math.max(1, Math.floor(Number(m.stage)) || 1),
    };
  } catch {
    return base; // 저장 내용이 깨져 있어도 게임은 처음부터 시작할 수 있어요
  }
}

export function saveMeta(meta) {
  write(KEY_META, JSON.stringify(meta));
}
