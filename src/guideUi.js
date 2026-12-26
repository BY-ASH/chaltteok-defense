// 이야기·설명서 화면 그리기(시작 화면에서 열려요). 글 내용은 guideData.js 에 있어요.
import { CONFIG } from './config.js';
import { SKINS } from './skins/index.js';
import { drawEnemy } from './enemyArt.js';
import { drawItemIcon } from './render.js';
import { drawSkillIcon } from './skills/index.js';
import { STORY, QUICK, MANUAL } from './guideData.js';
import { uiPrefs } from './uiKit.js';

const W = CONFIG.view.width;
const H = CONFIG.view.height;
const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TEXT = '#6b4f45';
const SOFT = '#a4857a';
const ACCENT = '#e8a594';

const GUIDE_PAGES = { story: STORY, quick: QUICK, manual: MANUAL };
export const GUIDE_TITLES = { story: '이야기', quick: '도움말', manual: '상세 사용법' };

// 화면 배치(main.js 가 클릭 판정에도 써요)
export const GUIDE_LAYOUT = {
  panel: { x: 20, y: 36, w: 500, h: 888 },
  body: { x: 46, y: 130, w: 448, bottom: 818 },
  prev: { x: 36, y: 838, w: 130, h: 66 },
  close: { x: 190, y: 838, w: 160, h: 66 },
  next: { x: 374, y: 838, w: 130, h: 66 },
};

function t(ctx, str, x, y, size, color = TEXT, align = 'left', weight = 'bold') {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// 칸 너비에 맞춰 줄바꿈(한글은 글자 단위, 공백이 있으면 거기서 우선)
function wrap(ctx, str, maxW) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width <= maxW) {
      line = trial;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    // 단어 하나가 칸보다 길면 글자 단위로
    let cur = '';
    for (const ch of word) {
      if (ctx.measureText(cur + ch).width > maxW) {
        lines.push(cur);
        cur = ch;
      } else cur += ch;
    }
    line = cur;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------- 아이콘 ----------------
function iconText(ctx, x, y, label) {
  ctx.fillStyle = '#ffe9df';
  ctx.beginPath();
  ctx.roundRect(x - 28, y - 28, 56, 56, 18);
  ctx.fill();
  t(ctx, label, x, y, label.length > 1 ? 17 : 26, '#d98a75', 'center');
}

function iconGem(ctx, x, y) {
  const r = 17;
  ctx.fillStyle = '#8fd6bc';
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.55);
  ctx.fill();
  ctx.fillStyle = '#b5ead7';
  ctx.beginPath();
  ctx.roundRect(x - r * 0.8, y - r * 0.85, r * 1.6, r * 1.45, r * 0.45);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

// 곰팡이 그림을 칸에 맞게 줄여서(또는 키워서) 그려요
function iconEnemy(ctx, x, y, id, boxR = 30) {
  const r = CONFIG.enemies[id].radius;
  const k = Math.min(2.2, boxR / r);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  drawEnemy(ctx, { type: id, x: 0, y: 0, r }, 'normal', 0);
  ctx.restore();
}

function iconWeapon(ctx, x, y, id, time) {
  const c = CONFIG.weapons[id].color;
  ctx.fillStyle = '#fff3ec';
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  if (id === 'skewer') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 0 ? c : 'rgba(255,180,162,0.55)';
      ctx.beginPath();
      ctx.arc(x - 14 + i * 14, y, 6 - i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'dango') {
    for (let i = 0; i < 2; i++) {
      const a = time * 2 + i * Math.PI;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 15, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'sikhye') {
    ctx.fillStyle = 'rgba(227,183,127,0.6)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(x - 6, y - 1, 3, 0, Math.PI * 2);
    ctx.arc(x + 7, y + 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'sauce') {
    ctx.fillStyle = '#c93f2b';
    ctx.beginPath();
    ctx.arc(x, y + 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x - 1, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 2, 18, 8, 4);
    ctx.fill();
  } else if (id === 'garae') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.6 + Math.sin(time * 4) * 0.4);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(-20, -5, 40, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#b9772f';
    for (const dx of [-8, 0, 8]) ctx.fillRect(dx, -5, 3, 10);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 4);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 1);
    ctx.lineTo(11, 1);
    ctx.stroke();
    ctx.restore();
  }
}

