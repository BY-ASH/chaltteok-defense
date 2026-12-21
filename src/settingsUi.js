// 설정 화면: 음악 · 효과음 · 진동 · 장비 입히기 · 첫 안내 다시 보기 · 기록 보관(백업 코드)
import { audio } from './audio.js';
import { haptics, vibSupported } from './haptics.js';
import { W, H, TEXT_SOFT, text, button, toggle } from './uiKit.js';
import { availableLangs, getLang, LANGS } from './i18n.js';

const row = (i) => ({ x: 40, y: 140 + i * 78, w: 460, h: 62 });

export const SETTINGS_LAYOUT = {
  music: row(0),
  sfx: row(1),
  vib: row(2),
  wear: row(3),
  tutorial: row(4),
  exportBtn: { x: 40, y: 600, w: 460, h: 62 },
  importBtn: { x: 40, y: 678, w: 460, h: 62 },
  back: { x: W / 2 - 130, y: 874, w: 260, h: 64 },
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
  button(ctx, L.tutorial, '첫 플레이 안내 다시 보기', game.tutorialDone ? '#c3a6ec' : '#d9cfe8', 19);

  text(ctx, '기록 보관', W / 2, 566, 22, '#e07a5f');
  text(ctx, '브라우저 데이터를 지우면 기록이 사라질 수 있어요.', W / 2, 586, 13, TEXT_SOFT, 'center', 'normal');
  button(ctx, L.exportBtn, '백업 코드 복사하기', '#f2b84b', 20);
  button(ctx, L.importBtn, '백업 코드로 기록 되살리기', '#7fb5e8', 20);
  text(ctx, '코드를 메모장이나 카톡 "나에게 보내기"에 보관해 두세요.', W / 2, 766, 14, TEXT_SOFT, 'center', 'normal');
  text(ctx, '다른 폰에서도 이 코드로 이어서 할 수 있어요.', W / 2, 792, 14, TEXT_SOFT, 'center', 'normal');

  if (game.toast) {
    ctx.fillStyle = 'rgba(107,79,69,0.92)';
    ctx.beginPath();
    ctx.roundRect(30, 812, W - 60, 44, 22);
    ctx.fill();
    text(ctx, game.toast.text, W / 2, 835, 14, '#ffffff');
  }
  button(ctx, L.back, '돌아가기', '#cbb3a8');
}
