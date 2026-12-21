// 카메라: 넓은 맵에서 떡을 화면 가운데에 두고 부드럽게 따라가요.
//  - 화면(view) 좌표: 0~540 × 0~960. 버튼·HUD는 이 좌표를 써요.
//  - 맵(world) 좌표: 0~맵 크기. 떡·곰팡이·아이템은 이 좌표를 써요.
//  - 맵 좌표 = 화면 좌표 + 카메라 위치(cam.x, cam.y)
import { CONFIG } from './config.js';

const { width: VW, height: VH } = CONFIG.view;
const { width: MW, height: MH } = CONFIG.map;

export function createCamera() {
  return { x: 0, y: 0 };
}

function targetX(px) {
  return Math.max(0, Math.min(MW - VW, px - VW / 2));
}

function targetY(py) {
  return Math.max(0, Math.min(MH - VH, py - VH / 2));
}

// 바로 떡 위치로(게임 시작할 때)
export function snapCamera(cam, player) {
  cam.x = targetX(player.x);
  cam.y = targetY(player.y);
}

// 부드럽게 따라가기. 프레임 속도와 상관없이 같은 느낌이 나도록 지수 보간
export function updateCamera(cam, player, dt) {
  const k = 1 - Math.exp(-CONFIG.camera.follow * dt);
  cam.x += (targetX(player.x) - cam.x) * k;
  cam.y += (targetY(player.y) - cam.y) * k;
}

// 맵 좌표 (x, y)가 지금 화면 안(+여유 margin)에 보이는지
export function inView(cam, x, y, margin = 0) {
  return x > cam.x - margin && x < cam.x + VW + margin
    && y > cam.y - margin && y < cam.y + VH + margin;
}
