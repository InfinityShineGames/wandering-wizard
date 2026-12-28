// 하던 일이 후보에 없을 때 옛 순위와 새 순위를 견주는지, 물 남았을 때 앞당겨 긷는지. 후보를 그대로 찍는다
import { make } from './s.mjs';
const w = make({ foods: 12, raws: 0 });
w.run(3600 * 2);
const T = w.own.things.read, pail = T.all().find((o) => o.kind === '양동이').k;
const left = T.in(pail).reduce((s, o) => s + o.n, 0);
console.log('두 시간 뒤 양동이의 물', left.toFixed(2));
let n = 0, prev = JSON.stringify(w.mind(1).doing?.key), log = [];
for (let i = 0; i < 60 * 60; i++) { w.run(60); const x = T.in(pail).reduce((s, o) => s + o.n, 0), m = w.mind(1), k = m.doing?.what + JSON.stringify(m.doing?.key); if (k !== prev && /bring/.test(k)) log.push(`${((m.t % 86400) / 3600).toFixed(1)}시 물 ${x.toFixed(2)} 지침 ${m.self.g.tired}`); prev = k; }
console.log('다시 길으러 나선 때', log.join(' / ') || '없음', '| 끝의 물', T.in(pail).reduce((s, o) => s + o.n, 0).toFixed(2));
