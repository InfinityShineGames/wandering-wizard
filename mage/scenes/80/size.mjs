// 몸 굵기가 키와 무게에서 나온 뒤: 갓난이와 아주 무거운 이가 문 · 침대 · 물에서 끼거나 박히나. node scenes/80/size.mjs
import { man, pose, rest } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { door } from '../../engine/test/live.js';
import { yard, K } from '../tmp/kit.mjs';
import { overlap } from '../../engine/0-kernel/shape.js';
const kinds = Object.fromEntries(['침대', '옷', '양동이', '돌'].map((k) => [k, structuredClone(K.kinds[k])]));
kinds.담 = { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [0.5, 1.2, 0.08] }] };
const WHO = { 갓난: [0.5, 3.3], 아기: [0.75, 9], 아이: [1.1, 18], 어른: [1.7, 63], 무거운: [1.7, 150], 아주무거운: [1.7, 250], 거인: [2.3, 200], 마른: [1.8, 40] };
const only = process.argv[2]?.split(',');
const deep = (w, k) => { const T = w.own.things.read, t = w.own.time.read.now(), B = T.boxes(k, t); let m = 0; for (const o of T.all()) if (o.k !== k && o.at.p) for (const b of T.boxes(o.k, t)) for (const a of B) m = Math.max(m, overlap(a, b)); return m; };
for (const [n, [tall, kg]] of Object.entries(WHO)) { if (only && !only.includes(n)) continue;
  const body = { hunger: 10, thirst: 10, tired: 10, sleepy: 10, gut: 0 }, out = [];
  const run = (name, first, plan, p, sec, g, at = {}) => { try { const w = scene(first, { sky: { air: { day: 20, night: 20 }, wind: 0 }, ground: g, more: { kinds, mats: structuredClone(K.mats) }, people: [man(1, p, { at, tall, kg, body })], plans: { 1: [plan] } }), k = w.k(1), T = w.own.things.read; let worst = 0; for (let i = 0; i < sec; i++) { w.run(1); worst = Math.max(worst, deep(w, k)); } const b = w.own.bodies.read.of(k), q = T.at(k, w.own.time.read.now()).p; out.push(`${name}: ${T.pose(k)} ${q.map((v) => v.toFixed(2))} 겹침 ${worst.toFixed(3)} 상처 ${JSON.stringify(Object.fromEntries(Object.entries(b.wounds).filter(([, v]) => v > 0.5).map(([a, v]) => [a, Math.round(v)])))} 산 ${b.alive} 숨 ${(b.gasp?.v ?? 0).toFixed(0)}`); } catch (e) { out.push(`${name} !! ${e.stack.split('\n').slice(0, 3).join(' / ').slice(0, 300)}`); } };
  const go = (z) => ({ act: { do: 'go', path: [[0, 0, z]], pace: 0.3 } });
  for (const half of [0.3, 0.4, 0.55]) run(`문 ${(half * 2).toFixed(1)}m`, door(2, half).filter((o) => Math.abs(o.at.p[0]) < 6), [go(4), rest(99)], [0, 0, 0], 12);
  run('침대에 눕고 일어섬', [{ kind: '침대', at: { p: [0, 0, 1] } }], [go(0.1), pose('lie', [0, 0.4, 1]), rest(20), pose('stand', [0.9, 0, 1]), rest(99)], [0, 0, 0], 60);
  run('벽 곁 침대', [{ kind: '침대', at: { p: [0, 0, 1] } }, { kind: '담', at: { p: [-0.54, 0, 0.6], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }, { kind: '담', at: { p: [-0.54, 0, 1.6], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }], [go(-0.1), pose('lie', [0, 0.4, 1]), rest(20), pose('stand', [0.9, 0, 1]), rest(99)], [0, 0, -0.3], 60);
  run('물에서 헤엄', [], [rest(9999)], [0, 0, 0], 120, ground(() => -200, () => 195), { pose: 'crawl' });
  run('5cm 물에 엎드림', [], [rest(9999)], [0, 0, 0], 120, ground(() => -5, () => 5), { pose: 'lie' });
  console.log(n, tall, kg, '\n   ' + out.join('\n   '));
}
