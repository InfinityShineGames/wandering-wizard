// 사용자의 장면(12-29 08:53) 가운데 지각의 몫: 가는 길 곁에 생긴 것이 몇 초에 눈에 들고, 기억이 무엇을 새로 적었다고 돌려주나
// node scenes/side/eye.mjs
import { man, go, rest, town } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { make as common } from '../../engine/2-mind/common.js';
import { make as memory } from '../../engine/2-mind/memory.js';
const KINDS = { 빵: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] }, 콩알: { mat: '나무', parts: [{ block: [0, 0.004, 0], h: [0.004, 0.004, 0.004] }] }, 가림: { mat: '나무', parts: [{ block: [0, 1.6, 0], h: [0.03, 1.6, 2] }] } };
const show = (name, L) => console.log(name + '\n' + L.map((l) => '  ' + l).join('\n'));
// 눈: 두 초 걸은 뒤 put 에 kind 가 생긴다. 그 뒤 초마다 받은 둘러봄
const eye = (put, { wall, kind = '빵', plan = [[go([0, 0, 7])]] } = {}) => {
  const w = scene(wall ? [{ kind: '가림', at: { p: [0.8, 0, -3] } }] : [], { people: [man(1, [0, 0, -7])], plans: { 1: plan }, more: { kinds: KINDS, top: { start: 39600 } } });
  w.run(2);
  let n = w.log[1].length;
  if (put) w.own.things.do.gain({ kind, n: 1 }, { p: put }, 900001);
  return [3, 4, 5].map((s) => {
    w.run(1);
    const L = w.log[1].slice(n).filter((v) => v.floor);
    n = w.log[1].length;
    return `${s}초 (${w.at(1).map((v) => v.toFixed(1))}) ` + (L.map((v) => `바닥 ${v.floor.length}칸, 물건 [${v.things.map((o) => o.like ?? '처음 표 ' + o.i)}]`).join(' | ') || '안 봄');
  });
};
show('걷는다, 곁 1.5m에 빵이 생김', eye([1.5, 0, -3]));
show('걷는다, 아무것도 안 생김', eye(null));
show('걷는다, 가림 너머에 빵이 생김', eye([1.5, 0, -3], { wall: 1 }));
show('걷는다, 6m 옆에 콩알이 생김', eye([6, 0, -3], { kind: '콩알' }));
show('서 있다, 곁에 빵이 생김', eye([1.5, 0, -6], { plan: [[rest(1000)]] }));
show('서 있다, 아무것도 안 생김', eye(null, { plan: [[rest(1000)]] }));
// 기억: 받은 둘러봄마다 진짜 기억에 적어 보고 돌려받은 것
const mem = (first, plan, turn, { sec = 12, at = [0, 0, 0] } = {}) => {
  let M = null;
  const out = [],
    w = town([{ at }], first, { more: { kinds: KINDS }, start: 39600, force: { 0: plan }, watch: (m, v) => {
      if (!v.floor) return;
      M ??= memory(common(w.land.known));
      out.push(`${v.t - 39600}초 (${w.at(0).map((x) => x.toFixed(1))}) 본 것 ${JSON.stringify(v.things.map((o) => [o.i ?? o.like, o.look ?? {}]))} → 새로 적은 것 ${JSON.stringify(M.round(structuredClone(m), structuredClone(v)))}`);
    } });
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    turn?.(w, s);
  }
  return out;
};
const lose = (w, kind) => ((o) => w.bench.sub.submit([['things.lose', o.k, o.n, o.at, '시험']]))(w.T.all().find((o) => o.kind === kind));
show('서 있다: 5초에 곁에 빵이 생기고 9초에 없어진다', mem([{ kind: '가림', at: { p: [1, 0, 3] } }], [[rest(1000)]], (w, s) => {
  if (s === 5) w.own.things.do.gain({ kind: '빵', n: 1 }, { p: [1.5, 0, 1] }, 900001);
  if (s === 9) lose(w, '빵');
}));
show('서 있다 500초: 아무 일 없음', mem([{ kind: '가림', at: { p: [1, 0, 3] } }], [[rest(1000)]], null, { sec: 500 }));
show('걸어간다: 14m 앞의 콩알 300개 더미와 빵 하나', mem([{ kind: '콩알', n: 300, at: { p: [0.5, 0, 7] } }, { kind: '빵', at: { p: [-0.5, 0, 7] } }], [[go([0, 0, 6])]], null, { at: [0, 0, -7] }));
