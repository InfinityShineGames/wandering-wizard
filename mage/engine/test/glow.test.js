// 아직 빨간 것을 어떻게 믿나(2-mind/ahead.js 의 till). 숯이 꺼질 때가 지났다고 믿어도, 아직 빨간 것을 본 이는 거기가 뜨거운 줄 안다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { compared } from '../2-mind/think.js';
import { home } from './home.js';
import { man } from './kit.js';
import { ground } from './kit4.js';
import { load } from '../0-land/load.js';
const { known: K, truth: B } = load('brook'),
  RAW = fs.readFileSync(new URL('./lived.json', import.meta.url)),
  names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌', '디딤나무'];
/* 숯 하나와 그 곁(d m)에 누운 이가 견준 것들. age 이 모습으로 알아 온 분, ago 마지막으로 본 지 몇 분. 이 숯은 117분을 간다고 물려받았다 */ const lies = (age, ago = 0, d = 0.5) => {
  const w = home([man(1, [d, 0, 0], { at: { p: [d, 0, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 10, thirst: 0, tired: 5, sleepy: 5, gut: 0, cold: 60 } })], [{ kind: '디딤나무', at: { p: [0, 0, 0] } }], { ground: ground(), start: 22 * 3600, more: { kinds: Object.fromEntries(names.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌', first: [{ s: { burnt: 0.85, heat: 600 } }] }, known: { lived: JSON.parse(RAW) } } });
  w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() });
  w.run(1);
  const M = w.bench.minds.get(w.k(1)),
    m = M.save(),
    [id] = Object.keys(m.phase);
  m.phase[id] = { ...m.phase[id], t: m.t - age * 60 };
  /* 본 때를 통째로 앞으로 민다 */ const back = (t) => Math.min(t, m.t - ago * 60);
  m.look[id.slice(1)] = { ...m.look[id.slice(1)], t: back(m.t) };
  m.born = back(m.born);
  for (const c in m.when) m.when[c] = back(m.when[c]);
  m.why = { soon: 1 };
  M.judge();
  const L = compared.get(m).L;
  return { L, hurt: Math.round(L.find((c) => c.what === 'rest').tell().still.hurt) };
};
test('꺼질 때가 지났다고 믿어도 아직 빨간 것을 보면 그 곁이 아픈 줄 안다. 오래 못 본 것은 꺼진 줄 안다', () => {
  ok.deepEqual([lies(30), lies(110), lies(130), lies(400)].map((x) => x.hurt), [100, 100, 100, 100]);
  /* 짝: 서른 분을 간 것까지 보고 자리를 떴으면, 꺼질 때가 지나서는 꺼진 줄 안다. 앞서는 아직이다 */ ok.deepEqual([lies(100, 70), lies(200, 170)].map((x) => x.hurt), [100, 0]);
  /* 꺼질 때가 지나고도 빨간 것을 봤으면, 여태 간 만큼은 더 갈 줄 안다 */ ok.deepEqual([lies(250, 100), lies(400, 250)].map((x) => x.hurt), [100, 0]);
});
test('아픈 데서 옮겨 눕는 것은 미룰수록 잃는다. 옮겨 간 몸은 그 뒤에도 거기 있다', () => {
  /* 0.3m 곁이다. 앞서는 옮겨 간 뒤의 한 시간을 도로 숯 곁에서 보내는 것으로 세어, 한 시간을 미루는 것이 92 덜 드는 일이었다 */ const { L } = lies(30, 0, 0.3),
    go = L.filter((c) => c.stay && c.at);
  ok.ok(go.length > 0 && L[0] === go[0], L.map((c) => c.what).join());
  for (const c of go) ok.ok(c.loss(60) > 0, `${JSON.stringify(c.key)} ${Math.round(c.loss(60))}`);
});
