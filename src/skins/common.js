// 모든 떡 스킨이 함께 쓰는 그리기 도구 (몸통 + 손발 + 얼굴)

const SHADOW = 'rgba(170, 110, 90, 0.16)';
const EYE = '#4f3c3c';
const CHEEK = 'rgba(255, 140, 165, 0.5)';

/**
 * 떡 몸통 그리기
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

  // 바닥 그림자
  ctx.fillStyle = SHADOW;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.9, rx * 0.95, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 발 두 개(걸을 때 번갈아 들썩)
  ctx.fillStyle = limb;
  for (const s of [-1, 1]) {
    const lift = walk ? Math.max(0, Math.sin(walk + (s > 0 ? Math.PI : 0))) * r * 0.12 : 0;
    ctx.beginPath();
    ctx.ellipse(x + s * rx * 0.45, y + r * 0.86 - lift, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 손 두 개(몸 옆에 동그랗게, 걸을 때 흔들)
  const swing = walk ? Math.sin(walk) * r * 0.1 : 0;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * rx * 0.98, cy + ry * 0.25 + swing * s, r * 0.17, r * 0.13, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 그늘(아래쪽) → 몸통(위쪽) 순서로 겹쳐 그리면 아래에 초승달 그늘이 생겨요
  ctx.fillStyle = o.shade;
  shapePath(ctx, x, cy, rx, ry, o.shape);
  ctx.fill();
  ctx.fillStyle = o.body;
  shapePath(ctx, x, cy - ry * 0.1, rx * 0.97, ry * 0.9, o.shape);
  ctx.fill();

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
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(x + d.x * rx - d.rx * r * 0.3, cy + d.y * ry - d.ry * r * 0.35, d.ry * r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 반짝 하이라이트(큰 것 + 작은 것)
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.48, cy - ry * 0.5, r * 0.18, r * 0.09, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - rx * 0.22, cy - ry * 0.72, r * 0.05, 0, Math.PI * 2);
  ctx.fill();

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

  // 볼터치
  ctx.fillStyle = CHEEK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * r * 0.6 + ex, cy + r * 0.16, r * 0.17, r * 0.1, 0, 0, Math.PI * 2);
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
      ctx.ellipse(exx, eyeY, r * 0.105, r * 0.125, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(exx - r * 0.035, eyeY - r * 0.05, r * 0.042, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(exx + r * 0.04, eyeY + r * 0.04, r * 0.02, 0, Math.PI * 2);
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
