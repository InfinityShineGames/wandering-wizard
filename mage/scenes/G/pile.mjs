// 감사 1-6: 밀 때 얹힌 것의 무게만큼 안 붙든다. 흙 위의 13kg 널에 돌을 얹고 어른이 5초 민다. node pile.mjs [얹은 kg …]
// 2026-12-29 고치기 앞: 381N으로 400kg을 얹은 널이 2.21m 간다(손셈으로 2633N이 있어야 밀린다)
import { live, box, man, body, all } from '../laws/경우/lib.mjs';
const { rest, force } = await import('../../engine/test/kit.js');
const at = (w, o) => w.T.at(o.k, w.own.time.read.now()).p;
for (const top of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0, 100, 400]) {
  const w = live([{ kind: '깔린널', at: { p: [0.9, 0, 0] } }, ...(top ? [{ kind: '누름돌', at: { p: [0.9, 0.06, 0] } }] : [])], { kinds: { 깔린널: box('나무', [0.6, 0.03, 0.2]), 누름돌: box('돌', [0.25, 0.2, 0.2], { fill: top / 200 }) }, people: [man(1, [-0.1, 0, 0], { body, dir: [1, 0] })], plans: { 1: [[force({ p: [0.9, 0, 0], like: '깔린널', at: [0.3, 0.03, 0] }, [1, 0, 0], 1, 5)], [rest(99)]] } }),
    a = all(w, '깔린널')[0],
    p = at(w, a);
  w.run(1);
  const F = w.bench.from.pushes(a.k).map((h) => Math.round(h.F[0])).join();
  w.run(7);
  const q = at(w, a), s = top ? at(w, all(w, '누름돌')[0]) : null;
  console.log(`널 13kg + 돌 ${top}kg(붙드는 힘 어림 ${Math.round(0.65 * 9.8 * (13.4 + top))}N) 미는 힘 ${F}N 널이 간 m ${(q[0] - p[0]).toFixed(2)}` + (s ? ` 돌의 x ${s[0].toFixed(2)} y ${s[1].toFixed(2)}` : ''));
}
