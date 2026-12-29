// 불 장면의 불붙은 것들을 그 사람이 무엇으로 아나: 번호마다 가장 닮은 겪은 것, 닮은 만큼, 곁의 거리마다 아픔(한 시간에)
// node scenes/N/kin.mjs <불까지 m> <초>
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const S0 = [], put = compared.set.bind(compared);
compared.set = (m, s) => (S0.push(s), put(m, s));
const [far = 5, sec = 300] = process.argv.slice(2).map(Number);
const reeds = Array.from({ length: Math.round((far - 1) / 0.3) + 1 }, (_, i) => ({ kind: '억새', at: { p: [-2.4, 0, 3 + 0.3 * i] } }));
const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, pick: ['억새'], who: { at: {}, p: [0, 0, 1], body: { hunger: 20, thirst: 5, tired: 70, sleepy: 5 } }, more: reeds });
const R = w.T.all().filter((q) => q.kind === '억새').sort((a, b) => w.own.things.read.at(b.k, 0).p[2] - w.own.things.read.at(a.k, 0).p[2]);
for (let s = 0; s < sec; s++) { if (s === 20) w.own.fire.do.light({ k: R[0].k, t: w.own.time.read.now() }); w.run(1); }
const S = S0.at(-1), A = S.C.lore, m = w.mind(1), life = S.P.find((p) => p.name === 'life'), seen = new Map();
for (const s of Object.values(m.things ?? {}).flat?.() ?? []) void s;
const T = (m.seen_things ?? null);
const all = life.things ? life.things(m) : null;
console.log('아는 것의 열쇠', Object.keys(m).join(' ').slice(0, 400));
for (const k of new Set(Object.keys(m.know).map((k) => k.split(' ')[1]).filter((x) => +x > 1e6))) {
  const b = A.base(+k), l = A.looks[b];
  console.log(k, '← 닮은 겪은 것', b, JSON.stringify(l).slice(0, 120), '닮은 만큼', (+A.trust(+k, m.nature.응용력)).toFixed(3));
  for (const d of [0, 0.4, 0.8, 1.6, 3.2]) console.log('   곁', d, 'm 아픔', JSON.stringify(life.belief(m, `n ${k} ${d}`)?.hurt ?? null), '겪어 고친 것', JSON.stringify(m.know[`n ${k} ${d}`]?.hurt ?? null));
}
console.log('more 하나', JSON.stringify(m.more.find((q) => q.look?.lit) ?? m.more[0]).slice(0, 300));
for (const o of m.more) {
  const like = o.like, look = o.look;
  if (!look?.lit || !like) continue;
  const r = A.kin({ like, look, n: 1 }), key = r.i + '';
  if (seen.has(key)) continue; seen.set(key, 1);
  console.log(key, like, JSON.stringify({ ...look, t: undefined }).slice(0, 160), '← 닮은 겪은 것', r.base, JSON.stringify(A.looks[r.base]).slice(0, 110), '닮은 만큼', r.sure.toFixed(3), '믿는 몫', (+A.trust(r.i, m.nature.응용력)).toFixed(3));
  console.log('   곁 0 · 0.4 · 0.8 · 1.6 · 3.2m 아픔(한 시간에)', [0, 0.4, 0.8, 1.6, 3.2].map((d) => JSON.stringify(life.belief(m, `n ${key} ${d}`)?.hurt ?? null)).join(' · '));
}
