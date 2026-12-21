// 배경 꾸미기: 테마마다 바닥에 흩어진 큰 소품(절구·팥 더미·쑥 …), 둥둥 떠다니는 가루, 시작 화면 장면.
// 모두 둥근 도형으로 그리고, 흐리게 깔아서 게임을 방해하지 않아요.
import { CONFIG } from './config.js';

const { width: W, height: H } = CONFIG.view;
const CELL = 300; // 소품을 놓는 칸 크기

// 같은 칸은 늘 같은 결과가 나오는 간단한 난수(0~1)
function rnd(i, j, seed) {
  let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h ^= h >>> 16;
  return ((h >>> 0) % 10000) / 10000;
}

// ---------------- 소품 그리기(원점이 가운데, 크기 s) ----------------
const PROPS = [
  function mortar(g, s) { // 절구와 공이
    g.fillStyle = '#e4c9a6';
    g.beginPath();
    g.ellipse(0, s * 0.35, s * 0.8, s * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d1b08a';
    g.beginPath();
    g.moveTo(-s * 0.85, -s * 0.1);
    g.quadraticCurveTo(-s * 0.7, s * 0.7, 0, s * 0.72);
    g.quadraticCurveTo(s * 0.7, s * 0.7, s * 0.85, -s * 0.1);
    g.closePath();
    g.fill();
    g.fillStyle = '#f3e2c8';
    g.beginPath();
    g.ellipse(0, -s * 0.1, s * 0.85, s * 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c9a27e';
    g.beginPath();
    g.roundRect(s * 0.25, -s * 0.95, s * 0.28, s * 0.95, s * 0.12);
    g.fill();
  },
  function beans(g, s) { // 팥 더미
    g.fillStyle = '#c98c8c';
    for (const [x, y, rot] of [[-0.5, 0.2, 0.3], [0.1, 0.35, -0.4], [0.55, 0.15, 0.6], [-0.15, -0.15, 0.1], [0.3, -0.25, -0.3], [-0.55, -0.3, 0.8]]) {
      g.beginPath();
      g.ellipse(x * s, y * s, s * 0.3, s * 0.2, rot, 0, Math.PI * 2);
      g.fill();
    }
  },
  function mugwort(g, s) { // 쑥 풀
    g.fillStyle = '#a9cf87';
    for (const rot of [-0.9, 0, 0.9]) {
      g.save();
      g.rotate(rot);
      g.beginPath();
      g.ellipse(0, -s * 0.55, s * 0.28, s * 0.65, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  },
  function kinako(g, s) { // 콩가루 무더기
    g.fillStyle = '#f0d58f';
    g.beginPath();
    g.ellipse(0, s * 0.3, s * 0.95, s * 0.5, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e3c06a';
    for (const [x, y] of [[-0.3, 0.1], [0.25, 0.0], [0.5, 0.22], [-0.55, 0.22]]) {
      g.beginPath();
      g.arc(x * s, y * s, s * 0.07, 0, Math.PI * 2);
      g.fill();
    }
  },
  function steamer(g, s) { // 시루
    g.fillStyle = '#d9bf99';
    g.beginPath();
    g.roundRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.95, s * 0.15);
    g.fill();
    g.fillStyle = '#c5a67e';
    g.beginPath();
    g.roundRect(-s * 0.78, -s * 0.38, s * 1.56, s * 0.28, s * 0.12);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = s * 0.1;
    g.lineCap = 'round';
    for (const x of [-0.3, 0.1, 0.45]) {
      g.beginPath();
      g.moveTo(x * s, -s * 0.5);
      g.bezierCurveTo(x * s - s * 0.2, -s * 0.8, x * s + s * 0.2, -s * 0.95, x * s, -s * 1.25);
      g.stroke();
    }
  },
  function honey(g, s) { // 꿀단지
    g.fillStyle = '#e9b64d';
    g.beginPath();
    g.ellipse(0, s * 0.2, s * 0.75, s * 0.65, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c98f2a';
    g.beginPath();
    g.roundRect(-s * 0.4, -s * 0.55, s * 0.8, s * 0.3, s * 0.1);
    g.fill();
    g.fillStyle = '#f7d588';
    g.beginPath();
    g.ellipse(-s * 0.3, s * 0.05, s * 0.18, s * 0.3, 0.4, 0, Math.PI * 2);
    g.fill();
  },
  function sesame(g, s) { // 깨 항아리
    g.fillStyle = '#9a90a6';
    g.beginPath();
    g.ellipse(0, s * 0.15, s * 0.7, s * 0.7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b7aec2';
    g.beginPath();
    g.roundRect(-s * 0.35, -s * 0.65, s * 0.7, s * 0.3, s * 0.1);
    g.fill();
    g.fillStyle = '#46405a';
    for (const [x, y, rot] of [[-0.3, 0.1, 0.5], [0.25, 0.3, -0.5], [0.0, -0.1, 0.9]]) {
      g.beginPath();
      g.ellipse(x * s, y * s, s * 0.1, s * 0.055, rot, 0, Math.PI * 2);
      g.fill();
    }
  },
  function strawberry(g, s) { // 딸기
    g.fillStyle = '#f28aa0';
    g.beginPath();
    g.moveTo(0, s * 0.8);
    g.bezierCurveTo(-s * 1.0, s * 0.2, -s * 0.8, -s * 0.5, 0, -s * 0.4);
    g.bezierCurveTo(s * 0.8, -s * 0.5, s * 1.0, s * 0.2, 0, s * 0.8);
    g.fill();
    g.fillStyle = '#fff0f3';
    for (const [x, y] of [[-0.3, 0.0], [0.3, 0.05], [0, 0.35], [-0.15, -0.2], [0.2, -0.2]]) {
      g.beginPath();
      g.arc(x * s, y * s, s * 0.05, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#8bc97a';
    for (const rot of [-0.8, 0, 0.8]) {
      g.save();
      g.translate(0, -s * 0.4);
      g.rotate(rot);
      g.beginPath();
      g.ellipse(0, -s * 0.15, s * 0.12, s * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  },
  function rainbowSlice(g, s) { // 무지개떡 한 조각
    const cols = ['#ffb3b3', '#ffd9a0', '#fff3a8', '#c8ecb5', '#b5d8ff'];
    cols.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(-s * 0.8, -s * 0.55 + i * s * 0.24, s * 1.6, s * 0.24, 2);
      g.fill();
    });
  },
  function starDust(g, s) { // 별 가루
    g.fillStyle = '#d9d3f7';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 ? s * 0.18 : s * 0.7;
      if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  },
];

// 지금 화면에 보이는 칸만 소품을 놓아요(카메라만큼 옮겨진 맵 좌표에서 호출)
export function drawProps(ctx, cam, themeIdx) {
  const draw = PROPS[themeIdx % PROPS.length];
  const x0 = Math.floor(cam.x / CELL) - 1;
  const x1 = Math.floor((cam.x + W) / CELL) + 1;
  const y0 = Math.floor(cam.y / CELL) - 1;
  const y1 = Math.floor((cam.y + H) / CELL) + 1;
  ctx.globalAlpha = 0.62;
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      if (cx < 0 || cy < 0 || cx * CELL > CONFIG.map.width || cy * CELL > CONFIG.map.height) continue;
      if (rnd(cx, cy, themeIdx + 1) > 0.55) continue; // 칸의 절반쯤에만
      const x = cx * CELL + 40 + rnd(cx, cy, 11) * (CELL - 80);
      const y = cy * CELL + 40 + rnd(cx, cy, 23) * (CELL - 80);
      const s = 26 + rnd(cx, cy, 37) * 16;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rnd(cx, cy, 51) - 0.5) * 0.5);
      draw(ctx, s);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- 둥둥 떠다니는 가루(화면 좌표) ----------------
const AMBIENT_COLORS = ['#ffffff', '#f7c9b8', '#cfe8ad', '#f6dfa0', '#d6efe0', '#f6d27a', '#d9d1e0', '#fbc4d2', '#fff0d6', '#e6e0ff'];

export function drawAmbient(ctx, time, themeIdx) {
  const color = AMBIENT_COLORS[themeIdx % AMBIENT_COLORS.length];
  ctx.fillStyle = color;
  for (let i = 0; i < 16; i++) {
    const sp = 14 + (i % 5) * 6;
    const x = ((i * 137.5 + time * (6 + (i % 3) * 3)) % (W + 40)) - 20;
    const y = H - ((i * 83.3 + time * sp) % (H + 40)) + 20;
    const r = 2 + (i % 4) * 1.2;
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 1.5 + i);
    ctx.beginPath();
    ctx.arc(x + Math.sin(time + i) * 12, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------- 시작 화면 장면: 시루 받침 + 김 + 반짝이 ----------------
export function drawTitleScene(ctx, time, cx, cy) {
  // 시루 받침(떡 캐릭터가 올라앉는 나무판)
  ctx.fillStyle = 'rgba(170, 110, 90, 0.14)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 62, 104, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9bf99';
  ctx.beginPath();
  ctx.roundRect(cx - 96, cy + 48, 192, 30, 12);
  ctx.fill();
  ctx.fillStyle = '#c5a67e';
  ctx.beginPath();
  ctx.roundRect(cx - 104, cy + 42, 208, 14, 7);
  ctx.fill();
  // 김
  for (let i = 0; i < 7; i++) {
    const p = ((time * 0.28 + i / 7) % 1);
    const x = cx + (i - 3) * 34 + Math.sin(time * 1.3 + i * 2) * 9;
    const y = cy + 40 - p * 150;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 9 + p * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // 반짝이
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + time * 0.3;
    const x = cx + Math.cos(a) * 128;
    const y = cy - 6 + Math.sin(a) * 52;
    const t = 0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.7);
    ctx.globalAlpha = 0.3 + 0.6 * t;
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ka = (k * Math.PI) / 4;
      const rr = (k % 2 ? 1.6 : 5.5) * (0.6 + 0.6 * t);
      if (k === 0) ctx.moveTo(x + Math.cos(ka) * rr, y + Math.sin(ka) * rr);
      else ctx.lineTo(x + Math.cos(ka) * rr, y + Math.sin(ka) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
