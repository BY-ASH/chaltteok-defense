// Node 에서 브라우저 전용 모듈을 불러오기 위한 간단한 가짜 환경(저장소·window·document)
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};
globalThis.window = { addEventListener() {}, localStorage: globalThis.localStorage };
globalThis.document = { addEventListener() {} };
