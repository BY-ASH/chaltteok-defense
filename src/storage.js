// 브라우저 저장소(localStorage): 최고 레벨과 마지막으로 고른 스킨만 저장해요.
// (한 판 안에서만 성장하는 게임이라 능력치는 저장하지 않아요)

const KEY_BEST = 'chaltteok.bestLevel';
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

export function loadSkinId() {
  return read(KEY_SKIN);
}

export function saveSkinId(id) {
  write(KEY_SKIN, id);
}
