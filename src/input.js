// 입력 처리
//  - PC: 키보드(방향키/WASD, P, Enter, Esc) + 마우스(클릭하면 그 지점으로, 누른 채 끌면 따라감)
//  - 모바일: 화면 아무 곳이나 누르고 끌면 그 자리에 가상 조이스틱이 생겨요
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
    this.clicks = []; // 이번 프레임의 클릭·탭 위치(버튼용)
    this.blurred = false; // 창이 포커스를 잃었는지

    // 터치 조이스틱: 누른 곳이 중심(ax, ay), 지금 손가락 위치(x, y)
    this.stick = { active: false, id: -1, ax: 0, ay: 0, x: 0, y: 0 };
    this.usingTouch = window.matchMedia?.('(pointer: coarse)').matches || false;

    window.addEventListener('keydown', (e) => {
      if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      this.usingTouch = false;
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    const lostFocus = () => {
      this.down.clear();
      this.mouseDown = false;
      this.stick.active = false;
      this.blurred = true;
    };
    window.addEventListener('blur', lostFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) lostFocus(); // 모바일에서 앱 전환 시 자동 일시정지
    });

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = this.toMap(e);
      this.clicks.push(p);
      try {
        canvas.setPointerCapture(e.pointerId); // 손가락이 캔버스 밖으로 나가도 계속 추적
      } catch {
        /* 일부 브라우저에서 실패해도 조작에는 문제없어요 */
      }
      if (e.pointerType === 'mouse') {
        this.usingTouch = false;
        this.mouseDown = true;
        this.mouseTarget = p;
      } else if (!this.stick.active) {
        this.usingTouch = true;
        Object.assign(this.stick, { active: true, id: e.pointerId, ax: p.x, ay: p.y, x: p.x, y: p.y });
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        if (this.mouseDown) this.mouseTarget = this.toMap(e);
      } else if (this.stick.active && e.pointerId === this.stick.id) {
        const p = this.toMap(e);
        this.stick.x = p.x;
        this.stick.y = p.y;
      }
    });
    const release = (e) => {
      if (e.pointerType === 'mouse') this.mouseDown = false;
      else if (e.pointerId === this.stick.id) this.stick.active = false;
    };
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

  // 터치 조이스틱 방향. 살짝 끌면 천천히, 끝까지 끌면 최고 속도(길이 0~1)
  stickMove() {
    const s = this.stick;
    if (!s.active) return { x: 0, y: 0 };
    const { stickRadius, deadZone } = CONFIG.touch;
    const dx = s.x - s.ax;
    const dy = s.y - s.ay;
    const d = Math.hypot(dx, dy);
    const amount = Math.min(1, d / stickRadius);
    if (amount < deadZone) return { x: 0, y: 0 };
    const k = (amount - deadZone) / (1 - deadZone) / d;
    return { x: dx * k, y: dy * k };
  }

  // 버튼을 누른 터치·클릭은 이동으로 쓰지 않게 취소
  cancelPointer() {
    this.mouseDown = false;
    this.mouseTarget = null;
    this.stick.active = false;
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
