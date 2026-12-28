// 검토 52: 몸짓마다 「내다본 만큼 안 됐다」가 어떻게 적히는지 찍는다. node probe.mjs <장면> [시간]
import { yard, line, g, name } from '../51/kit.mjs';
export const trace = (w, H, each = 60) => {
  const out = []; let seen = {};
  for (let t = 0; t < H * 3600; t += each) { w.run(each); const m = w.mind(1), T = m.tried ?? {};
    for (const [k, f] of Object.entries(T)) if (seen[k]?.t !== f.t) out.push({ h: +(w.own.time.read.now() / 3600).toFixed(2), k, n: f.k });
    seen = structuredClone(T); }
  return out;
};
if (process.argv[1].endsWith('probe.mjs')) {
  const H = +(process.argv[3] ?? 3), S = {
    먹기: { H: 0.02, n: 6, who: { body: { hunger: 70, thirst: 60 } } },
    추위: { H: 0.02, h: 20, n: 2, who: { body: { cold: 70 } }, more: [{ kind: '나뭇가지', n: 1, at: { p: [2, 0, 0] }, s: { heat: 700, lit: 2 } }] },
    나르기: { H: 0.02, n: 0, food: [], who: { body: { hunger: 5 } }, more: Array.from({ length: 6 }, (_, i) => ({ kind: '익은 마', at: { p: [-3 + i * 0.4, 0, -12] } })) },
    밤잠: { H: 0.02, h: 21, n: 6, who: { body: { sleepy: 70, tired: 40 } } },
  }[process.argv[2]];
  const t0 = Date.now(), w = yard(S), L = trace(w, H);
  for (const d of w.did(1)) if (d.act.do !== 'go') console.log((d.t / 3600).toFixed(2), d.act.do, d.act.how ?? d.act.pose ?? '', JSON.stringify(d.act.what ?? ''), 'n', d.n ?? '', d.no ? '안 됨' : '', d.sec ?? '');
  console.log('못 미쳤다고 적은 것'); for (const x of L) console.log(' ', x.h, x.k, x.n);
  console.log(JSON.stringify(g(w)), (Date.now() - t0) / 1000);
}
