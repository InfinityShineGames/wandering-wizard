// 시험 · 장면용: host와 같은 차례로 엔진을 민다(현실 1/60초씩: realTime → control → 시간 배율만큼 틱).
import { Clock } from '../engine/0-base/clock.js';
export const WAIT = { aim: null, press: false, first: false, mode: null, armed: -1, move: [0, 0], wait: true };
export function driver(g) {
  const clock = new Clock();
  return {
    clock,
    /** 한 프레임: 현실 dt초 */
    frame(ctl, dt = 1 / 60) {
      g.realTime(dt);
      if (g.running()) { g.control(ctl, dt); clock.scale = g.timeScale(); const n = clock.advance(dt); for (let i = 0; i < n; i++) g.tick(); }
    },
    frames(n, ctl = WAIT) { for (let i = 0; i < n; i++) this.frame(ctl); },
  };
}