function iconSkill(ctx, x, y, id) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONFIG.skills[id].color;
  ctx.lineWidth = 4;
  ctx.stroke();
  drawSkillIcon(ctx, id, x, y, 24);
}

function drawIcon(ctx, icon, x, y, time, small) {
  const k = small ? 0.78 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  switch (icon.k) {
    case 'text': iconText(ctx, 0, 0, icon.id); break;
    case 'gem': iconGem(ctx, 0, 0); break;
    case 'enemy': iconEnemy(ctx, 0, 0, icon.id); break;
    case 'item': drawItemIcon(ctx, icon.id, 0, 0, 22); break;
    case 'weapon': iconWeapon(ctx, 0, 0, icon.id, time); break;
    case 'skill': iconSkill(ctx, 0, 0, icon.id); break;
    default: break;
  }
  ctx.restore();
}

// ---------------- 이야기 그림 ----------------
const FAKE = { phase: 0 };
function bounce(time, i) {
  return Math.abs(Math.sin(time * 2.4 + i * 0.9)) * 8;
}

const ILLUSTRATIONS = {
  // 방앗간 + 떡 삼형제
  family(ctx, cx, cy, time) {
    // 언덕과 방앗간
    ctx.fillStyle = '#f6e4d8';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 90, 230, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b9a0';
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 20);
    ctx.lineTo(cx, cy - 78);
    ctx.lineTo(cx + 70, cy - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbe9dc';
    ctx.fillRect(cx - 58, cy - 20, 116, 62);
    ctx.fillStyle = '#d9a68c';
    ctx.beginPath();
    ctx.roundRect(cx - 14, cy + 6, 28, 36, 10);
    ctx.fill();
    t(ctx, '방앗간', cx, cy - 40, 15, '#ffffff', 'center');
    // 삼형제
    [-1, 0, 1].forEach((d, i) => {
      SKINS[i % SKINS.length].draw(ctx, cx + d * 92, cy + 66 - bounce(time, i), 30, {
        squash: 1, lookX: 0, hurt: false, blink: false, walk: 0,
      });
    });
  },

  // 먹구름과 비, 곰팡이 군단
  rain(ctx, cx, cy, time) {
    ctx.fillStyle = '#c9c3d6';
    for (const [x, y, r] of [[-70, -62, 34], [-20, -78, 42], [40, -66, 38], [86, -56, 28], [10, -52, 40]]) {
      ctx.beginPath();
      ctx.arc(cx + x, cy + y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#a9bddb';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = cx - 110 + i * 20;
      const k = (time * 1.4 + i * 0.37) % 1;
      ctx.globalAlpha = 1 - k * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, cy - 24 + k * 80);
      ctx.lineTo(x - 4, cy - 8 + k * 80);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    iconEnemy(ctx, cx - 100, cy + 78, 'spore', 30);
    iconEnemy(ctx, cx - 10, cy + 70, 'blob', 38);
    iconEnemy(ctx, cx + 96, cy + 62, 'lump', 48);
  },

  // 왕곰팡이
  boss(ctx, cx, cy, time) {
    ctx.fillStyle = 'rgba(185,158,223,0.18)';
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(0, Math.sin(time * 2) * 4);
    iconEnemy(ctx, cx, cy + 14, 'boss', 80);
    ctx.restore();
    iconEnemy(ctx, cx - 140, cy + 80, 'blob', 24);
    iconEnemy(ctx, cx + 140, cy + 80, 'blob', 24);
  },

  // 찰떡방위대(고른 떡 + 무기들)
  squad(ctx, cx, cy, time) {
    ctx.fillStyle = '#f6e4d8';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 92, 220, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    [-1, 1].forEach((d, i) => {
      SKINS[(i + 1) % SKINS.length].draw(ctx, cx + d * 110, cy + 56 - bounce(time, i + 1), 26, {
        squash: 1, lookX: -d, hurt: false, blink: false, walk: 0,
      });
    });
    SKINS[0].draw(ctx, cx, cy + 40 - bounce(time, 0), 36, { squash: 1, lookX: 0, hurt: false, blink: false, walk: 0 });
    // 빙글빙글 도는 경단
    for (let i = 0; i < 3; i++) {
      const a = time * 2.6 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = CONFIG.weapons.dango.color;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 84, cy + 40 + Math.sin(a) * 40, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // 반짝이는 별
    ctx.fillStyle = '#ffe08a';
    for (const [x, y, s] of [[-150, -50, 7], [150, -40, 6], [0, -88, 8], [-60, -70, 5], [70, -72, 5]]) {
      const k = 0.7 + 0.3 * Math.sin(time * 4 + x);
      ctx.beginPath();
      ctx.arc(cx + x, cy + y, s * k, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};

// ---------------- 블록 배치 ----------------
// dry = true 이면 그리지 않고 높이만 계산(글이 칸을 넘치는지 확인용)
// k = 글자 배율('글씨 크게'일 때 1보다 커요)
function layout(ctx, blocks, x, w, y0, time, dry, k = 1) {
  const z = (n) => Math.round(n * k);
  let y = y0;
  for (const b of blocks) {
    if (b.t === 'gap') {
      y += b.h;
    } else if (b.t === 'h') {
      if (!dry) {
        t(ctx, b.text, x, y + 16, z(21), ACCENT);
        ctx.fillStyle = 'rgba(232,165,148,0.35)';
        ctx.fillRect(x, y + 32, w, 3);
      }
      y += 44;
    } else if (b.t === 'p') {
      const size = z(b.size || 18);
      ctx.font = `${size}px ${FONT}`;
      const lines = wrap(ctx, b.text, w);
      const lh = Math.round(size * 1.55);
      if (!dry) lines.forEach((ln, i) => t(ctx, ln, x, y + lh / 2 + i * lh, size, b.color || TEXT, 'left', b.bold ? 'bold' : 'normal'));
      y += lines.length * lh + 12;
    } else if (b.t === 'key') {
      ctx.font = `${z(19)}px ${FONT}`;
      const lines = wrap(ctx, b.text, w - 90);
      const hh = Math.max(38, lines.length * z(27));
      if (!dry) {
        ctx.fillStyle = '#ffb4a2';
        ctx.beginPath();
        ctx.roundRect(x, y + (hh - 34) / 2, 70, 34, 17);
        ctx.fill();
        t(ctx, b.key, x + 35, y + hh / 2, 17, '#ffffff', 'center');
        lines.forEach((ln, i) => t(ctx, ln, x + 84, y + z(14) + i * z(27), z(19), TEXT, 'left', 'normal'));
      }
      y += hh + 12;
    } else if (b.t === 'row') {
      const compact = !!b.compact;
      const iconW = compact ? 62 : 80;
      const tw = w - iconW - 10;
      const ts = z(compact ? 16 : 18); // 설명 글자 크기
      const lh = z(compact ? 22 : 26);
      ctx.font = `${ts}px ${FONT}`;
      const lines = wrap(ctx, b.text, tw);
      const hh = Math.max(compact ? 56 : 78, z(compact ? 30 : 36) + lines.length * lh);
      if (!dry) {
        drawIcon(ctx, b.icon, x + iconW / 2 - 2, y + hh / 2, time, compact);
        fit(ctx, b.title, x + iconW, y + z(compact ? 14 : 17), z(compact ? 19 : 21), TEXT, tw);
        lines.forEach((ln, i) => t(ctx, ln, x + iconW, y + z(compact ? 38 : 46) + i * lh, ts, SOFT, 'left', 'normal'));
      }
      y += hh + (compact ? 8 : 16);
    } else if (b.t === 'ill') {
      if (!dry) ILLUSTRATIONS[b.id](ctx, x + w / 2, y + b.h / 2 - 20, time);
      y += b.h;
    }
  }
  return y;
}

// 제목이 길면 글자 크기를 줄여서 맞춰 그려요
function fit(ctx, str, x, y, size, color, maxW, align = 'left') {
  ctx.font = `${size}px ${FONT}`;
  const w = ctx.measureText(str).width;
  t(ctx, str, x, y, w > maxW ? Math.max(11, Math.floor((size * maxW) / w)) : size, color, align);
}

// 화면에 보여줄 쪽 목록. '글씨 크게'면 글자를 키우고, 넘치는 쪽은 나눠요.
//  (도움말은 한 쪽짜리, 이야기는 그림과 글이 한 묶음이라 나누지 않고 들어가는 만큼만 키워요)
const BIG = 1.14;
const cache = new Map();
export function guidePages(ctx, kind) {
  if (!uiPrefs.big) return GUIDE_PAGES[kind];
  const key = `${kind}:${globalThis.document?.fonts?.status}`; // 글꼴이 늦게 오면 너비가 달라져서 다시 계산
  if (!cache.has(key)) cache.set(key, GUIDE_PAGES[kind].flatMap((p) => (kind === 'manual' ? splitPage(ctx, p) : [growPage(ctx, p)])));
  return cache.get(key);
}

const heightOf = (ctx, blocks, k) => layout(ctx, blocks, 0, GUIDE_LAYOUT.body.w, 0, 0, true, k);
const ROOM = GUIDE_LAYOUT.body.bottom - GUIDE_LAYOUT.body.y;

function growPage(ctx, page) {
  let k = BIG;
  while (k > 1 && heightOf(ctx, page.blocks, k) > ROOM) k -= 0.02;
  return { ...page, k: Math.max(1, k) };
}

function splitPage(ctx, page) {
  const grown = growPage(ctx, page);
  if (grown.k >= 1.07) return [grown]; // 조금만 줄이면 한 쪽에 들어가면 나누지 않아요
  const groups = [[]];
  for (const b of page.blocks) {
    const cur = groups[groups.length - 1];
    if (cur.length && heightOf(ctx, [...cur, b], BIG) > ROOM) {
      const next = [];
      while (cur.length > 1 && (cur[cur.length - 1].t === 'h' || cur[cur.length - 1].t === 'gap')) next.unshift(cur.pop()); // 작은 제목만 남지 않게
      groups.push([...next.filter((x) => x.t !== 'gap'), b]);
    } else cur.push(b);
  }
  return groups.map((blocks, i) => ({ title: i ? `${page.title} (계속)` : page.title, blocks, k: BIG }));
}

// 개발 확인용: 쪽마다 본문 칸에 남는 높이(음수면 넘침)
export function guideSpare(ctx, kind) {
  return guidePages(ctx, kind).map((p) => Math.round(ROOM - heightOf(ctx, p.blocks, p.k)));
}

function button(ctx, b, label, color, enabled = true) {
  ctx.globalAlpha = enabled ? 1 : 0.35;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  t(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 22, '#ffffff', 'center');
  ctx.globalAlpha = 1;
}

// 화면 전체에 덮어 그리기
export function drawGuide(ctx, game) {
  const g = game.guide;
  const pages = guidePages(ctx, g.kind);
  const page = pages[g.page];
  const L = GUIDE_LAYOUT;

  ctx.fillStyle = 'rgba(251, 238, 228, 0.9)';
  ctx.fillRect(0, 0, W, H);
  // 패널
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  ctx.roundRect(L.panel.x, L.panel.y, L.panel.w, L.panel.h, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,165,148,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 머리말: 종류 + 쪽 번호 + 제목
  t(ctx, GUIDE_TITLES[g.kind], L.panel.x + 28, 70, 16, ACCENT);
  if (pages.length > 1) t(ctx, `${g.page + 1} / ${pages.length}`, L.panel.x + L.panel.w - 28, 70, 16, SOFT, 'right');
  fit(ctx, page.title, W / 2, 98, 28, TEXT, L.panel.w - 60, 'center');

  layout(ctx, page.blocks, L.body.x, L.body.w, L.body.y, game.time, false, page.k);

  // 아래 버튼
  const multi = pages.length > 1;
  if (g.kind === 'quick') { // 도움말: 이야기 / 자세한 설명서로 넘어갈 수 있어요
    button(ctx, L.prev, '이야기', '#c3a6ec', true);
    button(ctx, L.next, '설명서', '#7fb5e8', true);
  } else if (multi) {
    button(ctx, L.prev, '◀ 이전', '#cbb3a8', g.page > 0);
    button(ctx, L.next, '다음 ▶', '#ffb4a2', g.page < pages.length - 1);
  }
  button(ctx, multi ? L.close : { ...L.close, x: (W - L.close.w) / 2 }, '닫기', '#e8a594');
}
