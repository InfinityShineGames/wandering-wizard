// 불 없는 마당에서 눕기를 되풀이하나. 몸짓마다 때와 쥔 것, 안 된 까닭의 자리를 적는다. node scenes/side/lie.mjs [시간]
import { yard } from '../tmp/kit.mjs';
const w = yard({ H: 0 }),
  h = w.bench.minds.get(w.k?.(1) ?? [...w.bench.minds.keys()][0]),
  { receive } = h,
  n = {};
h.receive = (v) => {
  for (const d of v.did ?? []) {
    const k = (d.act.pose ?? d.act.how ?? d.act.do) + (d.act.what?.like ?? '') + (d.no ? '!' : '');
    n[k] = (n[k] ?? 0) + 1;
    if (d.act.pose) console.log(Math.round(w.bench.own.time.read.now() / 60), k, '쥔 것', v.self.hands.map((x) => x.like).join() || '없음', '있는 자세', v.self.pose, JSON.stringify(d.act.at?.map((x) => +x.toFixed(2)) ?? null), '하는 일', h.save().doing?.what);
  }
  return receive(v);
};
w.run(+(process.argv[2] ?? 4) * 3600);
console.log(JSON.stringify(n));
