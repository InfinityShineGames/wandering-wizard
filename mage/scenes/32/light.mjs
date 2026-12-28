// 문턱 아래 세기로 오래 치면
import { world, man, rest, grip, force } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
for (const size of [0.35, 0.45, 0.5, 0.55, 0.6]) { const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 0.7], { dir: [0, -1] })], [{ kind: '막대', at: { p: [0.3, 0, 0.2] } }, { kind: '벽', at: { p: [0, 0, 1.05] } }], { 1: [[grip([0.3, 0, 0.2], '막대'), ...Array(150).fill(0).map(() => force({ p: [0, 0, 0.7], like: '사람', at: [0, 1.2, 0.7] }, [0, 0, 1], size, 2, { with: 0 }))]], 2: [[rest(5000)]] }, { more }); w.run(320); const H = (w.log[2] ?? []).flatMap((v) => v.felt ?? []).filter((f) => f.what === 'hit'); console.log(size, '맞은 느낌', H.length, '세기', H.at(-1)?.n, JSON.stringify(w.own.bodies.read.of(w.k(2)).wounds), w.own.bodies.read.of(w.k(2)).alive); }
