// 스테이지 배경 테마: 10스테이지마다 떡 이야기에 맞는 바닥 무늬로 바뀌어요(밝은 파스텔).
// 작은 타일 하나를 반복해서 넓은 맵을 채우는 방식이라 가벼워요.
import { CONFIG } from './config.js';

export const THEMES = CONFIG.themes;

// 배경 테마는 5스테이지마다 바뀌어요(50스테이지 = 테마 10개)
export function themeIndex(stage) {
  return Math.max(0, Math.min(THEMES.length - 1, Math.floor((stage - 1) / 5)));
}

export function themeOf(stage) {
  return THEMES[themeIndex(stage)];
}

const STRIPES = ['#ffd6d6', '#fff0c4', '#d9f2d0', '#d6e8ff'];

// 무늬 하나 그리기(x, y 가 중심)
function deco(g, kind, x, y, ink, k) {
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  switch (kind) {
    case 'bean':
      g.beginPath();
      g.ellipse(x, y, 5, 3.4, 0.5 + k * 0.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath();
      g.arc(x - 1.6, y - 1.2, 1, 0, Math.PI * 2);
      g.fill();
      break;
    case 'leaf':
      g.beginPath();
      g.ellipse(x, y, 7, 3.4, -0.6 + k * 1.2, 0, Math.PI * 2);
      g.fill();
      break;
    case 'kinako':
      for (const [dx, dy, r] of [[-3, -1, 1.9], [2.5, -2, 1.5], [0.5, 3, 1.7]]) {
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case 'steam':
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x - 3, y + 8);
      g.bezierCurveTo(x - 9, y + 3, x + 5, y - 2, x - 1, y - 8);
      g.stroke();
      break;
    case 'wave':
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x - 9, y + 1);
      g.quadraticCurveTo(x - 4.5, y - 6, x, y + 1);
      g.quadraticCurveTo(x + 4.5, y + 8, x + 9, y + 1);
      g.stroke();
      break;
    case 'seed':
      g.beginPath();
      g.ellipse(x - 2.5, y, 3, 1.7, 0.7, 0, Math.PI * 2);
      g.ellipse(x + 3, y + 2, 3, 1.7, -0.5 + k, 0, Math.PI * 2);
      g.fill();
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + k;
        g.beginPath();
        g.arc(x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2, 2.4, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(x, y, 1.6, 0, Math.PI * 2);
      g.fill();
      break;
    case 'star':
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rr = i % 2 ? 1.8 : 5;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      break;
    default: // 'dot', 'stripe'
      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
  }
}

// 배경 타일 한 장(가로 gap, 세로 gap×2)을 그려서 돌려줘요. scale 은 화면 배율(선명하게)
export function buildTile(theme, scale) {
  const gap = CONFIG.map.dotGap;
  const c = document.createElement('canvas');
  c.width = Math.ceil(gap * scale);
  c.height = Math.ceil(gap * 2 * scale);
  const g = c.getContext('2d');
  g.scale(c.width / gap, c.height / (gap * 2));
  g.fillStyle = theme.bg;
  g.fillRect(0, 0, gap, gap * 2);
  if (theme.deco === 'stripe') { // 무지개떡: 연한 색 띠
    g.globalAlpha = 0.3;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = STRIPES[i];
      g.fillRect(0, i * (gap / 2), gap, gap / 2);
    }
    g.globalAlpha = 1;
  }
  // 지그재그 배치: 윗줄은 가운데, 아랫줄은 양 끝(이웃 타일과 이어져 한 무늬가 됨)
  for (const [x, y] of [[gap / 2, gap / 2], [0, gap * 1.5], [gap, gap * 1.5]]) {
    deco(g, theme.deco, x, y, theme.ink, x === gap / 2 ? 0.5 : 0); // 양 끝은 같은 모양이어야 이웃 타일과 이어져요
  }
  return { canvas: c, gap };
}
