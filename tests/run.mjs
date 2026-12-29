// 전체 테스트 실행: node --import ./tests/stub.mjs tests/run.mjs
import { results } from './lib.mjs';

for (const f of ['boxes', 'meta', 'cosmetics', 'stage', 'synergy', 'monetize', 'sw', 'resume', 'bigtext', 'page']) await import(`./cases/${f}.mjs`);
console.log(`\n통과 ${results.pass} · 실패 ${results.fail}`);
process.exit(results.fail ? 1 : 0);
