// 몸짓에 실리는 버틸 양(act.bear). 진짜 마음이 불붙은 것 곁에서 사는 동안 어느 몸짓에 얼마가 실리나. node scenes/N/bear.mjs [시간]
import { yard } from '../tmp/kit.mjs';
const H = +(process.argv[2] ?? 1), seen = {};
const w = yard({ n: 2, food: ['마'], H: 0, h: 20, who: { body: { hunger: 30, thirst: 0, sleepy: 10 } }, more: Array.from({ length: 4 }, (_, i) => ({ kind: '나뭇가지', at: { p: [1 + 0.07 * i, 0, 1 + 0.1 * i] } })) });
for (const q of w.T.all().filter((q) => q.kind === '나뭇가지')) w.own.fire.do.light({ k: q.k, t: w.own.time.read.now() });
for (let s = 0; s < H * 3600; s += 5) {
  w.run(5);
  const m = w.mind(1);
  for (const o of m.doing?.acts ?? []) {
    const k = `${m.doing.what} ${o.act.do}${o.act.how ? ':' + o.act.how : ''}${o.act.what?.like ? ' ' + o.act.what.like : ''} bear ${o.act.bear ?? 0}`;
    seen[k] = (seen[k] ?? 0) + 1;
  }
}
for (const [k, n] of Object.entries(seen).sort()) console.log(n, k);
console.log('끝', JSON.stringify(w.mind(1).self.g), '다침', JSON.stringify(w.own.bodies.read.of(w.k(1)).wounds));
