// 장비를 떡에게 입혀서 보여줘요(고깔 모자·저고리 고름·솜바지 단·꽃신·떡메).
// 올린 레벨이 1 이상인 장비만 보이고, 레벨 12 이상은 금빛 테두리, 25(최대)는 반짝이가 붙어요. 설정에서 끌 수 있어요.
import { gearLevel } from './meta.js';
import { drawCosmetic, coversHat } from './cosmetics.js';

const GOLD = '#f6c85f';

function sparkle(ctx, x, y, s) {
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 ? s * 0.35 : s;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * 장비 입히기. skin.draw 를 부른 직후에 같은 (x, y, r, squash)로 불러요.
 * s: { squash, lookX }, meta: 장비 레벨이 든 진행 상황
 */
export function drawGearWear(ctx, x, y, r, meta, s = {}, showGear = true) {
  const squash = s.squash ?? 1;
  const rx = r * 1.12 * (2 - squash);
  const ry = r * 0.92 * squash;
  const cy = y + r * 0.92 - ry;
  const top = cy - ry;
  const look = (s.lookX || 0) * r * 0.08;
  const lv = (id) => (showGear ? gearLevel(meta, id) : 0); // 장비 입히기를 끄면 장비는 안 보여요(꾸미기는 늘 보여요)
  const trim = (id) => (lv(id) >= 12 ? GOLD : '#ffffff');

  // 솜바지 단 + 꽃신(발 위에 덮어서)
  for (const side of [-1, 1]) {
    const fx = x + side * rx * 0.45;
    if (lv('pants') > 0) {
      ctx.fillStyle = '#9fd48c';
      ctx.beginPath();
      ctx.ellipse(fx, y + r * 0.8, r * 0.27, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = trim('pants');
      ctx.beginPath();
      ctx.ellipse(fx, y + r * 0.86, r * 0.27, r * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lv('shoes') > 0) {
      ctx.fillStyle = '#f9bd7d';
      ctx.beginPath();
      ctx.ellipse(fx + side * r * 0.03, y + r * 0.93, r * 0.3, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = trim('shoes');
      ctx.beginPath();
      ctx.arc(fx + side * r * 0.1, y + r * 0.9, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 저고리 고름(가슴 아래에 리본)
  if (lv('shirt') > 0) {
    const bx = x + look;
    const by = cy + ry * 0.66;
    ctx.fillStyle = '#ffb4a2';
    ctx.beginPath(); // 꼬리
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - r * 0.12, by + r * 0.3);
    ctx.lineTo(bx - r * 0.02, by + r * 0.26);
    ctx.lineTo(bx + r * 0.04, by + r * 0.3);
    ctx.lineTo(bx + r * 0.12, by);
    ctx.fill();
    for (const side of [-1, 1]) { // 양쪽 고리
      ctx.beginPath();
      ctx.ellipse(bx + side * r * 0.2, by, r * 0.2, r * 0.12, side * -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = trim('shirt');
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
    if (lv('shirt') >= 25) sparkle(ctx, bx + r * 0.38, by - r * 0.12, r * 0.12);
  }

  // 고깔 모자(머리 위). 머리 위 꾸미기를 쓰면 꾸미기가 우선이에요
  const cos = meta.cos ? meta.cos.equipped : '';
  if (lv('hat') > 0 && !coversHat(cos)) {
    const hx = x + look;
    const hy = top + ry * 0.18;
    ctx.fillStyle = '#c3a6ec';
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.5, hy);
    ctx.lineTo(hx + r * 0.04, hy - r * 0.78);
    ctx.lineTo(hx + r * 0.5, hy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = trim('hat');
    ctx.beginPath();
    ctx.roundRect(hx - r * 0.56, hy - r * 0.06, r * 1.12, r * 0.14, r * 0.07);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + r * 0.04, hy - r * 0.8, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(hx - r * 0.12, hy - r * 0.36, r * 0.05, r * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    if (lv('hat') >= 25) sparkle(ctx, hx + r * 0.42, hy - r * 0.62, r * 0.14);
  }

  // 떡메 방망이(오른쪽 손에)
  if (lv('weapon') > 0) {
    const mx = x + rx * 1.02;
    const my = cy + ry * 0.2;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#b08a64';
    ctx.beginPath();
    ctx.roundRect(-r * 0.05, -r * 0.62, r * 0.1, r * 0.8, r * 0.04);
    ctx.fill();
    ctx.fillStyle = '#c9a27e';
    ctx.beginPath();
    ctx.roundRect(-r * 0.24, -r * 0.88, r * 0.48, r * 0.34, r * 0.1);
    ctx.fill();
    ctx.fillStyle = trim('weapon');
    ctx.beginPath();
    ctx.roundRect(-r * 0.24, -r * 0.74, r * 0.48, r * 0.05, r * 0.02);
    ctx.fill();
    if (lv('weapon') >= 25) sparkle(ctx, r * 0.3, -r * 0.95, r * 0.12);
    ctx.restore();
  }

  // 꾸미기(상자에서 얻은 머리핀·안경·귀·왕관·날개)
  if (cos) drawCosmetic(ctx, cos, x, y, r, s);
}
