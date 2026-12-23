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

// ---------------- 진행 상황(클리어한 스테이지·별·장비 레벨) ----------------
//  { v: 3, stars: { 스테이지: 별(1~3) }, gear: { 아이템: 레벨 }, stage: 마지막으로 고른 스테이지, welcome: 환영 선물을 받았는지 }
//  포인트는 저장하지 않고 "별로 번 포인트 - 장비에 쓴 포인트"로 계산해요(meta.js pointsLeft).
//  같은 내용을 두 군데(본 저장 + 백업)에 저장해서, 한쪽이 깨져도 다른 쪽으로 되살려요.
const KEY_META = 'chaltteok.meta';
const KEY_META_BAK = 'chaltteok.meta.bak';

// 어떤 모양으로 들어와도 안전한 진행 상황으로 다듬기(옛 저장 형식도 받아들여요)
//  v3 이전(스테이지 100개 · 장비 최대 50레벨) 기록은 50스테이지 · 장비 25레벨에 맞춰 자동으로 옮겨요.
export const MAX_STAGE = 50;
export const MAX_GEAR = 40;

export function normalizeMeta(m) {
  const base = { v: 3, stars: {}, gear: {}, stage: 1, welcome: false, cleared: 0, cos: { owned: {}, equipped: '', boxes: 0, gold: 0, opened: 0, pity: 0, goldPity: 0 }, daily: { last: '', streak: 0 }, gifts: {}, purchases: {} };
  if (!m || typeof m !== 'object') return base;
  const stars = {};
  if (m.stars && typeof m.stars === 'object') {
    for (const k of Object.keys(m.stars)) {
      const n = Math.floor(Number(k));
      const v = Math.max(0, Math.min(3, Math.floor(Number(m.stars[k])) || 0));
      if (n >= 1 && n <= MAX_STAGE && v > 0) stars[n] = v;
    }
  } else {
    // 옛 형식: cleared 번째까지 클리어(별 1개로 취급)
    const c = Math.max(0, Math.min(MAX_STAGE, Math.floor(Number(m.cleared)) || 0));
    for (let i = 1; i <= c; i++) stars[i] = 1;
  }
  const old = (Number(m.v) || 0) < 3; // 옛 장비 레벨(최대 50)은 절반으로
  const gear = {};
  if (m.gear && typeof m.gear === 'object') {
    for (const k of Object.keys(m.gear)) {
      let v = Math.max(0, Math.floor(Number(m.gear[k])) || 0);
      if (old) v = Math.ceil(v / 2);
      v = Math.min(MAX_GEAR, v);
      if (v > 0) gear[k] = v;
    }
  }
  const cleared = Object.keys(stars).reduce((mx, k) => Math.max(mx, Number(k)), 0);
  // 꾸미기 수집(상자 개수·가진 꾸미기·입은 것·천장 횟수)과 오늘의 시루 기록
  const c = m.cos && typeof m.cos === 'object' ? m.cos : {};
  const owned = {};
  if (c.owned && typeof c.owned === 'object') for (const k of Object.keys(c.owned)) if (c.owned[k]) owned[k] = true;
  const num = (v, max = 9999) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
  const d = m.daily && typeof m.daily === 'object' ? m.daily : {};
  return {
    v: 3,
    stars,
    gear,
    cleared,
    cos: { owned, equipped: typeof c.equipped === 'string' && owned[c.equipped] ? c.equipped : '', boxes: num(c.boxes), gold: num(c.gold), opened: num(c.opened), pity: num(c.pity, 99), goldPity: num(c.goldPity, 99) },
    gifts: m.gifts && typeof m.gifts === 'object' ? Object.fromEntries(Object.keys(m.gifts).filter((k) => m.gifts[k]).map((k) => [k, true])) : {},
    purchases: m.purchases && typeof m.purchases === 'object' ? Object.fromEntries(Object.keys(m.purchases).filter((k) => m.purchases[k]).map((k) => [k, true])) : {},
    daily: { last: typeof d.last === 'string' ? d.last.slice(0, 10) : '', streak: num(d.streak, 999) },
    stage: Math.max(1, Math.min(MAX_STAGE, Math.floor(Number(m.stage)) || 1)),
    welcome: !!m.welcome,
  };
}

