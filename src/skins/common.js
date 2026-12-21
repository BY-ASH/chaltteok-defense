// 모든 떡 스킨이 함께 쓰는 그리기 도구 (몸통 + 얼굴)

const SHADOW = 'rgba(170, 110, 90, 0.16)';
const EYE = '#5b4646';
const CHEEK = 'rgba(255, 150, 170, 0.55)';

/**
 * 떡 몸통 그리기
 * @param {object} o
 *  body: 몸 색, shade: 아래쪽 그늘 색, shape: 'round' | 'square'
 *  squash: 1이면 보통, 작을수록 납작(말랑한 움직임)
 *  dots: [{x, y, rx, ry, color}] 몸에 박힌 고명(반지름 비율 좌표)
 */
export function drawTtokBody(ctx, x, y, r, o) {
  const squash = o.squash ?? 1;
  const rx = r * 1.12 * (2 - squash);
  const ry = r * 0.92 * squash;
  const cy = y + r * 0.92 - ry; // 바닥은 고정하고 위쪽만 눌리게

  // 바닥 그림자
  ctx.fillStyle = SHADOW;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.88, rx * 0.95, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 그늘(아래쪽) → 몸통(위쪽) 순서로 겹쳐 그리면 아래에 초승달 그늘이 생겨요
  ctx.fillStyle = o.shade;
  shapePath(ctx, x, cy, rx, ry, o.shape);
  ctx.fill();
  ctx.fillStyle = o.body;
  shapePath(ctx, x, cy - ry * 0.1, rx * 0.97, ry * 0.9, o.shape);
  ctx.fill();

  // 고명
  if (o.dots) {
    for (const d of o.dots) {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(x + d.x * rx, cy + d.y * ry, d.rx * r, d.ry * r, d.rot || 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 반짝 하이라이트
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.45, cy - ry * 0.5, r * 0.16, r * 0.09, -0.5, 0, Math.PI * 2);
  ctx.fill();

  return { cy, rx, ry };
}

function shapePath(ctx, x, y, rx, ry, shape) {
  ctx.beginPath();
  if (shape === 'square') {
    const rad = Math.min(rx, ry) * 0.45;
    ctx.roundRect(x - rx, y - ry, rx * 2, ry * 2, rad);
  } else {
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
}

// 얼굴: 점 눈 두 개 + 볼터치 + 작은 입. lookX(-1~1)로 바라보는 방향
export function drawTtokFace(ctx, x, cy, r, lookX = 0, hurt = false) {
  const ex = lookX * r * 0.16;
  const eyeY = cy - r * 0.08;

  ctx.fillStyle = CHEEK;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * r * 0.58 + ex, cy + r * 0.14, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = EYE;
  ctx.strokeStyle = EYE;
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const exx = x + s * r * 0.34 + ex;
    if (hurt) {
      // 맞았을 때 > < 눈
      ctx.beginPath();
      ctx.moveTo(exx - s * r * 0.1, eyeY - r * 0.09);
      ctx.lineTo(exx + s * r * 0.06, eyeY);
      ctx.lineTo(exx - s * r * 0.1, eyeY + r * 0.09);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(exx, eyeY, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 입
  ctx.beginPath();
  ctx.arc(x + ex, cy + r * 0.08, r * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
