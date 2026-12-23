// 버튼 위치(화면 좌표). main.js 가 클릭 판정에 쓰고, 화면 그리기도 이 값을 따라가요
import { CONFIG } from './config.js';

const { width: W, height: H } = CONFIG.view;

// ---------------- 버튼 위치(화면 좌표, main.js 에서 클릭 판정에 씀) ----------------
//  모바일 엄지로 누르기 편하게 버튼 높이는 64px 이상, 버튼 사이는 넉넉히 띄웠어요.
export const TITLE_LAYOUT = {
  preview: { x: W / 2, y: 350, r: 64 },
  prev: { x: W / 2 - 170, y: 350, r: 36 },
  next: { x: W / 2 + 170, y: 350, r: 36 },
  // 스테이지 고르기(◀ 숫자 ▶): 가운데를 누르면 스테이지 고르기 화면이 열려요
  stagePrev: { x: 104, y: 566, r: 30 },
  stageNext: { x: W - 104, y: 566, r: 30 },
  stageJump: { x: 150, y: 520, w: 240, h: 92 },
  start: { x: W / 2 - 150, y: 656, w: 300, h: 78 },
  gear: { x: W / 2 - 150, y: 752, w: 300, h: 62 },
  // 하던 판이 있을 때의 배치: 이어 하기 → 새로 시작 → 장비
  saved: {
    resume: { x: W / 2 - 150, y: 632, w: 300, h: 74 },
    infoY: 726,
    start: { x: W / 2 - 150, y: 746, w: 300, h: 62 },
    gear: { x: W / 2 - 150, y: 818, w: 300, h: 62 },
  },
  // 위쪽 줄: 꾸미기(왼쪽), 도움말·설정(오른쪽 동그라미)
  closet: { x: 28, y: 30, w: 132, h: 52 },
  help: { x: W - 102, y: 56, r: 26 },
  settings: { x: W - 44, y: 56, r: 26 },
};

// 플레이 중 일시정지 버튼(오른쪽 위)
export const HUD_LAYOUT = {
  pause: { x: W - 44, y: 46, r: 28 },
};

// 특수 스킬 버튼(화면 아래쪽 가로 한 줄, 엄지로 누르기 쉽게 지름 84px)
export const SKILL_LAYOUT = {
  slots: [0, 1, 2, 3].map((i) => ({ x: 132 + i * 92, y: H - 64, r: 42 })),
};

export const PAUSE_LAYOUT = {
  resume: { x: W / 2 - 150, y: 590, w: 300, h: 76 },
  title: { x: W / 2 - 130, y: 690, w: 260, h: 64 },
  settings: { x: W / 2 - 130, y: 790, w: 260, h: 60 },
};

// 레벨업 강화 카드 3장(세로로 쌓음). 한 장이 손가락으로 누르기 충분히 크게(460×150)
export const LEVELUP_LAYOUT = {
  cards: [0, 1, 2].map((i) => ({ x: 40, y: 270 + i * 176, w: 460, h: 156 })),
};

export const GAMEOVER_LAYOUT = {
  retry: { x: W / 2 - 150, y: 780, w: 300, h: 76 },
  title: { x: W / 2 - 130, y: 872, w: 260, h: 64 },
};

// ---------------- 배경: 점무늬 바닥(작은 타일을 반복해 채움) ----------------
//  넓은 맵 전체를 한 장으로 만들면 메모리를 많이 써서, 점 하나 크기의 타일을 패턴으로 반복해요.
export const patternCache = new Map(); // 테마 + 화면 배율마다 만든 배경 패턴
