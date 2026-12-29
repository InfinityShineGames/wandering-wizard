// 일부러 뜨거운 것을 쥔다(버틸 양의 짝): 먹을 것이 뜨거운 것뿐일 때 굶는 이는 아플 줄 알고도 쥐고, 배부른 이는 안 쥔다
// node scenes/N/hot.mjs <도> <배고픔> <분> [의지]   먹을 것 셋을 초마다 그 온도로 되돌린다(식지 않는 솥 속의 것처럼)
import { yard, g } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
// 환경 DUMP=19,100 이면 그 초에 견준 후보와 값을 찍는다
const DUMP = (process.env.DUMP ?? '').split(',').filter(Boolean).map(Number), S0 = [], put = compared.set.bind(compared);
compared.set = (m, s) => (S0.push(s), put(m, s));
const [T = 70, hunger = 90, min = 10, 의지 = 0.5] = process.argv.slice(2).map(Number);
const w = yard({ n: 3, food: ['익은 마'], H: 0, h: 10, who: { at: {}, p: [0, 0, 3], nature: { 의지 }, body: { hunger, thirst: 5, tired: 5, sleepy: 5 } } });
const hot = () => { for (const o of w.T.all().filter((q) => q.kind === '마')) { const d = T - (o.s.heat ?? 20); if (Math.abs(d) > 0.5) w.own.things.do.turn(o.k, { heat: d }); } };
let last = '', grips = 0, drops = 0, held = 0, n0 = 0;
for (let s = 0; s < min * 60; s++) {
  hot();
  w.run(1);
  const m = w.mind(1), b = w.own.bodies.read.of(w.k(1)), h = m.self.hands.length, a = m.doing?.acts?.[m.self.act?.i ?? 0]?.act,
    q = `${m.doing?.what ?? '-'} ${JSON.stringify(m.doing?.key ?? {})} | ${m.doing?.acts?.map((x) => x.act.do + (x.act.how ? ':' + x.act.how : '') + (x.act.pose ? ':' + x.act.pose : '') + (x.act.bear ? ' bear ' + x.act.bear : '')).join(' / ')}`;
  if (h > n0) grips++;
  if (h < n0 && !w.did(1).some((d) => d.t === w.own.time.read.now() && (d.do === 'gulp' || d.how === 'lay'))) drops++;
  n0 = h;
  if (q !== last) console.log(`${s + 1}초 (${w.at(1).map((v) => v.toFixed(1)).join(', ')}) 손 ${h} 아픔 ${Math.round(Math.max(0, ...Object.values(b.sear ?? {}).map((x) => 100 * x.p)))} ${q.slice(0, 200)}`);
  last = q;
  if (DUMP.includes(s + 1)) for (const c of (S0.at(-1)?.L ?? []).slice(0, 10)) console.log('    견줌', S0.at(-1).t - 36000, S0.at(-1).quick ? '(새것만)' : '', c.what, JSON.stringify(c.key), 'v', +c.v.toFixed(2), 'D', +(c.D ?? 0).toFixed(1), JSON.stringify({ ...(c.tell?.() ?? {}), by: undefined, to: undefined, still: undefined }, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)).slice(0, 300));
}
const D = w.did(1), b = w.own.bodies.read.of(w.k(1));
console.log('끝', JSON.stringify(g(w)), '쥠', D.filter((d) => d.how === 'grip').length, '삼킴', D.filter((d) => d.do === 'gulp').length, '다침', JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, +v.toFixed(2)]))));
const life = (await import('../../engine/2-mind/think.js')).compared.get(w.mind(1))?.P.find((p) => p.name === 'life'), m = w.mind(1);
console.log('앎', Object.keys(m.know).filter((k) => /^n \d+ 0$/.test(k)).map((k) => k + ' ' + JSON.stringify(m.know[k])).join(' | ').slice(0, 400));
