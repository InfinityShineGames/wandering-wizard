// 검토 70: 산 몸의 물 · 겉이 빠는 물의 양 · 저장. 비 맞는 두 사람(하나는 차례를 바꿈), 물에 젖은 돌과 옷
import { scene } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
const copy = (x) => JSON.parse(JSON.stringify(x));
const F = [{ kind: '옷', at: { p: [2, 0, 0] } }, { kind: '짚단', at: { p: [3, 0, 1] } }, { kind: '통나무', at: { p: [-3, 0, 0] } }, { kind: '돌', at: { p: [0, 0, 3] } }];
const make = (first, saved) => scene(first, { saved, sky: { rain: 12, wind: 6 }, people: [man(1, [0, 0, 0])], plans: { 1: [[pose('lie'), rest(1e6)]] } });
const wet = (w) => w.T.all().map((o) => `${o.kind}:${(o.s.wet ?? 0).toFixed(6)}`).sort().join(' ');
const a = make(F), b = make([...F].reverse());
for (const w of [a, b]) w.run(1800);
console.log('넣은 차례를 뒤집음:', wet(a) === wet(b) ? '같다' : '다르다', '\n ', wet(a), '\n ', wet(b));
console.log('무게가 맞나', a.even().toExponential(1), b.even().toExponential(1));
const c = make(F, copy(a.save())); a.run(1800); c.run(1800);
console.log('저장해 이음:', JSON.stringify(a.save()) === JSON.stringify(c.save()) ? '글자까지 같다' : '다르다', '\n ', wet(a), '\n ', wet(c));
