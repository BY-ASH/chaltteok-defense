// 시작 페이지(index.html): 링크 미리보기 정보와, 파일을 못 받았을 때의 안내
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ok, section } from '../lib.mjs';

section('시작 페이지');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
for (const p of ['og:title', 'og:description', 'og:image']) ok(html.includes(`property="${p}"`), `링크 미리보기 ${p}`);
ok(/src="\.\/src\/main\.js" onerror="loadFailed\(\)"/.test(html), '게임 파일을 못 받으면 알려 줘요');

const script = html.match(/<script>\s*\/\/ 파일을 못 받으면[\s\S]*?<\/script>/);
ok(!!script, '안내 코드가 있음');
if (script) {
  const box = { textContent: '', hidden: true };
  const listeners = {};
  const store = new Map();
  const env = {
    addEventListener: (n, f) => { listeners[n] = f; },
    document: { getElementById: () => box },
    location: { reloads: 0, reload() { this.reloads++; } },
    sessionStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    setTimeout: (f) => f(),
  };
  runInNewContext(script[0].replace(/<\/?script>/g, ''), env);
  env.loadFailed();
  ok(env.location.reloads === 1 && box.hidden, '처음 실패하면 저절로 다시 열어요');
  runInNewContext(script[0].replace(/<\/?script>/g, ''), env);
  store.set('cd-tries', 2);
  env.loadFailed();
  ok(!box.hidden && box.textContent.length > 0, '계속 실패하면 화면에 알려 줘요');
}
