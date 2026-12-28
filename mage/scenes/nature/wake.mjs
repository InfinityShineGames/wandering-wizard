// 같은 하루를 겪고 밤에 한 번 · 세 번 · 여섯 번 깬 사람. 성격이 같은 만큼 옮겨져야 한다(검토 71-4). 진짜 마음과 몸에서 돌린다. node scenes/nature/wake.mjs
import { yard } from '../tmp/kit.mjs';
import { tell } from '../../engine/2-mind/bent.js';
for (const n of [1, 3, 6]) {
  const w = yard({ H: 0, h: 21, n: 6, who: { clad: [{ kind: '옷' }] } }),
    k = w.k(1),
    me = () => w.bench.minds.get(k).save(),
    D = w.own.bodies.do,
    now = w.own.time.read.now,
    /* 깬 것을 마음이 알 때까지. 졸리면 곧 다시 잠드는 몸이라 졸음도 던다 */ up = () => {
      D.need(k, { sleepy: -100 });
      D.wake(k, now());
      w.run(120);
    };
  w.run(5);
  for (let i = 0; i < n; i++) {
    tell(me(), '겁', 22500 / n, 0);
    D.need(k, { sleepy: 60 });
    D.sleep(k, now());
    w.run(900);
    up();
  }
  console.log(`열 날치를 ${n}번에 나눠 겪고 ${n}번 깸: 겁 ${me().nature.겁} · 이 하루에 겪은 것 ${JSON.stringify(me().today.겁?.slice(0, 2))} · ${w.own.bodies.read.of(k).asleep ? '자는 중' : '깨어 있다'}`);
}
