// 새 떡 스킨 9종(스테이지를 깨면 봉인이 풀려요). 겉모습만 다르고 능력치는 모두 같아요.
// 만드는 법: makeSkin({...}) 에 색·고명·장식(topping)만 적으면 돼요.
import { drawTtokBody, drawTtokFace } from './common.js';

// 같은 모양이 매번 나오도록 간단한 난수로 고명 위치를 미리 만들어 둬요
function scatter(n, seed, color, rx, ry, rot = 0) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 0.35 + rnd() * 0.5;
    out.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85, rx, ry, rot: rot + rnd() * 2, color });
  }
  return out;
}

function makeSkin(def) {
  return {
    id: def.id,
    name: def.name,
    description: def.description,
    unlock: def.unlock,
    draw(ctx, x, y, r, s) {
      const { cy, rx, ry } = drawTtokBody(ctx, x, y, r, {
        body: def.body, shade: def.shade, shape: def.shape || 'round', squash: s.squash, walk: s.walk, dots: def.dots, dust: def.dust,
      });
      if (def.topping) def.topping(ctx, x, cy, r, rx, ry);
      drawTtokFace(ctx, x, cy, r, s);
    },
    drawBullet(ctx, x, y, r, angle) {
      ctx.fillStyle = def.bullet;
      ctx.beginPath();
      if (def.bulletShape === 'moon') {
        ctx.ellipse(x, y, r * 1.5, r * 0.8, angle, 0, Math.PI);
      } else if (def.bulletShape === 'star') {
        for (let i = 0; i < 10; i++) {
          const a = angle + (i * Math.PI) / 5;
          const rr = i % 2 ? r * 0.7 : r * 1.5;
          if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.closePath();
      } else {
        ctx.ellipse(x, y, r * 1.15, r * 0.9, angle, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    },
  };
}

// 몸 모양 안으로 잘라서 그리기(무지개떡 줄무늬용)
function clipBody(ctx, x, cy, rx, ry, round) {
  ctx.beginPath();
  if (round) ctx.ellipse(x, cy, rx * 0.97, ry * 0.9, 0, 0, Math.PI * 2);
  else ctx.roundRect(x - rx * 0.97, cy - ry * 0.1 - ry * 0.9, rx * 1.94, ry * 1.8, Math.min(rx, ry) * 0.45);
  ctx.clip();
}

export const NEW_SKINS = [
  makeSkin({
    id: 'injeolmi', name: '인절미', unlock: 20, description: '고소한 콩고물을 뿌린 떡',
    body: '#ecd29a', shade: '#d9b672', dust: '#fff3cf', dots: scatter(9, 11, '#fff0c4', 0.035, 0.03),
    bullet: '#d9b672',
  }),
  makeSkin({
    id: 'kkultteok', name: '꿀떡', unlock: 30, description: '달콤한 꿀이 흘러내리는 떡',
    body: '#fbe3a2', shade: '#eec468', dots: scatter(5, 23, '#f2b43f', 0.05, 0.04),
    bullet: '#f2b43f',
    topping(ctx, x, cy, r, rx, ry) { // 위에서 흘러내리는 꿀
      ctx.fillStyle = '#f2b43f';
      ctx.beginPath();
      ctx.ellipse(x, cy - ry * 0.62, rx * 0.8, ry * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, len] of [[-0.5, 0.5], [0.05, 0.72], [0.55, 0.42]]) {
        ctx.beginPath();
        ctx.roundRect(x + dx * rx - r * 0.09, cy - ry * 0.62, r * 0.18, ry * len, r * 0.09);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + dx * rx, cy - ry * 0.62 + ry * len, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.3, cy - ry * 0.68, rx * 0.18, ry * 0.07, -0.2, 0, Math.PI * 2);
      ctx.fill();
    },
  }),
  makeSkin({
    id: 'songpyeon', name: '송편', unlock: 40, description: '솔잎 향이 나는 반달 떡',
    body: '#d4ecc8', shade: '#b8d9a8', bullet: '#a6cc96', bulletShape: 'moon',
    topping(ctx, x, cy, r, rx, ry) { // 꼭꼭 눌러 빚은 가장자리 + 솔잎
      ctx.strokeStyle = '#a6cc96';
      ctx.lineWidth = r * 0.09;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, cy + ry * 0.15, rx * 0.88, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.fillStyle = '#a6cc96';
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.15 + i * 0.1);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rx * 0.88, cy + ry * 0.15 + Math.sin(a) * rx * 0.88, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#6fae6a';
      ctx.lineWidth = r * 0.07;
      for (const dx of [-0.08, 0.1]) {
        ctx.beginPath();
        ctx.moveTo(x, cy - ry * 0.85);
        ctx.lineTo(x + dx * rx * 2.2, cy - ry * 1.2);
        ctx.stroke();
      }
    },
  }),
  makeSkin({
    id: 'strawberry', name: '딸기 모찌', unlock: 50, description: '딸기를 얹은 말랑한 모찌',
    body: '#fff4f6', shade: '#f6d3dc', bullet: '#ff8aa5',
    topping(ctx, x, cy, r, rx, ry) { // 머리 위 딸기
      const sy = cy - ry * 0.78;
      ctx.fillStyle = '#ff6f8a';
      ctx.beginPath();
      ctx.ellipse(x, sy, r * 0.34, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd0da';
      for (const [dx, dy] of [[-0.14, 0], [0.12, 0.05], [0, 0.13], [-0.05, -0.1], [0.14, -0.08]]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, sy + dy * r, r * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7fc46a';
      for (const rot of [-0.9, 0, 0.9]) {
        ctx.save();
        ctx.translate(x, sy - r * 0.26);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.08, r * 0.07, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  }),
  makeSkin({
    id: 'baram', name: '바람떡', unlock: 60, description: '속이 빈 폭신한 분홍 떡',
    body: '#ffe0ec', shade: '#f7bdd2', dust: '#ffffff', bullet: '#ffb0cc',
    topping(ctx, x, cy, r, rx, ry) { // 반짝이는 큰 윤기 + 꽃무늬
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (const [dx, dy, s] of [[-0.55, 0.45, 0.07], [0.6, 0.38, 0.06], [0.05, 0.62, 0.05]]) {
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(x + dx * rx + Math.cos(a) * r * s * 1.6, cy + dy * ry + Math.sin(a) * r * s * 1.6, r * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  }),
  makeSkin({
    id: 'kongchal', name: '콩찰떡', unlock: 70, description: '검은콩이 콕콕 박힌 보랏빛 떡',
    body: '#e6d9f4', shade: '#cdbbe6', dots: scatter(11, 5, '#6e4b8f', 0.085, 0.06), bullet: '#6e4b8f',
  }),
  makeSkin({
    id: 'heukimja', name: '흑임자떡', unlock: 80, description: '고소한 깨가 가득한 떡',
    body: '#bcb2c9', shade: '#a094b3', dots: scatter(14, 9, '#463d52', 0.04, 0.025).concat(scatter(5, 31, '#f5f0fa', 0.035, 0.022)), bullet: '#463d52',
  }),
  makeSkin({
    id: 'rainbow', name: '무지개떡', unlock: 90, description: '알록달록 줄무늬 네모 떡', shape: 'square',
    body: '#ffe1d6', shade: '#f0c4b4', bullet: '#ffb3b3', bulletShape: 'star',
    topping(ctx, x, cy, r, rx, ry) {
      const cols = ['#ffb3b3', '#ffd9a0', '#fff3a8', '#c8ecb5', '#b5d8ff'];
      ctx.save();
      clipBody(ctx, x, cy, rx, ry, false);
      const top = cy - ry * 1.0;
      const h = (ry * 1.8) / cols.length;
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x - rx, top + i * h, rx * 2, h + 1);
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  }),
  makeSkin({
    id: 'garaetteok', name: '꼬마 가래떡', unlock: 100, description: '금빛 리본을 두른 특별한 떡', shape: 'square',
    body: '#fffdf5', shade: '#ecdfc7', bullet: '#f6c85f', bulletShape: 'star',
    topping(ctx, x, cy, r, rx, ry) { // 금빛 리본 + 반짝이
      ctx.fillStyle = '#f6c85f';
      ctx.beginPath();
      ctx.roundRect(x - rx * 0.97, cy + ry * 0.35, rx * 1.94, ry * 0.26, ry * 0.12);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.roundRect(x - rx * 0.97, cy + ry * 0.37, rx * 1.94, ry * 0.07, ry * 0.04);
      ctx.fill();
      for (const [dx, dy, s] of [[-0.7, -0.55, 0.12], [0.72, -0.4, 0.09], [0.35, -0.85, 0.07]]) {
        ctx.fillStyle = '#f6c85f';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rr = i % 2 ? r * s * 0.4 : r * s;
          const px = x + dx * rx + Math.cos(a) * rr;
          const py = cy + dy * ry + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    },
  }),
];
