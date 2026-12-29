// 위험 쪽 짝(마음-1): 일하던 사람 곁으로 불이 번져 오면 끊고 물러난다 ↔ 멀면 안 끊는다
// node scenes/N/fire.mjs <불이 붙는 데까지 m> <초> [지침] [배고픔]   환경: REED=억새 띠가 침대 쪽으로 닿는 데까지(m, 기본 1), BROOK=1 이면 사이에 개울
// 사람은 (0,0,1)에서 지쳐 쉬거나(지침) 먹을 것을 먹는다(배고픔). 억새 띠가 z 쪽으로 놓여 있고, 20초에 먼 끝에 불이 붙는다
import { yard, g, name } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const DUMP = (process.env.DUMP ?? '').split(',').filter(Boolean).map(Number), S0 = [], put = compared.set.bind(compared);
compared.set = (m, s) => (S0.push(s), put(m, s));
const [far = 5, sec = 300, tired = 70, hunger = 20] = process.argv.slice(2).map(Number);
const near = +(process.env.REED ?? 1), LIT = +(process.env.LIT ?? 20);
const reeds = Array.from({ length: Math.max(1, Math.round((far - near) / 0.3) + 1) }, (_, i) => ({ kind: '억새', at: { p: [-2.4, 0, 2 + near + 0.3 * i] } }));
const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: process.env.BROOK ? 2 : 60, pick: ['억새'], who: { at: {}, p: [0, 0, 1], body: { hunger, thirst: 5, tired, sleepy: 5 } }, more: reeds });
const R = w.T.all().filter((q) => q.kind === '억새').sort((a, b) => w.own.things.read.at(b.k, 0).p[2] - w.own.things.read.at(a.k, 0).p[2]);
let last = '', n = 0;
const fire = () => { const p = w.at(1), L = w.own.fire.read.all().map((f) => w.own.things.read.at(f.k, w.own.time.read.now())?.p).filter(Boolean).map((q) => Math.hypot(q[0] - p[0], q[2] - p[2])); return L.length ? `불 ${L.length} 가까운 것 ${Math.min(...L).toFixed(1)}m` : '불 0'; };
for (let s = 0; s < sec; s++) {
  if (s === LIT) { w.own.fire.do.light({ k: R[0].k, t: w.own.time.read.now() }); console.log(`${s}초 ${far}m 밖의 억새 끝에 불이 붙음`); }
  w.run(1);
  const m = w.mind(1), p = w.at(1), q = `${m.doing?.what ?? '-'} ${JSON.stringify(m.doing?.key ?? {})} | ${m.doing?.acts?.map((x) => x.act.do + (x.act.how ? ':' + x.act.how : '') + (x.act.pose ? ':' + x.act.pose : '') + (x.act.path ? '→' + x.act.path.at(-1).map((v) => v.toFixed(1)).join(',') : '') + (x.act.bear ? ' bear ' + x.act.bear : '')).join(' / ')}`;
  if (q !== last) console.log(`${s + 1}초 (${p.map((v) => v.toFixed(1)).join(', ')}) [${fire()}] ${q.slice(0, 220)}`), n++;
  else if (s % 30 === 29) console.log(`  ${s + 1}초 (${p.map((v) => v.toFixed(1)).join(', ')}) [${fire()}] ${JSON.stringify(m.why)}`);
  last = q;
  if (DUMP.includes(s + 1)) for (const c of (S0.at(-1)?.L ?? []).slice(0, 10)) console.log('    견줌', S0.at(-1).t - 36000, S0.at(-1).quick ? '(새것만)' : '', c.what, JSON.stringify(c.key), 'v', +c.v.toFixed(2), 'D', +(c.D ?? 0).toFixed(1), JSON.stringify(c.tell?.() ?? {}, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)).slice(0, 300));
}
const b = w.own.bodies.read.of(w.k(1));
console.log('끝', w.at(1).map((v) => v.toFixed(1)).join(', '), JSON.stringify(g(w)), '다침', JSON.stringify(b.wounds), '바꾼 수', n);
if (process.env.BEL) { const m = w.mind(1), P = S0.at(-1).P.find((p) => p.name === 'life'); for (const k of process.env.BEL.split(',')) console.log('앎', k, name(k), JSON.stringify(P.belief(m, k))); console.log(Object.keys(m.know).filter((k) => k.startsWith('n ')).map((k) => k + ' ' + JSON.stringify(m.know[k])).join('\n').slice(0, 1500)); }
