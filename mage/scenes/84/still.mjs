// 검토 84의 4. 가만히 선 낯선 몸의 짝. node scenes/84/still.mjs [DBG=1]   [불안의 끝, 열 분에 옮긴 만큼]
import { man } from '../../engine/test/kit.js';
import { world } from '../G12/dread.mjs';
const Q = { 봄: [0, -1], 등: [0, 1], 옆: [1, 0] },
  calm = { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 };
export const stand = ({ 겁 = 0.9, d = 1.5, tall = 2.6, kg = 200, to = '봄', kin, rock, sleep, me = 1.7, sec = 20, stay } = {}) => {
  const w = world({
    more: { kinds: { 바위: { mat: '돌', parts: [{ block: [0, 1.3, 0], h: [0.35, 1.3, 0.25] }] } }, truth: {} },
    things: rock ? [{ kind: '바위', at: { p: [0, 0, d] } }] : [],
    people: [man(1, [0, 0, 0], { tall: me, nature: { 겁, 창의력: 0 }, body: calm }), ...(rock ? [] : [man(2, [0, 0, d], { tall, kg, dir: Q[to], ...(sleep ? { at: { p: [0, 0, d], pose: 'lie', dir: Q[to], asleep: 1 } } : {}), nature: { 겁: 0 }, body: { ...calm, ...(sleep ? { sleepy: 95, tired: 90 } : {}) } })])],
    force: { ...(stay ? { 1: [[{ act: { do: 'rest' }, for: 99999 }]] } : {}), 2: [[{ act: { do: 'rest' }, for: 99999 }]] },
  });
  const m = () => w.bench.minds.get(w.k(1)).save();
  if (kin) m().who = { ...m().who, 2: { ...m().who?.[2], nm: '나', kin: 1 } };
  const a = w.at(1);
  let most = 0;
  for (let s = 0; s < sec; s++) {
    w.run(1);
    most = Math.max(most, m().eerie ?? 0);
  }
  if (process.env.DBG) console.log('  ', JSON.stringify(m().folk[2] ?? m().dim), JSON.stringify(m().tame));
  return { most, moved: +Math.hypot(w.at(1)[0] - a[0], w.at(1)[2] - a[2]).toFixed(1), w, m };
};
if (process.argv[1]?.endsWith('still.mjs')) {
  for (const [n, o] of Object.entries({ '큰 몸 1m': { d: 1 }, '큰 몸 1.5m': {}, '큰 몸 2.5m': { d: 2.5 }, '큰 몸 4m': { d: 4 }, '큰 몸 6m': { d: 6 }, '큰 몸 10m': { d: 10 }, '겁 0.5': { 겁: 0.5 }, '겁 0.1': { 겁: 0.1 }, 등: { to: '등' }, 옆: { to: '옆' }, '아는 이': { kin: 1 }, '작은 몸': { tall: 0.8, kg: 11 }, '나만 한 몸': { tall: 1.7, kg: 63 }, '조금 큰 몸': { tall: 1.9, kg: 80 }, '아이가 본 어른': { me: 1.1, tall: 1.7, kg: 63 }, 바위: { rock: 1 }, '자는 이': { sleep: 1 } })) ((r) => console.log(n, '불안', r.most, '옮긴', r.moved + 'm'))(stand({ ...o, sec: 60 }));
  for (const stay of [1, 0]) {
    const r = stand({ sec: 1, stay }),
      L = [];
    for (let i = 0; i < 12; i++) {
      let most = 0;
      for (let k = 0; k < 10; k++) (r.w.run(60), (most = Math.max(most, r.m().eerie)));
      L.push(most + '(' + Math.hypot(r.w.at(1)[0], r.w.at(1)[2] - 1.5).toFixed(0) + 'm)');
    }
    console.log(stay ? '곁에 붙들려' : '저 하고 싶은 대로', '두 시간, 열 분마다 불안의 끝(떨어진 데)', L.join(' '));
  }
  /* 마을에서 처음 만난 여섯. 키가 저마다 다르다 */ const T = [1.75, 1.6, 1.85, 1.55, 1.7, 1.2],
    w = world({ people: T.map((tall, i) => man(i + 1, [Math.cos(i) * 2.5, 0, Math.sin(i) * 2.5], { tall, kg: 22 * tall * tall, nature: { 겁: 0.7 }, body: calm })), things: [0, 1, 2, 3, 4, 5].map((i) => ({ kind: '마', at: { p: [Math.cos(i) * 1.5, 0, Math.sin(i) * 1.5] } })) }),
    L = [];
  for (let h = 0; h < 6; h++) {
    let up = 0;
    const way = T.map(() => 0);
    for (let k = 0; k < 60; k++) {
      const P = T.map((_, i) => w.at(i + 1));
      w.run(60);
      T.forEach((_, i) => {
        way[i] += Math.hypot(w.at(i + 1)[0] - P[i][0], w.at(i + 1)[2] - P[i][2]);
        up += (w.bench.minds.get(w.k(i + 1)).save().eerie ?? 0) >= 12.5 ? 1 : 0;
      });
    }
    L.push(`${h + 1}시간째 불안한 분 ${up}/360 간 길 ${way.map((x) => Math.round(x)).join(' ')}m`);
  }
  console.log(L.join('\n'));
}
