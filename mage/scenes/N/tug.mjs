// 날을 쥔 채 남이 당긴다. 처음 쥐고 처음 당기는 것만 시키고, 버틸지 놓을지는 그 사람의 마음이 고른다
// 겪어 안 사람은 내다본 아픔만큼 실려 버티고 손이 베인다 ↔ 모르면 놓친다 ↔ 안 당기면 안 베인다 ↔ 자루를 쥐었으면 안 베인다
// node scenes/N/tug.mjs [판]   환경: WILL=의지(1), WHERE=blade|haft, PULL=0 이면 안 당긴다, SHOW=1, TOLD=날을 쥐면 1초에 이만큼 아픈 줄 이미 안다
import { home } from '../../engine/test/home.js';
import { man, grip, rest } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { kinds as KN } from '../B/edge.mjs';
import { K, B, RAW } from '../tmp/kit.mjs';
const N = +(process.argv[2] ?? 3), E = process.env, WILL = +(E.WILL ?? 1), haft = E.WHERE === 'haft';
const kinds = { ...Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])])), 날: KN.날 };
const body = { hunger: 10, thirst: 5, tired: 0, sleepy: 0, gut: 0 }, nature = { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 의지: WILL };
const w = home([man(1, [0, 0, 0], { nature, body }), man(2, [0, 0, 1.1], { nature, body, dir: [0, -1] })], [{ kind: '날', at: { p: [0, 0, 0.45] } }], { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) } } });
const M = [1, 2].map((i) => w.bench.minds.get(w.k(i))), J = M.map((m) => m.judge), T = w.own.things.read;
const blade = () => T.all().find((o) => o.kind === '날'), arm = () => +(w.own.bodies.read.of(w.k(1)).wounds.arm ?? 0).toFixed(1), has = (i) => !!blade().at.hand?.includes(w.k(i));
const point = (z, y) => { const a = T.at(blade().k, w.own.time.read.now()); return { p: a.p, at: [a.p[0], a.p[1] + y, a.p[2] + z] }; };
let two = [rest(1e4)];
const sour = () => { const m = w.mind(1); for (const f of Object.keys(m.folk)) (m.rel[f] ??= { ...R0 }).like = +(E.LIKE ?? -20); };
const R0 = { like: 0, sore: 0 };
M[1].judge = () => ({ acts: two });
for (let n = 1; n <= N; n++) {
  if (!has(1)) {
    const q = point(haft ? -0.35 : 0, haft ? 0.03 : 0.06), g = grip(q.p, '날');
    g.act.what.at = q.at;
    M[0].judge = () => ({ acts: [g, rest(3)] });
    for (let s = 0; s < 8 && !has(1); s++) w.run(1);
    M[0].judge = J[0]; w.run(1);
  }
  sour();
  if (E.TOLD) { const m = w.mind(1), k = Object.keys(m.ep.L[0].sum).find((k) => /^n .* 0$/.test(k)); m.know[k] = { ...m.know[k], hurt: +E.TOLD * 3600 }; m.kv++; }
  const was = arm(), L = [];
  const c = T.at(blade().k, w.own.time.read.now()).p;
  two = E.PULL === '0' ? [rest(1e4)] : [grip(c, '날'), { act: { do: 'force', with: null, on: { hand: 0 }, dir: [0, 0, 1], size: 0.4 }, for: 20 }];
  for (let s = 0; s < 25 && has(1); s++) {
    w.run(1);
    const m = w.mind(1), a = m.doing?.acts?.[0]?.act;
    if (E.DBG) console.log(s, "느낌", JSON.stringify([m.self.pain, m.self.hurt, m.self.sick, m.ep?.felt?.hurt, m.ep?.L?.map((e) => [e.t, e.g.hurt, Object.keys(e.sum).slice(0, 9)])]), JSON.stringify(m.know).slice(0, 200));
    L.push(`${m.doing?.what ?? '-'}${a?.bear ? ' 버팀값' + a.bear : ''}${has(2) ? ' 둘' : ''} ${arm()}`);
  }
  if (E.KNOW) console.log(JSON.stringify(Object.entries(w.mind(1).know).filter(([k, v]) => v && JSON.stringify(v).includes("hurt"))).slice(0, 900), JSON.stringify(w.mind(1).self.g));
  console.log(`판 ${n}: 쥔 채인가 ${has(1)} · 팔의 상처 ${was} → ${arm()}`, E.SHOW ? L.join(' | ') : [...new Set(L)].slice(0, 8).join(' | '));
  two = [{ act: { do: 'part', how: 'drop', what: { hand: 0 } } }, rest(1e4)];
  w.run(5);
}
if (E.KNOW) { const m = w.mind(1); console.log('앎', JSON.stringify(Object.fromEntries(Object.entries(m.know).filter(([k, v]) => v && JSON.stringify(v).includes('hurt')).slice(0, 12)))); console.log('살핀 모습', JSON.stringify(m.look ?? null)?.slice(0, 200)); }
