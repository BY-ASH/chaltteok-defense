// 입력 처리: 키보드(방향키/WASD, P, Enter, Esc) + 마우스(클릭/드래그)
import { CONFIG } from './config.js';

const BLOCK_DEFAULT = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter',
]);

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); // 지금 눌려 있는 키
    this.pressed = new Set(); // 이번 프레임에 새로 눌린 키
    this.mouseDown = false;
    this.mouseTarget = null; // {x, y} 마우스로 지정한 이동 목표
    this.clicks = []; // 이번 프레임의 클릭 위치(메뉴용)
    this.blurred = false; // 창이 포커스를 잃었는지

    window.addEventListener('keydown', (e) => {
      if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.mouseDown = false;
      this.blurred = true;
    });

    canvas.addEventListener('pointerdown', (e) => {
      const p = this.toMap(e);
      this.mouseDown = true;
      this.mouseTarget = p;
      this.clicks.push(p);
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.mouseDown) this.mouseTarget = this.toMap(e);
    });
    const release = () => { this.mouseDown = false; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // 화면 좌표 → 맵 좌표(캔버스가 늘어나 보여도 정확하게)
  toMap(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CONFIG.map.width,
      y: ((e.clientY - rect.top) / rect.height) * CONFIG.map.height,
    };
  }

  isDown(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  // 키보드 이동 방향(길이 1로 맞춤). 키를 안 누르면 {x:0, y:0}
  keyboardMove() {
    let x = 0;
    let y = 0;
    if (this.isDown('ArrowLeft', 'KeyA')) x -= 1;
    if (this.isDown('ArrowRight', 'KeyD')) x += 1;
    if (this.isDown('ArrowUp', 'KeyW')) y -= 1;
    if (this.isDown('ArrowDown', 'KeyS')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  clearMouseTarget() {
    if (!this.mouseDown) this.mouseTarget = null;
  }

  // 프레임 끝에 호출: '이번 프레임' 입력 비우기
  endFrame() {
    this.pressed.clear();
    this.clicks.length = 0;
    this.blurred = false;
  }
}
