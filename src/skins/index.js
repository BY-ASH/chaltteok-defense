// 떡 스킨 목록
// 새 떡을 추가하려면: 이 폴더에 파일을 만들고(찰떡 파일을 복사해서 색만 바꾸면 쉬워요)
// 아래 import 한 줄 + SKINS 배열에 한 칸만 추가하면 돼요.
// 스킨은 겉모습만 바꾸고 능력치는 모두 같아요.
import chaltteok from './chaltteok.js';
import ssuktteok from './ssuktteok.js';
import pattteok from './pattteok.js';
import { NEW_SKINS } from './more.js';

// 순서 = 시작 화면에서 넘기는 순서. unlock 은 '이 스테이지를 클리어하면 열려요'
export const SKINS = [chaltteok, ssuktteok, pattteok, ...NEW_SKINS];

export const DEFAULT_SKIN_ID = 'chaltteok';

export function skinIndexById(id) {
  const i = SKINS.findIndex((s) => s.id === id);
  return i >= 0 ? i : SKINS.findIndex((s) => s.id === DEFAULT_SKIN_ID);
}
