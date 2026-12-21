// 오브젝트 재사용(풀): 적·발사체를 매번 새로 만들지 않고 돌려 써서
// 메모리 정리(가비지 컬렉션)로 인한 순간 멈춤을 막아요.

export class Pool {
  constructor(factory, initialSize) {
    this.factory = factory;
    this.free = [];
    this.active = []; // 지금 살아 있는 것들
    for (let i = 0; i < initialSize; i++) this.free.push(factory());
  }

  acquire() {
    const obj = this.free.pop() || this.factory();
    obj.alive = true;
    this.active.push(obj);
    return obj;
  }

  // alive = false 가 된 것들을 정리해서 다시 쓸 수 있게 돌려놓기
  sweep() {
    const a = this.active;
    let i = 0;
    while (i < a.length) {
      if (!a[i].alive) {
        this.free.push(a[i]);
        a[i] = a[a.length - 1];
        a.pop();
      } else {
        i++;
      }
    }
  }

  clear() {
    for (const obj of this.active) obj.alive = false;
    this.sweep();
  }

  get count() {
    return this.active.length;
  }
}
