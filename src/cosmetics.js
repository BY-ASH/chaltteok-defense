// 꾸미기(머리핀·안경·귀·왕관·날개 …)를 떡에게 입혀서 그려요. gearWear.js 와 같은 몸 계산을 써서 스킨이 달라도 잘 맞아요.
import { cosmeticById } from './meta.js';

function ell(g, x, y, rx, ry, color, rot = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
}

function star(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function heart(g, x, y, s, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
  g.fill();
}

// 몸 크기에서 머리 위·옆·눈 자리를 계산(gearWear.js 와 같은 식)
function geom(x, y, r, s) {
  const squash = s.squash ?? 1;
  const rx = r * 1.12 * (2 - squash);
  const ry = r * 0.92 * squash;
  const cy = y + r * 0.92 - ry;
  return { rx, ry, cy, top: cy - ry, look: (s.lookX || 0) * r * 0.08 };
}

// 머리 위에 오는 꾸미기인지(고깔 모자 장비 대신 보여요)
export function coversHat(id) {
  const c = cosmeticById(id);
  return !!c && c.pos === 'top';
}

export function drawCosmetic(ctx, id, x, y, r, s = {}) {
  const c = cosmeticById(id);
  if (!c) return;
  const { rx, ry, cy, top, look } = geom(x, y, r, s);
  const hx = x + look;
  const sx = x - rx * 0.58 + look; // 머리 옆(왼쪽 위)
  const sy = top + ry * 0.3;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (id) {
    case 'ribbon':
      ell(ctx, sx - r * 0.18, sy, r * 0.22, r * 0.13, '#ff9fc4', -0.4);
      ell(ctx, sx + r * 0.18, sy, r * 0.22, r * 0.13, '#ff9fc4', 0.4);
      ell(ctx, sx, sy, r * 0.09, r * 0.09, '#ff6f9f');
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ell(ctx, sx + Math.cos(a) * r * 0.14, sy + Math.sin(a) * r * 0.14, r * 0.1, r * 0.1, '#ffb4c8');
      }
      ell(ctx, sx, sy, r * 0.08, r * 0.08, '#ffe08a');
      break;
    case 'starpin':
      star(ctx, sx, sy, r * 0.24, '#ffd24a');
      break;
    case 'heartpin':
      heart(ctx, sx, sy, r * 0.16, '#ff7a9a');
      break;
    case 'glasses': {
      const eyeY = cy - r * 0.08;
      ctx.strokeStyle = '#8a6a5c';
      ctx.lineWidth = Math.max(1.4, r * 0.07);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + side * r * 0.36 + look * 2, eyeY, r * 0.21, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x - r * 0.15 + look * 2, eyeY);
      ctx.lineTo(x + r * 0.15 + look * 2, eyeY);
      ctx.stroke();
      break;
    }
    case 'cloud':
      for (const [dx, dy, rr] of [[-0.4, 0, 0.3], [0, -0.12, 0.38], [0.4, 0, 0.3], [0, 0.1, 0.3]]) ell(ctx, hx + dx * r, top + ry * 0.05 + dy * r, rr * r, rr * r * 0.85, '#eaf5ff');
      break;
    case 'catear':
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#f5d9c8';
        ctx.beginPath();
        ctx.moveTo(hx + side * rx * 0.2, top + ry * 0.25);
        ctx.lineTo(hx + side * rx * 0.75, top + ry * 0.2);
        ctx.lineTo(hx + side * rx * 0.62, top - r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffb4c8';
        ctx.beginPath();
        ctx.moveTo(hx + side * rx * 0.34, top + ry * 0.2);
        ctx.lineTo(hx + side * rx * 0.62, top + ry * 0.18);
        ctx.lineTo(hx + side * rx * 0.58, top - r * 0.2);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'bunny':
      for (const side of [-1, 1]) {
        ell(ctx, hx + side * rx * 0.38, top - r * 0.3, r * 0.2, r * 0.55, '#ffe3ea', side * 0.15);
        ell(ctx, hx + side * rx * 0.38, top - r * 0.28, r * 0.1, r * 0.38, '#ffb4c8', side * 0.15);
      }
      break;
    case 'flowercrown':
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (1.2 + i * 0.15);
        const px = hx + Math.cos(a) * rx * 0.8;
        const py = cy - ry * 0.1 + Math.sin(a) * ry * 0.95;
        ell(ctx, px, py, r * 0.13, r * 0.13, i % 2 ? '#ffffff' : '#ffb0cc');
        ell(ctx, px, py, r * 0.05, r * 0.05, '#ffe08a');
        ell(ctx, px + r * 0.1, py + r * 0.08, r * 0.09, r * 0.045, '#8bc97a', 0.5);
      }
      break;
    case 'crown': {
      const cyy = top + ry * 0.2;
      ctx.fillStyle = '#f6c85f';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.48, cyy);
      ctx.lineTo(hx - r * 0.5, cyy - r * 0.5);
      ctx.lineTo(hx - r * 0.24, cyy - r * 0.22);
      ctx.lineTo(hx, cyy - r * 0.62);
      ctx.lineTo(hx + r * 0.24, cyy - r * 0.22);
      ctx.lineTo(hx + r * 0.5, cyy - r * 0.5);
      ctx.lineTo(hx + r * 0.48, cyy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff9fb5';
      for (const dx of [-0.5, 0, 0.5]) ell(ctx, hx + dx * r, cyy - (dx === 0 ? 0.62 : 0.5) * r, r * 0.07, r * 0.07, '#ff9fb5');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(hx - r * 0.46, cyy - r * 0.12, r * 0.92, r * 0.07);
      break;
    }
    case 'halo': {
      const cols = ['#ff9fa8', '#ffd24a', '#8fd6bc', '#7fb5e8'];
      cols.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = r * 0.09;
        ctx.beginPath();
        ctx.ellipse(hx, top - r * 0.1, r * (0.62 - i * 0.1), r * (0.22 - i * 0.03), 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }
    case 'wings':
      for (const side of [-1, 1]) {
        ell(ctx, x + side * rx * 1.05, cy - ry * 0.1, r * 0.5, r * 0.22, '#d6c3f2', side * -0.7);
        ell(ctx, x + side * rx * 1.15, cy - ry * 0.35, r * 0.3, r * 0.14, '#ffffff', side * -0.7);
        star(ctx, x + side * rx * 1.3, cy - ry * 0.7, r * 0.12, '#fff3b0');
      }
      break;
    default:
      break;
  }
  ctx.restore();
}
