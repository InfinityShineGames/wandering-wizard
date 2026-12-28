// 검토 74-4: 나뭇가지 여섯 개 끝에 걸터앉은 이가 일어서지 못한다. 대본으로 앉히고 일으킨다. node scenes/74/stuck.mjs
import { scene } from '../../engine/test/kit4.js';
import { man, pose, rest } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
const K = load('brook').known.kinds, B = load('brook').truth.kinds, kinds = { 나뭇가지: K.나뭇가지, 디딤나무: K.디딤나무 };
const go = (at, ups, n = 6) => {
  const w = scene(Array.from({ length: n }, (_, i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } })), { more: { kinds, truth: { 나뭇가지: B.나뭇가지 } }, people: [man(1, [-0.5, 0, -1.5], { dir: [0.87, -0.49] })], plans: { 1: [[pose('sit', at), rest(5)], ...ups.map((u) => [pose('stand', u), rest(3)])] } });
  const L = [w.T.pose(w.k(1)) + ' ' + w.at(1).map((v) => v.toFixed(2))]; w.run(6); L.push('앉고 나서 ' + w.T.pose(w.k(1)) + ' ' + w.at(1).map((v) => v.toFixed(2)));
  for (const u of ups) { w.run(6); L.push(`일어서기 ${u ? u.join(',') : '제자리'} → ${w.T.pose(w.k(1))} ${w.at(1).map((v) => v.toFixed(2))}`); }
  const U = w.bench.from.under, k = w.k(1), b = w.at(1), sh = w.bench.from.up(k, 'stand');
  if (w.T.pose(k) === 'sit') for (const p of [b, [-0.3, 0, -1.7], [0.1, 0, -1.7], [-0.5, 0, -1.5]]) { const s = w.bench.from.floors(p[0], p[2], k).map((f) => `${f.k ? w.T.of(f.k).kind : '땅'} ${f.y.toFixed(2)}${f.slight ? ' 가늚' : ''}`), low = U.at(k, sh[0], p, w.T.at(k, w.own.time.read.now()).q, true); L.push(`   ${p.map((v) => v.toFixed(2))} 디딜 면 ${s} 낀 만큼 ${low?.laps?.toFixed(3)} (받아 주는 만큼 ${U.SQUEEZE}, 지금 ${(U.of(k)?.laps ?? 0).toFixed(3)}) 닿은 것 ${low?.into?.length}`); }
  console.log(`가지 ${n}:`, L.join('\n   '));
};
go([-0.2, 0, -1.67], [[-0.3, 0, -1.7], null, [0.1, 0, -1.7], [-0.5, 0, -1.5]]);
go([-0.2, 0, -1.67], [null, null, null, null]);
go([-0.2, 0, -1.67], [null], 0);
