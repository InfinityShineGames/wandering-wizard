// 한 땅을 몇 시간 살려 사람마다 한 줄로 본다: node tools/week.mjs <땅> <시간>
// 고른 수 · 막힘 · 먹고 마신 수 · 잔 시간 · 끝의 허기 목마름 지침 · 한 초에 되풀이한 일
// <땅>은 하루까지만 처음부터 산다. 그보다 뒤는 마을의 저장을 연다: 'sky-1-30' 은 마지막 저장, 'sky-1-30@7200' 은 그때(분)부터
import { pick } from './village.mjs';
import { build } from '../engine/3-run/build.js';
import { make as mindOf } from '../engine/2-mind/mind.js';
import { make as firstOf } from '../engine/3-run/first.js';
const [, , n = 'brook', hours = '24'] = process.argv;
const { land, ...from } = await pick(n), M = mindOf(land.known), F = firstOf({ ...land, mind: M }), R = {};
const of = (m) => (R[land.known.faces[m.me]?.name ?? m.me] ??= { 고름: 0, 까닭: {}, 막힘: 0, 먹음: 0, 마심: 0, 안됨: {} });
const minds = {
  born: F,
  receive: (m, v) => {
    const r = of(m);
    if (!v.floor) {
      for (const f of v.felt) if (f.what === 'blocked') r.막힘++;
      for (const d of v.did) {
        if (d.do === 'gulp' && !d.no && d.sec > 2) d.act.what.p ? r.마심++ : r.먹음++;
        if (d.do === 'go' && !d.cut && d.moved < 0.05) { r.헛걸음 = (r.헛걸음 ?? 0) + 1; if (process.argv[4]) console.log('헛걸음', v.t, land.known.faces[m.me]?.name, d.at.join(), JSON.stringify(d.act.path).slice(0, 120)); }
        if (d.no) r.안됨[d.how ?? d.act.pose ?? d.do] = (r.안됨[d.how ?? d.act.pose ?? d.do] ?? 0) + 1;
      }
    }
    return M.receive(m, v);
  },
  judge: (m) => {
    const r = of(m), a = M.judge(m);
    if (!a.keep) { r.고름++; r.까닭[a.why] = (r.까닭[a.why] ?? 0) + 1; }
    return a;
  },
};
const w = build(land, { ...from, strict: false, minds }), { own } = w.bench, sleep = {};
const c = process.cpuUsage().user;
for (let i = 0; i < +hours * 12; i++) { w.run(300); for (const b of own.bodies.read.all()) if (b.asleep) sleep[b.k] = (sleep[b.k] ?? 0) + 1 / 12; }
console.log(n, hours + '시간', 'CPU', ((process.cpuUsage().user - c) / 1e6).toFixed(1), '초, 한 분에', ((process.cpuUsage().user - c) / 1e3 / (+hours * 60)).toFixed(1) + 'ms');
for (const b of own.bodies.read.all()) {
  const name = land.known.faces[b.face]?.name ?? b.face, r = R[name];
  console.log(name, '고름', r.고름, '막힘', r.막힘, ...(r.헛걸음 ? ['헛걸음', r.헛걸음] : []), '먹음', r.먹음, '마심', r.마심, '잠', (sleep[b.k] ?? 0).toFixed(1), '허기', Math.round(b.g.hunger), '목', Math.round(b.g.thirst), '지침', Math.round(b.g.tired), own.things.read.pose(b.k), b.alive ? '' : '숨짐', JSON.stringify(r.까닭), Object.keys(r.안됨).length ? '안됨 ' + JSON.stringify(r.안됨) : '');
}
