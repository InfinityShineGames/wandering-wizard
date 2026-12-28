// 고른 일이 바뀔 때마다 찍는다. node why.mjs <추위|마른땅|벽너머|밤잠> [시간] [간격 초]
import { yard, g, name } from '../51/kit.mjs';
import { side } from '../../engine/test/live.js';
const S = {
  추위: { H: 0.01, h: 20, n: 2, who: { body: { cold: 70 } }, more: [{ kind: '나뭇가지', n: 1, at: { p: [2, 0, 0] }, s: { heat: 700, lit: 2 } }] },
  마른땅: { H: 0.01, x: 900, n: 2, food: ['구운 마'], who: { body: { thirst: 80 } } },
  벽너머: { H: 0.01, x: 900, n: 0, food: [], who: { body: { thirst: 80 } }, more: [...side(3, -14, 14), ...side(-6, -14, 14)] },
  밤잠: { H: 0.01, h: 21, n: 6, who: { body: { sleepy: 70, tired: 40 } } },
}[process.argv[2]], H = +(process.argv[3] ?? 1), E = +(process.argv[4] ?? 5);
const w = yard(S); let last = '', spent = 0;
for (let t = 0; t < H * 3600; t += E) {
  w.run(E); const m = w.mind(1), d = m.doing ?? {}, s = d.what + JSON.stringify(d.key) + d.t;
  if (d.hunt) spent += E / 60;
  if (s !== last) { last = s; console.log((w.own.time.read.now() / 3600).toFixed(3), d.what, JSON.stringify(d.key), (d.acts ?? []).map((a) => a.act.do + (a.act.how ?? a.act.pose ?? '')).join('>'), '자리', m.self.p.map((v) => v.toFixed(1)).join(','), '추위', Math.round(m.self.g.cold), '졸림', Math.round(m.self.g.sleepy), '배김', Math.round(m.self.g.sore), d.hunt ? '찾기' : '', '| 찾은 분', m.hunt.min.toFixed(1), '찾음', m.hunt.got, '정말 나선 분', spent.toFixed(1)); }
}
