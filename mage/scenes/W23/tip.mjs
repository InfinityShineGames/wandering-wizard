// 마당에서 침대가 언제 누구 때문에 기우나, 사람이 무엇을 골랐나를 차례로 적는다. node scenes/W23/tip.mjs [시간] [앓음] [부터(초)]
import { yard, K } from '../tmp/kit.mjs';
import { spin } from '../../engine/0-kernel/shape.js';
const [H = '6', SICK = '0'] = process.argv.slice(2);
const n2 = (v) => Math.round(v * 100) / 100, P = (p) => p.map(n2).join(',');
let last = {}, wounds = {}, prev = {};
const w = yard({ n: 30, H: 0, h: 7, who: [{ face: 0, home: 0, nature: { 인정: 0.8 }, likes: { 1: 75 }, body: { hunger: +(process.env.HU ?? 30) } }, { face: 1, home: 0, likes: { 0: 75 }, body: { hunger: +(process.env.HU ?? 30), sick: +SICK } }], ...(globalThis.X ?? {}) });
const T = w.own.things.read, now = () => w.own.time.read.now(), beds = T.all().filter((o) => o.kind === '침대').map((o) => o.k), t0 = now();
const look = (note) => {
  const t = now();
  for (const b of beds) if (T.of(b)) { const a = T.at(b, t), up = spin(a.q, [0, 1, 0])[1], s = `${P(a.p)} 세움 ${n2(up)}`; if (s !== last[b]) { console.log(t - t0, '침대', b, last[b] ?? '', '→', s, note); last[b] = s; } }
  for (const k of [1, 2]) { const q = w.own.bodies.read.of(w.k(k)), s = Math.round(Object.values(q.wounds).reduce((a, v) => a + v, 0)); if (s !== (wounds[k] ?? 0)) { console.log(t - t0, '상처', k, wounds[k] ?? 0, '→', s); wounds[k] = s; } }
};
for (const k of [1, 2]) { const m = w.bench.minds.get(w.k(k)), J = m.judge; m.judge = (...a) => { const r = J(...a); look(`고르는 이 ${k}`); if (!r.keep) { const A = T.at(w.k(k), now()), s = JSON.stringify(r.acts?.map((x) => x.act)); console.log(now() - t0, k, T.pose(w.k(k)), P(A.p), r.why, (s === prev[k] ? '=' : s.slice(0, 260))); prev[k] = s; } return r; }; }
look('처음');
w.run(+H * 3600);
look('끝');
