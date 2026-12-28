// 업힌 이가 깨면
import { town, carry, rest, go as walk } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const TWO = { homes: [[-4, -4], [5, 5]] };
const show = (n, { who = {}, me = {}, first = [], gnd, path = [], sec = 90, wake = 8 } = {}, o = {}) => { try {
  const w = town([{ home: 0, at: [0, 0, 0], likes: { 1: 60 }, ...me }, { home: 0, at: { p: [0.6, 0, 0], pose: 'lie' }, likes: { 0: 60 }, ...who }], first, { ...TWO, ...(gnd ? { ground: gnd, more: wild('맑음') } : {}), force: { 0: [[rest(3), carry({ p: [0.6, 0, 0], face: 1 }), ...path, rest(200)]], 1: [[rest(wake)]] }, ...o });
  let off = null; for (let t = 0; t < sec; t++) { w.run(1); const a = w.T.of(w.k(1)).at; if (off === null && w.log[1].some((v) => v.self?.borne) && a.back === undefined) off = [t, w.at(1).map((v) => +v.toFixed(2)).join(','), w.at(0).map((v) => +v.toFixed(2)).join(','), w.T.pose(w.k(1))]; }
  console.log(n, '업힘', w.log[1].some((v) => v.self?.borne), '내림', JSON.stringify(off), '끝', w.at(1).map((v) => v.toFixed(2)).join(','), w.T.pose(w.k(1)), w.own.bodies.read.of(w.k(1)).alive ? '삶' : '죽음', '내림시도', (w.acts[1] ?? []).filter((a) => a.why === '내림').length, '못함', w.log[1].flatMap((v) => v.did ?? []).filter((d) => d.no && d.act.what?.self).length); return w; } catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 3).join(' ')); } };
show('맨땅');
for (const s of [0, 20, 40, 50, 56, 60]) show('앓음 ' + s, { who: { body: { sick: s } } });
for (const T of [60, 90, 100]) show('지침 ' + T, { who: { body: { tired: T } } });
show('아이 4살', { who: { age: 4, tall: 1.0, kg: 16 } });
show('아이 1살', { who: { age: 1, tall: 0.75, kg: 9 } });
// 다리: 널 위 x 1..4, 아래는 물 깊이 2m
const riv = ground((x) => (x > 1 && x < 4 ? -200 : 0), (x) => (x > 1 && x < 4 ? 150 : 0));
show('다리 위(널 폭 0.4)', { gnd: riv, first: [{ kind: '널', at: { p: [2.5, 0, 0] } }], path: [walk([2.5, 0, 0])], who: {}, wake: 25, sec: 60 });
show('물 위 헤엄', { gnd: riv, path: [{ act: { do: 'go', path: [[2.5, 0, 0]], pace: 0.5, swim: 1 } }], wake: 15, sec: 120 });
show('물가 0.4m 깊이', { gnd: ground((x) => (x > 1 ? -60 : 0), (x) => (x > 1 ? 45 : 0)), path: [walk([3, 0, 0])], wake: 20, sec: 90 });
show('구석(벽 사방)', { first: [{ kind: '벽', at: { p: [0, 0, 0.75] } }, { kind: '벽', at: { p: [0, 0, -0.75] } }] });
