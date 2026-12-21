// 곰팡이 그림
// 곰팡이는 수백 마리가 동시에 나오므로, 종류별 그림을 미리 한 번 그려 두고(스프라이트)
// 매 프레임에는 그 그림을 복사(drawImage)만 해요. 그래서 자세히 그려도 느려지지 않아요.
import { CONFIG } from './config.js';

const EYE = '#45344a';
const FUZZ_COUNT = { spore: 7, blob: 12, lump: 16, boss: 24, miniboss: 18, swift: 9, splitter: 14 };

// 상태별 색: 보통 / 맞았을 때(하얗게) / 얼었을 때(하늘색)
function palette(type, variant) {
  const t = CONFIG.enemies[type];
  if (variant === 'flash') return { body: '#ffffff', shade: '#f1eef3', spot: '#f6f3f8', eye: '#b9b0bd' };
  if (variant === 'frozen') return { body: '#d6effa', shade: '#b4dbee', spot: '#c4e6f5', eye: EYE, ice: true };
  return { body: t.color, shade: t.shade, spot: t.spot, eye: EYE };
}

// 털 뭉치 테두리 + 몸통(곰팡이 특유의 보송보송한 가장자리)
function fuzzyBody(g, r, count, pal, bumpScale = 0.3) {
  // 그늘 층
  g.fillStyle = pal.shade;
  g.beginPath();
  g.arc(0, r * 0.06, r, 0, Math.PI * 2);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bx = Math.cos(a) * r * 0.95;
    const by = Math.sin(a) * r * 0.95 + r * 0.06;
    g.moveTo(bx + r * bumpScale, by);
    g.arc(bx, by, r * bumpScale, 0, Math.PI * 2);
  }
  g.fill();
  // 몸통 층(살짝 위로)
  g.fillStyle = pal.body;
  g.beginPath();
  g.arc(0, -r * 0.04, r * 0.9, 0, Math.PI * 2);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2;
    if (Math.sin(a) > 0.35) continue; // 아래쪽은 그늘이 보이게 비워둠
    const bx = Math.cos(a) * r * 0.86;
    const by = Math.sin(a) * r * 0.86 - r * 0.04;
    g.moveTo(bx + r * bumpScale * 0.85, by);
    g.arc(bx, by, r * bumpScale * 0.85, 0, Math.PI * 2);
  }
  g.fill();
}

function spots(g, r, pal, list) {
  g.fillStyle = pal.spot;
  for (const [x, y, s] of list) {
    g.beginPath();
    g.arc(x * r, y * r, s * r, 0, Math.PI * 2);
    g.fill();
  }
}

function shine(g, r) {
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.ellipse(-r * 0.42, -r * 0.45, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2);
  g.fill();
}

