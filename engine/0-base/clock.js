// 고정 틱 시계. 엔진은 1초에 TICK_HZ번 민다(틀: 실행 장치의 박자 — 데이터의 시간은 모두 초라 틱 수와 상관없다). 현실 시간은 누적기에 쌓고, 시간 배율만큼 빠르게 민다.
// Rust(crates/0-base clock)도 같은 규칙이다.
export const TICK_HZ = 60;
export const DT = 1 / TICK_HZ;
export class Clock {
  constructor() { this.tick = 0; this.acc = 0; this.scale = 1; }
  /** 현실로 흐른 초 → 이번에 밀 틱 수. 한 번에 최대 maxTicks(틀: 멈췄다 돌아온 탭이 몰아서 미는 것을 막음) */
  advance(realSec, maxTicks = 30) {
    this.acc += realSec * this.scale * TICK_HZ;
    let n = Math.floor(this.acc);
    if (n > maxTicks) { n = maxTicks; this.acc = 0; } else this.acc -= n;
    this.tick += n;
    return n;
  }
}
