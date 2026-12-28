// 던지는 때 · 떨어지는 때 · 넘어지는 때에 저장해 이은 것과, 번호를 바꾼 것이 같나
import { world, man, rest, grip, force, go } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const Z = { p: [0, 0, 1], like: '기둥', at: [0, 1.4, 1] };
const F = [{ kind: '돌멩이', at: { p: [0.3, 0, 0.3] } }, { kind: '돌멩이', at: { p: [-0.3, 0, 0.3] } }, { kind: '상', at: { p: [0, 0, 3] } }, { kind: '잔', at: { p: [0.1, 0.7, 3] } }, { kind: '통', at: { p: [-0.25, 0.7, 3] } }, { kind: '장대', at: { p: [0, 0, 1.8] } }, { kind: '말뚝', at: { p: [1, -0.1, 2] } }, { kind: '널', at: { p: [0, 1, 3.05] } }];
const plans = () => ({ 1: [[grip([0.3, 0, 0.3], '돌멩이'), force({ hand: 0 }, [0, 0.15, 1], 0.8, 1, { let: 1 }), grip([-0.3, 0, 0.3], '돌멩이'), force({ hand: 0 }, [0.05, 0.12, 1], 1, 1, { let: 1 }), force({ p: [0, 0, 1.8], like: '장대', at: [0.5, 0.04, 1.8] }, [0, 0, 1], 1, 6), rest(500)]], 2: [[rest(3), go([1, 0, 1.2]), force({ p: [1, -0.1, 2], like: '말뚝', at: [1, 1, 2] }, [0, 0, 1], 1, 10), rest(500)]], 3: [[rest(6), go([0.5, 0, 3.6]), force({ p: [0, 0, 3], like: '상', at: [0.3, 0.6, 3.3] }, [0, 0, -1], 1, 12), rest(500)]] });
const make = (o) => world([man(1, [0, 0, 0]), man(2, [1.6, 0, 0.6]), man(3, [1.5, 0, 3.8])], F, plans(), { more, ...o });
const strip = (w) => JSON.stringify(w.T.all().map((o) => [o.kind, o.n, w.T.at(o.k, w.own.time.read.now()), o.marks, o.s]).map((x) => JSON.stringify(x)).sort());
// 갈라지기 바로 앞 초(10)의 움직이는 것과 무리의 차례
for (const salt of [0, 9]) { const w = make({ salt }); w.run(10); const f = w.bench.from, t = w.own.time.read.now(), nm = (k) => { const o = w.T.of(k); return o.kind + w.T.at(k, t).p.map((v) => v.toFixed(3)).join(','); }; const L = w.T.ways().filter((k) => w.T.of(k).at.go); console.log(salt, '움직임', L.map(nm).join(' | ')); console.log('   무리', f.flocks(L, t).map((g) => g.map(nm).join(' + ')).join(' || ')); console.log('   둘레', f.scene(L, t).S.map((s) => nm(s.k)).join(' | ')); }
