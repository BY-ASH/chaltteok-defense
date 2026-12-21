// 언어(한국어·영어·일본어·중국어) 준비.
// 방식: '한국어 문장을 그대로 열쇠'로 써요. t('설정') 처럼 부르면, 한국어일 때는 그대로, 다른 언어일 때는 번역표에서 찾아요.
//  - 번역표는 src/lang/en.js, ja.js, zh.js 에 { '설정': 'Settings', ... } 모양으로 채우면 돼요(지금은 비어 있어요).
//  - 값이 들어가는 문장은 t('스테이지 {n}', { n: 3 }) 처럼 써요.
//  - 화면 글자(text/button/fitText 도우미)는 자동으로 번역돼요. 숫자가 섞인 글은 위 방식으로 바꿔야 해요.
//  - 번역표가 하나라도 채워지면 설정 화면에 '언어' 칸이 나타나요.
//  - 일본어·중국어는 글꼴(현재 주아체는 한글·영문만)도 따로 필요해요: tools/make_font.py 참고.
import { loadLang, saveLang } from './storage.js';
import en from './lang/en.js';
import ja from './lang/ja.js';
import zh from './lang/zh.js';

export const LANGS = [
  { id: 'ko', label: '한국어', table: null },
  { id: 'en', label: 'English', table: en },
  { id: 'ja', label: '日本語', table: ja },
  { id: 'zh', label: '中文', table: zh },
];

let current = LANGS.find((l) => l.id === loadLang()) || LANGS[0];

// 번역표가 채워진 언어만 고를 수 있어요(한국어는 늘 가능)
export function availableLangs() {
  return LANGS.filter((l) => !l.table || Object.keys(l.table).length > 0);
}

export function getLang() {
  return current.id;
}

export function setLang(id) {
  const l = availableLangs().find((x) => x.id === id);
  if (!l) return;
  current = l;
  saveLang(id);
}

export function t(str, params) {
  let out = current.table && current.table[str] !== undefined ? current.table[str] : str;
  if (params) for (const k of Object.keys(params)) out = out.split(`{${k}}`).join(params[k]);
  return out;
}
