// 설정 화면: 음악 · 효과음 · 진동 · 장비 입히기 · 첫 안내 다시 보기 · 기록 보관(백업 코드)
import { audio } from './audio.js';
import { haptics, vibSupported } from './haptics.js';
import {
  W, H, TEXT, TEXT_SOFT, text, fitText, button, toggle, uiPrefs,
} from './uiKit.js';
import { availableLangs, getLang, LANGS } from './i18n.js';

const row = (i) => ({ x: 40, y: 112 + i * 60, w: 460, h: 52 });

export const SETTINGS_LAYOUT = {
  music: row(0),
  sfx: row(1),
  vib: row(2),
  wear: row(3),
  big: row(4),
  calm: row(5),
  tutorial: row(6),
  exportBtn: { x: 40, y: 584, w: 460, h: 54 },
  importBtn: { x: 40, y: 648, w: 460, h: 54 },
  credits: { x: 40, y: 790, w: 460, h: 54 },
  back: { x: W / 2 - 130, y: 868, w: 260, h: 64 },
  lang: { x: W - 150, y: 30, w: 122, h: 46 }, // 번역표가 채워진 언어가 둘 이상일 때만 나타나요
};

export function drawSettings(ctx, game) {
  const L = SETTINGS_LAYOUT;
  ctx.fillStyle = '#fbeee4';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '설정', W / 2, 64, 38);
  if (availableLangs().length > 1) button(ctx, L.lang, LANGS.find((l) => l.id === getLang()).label, '#8fd6bc', 17);

  toggle(ctx, L.music, '음악', audio.musicOn);
  toggle(ctx, L.sfx, '효과음', audio.sfxOn);
  toggle(ctx, L.vib, '진동', haptics.on && vibSupported(), vibSupported() ? '' : '지원 안 함');
  toggle(ctx, L.wear, '장비 입히기', game.showGear);
  toggle(ctx, L.big, '글씨 크게', uiPrefs.big);
  toggle(ctx, L.calm, '번쩍임 줄이기', uiPrefs.calm);
  button(ctx, L.tutorial, '첫 플레이 안내 다시 보기', game.tutorialDone ? '#c3a6ec' : '#d9cfe8', 19);

  text(ctx, '기록 보관', W / 2, 548, 20, '#e07a5f');
  text(ctx, '브라우저 데이터를 지우면 기록이 사라질 수 있어요.', W / 2, 568, 13, TEXT_SOFT, 'center', 'normal');
  button(ctx, L.exportBtn, '백업 코드 복사하기', '#f2b84b', 20);
  button(ctx, L.importBtn, '백업 코드로 기록 되살리기', '#7fb5e8', 20);
  text(ctx, '코드를 메모장이나 카톡 "나에게 보내기"에 보관해 두세요.', W / 2, 726, 14, TEXT_SOFT, 'center', 'normal');
  text(ctx, '다른 폰에서도 이 코드로 이어서 할 수 있어요.', W / 2, 750, 14, TEXT_SOFT, 'center', 'normal');
  button(ctx, L.credits, '만든 이야기 · 개인정보', '#d9cfe8', 19);

  if (game.toast) {
    ctx.fillStyle = 'rgba(107,79,69,0.92)';
    ctx.beginPath();
    ctx.roundRect(30, 714, W - 60, 46, 23); // 제목·버튼을 가리지 않게 백업 안내 글 위에
    ctx.fill();
    fitText(ctx, game.toast.text, W / 2, 738, 14, '#ffffff', W - 84, 'center');
  }
  button(ctx, L.back, '돌아가기', '#cbb3a8');
}

// 만든 이야기 · 개인정보 안내 화면
export const CREDITS_LAYOUT = {
  privacy: { x: W / 2 - 160, y: 776, w: 320, h: 60 },
};

export function drawCredits(ctx) {
  ctx.fillStyle = '#fbeee4';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '만든 이야기', W / 2, 80, 36);
  const lines = [
    ['찰떡방위대', 26, '#e07a5f'],
    ['말랑한 떡이 곰팡이 군단을 막아내는 이야기', 15, TEXT_SOFT],
    ['', 0],
    ['그림 · 코드 · 규칙', 18, '#e07a5f'],
    ['모두 이 게임을 위해 새로 만들었어요', 15, TEXT],
    ['', 0],
    ['음악 · 효과음', 18, '#e07a5f'],
    ['코드로 직접 합성한 소리예요 (외부 음원 없음)', 15, TEXT],
    ['', 0],
    ['글꼴', 18, '#e07a5f'],
    ['주아체 (Jua) · SIL Open Font License 1.1', 15, TEXT],
    ['', 0],
    ['개인정보', 18, '#e07a5f'],
    ['이름·연락처 등을 모으지 않아요', 15, TEXT],
    ['기록은 이 기기 안에만 저장돼요', 15, TEXT],
    ['광고도 없고, 결제도 없어요', 15, TEXT],
  ];
  let y = 150;
  for (const [str, size, color] of lines) {
    if (!size) { y += 16; continue; }
    text(ctx, str, W / 2, y, size, color, 'center', 'normal');
    y += size + 18;
  }
  button(ctx, CREDITS_LAYOUT.privacy, '개인정보 안내 보기', '#d9cfe8', 19);
  text(ctx, '화면을 누르면 돌아가요', W / 2, 900, 16, TEXT_SOFT, 'center', 'normal');
}
