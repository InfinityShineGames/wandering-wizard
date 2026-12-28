// 물건 200개를 흩어 놓으면 「얹힌 것」이 서로를 가리켜 세계가 죽는다
import { L, place } from './lib.mjs';
const N = +(process.argv[2] ?? 200), S = L.spots(0), r = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
const what = (process.argv[3] ?? '돌,나뭇가지,옷,마,재,양동이').split(','), more = Array.from({ length: N }, (_, i) => ({ kind: what[i % what.length], at: { p: [r() * 14 - 7, 0, r() * 14 - 7] } }));
const w = place(S, { raw: 5, more });
let i = 0; try { for (; i < 600; i++) w.run(1); console.log('멀쩡'); } catch (e) { console.log(i + '초에', e.message); const M = new Map(w.T.all().map((o) => [o.k, o])); for (const o of M.values()) if (o.at.on !== undefined && M.get(o.at.on)?.at.on === o.k) console.log(o.kind, '이', M.get(o.at.on).kind, '위에', JSON.stringify(o.at.p?.map((v) => +v.toFixed(2)))); }
