// 아무것도 안 건드린 살림이 언제, 무엇을 만들다 무게가 안 맞아 서나
import { yard } from './kit.mjs';
const w = yard({ body: { hunger: 80 }, more: [...Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.25] } })), { kind: '돌', at: { p: [1.8, 0, 1.6] } }] });
const D = w.own.things.do, g = D.gain; let last;
D.gain = (...a) => ((last = a), g(...a));
let i = 0;
try { for (; i < 600; i++) w.run(60); console.log('안 섰다', i); } catch (e) { console.log(i + '분', e.message, JSON.stringify(last)); const at = last[1]; console.log(JSON.stringify(w.T.all().filter((o) => o.kind === last[0].kind).slice(0, 6).map((o) => [o.kind, o.n, o.s, o.at]))); console.log(JSON.stringify(w.did(1).slice(-4).map((d) => [d.act, d.n]))); }