// 눈: mood = 'angry'(찡그린 눈썹) | 'sleepy'(반쯤 감김) | 'plain'
function eyes(g, r, pal, mood, gap = 0.34, size = 0.15) {
  const er = r * size;
  for (const s of [-1, 1]) {
    const x = s * r * gap;
    const y = -r * 0.02;
    g.fillStyle = pal.eye;
    g.beginPath();
    g.ellipse(x, y, er, er * 1.15, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x - er * 0.3, y - er * 0.4, er * 0.38, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = pal.eye;
    g.lineWidth = Math.max(1, r * 0.07);
    g.lineCap = 'round';
    if (mood === 'angry') {
      g.beginPath();
      g.moveTo(x - s * er * 1.3, y - er * 2.0);
      g.lineTo(x + s * er * 0.9, y - er * 1.3);
      g.stroke();
    } else if (mood === 'sleepy') {
      // 위 눈꺼풀
      g.fillStyle = pal.body;
      g.beginPath();
      g.ellipse(x, y - er * 0.55, er * 1.3, er * 0.75, 0, Math.PI, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x - er * 1.2, y - er * 0.45);
      g.lineTo(x + er * 1.2, y - er * 0.45);
      g.stroke();
    }
  }
}

function mouth(g, r, pal, kind) {
  g.strokeStyle = pal.eye;
  g.lineWidth = Math.max(1, r * 0.07);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const y = r * 0.3;
  g.beginPath();
  if (kind === 'grumpy') {
    // ㅅ 모양
    g.moveTo(-r * 0.12, y + r * 0.06);
    g.lineTo(0, y - r * 0.04);
    g.lineTo(r * 0.12, y + r * 0.06);
  } else if (kind === 'wavy') {
    g.moveTo(-r * 0.18, y);
    g.quadraticCurveTo(-r * 0.09, y - r * 0.08, 0, y);
    g.quadraticCurveTo(r * 0.09, y + r * 0.08, r * 0.18, y);
  } else {
    g.arc(0, y - r * 0.06, r * 0.08, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  g.stroke();
}

function iceGlint(g, r) {
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = Math.max(1, r * 0.08);
  g.beginPath();
  g.moveTo(r * 0.35, -r * 0.7);
  g.lineTo(r * 0.6, -r * 0.45);
  g.stroke();
}

// 종류별 그리기(원점 중심)
const ART = {
  // 포자: 작고 날쌘 직진형. 머리에 작은 새싹 포자 줄기
  spore(g, r, pal) {
    g.strokeStyle = pal.shade;
    g.lineWidth = Math.max(1.2, r * 0.14);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -r * 0.8);
    g.quadraticCurveTo(r * 0.1, -r * 1.2, r * 0.35, -r * 1.35);
    g.stroke();
    g.fillStyle = pal.spot;
    g.beginPath();
    g.arc(r * 0.38, -r * 1.38, r * 0.22, 0, Math.PI * 2);
    g.fill();
    fuzzyBody(g, r, FUZZ_COUNT.spore, pal, 0.3);
    spots(g, r, pal, [[0.45, 0.35, 0.13], [-0.5, 0.3, 0.1]]);
    shine(g, r);
    eyes(g, r, pal, 'angry', 0.33, 0.16);
  },

  // 동글곰팡이: 졸졸 따라오는 심술쟁이
  blob(g, r, pal) {
    fuzzyBody(g, r, FUZZ_COUNT.blob, pal, 0.26);
    spots(g, r, pal, [[0.5, -0.4, 0.14], [-0.55, 0.35, 0.12], [0.35, 0.55, 0.09], [-0.15, -0.65, 0.08]]);
    shine(g, r);
    eyes(g, r, pal, 'angry', 0.32, 0.14);
    mouth(g, r, pal, 'grumpy');
  },

  // 곰팡이 덩어리: 느릿느릿 졸린 거대 곰팡이(뭉게구름 모양)
  lump(g, r, pal) {
    // 위쪽 혹 세 개
    for (const [x, y, s] of [[-0.48, -0.55, 0.48], [0.42, -0.6, 0.44], [0, -0.8, 0.4]]) {
      g.fillStyle = pal.shade;
      g.beginPath();
      g.arc(x * r, y * r + r * 0.05, s * r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = pal.body;
      g.beginPath();
      g.arc(x * r, y * r, s * r * 0.92, 0, Math.PI * 2);
      g.fill();
    }
    fuzzyBody(g, r, FUZZ_COUNT.lump, pal, 0.2);
    spots(g, r, pal, [
      [-0.55, 0.2, 0.12], [0.6, 0.1, 0.1], [0.3, 0.55, 0.13], [-0.3, 0.6, 0.08],
      [-0.48, -0.62, 0.1], [0.45, -0.66, 0.09], [0.05, -0.85, 0.07],
    ]);
    shine(g, r);
    eyes(g, r, pal, 'sleepy', 0.3, 0.12);
    mouth(g, r, pal, 'wavy');
  },
};

// 날쌘 곰팡이: 뒤로 속도선이 흩날리는 주황 곰팡이
ART.swift = function swift(g, r, pal) {
  g.strokeStyle = pal.shade;
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.2, r * 0.13);
  for (const [dy, len] of [[-0.5, 0.9], [0, 1.2], [0.5, 0.8]]) {
    g.beginPath();
    g.moveTo(-r * 1.05, dy * r);
    g.lineTo(-r * (1.05 + len * 0.5), dy * r);
    g.stroke();
  }
  fuzzyBody(g, r, FUZZ_COUNT.swift, pal, 0.28);
  spots(g, r, pal, [[0.4, 0.4, 0.13], [-0.45, 0.3, 0.1], [0.1, -0.6, 0.08]]);
  shine(g, r);
  eyes(g, r, pal, 'angry', 0.32, 0.18);
  mouth(g, r, pal, 'grumpy');
};

// 분열 곰팡이: 가운데에 꿰맨 줄이 있는 겨자색 곰팡이(곧 둘로 갈라질 것처럼)
ART.splitter = function splitter(g, r, pal) {
  fuzzyBody(g, r, FUZZ_COUNT.splitter, pal, 0.22);
  spots(g, r, pal, [[-0.55, 0.3, 0.11], [0.55, 0.25, 0.1], [-0.35, -0.55, 0.08], [0.4, -0.5, 0.09]]);
  shine(g, r);
  g.strokeStyle = pal.shade;
  g.lineWidth = Math.max(1.2, r * 0.09);
  g.lineCap = 'round';
  g.setLineDash([r * 0.16, r * 0.14]);
  g.beginPath();
  g.moveTo(0, -r * 0.8);
  g.lineTo(0, r * 0.85);
  g.stroke();
  g.setLineDash([]);
  eyes(g, r, pal, 'angry', 0.4, 0.14);
  mouth(g, r, pal, 'wavy');
};

// (왕곰팡이는 위 ART 에 이어서 아래에서 추가해요)
ART.boss = function boss(g, r, pal) {
  // 뒤쪽 곰팡이 혹들
  for (const [x, y, s] of [[-0.62, -0.5, 0.36], [0.64, -0.46, 0.34], [-0.2, -0.78, 0.3], [0.3, -0.8, 0.28]]) {
    g.fillStyle = pal.shade;
    g.beginPath();
    g.arc(x * r, y * r + r * 0.05, s * r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = pal.body;
    g.beginPath();
    g.arc(x * r, y * r, s * r * 0.92, 0, Math.PI * 2);
    g.fill();
  }
  fuzzyBody(g, r, FUZZ_COUNT.boss, pal, 0.17);
  spots(g, r, pal, [
    [-0.6, 0.25, 0.1], [0.62, 0.2, 0.09], [0.35, 0.62, 0.11], [-0.35, 0.65, 0.08],
    [-0.5, -0.55, 0.08], [0.5, -0.5, 0.07], [0.05, -0.78, 0.06],
  ]);
  shine(g, r);
  // 왕관
  const cy = -r * 0.95;
  g.fillStyle = '#e6b94a';
  g.beginPath();
  g.moveTo(-r * 0.42, cy + r * 0.2);
  g.lineTo(-r * 0.46, cy - r * 0.18);
  g.lineTo(-r * 0.22, cy);
  g.lineTo(0, cy - r * 0.3);
  g.lineTo(r * 0.22, cy);
  g.lineTo(r * 0.46, cy - r * 0.18);
  g.lineTo(r * 0.42, cy + r * 0.2);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffe08a';
  g.beginPath();
  g.rect(-r * 0.42, cy + r * 0.12, r * 0.84, r * 0.1);
  g.fill();
  g.fillStyle = '#ff9fb5';
  for (const x of [-0.46, 0, 0.46]) {
    g.beginPath();
    g.arc(x * r, cy - (x === 0 ? 0.3 : 0.18) * r, r * 0.055, 0, Math.PI * 2);
    g.fill();
  }
  eyes(g, r, pal, 'angry', 0.34, 0.15);
  // 심술 입(이빨 두 개)
  g.fillStyle = pal.eye;
  g.beginPath();
  g.ellipse(0, r * 0.38, r * 0.28, r * 0.15, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  for (const x of [-0.12, 0.12]) {
    g.beginPath();
    g.moveTo(x * r - r * 0.06, r * 0.27);
    g.lineTo(x * r + r * 0.06, r * 0.27);
    g.lineTo(x * r, r * 0.4);
    g.closePath();
    g.fill();
  }
};

ART.miniboss = function miniboss(g, r, pal) {
  ART.boss(g, r, pal);
};

const cache = new Map();

function buildSprite(type, variant) {
  const r = CONFIG.enemies[type].radius;
  const half = Math.ceil(r * 1.7); // 털·새싹이 삐져나오는 여유
  const size = half * 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = Math.ceil(size * dpr);
  c.height = Math.ceil(size * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(half, half);
  const pal = palette(type, variant);
  ART[type](g, r, pal);
  if (pal.ice) iceGlint(g, r);
  return { canvas: c, half };
}

export function enemySprite(type, variant) {
  const key = `${type}|${variant}`;
  let s = cache.get(key);
  if (!s) {
    s = buildSprite(type, variant);
    cache.set(key, s);
  }
  return s;
}

// 한 마리 그리기. wob(-0.06~0.06)으로 말랑하게 출렁
export function drawEnemy(ctx, e, variant, wob) {
  const s = enemySprite(e.type, variant);
  const sx = 1 + wob;
  const sy = 1 - wob;
  const w = s.half * 2 * sx;
  const h = s.half * 2 * sy;
  ctx.drawImage(s.canvas, e.x - w / 2, e.y - h / 2 + (1 - sy) * s.half, w, h);
}
