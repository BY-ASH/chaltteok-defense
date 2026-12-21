// 소리: 음악과 효과음을 브라우저(WebAudio)가 코드로 직접 만들어요.
//  - 외부 음원 파일이 없어서 저작권 걱정이 없어요(멜로디·효과음 모두 이 게임을 위해 새로 만든 것).
//  - 음악 켜기/끄기, 효과음 켜기/끄기를 따로 할 수 있고, 설정은 기기에 저장돼요.
//  - 브라우저 규칙상 소리는 첫 터치·키 입력 뒤에 시작돼요.
import { CONFIG } from './config.js';
import { loadMusicOn, saveMusicOn, loadSfxOn, saveSfxOn } from './storage.js';

const A = CONFIG.audio;
export const audio = { musicOn: loadMusicOn(), sfxOn: loadSfxOn() };

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
let noiseBuf = null;
let timer = 0;

// ---------------- 시작·정지 ----------------
function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
  } catch {
    return false;
  }
  master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.connect(master);
  sfxGain = ctx.createGain();
  sfxGain.gain.value = A.sfxVolume;
  sfxGain.connect(master);
  // 짧은 잡음(타격·바람 소리용)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyMusicVolume();
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 40);
  return true;
}

// 첫 터치·키 입력에서 소리 켜기(브라우저 규칙)
function unlock() {
  if (!ensure()) return;
  if (ctx.state === 'suspended') ctx.resume();
}
for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) {
  window.addEventListener(ev, unlock, { passive: true });
}
// 탭을 숨기면 소리도 멈춰요(배터리·예의)
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend();
  else if (audio.musicOn || audio.sfxOn) ctx.resume();
});

// ---------------- 켜기/끄기 ----------------
export function setMusicOn(on) {
  audio.musicOn = on;
  saveMusicOn(on);
  applyMusicVolume();
}

export function setSfxOn(on) {
  audio.sfxOn = on;
  saveSfxOn(on);
}

let duck = 1;
function applyMusicVolume() {
  if (!musicGain) return;
  const v = audio.musicOn && wantTrack ? A.musicVolume * duck : 0;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(v, ctx.currentTime, 0.25);
}

// ---------------- 음악(코드·멜로디가 정해진 짧은 곡을 반복) ----------------
// 음은 MIDI 번호(60 = 가운데 도). 0 = 쉼표. 한 마디 = 8분음표 8칸.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const TRACKS = {
  // 말랑마을: 밝고 포근한 곡 (도-라-파-솔 진행, 오음계 멜로디)
  main: {
    bpm: 112,
    chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    bars: [0, 1, 2, 3, 0, 1, 2, 3],
    melody: [
      [76, 0, 79, 0, 81, 0, 79, 76],
      [72, 0, 76, 0, 79, 0, 76, 0],
      [74, 0, 76, 0, 79, 0, 81, 0],
      [79, 0, 76, 0, 74, 0, 72, 0],
      [76, 0, 79, 0, 84, 0, 81, 79],
      [81, 0, 79, 0, 76, 0, 72, 0],
      [74, 76, 79, 0, 81, 79, 76, 0],
      [74, 0, 0, 0, 72, 0, 0, 0],
    ],
    lead: 'triangle',
    bassStep: 4,
  },
  // 들판 산책: 잔잔하고 포근한 곡 (솔 장조, 느긋한 오음계) — 쑥 언덕·콩가루 들판·송편 찜솥·꿀 시럽 호수
  field: {
    bpm: 92,
    chords: [[67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69]],
    bars: [0, 1, 2, 3, 0, 1, 2, 3],
    melody: [
      [79, 0, 83, 0, 86, 0, 83, 0],
      [88, 0, 86, 0, 83, 0, 79, 0],
      [84, 0, 88, 0, 86, 0, 84, 0],
      [86, 0, 90, 0, 86, 0, 81, 0],
      [83, 0, 86, 88, 86, 0, 83, 0],
      [79, 0, 83, 0, 88, 0, 86, 83],
      [84, 0, 88, 0, 91, 0, 88, 0],
      [90, 0, 86, 0, 81, 0, 0, 0],
    ],
    lead: 'sine',
    bassStep: 4,
  },
  // 별빛 밤: 몽환적이고 신비로운 곡 (라 단조, 높은 반짝임) — 흑임자 숲·무지개떡 언덕·별빛 떡나라
  night: {
    bpm: 84,
    chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
    bars: [0, 1, 2, 3, 0, 1, 2, 3],
    melody: [
      [81, 0, 0, 84, 0, 88, 0, 84],
      [81, 0, 84, 0, 86, 0, 84, 0],
      [88, 0, 84, 0, 79, 0, 84, 0],
      [86, 0, 83, 0, 79, 0, 0, 0],
      [93, 0, 88, 0, 84, 0, 88, 0],
      [89, 0, 84, 0, 81, 0, 84, 0],
      [91, 0, 88, 0, 84, 0, 79, 0],
      [86, 0, 0, 83, 0, 79, 0, 0],
    ],
    lead: 'sine',
    bassStep: 4,
    sparkle: true,
  },
  // 왕곰팡이: 빠르고 긴장되는 곡 (라단조 느낌)
  boss: {
    bpm: 146,
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
    bars: [0, 1, 2, 3, 0, 1, 2, 3],
    melody: [
      [81, 0, 81, 79, 0, 76, 0, 79],
      [77, 0, 77, 76, 0, 72, 0, 76],
      [79, 0, 79, 76, 0, 74, 0, 76],
      [76, 0, 80, 0, 83, 0, 80, 0],
      [81, 84, 0, 81, 79, 0, 76, 0],
      [77, 81, 0, 77, 76, 0, 72, 0],
      [79, 83, 0, 79, 76, 0, 74, 0],
      [76, 0, 80, 83, 88, 0, 0, 0],
    ],
    lead: 'square',
    bassStep: 2,
  },
};

