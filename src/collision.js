// 공간 격자: 맵을 칸으로 나눠 '근처 칸'의 적만 충돌 검사해요.
// 적이 수백 마리여도 검사 횟수가 크게 늘지 않아요.

export class SpatialGrid {
  constructor(width, height, cellSize) {
    this.cell = cellSize;
    this.pad = 2; // 맵 바깥(적 등장 위치)도 칸에 담기 위한 여유 칸
    this.cols = Math.ceil(width / cellSize) + this.pad * 2;
    this.rows = Math.ceil(height / cellSize) + this.pad * 2;
    this.cells = Array.from({ length: this.cols * this.rows }, () => []);
  }

  clear() {
    for (const c of this.cells) c.length = 0;
  }

  col(x) {
    const c = Math.floor(x / this.cell) + this.pad;
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }

  row(y) {
    const r = Math.floor(y / this.cell) + this.pad;
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  insert(obj) {
    this.cells[this.row(obj.y) * this.cols + this.col(obj.x)].push(obj);
  }

  // (x, y) 반경 r 안에 '있을 수도 있는' 후보를 out 배열에 담아요.
  // 정확한 거리 비교는 부르는 쪽에서 해요.
  query(x, y, r, out) {
    out.length = 0;
    const c0 = this.col(x - r);
    const c1 = this.col(x + r);
    const r0 = this.row(y - r);
    const r1 = this.row(y + r);
    for (let row = r0; row <= r1; row++) {
      const base = row * this.cols;
      for (let col = c0; col <= c1; col++) {
        const cell = this.cells[base + col];
        for (let i = 0; i < cell.length; i++) out.push(cell[i]);
      }
    }
    return out;
  }
}

export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const rr = ar + br;
  return dx * dx + dy * dy < rr * rr;
}
