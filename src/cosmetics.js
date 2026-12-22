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
    case 'cherry': { // 체리 핀: 줄기로 이어진 체리 두 알
      ctx.strokeStyle = '#6fae5a';
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.1, sy + r * 0.12);
      ctx.quadraticCurveTo(sx, sy - r * 0.28, sx + r * 0.12, sy - r * 0.18);
      ctx.moveTo(sx + r * 0.14, sy + r * 0.12);
      ctx.quadraticCurveTo(sx + r * 0.12, sy - r * 0.2, sx + r * 0.12, sy - r * 0.18);
      ctx.stroke();
      ell(ctx, sx - r * 0.12, sy + r * 0.18, r * 0.13, r * 0.13, '#e8405a');
      ell(ctx, sx + r * 0.16, sy + r * 0.18, r * 0.13, r * 0.13, '#e8405a');
      ell(ctx, sx - r * 0.16, sy + r * 0.13, r * 0.04, r * 0.03, '#ffffff');
      ell(ctx, sx + r * 0.2, sy - r * 0.2, r * 0.1, r * 0.05, '#8bc97a', 0.5);
      break;
    }
    case 'clover':
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ell(ctx, sx + Math.cos(a) * r * 0.1, sy + Math.sin(a) * r * 0.1, r * 0.11, r * 0.11, '#6fc47a');
      }
      ell(ctx, sx, sy, r * 0.04, r * 0.04, '#e9f7e6');
      break;
    case 'bandaid': {
      ctx.save();
      ctx.translate(x + r * 0.42 + look, cy + r * 0.1);
      ctx.rotate(-0.55);
      ctx.fillStyle = '#f2cfa5';
      ctx.beginPath();
      ctx.roundRect(-r * 0.2, -r * 0.075, r * 0.4, r * 0.15, r * 0.075);
      ctx.fill();
      ctx.fillStyle = '#e3b484';
      ctx.fillRect(-r * 0.06, -r * 0.075, r * 0.12, r * 0.15);
      ctx.restore();
      break;
    }
    case 'bearear':
      for (const side of [-1, 1]) {
        ell(ctx, hx + side * rx * 0.62, top + ry * 0.18, r * 0.27, r * 0.27, '#c99a73');
        ell(ctx, hx + side * rx * 0.62, top + ry * 0.2, r * 0.15, r * 0.15, '#f5d3b8');
      }
      break;
    case 'sunflower':
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ell(ctx, sx + Math.cos(a) * r * 0.2, sy + Math.sin(a) * r * 0.2, r * 0.11, r * 0.06, '#ffd24a', a);
      }
      ell(ctx, sx, sy, r * 0.12, r * 0.12, '#9a6a3a');
      ell(ctx, sx - r * 0.03, sy - r * 0.03, r * 0.04, r * 0.04, '#c99a5a');
      break;
    case 'towel': { // 방앗간 수건: 이마를 두른 하얀 수건 + 파란 줄 + 옆에서 묶은 매듭
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = r * 0.3;
      ctx.beginPath();
      ctx.ellipse(hx, top + ry * 0.5, rx * 0.88, ry * 0.36, 0, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      ctx.strokeStyle = '#7fb5e8';
      ctx.lineWidth = r * 0.06;
      for (const d of [-0.07, 0.07]) {
        ctx.beginPath();
        ctx.ellipse(hx, top + ry * 0.5 + d * r, rx * 0.88, ry * 0.36, 0, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();
      }
      ell(ctx, hx + rx * 0.78, top + ry * 0.6, r * 0.13, r * 0.1, '#ffffff', 0.4);
      ell(ctx, hx + rx * 0.92, top + ry * 0.78, r * 0.1, r * 0.17, '#ffffff', 0.2);
      break;
    }
    case 'cape': // 별빛 망토: 몸 양옆으로 흘러내리는 보라 망토 + 별
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#8f7bd6';
        ctx.beginPath();
        ctx.moveTo(x + side * rx * 0.75, cy - ry * 0.35);
        ctx.quadraticCurveTo(x + side * rx * 1.45, cy + ry * 0.2, x + side * rx * 1.2, y + r * 0.85);
        ctx.lineTo(x + side * rx * 0.7, y + r * 0.7);
        ctx.closePath();
        ctx.fill();
        star(ctx, x + side * rx * 1.08, cy + ry * 0.3, r * 0.09, '#fff3b0');
      }
      break;
    case 'wizardhat': {
      const bx = hx;
      const by = top + ry * 0.2;
      ctx.fillStyle = '#6f5bc0';
      ctx.beginPath();
      ctx.moveTo(bx - r * 0.5, by);
      ctx.quadraticCurveTo(bx - r * 0.1, by - r * 0.55, bx + r * 0.22, by - r * 1.1);
      ctx.quadraticCurveTo(bx + r * 0.28, by - r * 0.5, bx + r * 0.5, by);
      ctx.closePath();
      ctx.fill();
      ell(ctx, bx, by, r * 0.72, r * 0.16, '#5a48a8');
      star(ctx, bx - r * 0.05, by - r * 0.4, r * 0.1, '#ffe08a');
      star(ctx, bx + r * 0.2, by - r * 0.75, r * 0.07, '#ffffff');
      break;
    }
    case 'moonbunny': { // 달토끼 귀: 은빛 긴 귀 + 이마의 금빛 초승달
      for (const side of [-1, 1]) {
        ell(ctx, hx + side * rx * 0.4, top - r * 0.38, r * 0.2, r * 0.6, '#f4f1ff', side * 0.15);
        ell(ctx, hx + side * rx * 0.4, top - r * 0.36, r * 0.1, r * 0.42, '#d9ccff', side * 0.15);
      }
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath();
      ctx.arc(hx, top + ry * 0.38, r * 0.17, 0.5 * Math.PI, 1.5 * Math.PI);
      ctx.arc(hx + r * 0.07, top + ry * 0.38, r * 0.13, 1.5 * Math.PI, 0.5 * Math.PI, true);
      ctx.fill();
      break;
    }
    case 'phoenix': { // 불꽃 깃털관: 타오르는 깃털 다섯 장
      const cols = ['#ff7a4a', '#ffb04a', '#ffe06a', '#ffb04a', '#ff7a4a'];
      cols.forEach((c, i) => {
        const a = -Math.PI / 2 + (i - 2) * 0.42;
        ctx.save();
        ctx.translate(hx, top + ry * 0.25);
        ctx.rotate(a + Math.PI / 2);
        ell(ctx, 0, -r * 0.55, r * 0.14, r * (i === 2 ? 0.7 : 0.55), c);
        ell(ctx, 0, -r * 0.5, r * 0.06, r * (i === 2 ? 0.45 : 0.35), '#fff3b0');
        ctx.restore();
      });
      break;
    }
    case 'galaxy': { // 은하수 왕관: 남색 왕관 + 별과 행성
      const cyy = top + ry * 0.2;
      ctx.fillStyle = 'rgba(160,140,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(hx, cyy - r * 0.3, r * 0.7, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b3a8f';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.5, cyy);
      ctx.lineTo(hx - r * 0.54, cyy - r * 0.55);
      ctx.lineTo(hx - r * 0.26, cyy - r * 0.25);
      ctx.lineTo(hx, cyy - r * 0.7);
      ctx.lineTo(hx + r * 0.26, cyy - r * 0.25);
      ctx.lineTo(hx + r * 0.54, cyy - r * 0.55);
      ctx.lineTo(hx + r * 0.5, cyy);
      ctx.closePath();
      ctx.fill();
      star(ctx, hx - r * 0.2, cyy - r * 0.18, r * 0.07, '#ffffff');
      star(ctx, hx + r * 0.22, cyy - r * 0.16, r * 0.06, '#ffe08a');
      ell(ctx, hx, cyy - r * 0.78, r * 0.09, r * 0.09, '#ff9fd0');
      break;
    }
    case 'goldsiru': { // 황금 시루관: 김이 나는 금빛 시루 뚜껑
      const by = top + ry * 0.22;
      ctx.fillStyle = '#f6c85f';
      ctx.beginPath();
      ctx.roundRect(hx - r * 0.5, by - r * 0.5, r * 1.0, r * 0.52, r * 0.12);
      ctx.fill();
      ell(ctx, hx, by, r * 0.62, r * 0.14, '#e3a93a');
      ell(ctx, hx, by - r * 0.52, r * 0.1, r * 0.1, '#ffe9a8');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(hx - r * 0.46, by - r * 0.3, r * 0.92, r * 0.06);
      ctx.globalAlpha = 0.6;
      ell(ctx, hx - r * 0.25, by - r * 0.75, r * 0.1, r * 0.1, '#ffffff');
      ell(ctx, hx + r * 0.2, by - r * 0.9, r * 0.12, r * 0.12, '#ffffff');
      ctx.globalAlpha = 1;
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
