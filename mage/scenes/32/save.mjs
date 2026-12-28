// 던지는 때 · 떨어지는 때 · 넘어지는 때에 저장해 이은 것과, 번호를 바꾼 것이 같나
import { world, man, rest, grip, force, go } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const Z = { p: [0, 0, 1], like: '기둥', at: [0, 1.4, 1] };
const F = [{ kind: '돌멩이', at: { p: [0.3, 0, 0.3] } }, { kind: '돌멩이', at: { p: [-0.3, 0, 0.3] } }, { kind: '상', at: { p: [0, 0, 3] } }, { kind: '잔', at: { p: [0.1, 0.7, 3] } }, { kind: '통', at: { p: [-0.25, 0.7, 3] } }, { kind: '장대', at: { p: [0, 0, 1.8] } }, { kind: '말뚝', at: { p: [1, -0.1, 2] } }, { kind: '널', at: { p: [0, 1, 3.05] } }];
const plans = () => ({ 1: [[grip([0.3, 0, 0.3], '돌멩이'), force({ hand: 0 }, [0, 0.15, 1], 0.8, 1, { let: 1 }), grip([-0.3, 0, 0.3], '돌멩이'), force({ hand: 0 }, [0.05, 0.12, 1], 1, 1, { let: 1 }), force({ p: [0, 0, 1.8], like: '장대', at: [0.5, 0.04, 1.8] }, [0, 0, 1], 1, 6), rest(500)]], 2: [[rest(3), go([1, 0, 1.2]), force({ p: [1, -0.1, 2], like: '말뚝', at: [1, 1, 2] }, [0, 0, 1], 1, 10), rest(500)]], 3: [[rest(6), go([0.5, 0, 3.6]), force({ p: [0, 0, 3], like: '상', at: [0.3, 0.6, 3.3] }, [0, 0, -1], 1, 12), rest(500)]] });
const make = (o) => world([man(1, [0, 0, 0]), man(2, [1.6, 0, 0.6]), man(3, [1.5, 0, 3.8])], F, plans(), { more, ...o });
const strip = (w) => JSON.stringify(w.T.all().map((o) => [o.kind, o.n, w.T.at(o.k, w.own.time.read.now()), o.marks, o.s]).map((x) => JSON.stringify(x)).sort());
const base = make(); const S = {}; for (let t = 1; t <= 40; t++) { base.run(1); if (t % 2 === 1 && t < 30) S[t] = base.save(); }
const end = JSON.stringify(base.save().own); let bad = [];
for (const t in S) { const w = make({ saved: S[t] }); w.run(40 - t); if (JSON.stringify(w.save().own) !== end) bad.push(t); }
console.log('저장해 이은 것이 다른 때(초)', bad.join() || '없음');
const A = strip(base); console.log('번호 바꿔 다른 것', [1, 5, 9, 23].filter((salt) => { const w = make({ salt }); w.run(40); return strip(w) !== A; }).join() || '없음');
console.log(base.T.all().filter((o) => !base.own.bodies.read.of(o.k)).map((o) => o.kind + base.T.at(o.k, base.own.time.read.now()).p.map((v) => v.toFixed(2)).join(',')).join('  '));
