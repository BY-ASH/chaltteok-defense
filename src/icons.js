// 강화 카드·특수 카드·무기 카드에 들어가는 작은 그림들(둥근 도형만으로 그려요).
// drawCardIcon(ctx, 카드 id, 가운데 x, y, 반지름, 색)
import { drawSkillIcon } from './skills/index.js';

function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
  ctx.fill();
}

function star(ctx, x, y, r, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function bolt(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x + r * 0.2, y - r);
  ctx.lineTo(x - r * 0.55, y + r * 0.12);
  ctx.lineTo(x - r * 0.05, y + r * 0.12);
  ctx.lineTo(x - r * 0.25, y + r);
  ctx.lineTo(x + r * 0.55, y - r * 0.18);
  ctx.lineTo(x + r * 0.05, y - r * 0.18);
  ctx.closePath();
  ctx.fill();
}

function shield(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.85, y - r * 0.6);
  ctx.quadraticCurveTo(x + r * 0.8, y + r * 0.6, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.8, y + r * 0.6, x - r * 0.85, y - r * 0.6);
  ctx.closePath();
  ctx.fill();
}

function drop(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.bezierCurveTo(x + r * 0.4, y - r * 0.35, x + r * 0.8, y + r * 0.05, x + r * 0.7, y + r * 0.4);
  ctx.arc(x, y + r * 0.4, r * 0.7, 0, Math.PI);
  ctx.bezierCurveTo(x - r * 0.8, y + r * 0.05, x - r * 0.4, y - r * 0.35, x, y - r);
  ctx.fill();
}

function plus(ctx, x, y, r, w) {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
}

const KIND_COLOR = {
  ttokpi: '#ff8fab', gomul: '#f9bd7d', chamgireum: '#e8c56a', gomyeong: '#ff9fa8', ssuk: '#8fcf8a', kkae: '#a68b7a',
  atkspd: '#ffd24a', shots: '#ffb4a2', pierce: '#7fb5e8', range: '#9cc9ee', skillcd: '#b79bea', regen: '#ff8fab',
  dodge: '#8fd6bc', gain: '#f3c64e', heal: '#ffb0cc', killheal: '#ff7a8a', critdmg: '#ff9a52', shieldregen: '#7fc4f0',
  bossbane: '#c9a0ff', itemrate: '#ff9fc4', xpbag: '#f3c64e', barrier: '#7fc4f0',
};

// 카드 id → 대표 색(없으면 기본색)
export function cardColor(id, fallback = '#ffb4a2') {
  const key = id.includes(':') ? id.split(':')[1] : id;
  return KIND_COLOR[key] || fallback;
}

