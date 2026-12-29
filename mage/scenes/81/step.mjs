// 불타는 가지를 떨어뜨리고 밟은 이의 다리가 초마다 무엇에 얼마나 데나. node scenes/81/step.mjs [초]
import { yard } from '../tmp/kit.mjs';
if (process.argv[4]) globalThis.DBG = 1;
const DX = +(process.argv[3] ?? 0);
const sec = +(process.argv[2] ?? 60), R = { act: { do: 'rest', bear: 100 }, for: 1e5 }, twig = (x, z) => ({ kind: '나뭇가지', at: { p: [x, 0, z] } });
const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, force: { 2: [[R]] }, more: Array.from({ length: 10 }, (_, i) => twig(DX + 0.3 + (i % 2) * 0.1, -1.9 + i * 0.09)),
  who: [{ face: 0, at: {}, p: [0, 0, 0], home: 0, nature: { 인정: 0.8 }, likes: { 1: 75 }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: { pose: 'sit' }, p: [0, 0, -1.5], home: 0, body: { hunger: 5, thirst: 5, tired: 0, sleepy: 0 } }] });
const [k1, k2] = [w.k(1), w.k(2)], S = w.bench.sub, now = () => w.own.time.read.now(), th = w.own.things.read;
S.submit([['bodies.die', k2, now(), 'breath']], k2);
for (const b of th.all().filter((o) => o.kind === '나뭇가지')) { w.own.things.do.turn(b.k, { heat: 500 }); w.own.fire.do.light({ k: b.k, t: now() }); }
w.run(1);
const m = w.mind(1); m.rel[1] = { like: 75, sore: 0, no: -1e9, base: 75 }; m.who[1] = { f: 0, nm: '세찬', told: 1, kin: 1 };
let was = '';
for (let s = 1; s <= sec; s++) {
  w.run(1);
  const b = w.own.bodies.read.of(k1), o = th.of(k1), d = w.mind(1).doing, a = b.hands?.act, p = th.at(k1, now()).p,
    q = `${p[0].toFixed(2)},${p[2].toFixed(2)} ${o.at.pose ?? ''}${o.at.way ? ' 가는' : ''} | 몸짓 ${a ? `${a.how ?? a.pose ?? a.do} 견딤${a.bear === undefined ? '-' : Math.round(a.bear)}` : '없음'} | 뜻 ${d?.what} | 쥔 ${th.held(k1).map((x) => x.k)} | 살 ${Object.entries(b.sear).filter(([, x]) => x.p > 0.02).map(([key, x]) => `${key.replace(/:.*:/, ':')} 아픔${Math.round(100 * x.p)} 오름${Math.round(100 * (x.j ?? 0))}`).join(' ')} | 상처 ${Object.entries(b.wounds).map(([n, v]) => n + v.toFixed(1)).join(' ')}`;
  if (q !== was) console.log(s, q);
  was = q;
}
