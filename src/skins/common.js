// 모든 떡 스킨이 함께 쓰는 그리기 도구 (몸통 + 손발 + 얼굴)

const SHADOW = 'rgba(170, 110, 90, 0.16)';
const EYE = '#4f3c3c';
const CHEEK = 'rgba(255, 140, 165, 0.5)';

// ---- 색 섞기(퐁실한 빛·그늘을 만들 때 써요) ----
function toRgb(c) {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mix(a, b, t) {
  const A = toRgb(a);
  const B = toRgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)}, ${Math.round(A[1] + (B[1] - A[1]) * t)}, ${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
const lighten = (c, t) => mix(c, '#ffffff', t);
const darken = (c, t) => mix(c, '#8a5a4e', t);

/**
 * 떡 몸통 그리기 — 퐁실퐁실한 파스텔: 위쪽은 밝고 아래로 갈수록 연한 그늘이 지고, 반짝이는 윤기와 은은한 테두리가 있어요.
 * @param {object} o
 *  body: 몸 색, shade: 아래쪽 그늘 색, limb: 손발 색(없으면 shade)
 *  shape: 'round' | 'square'
 *  squash: 1이면 보통, 작을수록 납작(말랑한 움직임)
 *  walk: 걸음 진행값(손발 흔들림), 0이면 가만히
 *  dots: [{x, y, rx, ry, rot, color}] 몸에 박힌 고명(반지름 비율 좌표)
 *  dust: 겉에 묻은 가루 색(찰떡의 쌀가루, 인절미의 콩고물 등)
 */
export function drawTtokBody(ctx, x, y, r, o) {
  const squash = o.squash ?? 1;
  const walk = o.walk ?? 0;
  const rx = r * 1.12 * (2 - squash);
  const ry = r * 0.92 * squash;
  const cy = y + r * 0.92 - ry; // 바닥은 고정하고 위쪽만 눌리게
  const limb = o.limb || o.shade;
  const edge = darken(o.shade, 0.14);

  // 바닥 그림자
  ctx.fillStyle = SHADOW;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.9, rx * 0.95, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 발 두 개(걸을 때 번갈아 들썩, 통통하게)
  for (const s of [-1, 1]) {
    const lift = walk ? Math.max(0, Math.sin(walk + (s > 0 ? Math.PI : 0))) * r * 0.12 : 0;
    const fx = x + s * rx * 0.45;
    const fy = y + r * 0.86 - lift;
    ctx.fillStyle = limb;
    ctx.beginPath();
    ctx.ellipse(fx, fy, r * 0.27, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(fx - r * 0.07, fy - r * 0.05, r * 0.08, r * 0.04, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 손 두 개(몸 옆에 동그랗게, 걸을 때 흔들)
  const swing = walk ? Math.sin(walk) * r * 0.1 : 0;
  for (const s of [-1, 1]) {
    const hx = x + s * rx * 0.98;
    const hy = cy + ry * 0.25 + swing * s;
    ctx.fillStyle = limb;
    ctx.beginPath();
    ctx.ellipse(hx, hy, r * 0.2, r * 0.15, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(hx - s * r * 0.03, hy - r * 0.05, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  // 그늘(아래쪽 초승달) + 은은한 테두리
  ctx.fillStyle = o.shade;
  shapePath(ctx, x, cy, rx, ry, o.shape);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1.2, r * 0.045);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 몸통: 왼쪽 위에서 빛이 비치는 부드러운 그라데이션
  const gx = x - rx * 0.3;
  const gy = cy - ry * 0.55;
  const grad = ctx.createRadialGradient(gx, gy, rx * 0.06, x, cy - ry * 0.1, rx * 1.15);
  grad.addColorStop(0, lighten(o.body, 0.75));
  grad.addColorStop(0.4, lighten(o.body, 0.18));
  grad.addColorStop(0.75, o.body);
  grad.addColorStop(1, mix(o.body, o.shade, 0.8));
  ctx.fillStyle = grad;
  shapePath(ctx, x, cy - ry * 0.1, rx * 0.97, ry * 0.9, o.shape);
  ctx.fill();

  // 배 쪽의 말랑한 빛
  ctx.fillStyle = lighten(o.body, 0.55);
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(x, cy + ry * 0.38, rx * 0.55, ry * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 겉에 묻은 가루
  if (o.dust) {
    ctx.fillStyle = o.dust;
    for (const [dx, dy, dr] of DUST) {
      ctx.beginPath();
      ctx.arc(x + dx * rx, cy + dy * ry, dr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 고명
  if (o.dots) {
    for (const d of o.dots) {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(x + d.x * rx, cy + d.y * ry, d.rx * r, d.ry * r, d.rot || 0, 0, Math.PI * 2);
      ctx.fill();
      // 고명 위 작은 윤기
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x + d.x * rx - d.rx * r * 0.3, cy + d.y * ry - d.ry * r * 0.35, d.ry * r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 반짝 윤기(큰 것 + 작은 것) + 오른쪽 위 테두리 빛
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.5, cy - ry * 0.52, r * 0.2, r * 0.1, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - rx * 0.24, cy - ry * 0.74, r * 0.055, 0, Math.PI * 2);
  ctx.fill();
  if ((o.shape || 'round') === 'round') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.2, r * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x, cy - ry * 0.1, rx * 0.9, ry * 0.82, 0, -1.25, -0.4);
    ctx.stroke();
  }

  return { cy, rx, ry };
}

// 가루 위치 [x, y, 크기] (몸 반지름 비율)
const DUST = [
  [-0.55, -0.15, 0.035], [0.62, -0.25, 0.03], [0.3, -0.62, 0.03],
  [-0.2, 0.55, 0.03], [0.55, 0.4, 0.035], [-0.7, 0.3, 0.025],
];

function shapePath(ctx, x, y, rx, ry, shape) {
  ctx.beginPath();
  if (shape === 'square') {
    const rad = Math.min(rx, ry) * 0.45;
    ctx.roundRect(x - rx, y - ry, rx * 2, ry * 2, rad);
  } else {
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
}

/**
 * 얼굴: 반짝이는 눈 + 볼터치 + 고양이 입(ω)
 * s.lookX(-1~1) 바라보는 방향, s.hurt 맞았을 때, s.blink 눈 깜빡임
 */
export function drawTtokFace(ctx, x, cy, r, s = {}) {
  const ex = (s.lookX || 0) * r * 0.16;
  const eyeY = cy - r * 0.08;

  // 볼터치(가운데가 진하고 가장자리로 번지는 분홍빛)
  for (const side of [-1, 1]) {
    const bx = x + side * r * 0.6 + ex;
    const by = cy + r * 0.16;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 0.22);
    g.addColorStop(0, 'rgba(255, 130, 160, 0.7)');
    g.addColorStop(1, 'rgba(255, 130, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = EYE;
  ctx.strokeStyle = EYE;
  ctx.lineWidth = Math.max(1.4, r * 0.075);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const side of [-1, 1]) {
    const exx = x + side * r * 0.36 + ex;
    if (s.happy && !s.hurt) {
      // 기쁠 때: 활짝 웃는 ^ ^ 눈
      ctx.beginPath();
      ctx.arc(exx, eyeY + r * 0.08, r * 0.1, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    } else if (s.hurt) {
      // 맞았을 때 > < 눈
      ctx.beginPath();
      ctx.moveTo(exx - side * r * 0.1, eyeY - r * 0.09);
      ctx.lineTo(exx + side * r * 0.06, eyeY);
      ctx.lineTo(exx - side * r * 0.1, eyeY + r * 0.09);
      ctx.stroke();
    } else if (s.blink) {
      // 깜빡: 웃는 곡선
      ctx.beginPath();
      ctx.arc(exx, eyeY + r * 0.02, r * 0.09, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      // 동그란 눈 + 반짝이 두 개
      ctx.fillStyle = EYE;
      ctx.beginPath();
      ctx.ellipse(exx, eyeY, r * 0.12, r * 0.145, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(exx - r * 0.04, eyeY - r * 0.06, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(exx + r * 0.045, eyeY + r * 0.05, r * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 입
  const my = cy + r * 0.1;
  ctx.strokeStyle = EYE;
  if (s.hurt) {
    ctx.fillStyle = '#c96a7a';
    ctx.beginPath();
    ctx.ellipse(x + ex, my + r * 0.04, r * 0.07, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.happy) { // 활짝 벌린 웃음
    ctx.fillStyle = '#c96a7a';
    ctx.beginPath();
    ctx.arc(x + ex, my - r * 0.02, r * 0.13, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.closePath();
    ctx.fill();
  } else {
    // ω 모양
    ctx.beginPath();
    const mr = r * 0.065;
    ctx.arc(x + ex - mr, my, mr, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.moveTo(x + ex + mr + mr * Math.cos(0.1 * Math.PI), my + mr * Math.sin(0.1 * Math.PI));
    ctx.arc(x + ex + mr, my, mr, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
}