function parseMeta(raw) {
  if (!raw) return null;
  try {
    return normalizeMeta(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadMeta() {
  return parseMeta(read(KEY_META)) || parseMeta(read(KEY_META_BAK)) || normalizeMeta(null);
}

export function saveMeta(meta) {
  const clean = normalizeMeta(meta);
  const json = JSON.stringify(clean);
  write(KEY_META, json);
  write(KEY_META_BAK, json);
}

// ---------------- 백업 코드(복사해 두었다가 다른 기기·지운 뒤에 붙여 넣기) ----------------
function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function exportCode(meta) {
  const json = JSON.stringify(normalizeMeta(meta));
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return `CHAL2-${hash(b64)}-${b64}`;
}

// 코드가 올바르면 진행 상황을 돌려주고, 아니면 null
export function importCode(code) {
  try {
    const m = /^\s*CHAL2-([0-9a-z]+)-([A-Za-z0-9+/=]+)\s*$/.exec(code || '');
    if (!m || hash(m[2]) !== m[1]) return null;
    const meta = normalizeMeta(JSON.parse(decodeURIComponent(escape(atob(m[2])))));
    meta.purchases = {}; // 산 기록은 코드로 옮기지 않아요(결제 서비스에서 되살려요)
    return meta;
  } catch {
    return null;
  }
}

// 브라우저가 저장 공간을 마음대로 지우지 않도록 부탁해요(허락 여부는 브라우저가 정해요)
export function requestPersist() {
  try {
    navigator.storage?.persist?.();
  } catch {
    /* 무시 */
  }
}

// ---------------- 언어 ----------------
const KEY_LANG = 'chaltteok.lang';
export function loadLang() {
  return read(KEY_LANG) || 'ko';
}
export function saveLang(id) {
  write(KEY_LANG, id);
}

// ---------------- 설정(켜기/끄기) ----------------
const KEY_VIB = 'chaltteok.vibOn';
const KEY_WEAR = 'chaltteok.showGear';
const KEY_TUTORIAL = 'chaltteok.tutorialDone';
const KEY_BIG = 'chaltteok.bigText';
const KEY_CALM = 'chaltteok.calm';

export function loadBigText() {
  return read(KEY_BIG) === '1';
}
export function saveBigText(on) {
  write(KEY_BIG, on ? '1' : '0');
}
export function loadCalm() {
  return read(KEY_CALM) === '1';
}
export function saveCalm(on) {
  write(KEY_CALM, on ? '1' : '0');
}

export function loadVibOn() {
  return read(KEY_VIB) !== '0';
}
export function saveVibOn(on) {
  write(KEY_VIB, on ? '1' : '0');
}
export function loadShowGear() {
  return read(KEY_WEAR) !== '0';
}
export function saveShowGear(on) {
  write(KEY_WEAR, on ? '1' : '0');
}
export function loadTutorialDone() {
  return read(KEY_TUTORIAL) === '1';
}
export function saveTutorialDone(done) {
  write(KEY_TUTORIAL, done ? '1' : '0');
}

// ---------------- 하던 판(이어 하기) ----------------
const KEY_RUN = 'chaltteok.run';

export function saveRun(data) {
  write(KEY_RUN, JSON.stringify(data));
}

// 저장이 없거나 모양이 이상하면 null
export function loadRun() {
  try {
    const d = JSON.parse(read(KEY_RUN));
    const ok = d && d.v === 1 && d.stage >= 1 && d.stage <= MAX_STAGE && d.level >= 1 && d.player?.hp > 0
      && Number.isFinite(d.runTime) && Array.isArray(d.weapons) && Array.isArray(d.skills) && Array.isArray(d.bossQueue);
    return ok ? d : null;
  } catch {
    return null;
  }
}

export function clearRun() {
  write(KEY_RUN, '');
}