let wantTrack = null; // 지금 틀고 싶은 곡 이름(없으면 조용히)
let curTrack = 'main';
let step = 0;
let nextTime = 0;

// 음 하나 연주: 시작 시각, 길이, 주파수, 파형, 크기
function note(t, dur, freq, type, vol, dest = musicGain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function scheduleStep(t) {
  const tr = TRACKS[curTrack];
  const eighth = 30 / tr.bpm; // 8분음표 길이(초)
  const barIdx = Math.floor(step / 8) % tr.bars.length;
  const inBar = step % 8;
  const chord = tr.chords[tr.bars[barIdx]];
  // 베이스
  if (inBar % tr.bassStep === 0) note(t, eighth * tr.bassStep * 0.9, hz(chord[0] - 24), 'triangle', 0.32);
  // 아르페지오(화음 음을 하나씩, 부드럽게)
  note(t, eighth * 0.9, hz(chord[inBar % 3] + 12), 'sine', 0.11);
  // 멜로디
  const m = tr.melody[barIdx][inBar];
  if (m) note(t, eighth * 1.7, hz(m), tr.lead, tr.lead === 'square' ? 0.07 : 0.16);
  // 별빛 밤: 높은 곳에서 별이 반짝이는 소리
  if (tr.sparkle && inBar % 4 === 2) note(t, eighth * 2.2, hz(chord[(barIdx + inBar) % 3] + 24), 'sine', 0.05);
  // 박자: 4박마다 부드러운 박수
  if (curTrack === 'boss' && inBar % 2 === 0) hat(t, 0.05);
  step++;
}

function hat(t, vol) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f);
  f.connect(g);
  g.connect(musicGain);
  s.start(t);
  s.stop(t + 0.08);
}

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const tr = TRACKS[curTrack];
  const eighth = 30 / tr.bpm;
  // 아주 늦어졌으면(탭 전환 등) 따라잡지 않고 지금부터
  if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.2) {
    if (wantTrack && audio.musicOn) scheduleStep(nextTime);
    nextTime += eighth;
  }
}

// 지금 틀 곡 정하기: name = 'main' | 'field' | 'night' | 'boss' | null(조용), quiet = true 이면 작게
export function setMusic(name, quiet = false) {
  const newDuck = quiet ? A.duckVolume : 1;
  if (name === wantTrack && newDuck === duck) return;
  if (name && name !== curTrack) {
    curTrack = name;
    step = 0; // 곡이 바뀌면 처음부터
  }
  wantTrack = name;
  duck = newDuck;
  if (ctx) applyMusicVolume();
}

// ---------------- 효과음 ----------------
const lastPlayed = {};
let gemCombo = 0;
let gemLast = 0;

function tone(freq, dur, type, vol, slideTo = 0, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(sfxGain);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, vol, freq, type = 'lowpass', delay = 0) {
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(sfxGain);
  s.start(t);
  s.stop(t + dur + 0.05);
}

function arp(notes, step, type, vol) {
  notes.forEach((n, i) => tone(hz(n), 0.22, type, vol, 0, i * step));
}

