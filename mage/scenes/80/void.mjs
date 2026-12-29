// 볼일이 어디서 나오든 세계가 서지 않고 무게가 맞나. 스스로 누는 것(시킴)과 참다 못해 나오는 것(gut 100) 둘 다
import { man, pose, rest } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['침대', '옷', '양동이', '뒷거름', '오줌', '그릇', '개울물'].map((k) => [k, structuredClone(K.kinds[k])]));
const V = { act: { do: 'part', how: 'drop', what: { gut: 1 } } };
const go = (name, { at = {}, p = [0, 0, 0], dir = [0, 1], first = [], g, gut = 90, body = {}, more = [], init, tall, kg, seq, min = 30 } = {}) => {
  try {
    const w = scene(first, { sky: { air: { day: 20, night: 20 }, wind: 0 }, ground: g, more: { kinds, mats: structuredClone(K.mats) }, people: [man(1, p, { at, dir, ...(tall ? { tall, kg } : {}), body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut, ...body } }), ...more], plans: { 1: seq ?? [[V]] } });
    init?.(w);
    const k = w.k(1), b = () => w.own.bodies.read.of(k), T = w.own.things.read, f0 = b().g.full;
    let worst = 0;
    for (let i = 0; i < min; i++) { w.run(60); worst = Math.max(worst, w.even()); }
    const out = T.all().filter((o) => ['뒷거름', '오줌'].includes(o.kind));
    console.log(name, '| 무게 어긋남', worst.toExponential(1), '| 찬', f0.toFixed(0), '→', b().g.full.toFixed(0), '| 산', b().alive, '몸', T.pose(k), T.at(k, w.own.time.read.now()).p.map((v) => v.toFixed(2)).join(), '|', out.map((o) => `${o.kind} ${T.kg(o.k).toFixed(3)} ${JSON.stringify(o.at)}`).join(' ; ').slice(0, 420), '| 젖음', (T.of(k).s.wet ?? 0).toFixed(3), '더러움', b().g.dirt.toFixed(0), '| 땅', w.own.ground.read.total().toFixed(3));
  } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 5).join(' / ').slice(0, 700)); }
};
const only = process.argv[2], S = {
  맨땅: {}, 맨땅뒤집음_안참: { gut: 0 },
  참다못함: { gut: 100, seq: [[rest(9999)]] },
  앉아양동이: { first: [{ kind: '양동이', at: { p: [0.3, 0, 0] } }], at: { pose: 'sit' } },
  양동이찬물: { first: [{ kind: '양동이', at: { p: [0.3, 0, 0] } }, { kind: '물', n: 4, at: { in: 0 } }], at: { pose: 'sit' } },
  침대위: { first: [{ kind: '침대', at: { p: [0, 0, 0] } }], at: { bed: 0 } },
  침대아래머리벽: { p: [7.9, 0, 0], dir: [1, 0] },
  땅끝: { p: [7.95, 0, 7.95], dir: [0.7071, 0.7071] },
  언덕앞: { g: ground((x, z) => (z > 0.4 ? 100 : 0)) },
  벼랑앞: { g: ground((x, z) => (z > 0.4 ? -400 : 0)) },
  얕은물: { g: ground(() => -30, () => 30) },
  깊은물: { g: ground(() => -200, () => 200), p: [0, 0, 0], at: { pose: 'crawl' }, min: 3 },
  깊은물저절로: { g: ground(() => -200, () => 200), gut: 100, at: { pose: 'crawl' }, seq: [[rest(9999)]], min: 3 },
  잠: { gut: 97, body: { sleepy: 90 }, first: [{ kind: '침대', at: { p: [0, 0, 0] } }], at: { bed: 0 }, seq: [[rest(99999)]], min: 240 },
  업힘: { p: [1, 0, 0], tall: 1, kg: 16, more: [man(2, [0, 0, 0])], init: (w) => { const T = w.own.things; T.do.move(w.k(1), 1, T.read.of(w.k(1)).at, { back: w.k(2) }); } },
  업힘저절로: { p: [1, 0, 0], gut: 100, seq: [[rest(9999)]], tall: 1, kg: 16, more: [man(2, [0, 0, 0])], init: (w) => { const T = w.own.things; T.do.move(w.k(1), 1, T.read.of(w.k(1)).at, { back: w.k(2) }); } },
  들림: { p: [1, 0, 0], gut: 100, seq: [[rest(9999)]], tall: 0.6, kg: 5, more: [man(2, [0, 0, 0])], init: (w) => { const T = w.own.things; T.do.move(w.k(1), 1, T.read.of(w.k(1)).at, { hand: [w.k(2)] }); } },
  갓난: { tall: 0.5, kg: 3.3, gut: 100, seq: [[rest(9999)]] },
  거인: { tall: 2.2, kg: 220, gut: 100, seq: [[rest(9999)]] },
  내내: { gut: 0, seq: [[rest(99999)]], min: 900, body: { hunger: 0, thirst: 0 } },
};
for (const n in S) if (!only || only.split(',').includes(n)) go(n, S[n]);
