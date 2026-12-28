// 카드 7: 데는 아픔. 대본으로 거기 앉거나 눕혀 놓고(한 시간 쉬기), 언제 제 뜻으로 고르나
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW } from '../45/kit.mjs';
import { acts, body, show } from './lib.mjs';
const kinds = Object.fromEntries(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, K.kinds[k]]));
const go = (n, F, o = {}) => {
  const w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 10, thirst: 10, tired: 5, sleepy: o.sleepy ?? 5, gut: 0 } })], F, { ground: ground(), start: (o.h ?? 10) * 3600, force: { 1: o.acts ?? [[{ act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 3600 }]] }, more: { kinds, truth: B.kinds, known: { lived: structuredClone(RAW) }, top: { first: F.map((f) => ({ s: f.s ?? {} })) } } });
  o.init?.(w); const at = []; let left = null;
  for (let t = 60; t <= 3600; t += 60) { w.run(60); const p = w.at(1), d = Math.hypot(p[0], p[2]); if (left === null && d > 0.5) left = t / 60; if (t === 300 || t === 3600) at.push(body(w).wounds); }
  show(n, '자리를 뜬 때(분)', left, '5분 · 60분의 상처', at, '잠', !!w.own.bodies.read.of(w.k(1)).asleep, '깨어 고른 수', w.own.ledger.read.lines().length);
};
const fire = (d, n = 1) => Array.from({ length: n }, (_, i) => ({ kind: '나뭇가지', at: { p: [d + i * 0.05, i * 0.03, 0.1 * i] } })), lit = (w) => { for (const o of w.T.all().filter((q) => q.kind === '나뭇가지')) { w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); w.own.things.do.turn(o.k, { heat: 480 }); } };
go('불 바로 곁 0.35m에 앉음', fire(0.35, 3), { init: lit });
go('불 0.9m에 앉음', fire(0.9, 3), { init: lit });
go('불 바로 곁에서 잠', fire(0.35, 3), { init: lit, sleepy: 95, h: 23, acts: [[{ act: { do: 'pose', pose: 'lie' } }, { act: { do: 'rest' }, for: 3600 }]] });
go('뜨거운 돌을 손에 듦', [{ kind: '돌', at: { p: [0.4, 0, 0] } }], { init: (w) => w.own.things.do.turn(w.T.all().find((q) => q.kind === '돌').k, { heat: 200 }), acts: [[{ act: { do: 'join', how: 'grip', what: { p: [0.4, 0.1, 0], like: '돌' }, n: 1 } }, { act: { do: 'rest' }, for: 3600 }]] });