// 효과음 목록. gap = 같은 소리를 다시 내기까지 최소 시간(초) — 너무 시끄러워지는 것 방지
const SFX = {
  click: { gap: 0.03, play: () => tone(660, 0.07, 'triangle', 0.25, 880) },
  shoot: { gap: 0.11, play: () => tone(620 + Math.random() * 80, 0.06, 'triangle', 0.09, 900) },
  kill: {
    gap: 0.045,
    play: () => {
      tone(320 + Math.random() * 90, 0.11, 'sine', 0.2, 110);
      noise(0.06, 0.12, 1800);
    },
  },
  gem: {
    gap: 0.04,
    play: () => {
      const now = ctx.currentTime;
      gemCombo = now - gemLast < 0.35 ? Math.min(gemCombo + 1, 8) : 0; // 연달아 먹으면 음이 올라가요
      gemLast = now;
      tone(hz(84 + gemCombo * 2), 0.09, 'sine', 0.13);
    },
  },
  hurt: {
    gap: 0.15,
    play: () => {
      tone(240, 0.2, 'sawtooth', 0.22, 80);
      noise(0.12, 0.2, 700);
    },
  },
  item: { gap: 0.05, play: () => arp([79, 84, 88], 0.06, 'triangle', 0.22) },
  boom: {
    gap: 0.1,
    play: () => {
      noise(0.5, 0.5, 500);
      tone(120, 0.45, 'sine', 0.5, 40);
    },
  },
  levelup: { gap: 0.2, play: () => arp([72, 76, 79, 84, 88], 0.07, 'triangle', 0.26) },
  card: { gap: 0.05, play: () => arp([84, 91], 0.07, 'sine', 0.26) },
  skillPetals: {
    gap: 0.2,
    play: () => {
      arp([84, 88, 91, 96], 0.05, 'sine', 0.2);
      noise(0.5, 0.12, 3000, 'bandpass');
    },
  },
  skillTime: { gap: 0.2, play: () => arp([88, 84, 79, 72, 67], 0.07, 'triangle', 0.22) },
  skillGiant: {
    gap: 0.2,
    play: () => {
      tone(90, 0.5, 'sawtooth', 0.28, 200);
      tone(180, 0.4, 'square', 0.1, 360);
    },
  },
  skillMallet: {
    gap: 0.1,
    play: () => {
      tone(110, 0.25, 'sine', 0.5, 45);
      noise(0.2, 0.35, 600);
    },
  },
  skillFirework: { gap: 0.2, play: () => { arp([72, 76, 79, 84], 0.05, 'triangle', 0.2); noise(0.3, 0.12, 2500, 'bandpass'); } },
  skillBolt: { gap: 0.2, play: () => { noise(0.25, 0.3, 4000, 'highpass'); tone(1400, 0.18, 'sawtooth', 0.18, 200); } },
  skillMeteor: { gap: 0.2, play: () => { tone(500, 0.5, 'sawtooth', 0.16, 90); noise(0.4, 0.15, 900); } },
  skillNectar: { gap: 0.2, play: () => arp([79, 83, 86, 91, 95], 0.07, 'sine', 0.24) },
  skillVortex: { gap: 0.2, play: () => { tone(160, 0.7, 'sine', 0.3, 520); tone(240, 0.7, 'triangle', 0.14, 700); } },
  skillFrost: { gap: 0.2, play: () => { noise(0.5, 0.18, 5000, 'highpass'); arp([96, 91, 88, 84], 0.06, 'sine', 0.2); } },
  boomSmall: { gap: 0.06, play: () => { tone(140, 0.16, 'sine', 0.28, 60); noise(0.12, 0.18, 1200); } },
  zap: { gap: 0.05, play: () => { noise(0.1, 0.2, 3500, 'highpass'); tone(900, 0.1, 'sawtooth', 0.1, 150); } },
  alert: { gap: 0.35, play: () => { tone(880, 0.09, 'triangle', 0.22); tone(1175, 0.12, 'triangle', 0.22, 0, 0.1); } },
  unlock: {
    gap: 0.3,
    play: () => {
      arp([72, 76, 79, 84, 88, 91, 96], 0.07, 'triangle', 0.24);
      noise(0.6, 0.1, 6000, 'highpass', 0.3);
      tone(hz(60), 0.9, 'sine', 0.2, 0, 0.1);
    },
  },
  bossAppear: {
    gap: 0.5,
    play: () => {
      tone(110, 0.9, 'sawtooth', 0.3, 70);
      tone(165, 0.9, 'sawtooth', 0.2, 100, 0.0);
      arp([57, 57, 56], 0.28, 'square', 0.14);
    },
  },
  bossWarn: { gap: 0.3, play: () => { tone(880, 0.12, 'square', 0.16); tone(880, 0.12, 'square', 0.16, 0, 0.18); } },
  bossDie: { gap: 0.5, play: () => arp([67, 72, 76, 79, 84, 88, 91], 0.09, 'triangle', 0.28) },
  gameover: { gap: 0.5, play: () => arp([67, 64, 60, 55], 0.22, 'sine', 0.3) },
};

// 효과음 내기: sfx('kill') 처럼 부르면 돼요(꺼져 있거나 아직 소리가 안 켜졌으면 아무 일도 없어요)
export function sfx(name) {
  if (!audio.sfxOn || !ctx || ctx.state !== 'running') return;
  const def = SFX[name];
  if (!def) return;
  const now = ctx.currentTime;
  if (now - (lastPlayed[name] || -1) < def.gap) return;
  lastPlayed[name] = now;
  def.play();
}
