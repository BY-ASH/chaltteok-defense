// 입력 처리
//  - PC: 키보드(방향키/WASD, P, Enter, Esc) + 마우스(클릭하면 그 지점으로, 누른 채 끌면 따라감)
//  - 모바일: 화면 아래쪽(조이스틱 영역)을 누르고 끌면 그 자리에 가상 조이스틱이 생겨요.
//    위쪽은 버튼 영역이라, 한 손가락으로 움직이면서 다른 손가락으로 버튼을 누를 수 있어요(멀티터치).
//  좌표는 모두 '화면 좌표'(540×960)예요. 맵 좌표로 바꾸는 건 카메라를 아는 쪽(player.js)에서 해요.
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
    this.mouseTarget = null; // {x, y} 마우스로 지정한 이동 목표(맵 좌표, player.js 가 채움)
    this.mouseScreen = { x: 0, y: 0 }; // 마우스 위치(화면 좌표)
    this.blockZones = []; // 버튼 자리(원): 여기를 누르면 이동·조이스틱이 아니라 버튼으로만 써요 [{x,y,r}]
    this.tapScreen = null; // 이번 프레임에 '톡' 터치한 자리(화면 좌표) → 그곳으로 이동
    this.touchStarts = new Map(); // 손가락별 시작 정보(톡 터치인지 끌기인지 구분용)
    this.clicks = []; // 이번 프레임의 클릭·탭 위치(버튼용)
    this.blurred = false; // 창이 포커스를 잃었는지

    // 터치 조이스틱: 누른 곳이 중심(ax, ay), 지금 손가락 위치(x, y)
    this.stick = { active: false, id: -1, ax: 0, ay: 0, x: 0, y: 0, shiftY: 0 };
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
      this.touchStarts.clear();
      this.blurred = true;
    };
    window.addEventListener('blur', lostFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) lostFocus(); // 모바일에서 앱 전환 시 자동 일시정지
    });

    const press = (e) => {
      e.preventDefault();
      const p = this.toView(e);
      this.clicks.push(p);
      try {
        canvas.setPointerCapture(e.pointerId); // 손가락이 캔버스 밖으로 나가도 계속 추적
      } catch {
        /* 일부 브라우저에서 실패해도 조작에는 문제없어요 */
      }
      if (this.inBlockZone(p)) {
        if (e.pointerType !== 'mouse') this.usingTouch = true;
        return; // 버튼을 누른 손가락·클릭은 이동에 쓰지 않아요(다른 손가락의 조이스틱은 그대로)
      }
      if (e.pointerType === 'mouse') {
        this.usingTouch = false;
        this.mouseDown = true;
        this.mouseScreen = p;
      } else {
        this.usingTouch = true;
        this.touchStarts.set(e.pointerId, { x: p.x, y: p.y, t: performance.now(), moved: false });
        if (!this.stick.active && p.y >= CONFIG.view.height * CONFIG.touch.zoneTop) {
          Object.assign(this.stick, { active: true, id: e.pointerId, ax: p.x, ay: p.y, x: p.x, y: p.y });
          // 화면 아래 여백을 눌렀으면 조이스틱 그림이 보이도록 중심만 화면 안으로 옮겨요(끄는 방향·거리는 그대로)
          const maxY = CONFIG.view.height - CONFIG.touch.stickRadius - 8;
          this.stick.shiftY = Math.max(0, p.y - maxY);
          this.stick.ay -= this.stick.shiftY;
          this.stick.y -= this.stick.shiftY;
        }
      }
    };
    canvas.addEventListener('pointerdown', press);
    // 세로로 긴 폰: 게임 화면 위아래 여백을 만져도 조작돼요(마우스는 게임 화면 안에서만)
    document.addEventListener('pointerdown', (e) => {
      const outside = e.target === document.body || e.target === document.documentElement;
      if (outside && e.pointerType !== 'mouse') press(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        if (this.mouseDown) this.mouseScreen = this.toView(e);
      } else {
        const p = this.toView(e);
        const st = this.touchStarts.get(e.pointerId);
        // 조금이라도 크게 움직이면 '톡 터치'가 아니라 '끌기'로 봐요
        if (st && Math.hypot(p.x - st.x, p.y - st.y) > CONFIG.touch.tapMaxMove) st.moved = true;
        if (this.stick.active && e.pointerId === this.stick.id) {
          this.stick.x = p.x;
          this.stick.y = p.y - this.stick.shiftY;
        }
      }
    });
    const release = (e) => {
      if (e.pointerType === 'mouse') {
        this.mouseDown = false;
        return;
      }
      // 짧고 움직임이 거의 없는 터치 = '톡' → 그 자리로 이동 목표
      const st = this.touchStarts.get(e.pointerId);
      this.touchStarts.delete(e.pointerId);
      if (e.type === 'pointerup' && st && !st.moved
        && performance.now() - st.t <= CONFIG.touch.tapMaxTime) {
        this.tapScreen = { x: st.x, y: Math.min(CONFIG.view.height, Math.max(0, st.y)) }; // 여백을 톡 누르면 화면 끝으로
      }
      if (e.pointerId === this.stick.id) this.stick.active = false;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  inBlockZone(p) {
    for (let i = 0; i < this.blockZones.length; i++) {
      const z = this.blockZones[i];
      if (Math.hypot(p.x - z.x, p.y - z.y) <= z.r + 6) return true;
    }
    return false;
  }

  // 브라우저 좌표 → 게임 화면 좌표(캔버스가 늘어나 보여도 정확하게)
  toView(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CONFIG.view.width,
      y: ((e.clientY - rect.top) / rect.height) * CONFIG.view.height,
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
    this.tapScreen = null;
    this.touchStarts.clear(); // 버튼을 누른 손가락은 이동 목표로 쓰지 않음
    this.stick.active = false;
  }

  clearMouseTarget() {
    if (!this.mouseDown) this.mouseTarget = null;
  }

  // 프레임 끝에 호출: '이번 프레임' 입력 비우기
  endFrame() {
    this.pressed.clear();
    this.tapScreen = null;
    this.clicks.length = 0;
    this.blurred = false;
  }
}
