// 씨앗 난수(mulberry32). Rust(crates/0-base rand)도 같은 정수 계산으로 같은 수열을 낸다.
// 상태는 u32 하나. next()는 [0, 1) 수를 낸다: 32비트 정수 / 2^32.
export class Rand {
  constructor(seed) { this.s = seed >>> 0; }
  /** 다음 u32 */
  u32() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  /** [0, 1) */
  next() { return this.u32() / 4294967296; }
  /** [a, b) */
  range(a, b) { return a + (b - a) * this.next(); }
  /** 0 … n-1 */
  int(n) { return Math.floor(this.next() * n); }
  /** 목록에서 하나 */
  pick(list) { return list[this.int(list.length)]; }
}
/** 저장: 상태 u32 하나(docs/SAVE.md) */
export const saveRand = (r) => r.s;
export function loadRand(s) { const r = new Rand(0); r.s = s >>> 0; return r; }
