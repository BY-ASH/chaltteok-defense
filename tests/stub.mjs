// Node 에서 localStorage 가 필요한 모듈을 돌리기 위한 간단한 가짜 저장소
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};
globalThis.navigator ??= { storage: {} };
globalThis.window ??= globalThis;