export function drawCardIcon(ctx, id, x, y, r, color) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = r * 0.62;
  if (id.startsWith('skill:')) {
    drawSkillIcon(ctx, id.slice(6), x, y, r * 0.95);
    ctx.restore();
    return;
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const key = id.includes(':') ? id.split(':')[1] : id;
  if (id.startsWith('weapon:')) {
    if (key === 'skewer') {
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 1 - i * 0.28;
        ctx.beginPath();
        ctx.arc(x - s * 0.9 + i * s * 0.9, y, s * (0.55 - i * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (key === 'dango') {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85, s * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (key === 'sikhye') {
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.2, s * 1.15, s * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(x - s * 0.35, y, s * 0.3, s * 0.15, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (key === 'sauce') { // 떡볶이 소스 방울 + 떡
      ctx.beginPath();
      ctx.arc(x, y + s * 0.2, s * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x - s * 0.5, y - s * 0.05, s * 1.0, s * 0.42, s * 0.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(x - s * 0.3, y - s * 0.3, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (key === 'garae') { // 가래떡 막대
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.roundRect(-s * 1.1, -s * 0.28, s * 2.2, s * 0.56, s * 0.28);
      ctx.fill();
      ctx.fillStyle = '#b9772f';
      for (const dx of [-0.5, 0, 0.5]) ctx.fillRect(dx * s, -s * 0.28, s * 0.14, s * 0.56);
      ctx.restore();
    } else { // songpyeon 반달
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.1, s * 1.15, s * 0.8, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.1, s * 1.15, s * 0.28, 0, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  switch (key) {
    case 'ttokpi': case 'hp': heart(ctx, x, y, s); break;
    case 'gomul': // 고물(가루)
      for (const [dx, dy, rr] of [[-0.6, 0.2, 0.28], [0.2, -0.5, 0.34], [0.6, 0.4, 0.26], [-0.1, 0.6, 0.22], [-0.5, -0.4, 0.2]]) {
        ctx.beginPath();
        ctx.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'chamgireum': // 참기름 병
      ctx.beginPath();
      ctx.roundRect(x - s * 0.5, y - s * 0.2, s, s * 1.1, s * 0.25);
      ctx.fill();
      ctx.fillRect(x - s * 0.18, y - s * 0.85, s * 0.36, s * 0.7);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y + s * 0.3, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'gomyeong': case 'atk': // 고명(별 모양 장식)
      star(ctx, x, y, s * 1.1);
      break;
    case 'ssuk': // 쑥 방패
      shield(ctx, x, y, s * 1.05);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.2, s * 0.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'kkae': // 깨소금
      for (const [dx, dy, rot] of [[-0.45, -0.3, 0.6], [0.4, -0.1, -0.5], [-0.1, 0.5, 0.2], [0.5, 0.55, 0.9]]) {
        ctx.beginPath();
        ctx.ellipse(x + dx * s, y + dy * s, s * 0.3, s * 0.17, rot, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'atkspd': case 'spd': bolt(ctx, x, y, s * 1.1); break;
    case 'shots': // 여러 갈래
      for (const a of [-0.55, 0, 0.55]) {
        ctx.lineWidth = s * 0.28;
        ctx.beginPath();
        ctx.moveTo(x - s * 0.7, y);
        ctx.lineTo(x + Math.cos(a) * s * 0.9, y + Math.sin(a) * s * 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * s * 1.0, y + Math.sin(a) * s * 1.0, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pierce': // 꿰뚫는 화살
      ctx.lineWidth = s * 0.3;
      ctx.beginPath();
      ctx.moveTo(x - s * 1.0, y);
      ctx.lineTo(x + s * 0.7, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + s * 1.1, y);
      ctx.lineTo(x + s * 0.4, y - s * 0.5);
      ctx.lineTo(x + s * 0.4, y + s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(x - s * 0.1, y, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case 'range': // 과녁
      ctx.lineWidth = s * 0.22;
      for (const k of [1.0, 0.6]) {
        ctx.beginPath();
        ctx.arc(x, y, s * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'skillcd': case 'skill': // 시계
      ctx.lineWidth = s * 0.24;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.55);
      ctx.lineTo(x, y);
      ctx.lineTo(x + s * 0.4, y + s * 0.2);
      ctx.stroke();
      break;
    case 'regen': // 하트 + 플러스
      heart(ctx, x, y + s * 0.1, s * 0.95);
      ctx.strokeStyle = '#ffffff';
      plus(ctx, x, y + s * 0.15, s * 0.32, s * 0.18);
      break;
    case 'dodge': // 날쌘 깃털
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.4, s * 1.0, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s * 0.12;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.5, y + s * 0.7);
      ctx.lineTo(x + s * 0.4, y - s * 0.7);
      ctx.stroke();
      break;
    case 'gain': case 'xp': case 'xpbag': // 떡고물 주머니
      ctx.beginPath();
      ctx.arc(x, y + s * 0.2, s * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - s * 0.3, y - s * 0.85, s * 0.6, s * 0.35);
      ctx.fillStyle = '#ffffff';
      star(ctx, x, y + s * 0.2, s * 0.4);
      break;
    case 'heal': // 말랑 간식(떡 한 조각)
      ctx.beginPath();
      ctx.roundRect(x - s * 0.95, y - s * 0.55, s * 1.9, s * 1.1, s * 0.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(x - s * 0.4, y - s * 0.2, s * 0.3, s * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'killheal': drop(ctx, x, y, s * 1.05); break;
    case 'critdmg': // 번쩍 터짐
      star(ctx, x, y, s * 1.2, 0.35);
      ctx.fillStyle = '#ffffff';
      star(ctx, x, y, s * 0.5, 0.5);
      break;
    case 'shieldregen': case 'barrier': case 'guard':
      shield(ctx, x, y, s * 1.05);
      ctx.strokeStyle = '#ffffff';
      plus(ctx, x, y, s * 0.35, s * 0.2);
      break;
    case 'bossbane': // 왕관에 X
      ctx.beginPath();
      ctx.moveTo(x - s * 0.9, y + s * 0.6);
      ctx.lineTo(x - s * 0.95, y - s * 0.5);
      ctx.lineTo(x - s * 0.4, y - s * 0.05);
      ctx.lineTo(x, y - s * 0.8);
      ctx.lineTo(x + s * 0.4, y - s * 0.05);
      ctx.lineTo(x + s * 0.95, y - s * 0.5);
      ctx.lineTo(x + s * 0.9, y + s * 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'itemrate': // 선물 상자
      ctx.beginPath();
      ctx.roundRect(x - s * 0.85, y - s * 0.3, s * 1.7, s * 1.15, s * 0.2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - s * 0.12, y - s * 0.3, s * 0.24, s * 1.15);
      ctx.beginPath();
      ctx.ellipse(x - s * 0.35, y - s * 0.5, s * 0.35, s * 0.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.35, y - s * 0.5, s * 0.35, s * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'weapon': // 무기 대각성(반짝 별 둘)
      star(ctx, x - s * 0.25, y + s * 0.1, s * 0.9);
      star(ctx, x + s * 0.7, y - s * 0.6, s * 0.4);
      break;
    default:
      star(ctx, x, y, s);
  }
  ctx.restore();
}
