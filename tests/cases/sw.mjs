// 인터넷 없이 열기(sw.js): 같은 주소를 쓰는 다른 게임의 저장 파일은 지우지 않아야 해요
import { readFileSync } from 'node:fs';
import { ok, section } from '../lib.mjs';

section('서비스 워커');
const code = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const mine = code.match(/const CACHE = '([^']+)'/)[1];
const handlers = {}, deleted = [];
const fakeSelf = { addEventListener: (type, fn) => { handlers[type] = fn; }, clients: { claim: async () => {} } };
const fakeCaches = {
  keys: async () => [mine, 'chaltteok-old', 'bbangtteok-123'],
  delete: async (k) => { deleted.push(k); return true; },
};
new Function('self', 'caches', code)(fakeSelf, fakeCaches);
let done;
handlers.activate({ waitUntil: (p) => { done = p; } });
await done;
ok(deleted.includes('chaltteok-old'), '옛 저장 파일은 지움');
ok(!deleted.includes(mine), '지금 저장 파일은 남김');
ok(!deleted.includes('bbangtteok-123'), '다른 게임 저장 파일은 남김');
ok(code.includes("'./privacy.html'"), '개인정보 안내도 인터넷 없이 열려요');
