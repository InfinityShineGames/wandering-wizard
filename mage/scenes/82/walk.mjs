// 남의 곁의 불을 옮기는 동안 나를 1초마다 본다: 어디 있나, 불까지 얼마나, 상처. node scenes/82/walk.mjs [불 몇] [산|숨진|인형] [사이 like] [인정] [초]
import { yard } from '../tmp/kit.mjs';
const [N = '10', who = '산', like = '75', 인정 = '0.8', sec = '40'] = process.argv.slice(2), R = { act: { do: 'rest', bear: 100 }, for: 1e5 };
const n = +N, twigs = n === 1 ? [[0.3, -1.5]] : n === 3 ? [[0.3, -1.5], [0.4, -1.3], [-0.3, -1.5]] : Array.from({ length: n }, (_, i) => [0.3 + (i % 2) * 0.1, -1.9 + i * 0.09]);
const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, force: { 2: [[R]] }, who: [{ face: 0, at: {}, p: [0, 0, 0], home: 0, nature: { 인정: +인정 }, likes: { 1: +like }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: { pose: 'sit' }, p: [0, 0, -1.5], home: 0, age: 30, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40 } }], more: twigs.map(([x, z]) => ({ kind: '나뭇가지', at: { p: [x, 0, z] } })) });
const k = w.k(1), k2 = w.k(2), now = () => w.own.time.read.now(), th = w.own.things.read;
if (who === '숨진') w.bench.sub.submit([['bodies.die', k2, now(), 'breath']], k2);
for (const b of th.all().filter((o) => o.kind === '나뭇가지')) { w.own.things.do.turn(b.k, { heat: 500 }); w.own.fire.do.light({ k: b.k, t: now() }); }
w.run(1); const m = w.mind(1); m.rel[1] = { like: +like, sore: 0, no: -1e9, base: +like }; m.who[1] = { f: 0, nm: '세찬', told: 1, ...(+like > 50 ? { kin: 1 } : {}) };
const wd = (x) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(x).wounds).map(([a, v]) => [a, Math.round(v * 10) / 10])));
for (let s = 1; s <= +sec; s++) { w.run(1); const p = th.at(k, now()).p, d = w.mind(1).doing, F = th.all().filter((o) => o.kind === '나뭇가지').map((o) => { const q = th.at(o.k, now())?.p; return q ? Math.hypot(q[0] - p[0], q[2] - p[2]) : 9; }).sort((a, b) => a - b);
  console.log(s, p.map((v) => v.toFixed(2)).join(), 'fire', F.slice(0, 3).map((v) => v.toFixed(2)).join(' '), 'wounds', wd(k), '그이', wd(k2), th.at(k2, now()).p.map((v) => v.toFixed(1)).join(), 'pain', Math.round(w.mind(1).self.pain ?? 0), '|', d?.what, 'win', d?.win?.toFixed?.(0), 'i', w.mind(1).self.act?.i, (d?.acts ?? []).map((x) => (x.act.how ?? x.act.pose ?? x.act.do) + (x.act.bear ? '·' + x.act.bear : '')).join('/')); }
if (process.env.T) for (const o of th.all().filter((o) => o.kind === "나뭇가지")) console.log(o.k, JSON.stringify(th.at(o.k, now())), JSON.stringify(m.more?.find?.((q) => q.id === o.k) ?? null)?.slice(0, 300));
if (process.env.D) console.log('fails', JSON.stringify(w.mind(1).fails).slice(0, 900));
console.log('그이', wd(k2));
if (process.env.D) for (const d of w.did(1)) console.log(JSON.stringify(d).slice(0, 260));
console.log('불 곁의 앎', JSON.stringify(Object.entries(w.mind(1).know).filter(([q, e]) => /^n /.test(q) && e.hurt).map(([q, e]) => [q, e.hurt])));
