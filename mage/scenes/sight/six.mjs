// 해상도의 여섯 장면(docs/SIGHT.md 5절). 같은 진실이 누구의 눈과 코와 손에 무엇으로 건너가나. node scenes/sight/six.mjs [장면]
import { man, grip, rest, tub } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const S = (o) => JSON.stringify(o),
  JAR = (H) => ({ mat: '나무', holds: 4 * 0.09 * 0.09 * H * 900, opens: 1, parts: tub([0.1, H / 2, 0.1], 0.01) }),
  see = (first, me, { hour = 11, more = {}, plans, people = [], run = 2, x = {} } = {}) => {
    const w = scene(first, { sky: { wind: 1 }, people: [man(1, me, x), ...people], plans: { 1: [plans ?? [rest(99999)]], 2: [[rest(99999)]] }, more: { ...more, top: { start: hour * 3600 } } });
    w.run(run);
    return { w, round: w.bench.sense.round(w.k(1)), near: w.bench.sense.near(w.k(1)) };
  };
const P = {
  '독의 콩': () => {
    for (const [H, z] of [[0.3, 6], [0.3, 1.2], [2, 6]]) for (const n of [3, 37, 38]) console.log(`높이 ${H}m 독, ${z}m 앞, 콩 ${n}알 |`, S(see([{ kind: '독', at: { p: [0, 0, z] } }, { kind: '콩', n, at: { in: 0 } }], [0, 0, 0], { more: { kinds: { 독: JAR(H) } } }).round.things));
  },
  '국 뜨는 솥': () => {
    for (const kg of [45, 90]) for (const n of [6, 5.9, 3]) console.log(`몸무게 ${kg}, 국 ${n}kg, 1.2m 앞 솥 |`, S(see([{ kind: '솥', at: { p: [0, 0, 1.2] } }, { kind: '국', n, at: { in: 0 } }], [0, 0, 0], { x: { kg } }).round.things));
  },
  '어두운 밤의 사람': () => {
    for (const [hour, z] of [[11, 5], [23, 5], [23, 1.5]]) console.log(`${hour}시, ${z}m 앞 |`, S(see([], [0, 0, 0], { hour, people: [man(2, [0, 0, z], { body: { hunger: 90, thirst: 10, tired: 10, sleepy: 8, gut: 0 } })] }).round.people));
  },
  '먼 데의 짐승': () => {
    for (const x of [3, 6.9]) for (const size of [0.3, 0.33, 0.6]) console.log(`${size}m 짜리, ${2 * x}m 앞 |`, S(see([{ kind: '짐승', at: { p: [x, 0, x / 2] } }], [-x, 0, 0], { more: { kinds: { 짐승: { mat: '살', parts: [{ block: [0, size / 4, 0], h: [size / 2, size / 4, size / 6] }] } } } }).round.things));
  },
  '높은 선반의 그릇': () => {
    for (const h of [1, 1.9]) console.log(`${h}m 단 위의 솥, 4m 앞 |`, S(see([{ kind: '단', at: { p: [0, 0, 4] } }, { kind: '솥', at: { p: [0, h, 4] } }, { kind: '콩', n: 20, at: { in: 1 } }], [0, 0, 0], { more: { kinds: { 단: { mat: '나무', parts: [{ block: [0, h / 2, 0], h: [0.3, h / 2, 0.3] }] } } } }).round.things));
  },
  '들어 본 자루': () => {
    for (const n of [0, 3, 3.1, 8]) console.log(`통에 물 ${n}kg, 들고 |`, S(see([{ kind: '통', at: { p: [0, 0, 0.5] } }, ...(n ? [{ kind: '물', n, at: { in: 0 } }] : [])], [0, 0, 0], { plans: [grip([0, 0.15, 0.5], '통'), rest(99999)], run: 20 }).near.self.hands));
  },
};
for (const k of process.argv[2] ? [process.argv[2]] : Object.keys(P)) {
  console.log('##', k);
  P[k]();
}
