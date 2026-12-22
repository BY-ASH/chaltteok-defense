// 테스트 공용 도구: 통과/실패 기록
export const results = { pass: 0, fail: 0 };
export function ok(cond, msg) {
  if (cond) results.pass++;
  else {
    results.fail++;
    console.log('FAIL', msg);
  }
}
export function section(name) {
  console.log(`\n# ${name}`);
}
