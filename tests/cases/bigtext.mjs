// 글씨 크게: 설명서가 칸을 넘치지 않는지, 조이스틱이 화면 아래 여백에서도 되는지
import { ok, section } from '../lib.mjs';
import { uiPrefs, text, fitText } from '../../src/uiKit.js';
import { guidePages, guideSpare } from '../../src/guideUi.js';
import { Input } from '../../src/input.js';

section('글씨 크게');
// 한글 한 글자 너비 = 글자 크기로 어림하는 가짜 그리기 도구
const drawn = [];
const ctx = {
  font: '',
  measureText(s) { return { width: [...s].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 0.88 : 0.5), 0) * parseFloat(this.font) }; },
  fillText(s) { drawn.push({ s, size: parseFloat(this.font), w: this.measureText(s).width }); },
};
const normal = guidePages(ctx, 'manual').length;
uiPrefs.big = true;
ok(guidePages(ctx, 'manual').length >= normal, '설명서 쪽수가 줄지 않아요');
for (const kind of ['story', 'quick', 'manual']) {
  ok(guidePages(ctx, kind).every((p) => p.k >= 1), `${kind}: 글자가 원래보다 작아지지 않아요`);
}
ok(guideSpare(ctx, 'manual').every((n) => n >= 0), `설명서가 칸 안에 들어가요 ${guideSpare(ctx, 'manual')}`);
ok(!/undefined|NaN/.test(JSON.stringify(['story', 'quick', 'manual'].map((k) => guidePages(ctx, k)))), '설명서에 빈 값이 없어요');
ok(JSON.stringify(guidePages(ctx, 'manual')).includes('모두 24종'), '강화 카드 수 = 24종');
text(ctx, '설정', 270, 50, 20);
ok(drawn.at(-1).size === 23, '짧은 글은 14% 커져요');
text(ctx, '가'.repeat(33), 270, 50, 17);
ok(drawn.at(-1).size === 17, '화면을 넘칠 글은 원래 크기로');
fitText(ctx, '가나다라마바사', 0, 0, 20, '#000', 100);
ok(drawn.at(-1).w <= 100, 'fitText 는 칸을 넘지 않아요');
uiPrefs.big = false;
text(ctx, '설정', 270, 50, 20);
ok(drawn.at(-1).size === 20, '끄면 원래 크기');

section('화면 아래 여백 조이스틱');
const on = {};
const oldAdd = document.addEventListener;
document.addEventListener = (k, f) => { on[k] = f; };
document.body = {};
const cv = { on: {}, addEventListener(k, f) { this.on[k] = f; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 75, width: 390, height: 693 }) };
const input = new Input(cv);
document.addEventListener = oldAdd;
const ev = (o) => ({ preventDefault() {}, pointerId: 1, pointerType: 'touch', target: document.body, ...o });
on.pointerdown(ev({ clientX: 200, clientY: 800, pointerType: 'mouse' }));
ok(!input.stick.active && !input.mouseDown, '마우스는 여백에서 반응하지 않아요');
on.pointerdown(ev({ clientX: 200, clientY: 800 }));
ok(input.stick.active && input.stick.ay < 960, '여백을 눌러도 조이스틱이 화면 안에 생겨요');
ok(input.stickMove().x === 0 && input.stickMove().y === 0, '누르기만 하면 안 움직여요');
cv.on.pointermove(ev({ clientX: 200, clientY: 760 }));
ok(input.stickMove().y < -0.9 && Math.abs(input.stickMove().x) < 0.01, '위로 끌면 위로 가요');
cv.on.pointerup(ev({ type: 'pointerup', clientX: 200, clientY: 760 }));
ok(!input.stick.active, '떼면 멈춰요');
