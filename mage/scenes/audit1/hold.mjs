// 감사 1229a. 붙듦과 발. node hold.mjs <묶음 …>
import { live, box, man, body, submit, all, now, K } from '../laws/경우/lib.mjs';
const { rest, pose, go, force, grip } = await import('../../engine/test/kit.js');
const f2 = (v) => +v.toFixed(2), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), RAD = Math.PI / 180, Z = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const at = (w, o) => w.T.at(o.k ?? o, now(w)).p;
// 땅에 박힌 비탈. 겉은 truth 의 rub 이나 재질. deg 도
const slope = (deg, { S = [], truth = {}, load, who, sec = 5, mat = '나무', also = [], die }) => {
  const a = deg * RAD, n = [-Math.sin(a), Math.cos(a), 0], o = [0, 1.5 * Math.sin(a) + 0.05, 0], legs = [[-1.2, -0.5], [-1.2, 0.5], [1.2, -0.5], [1.2, 0.5]].map(([s, z]) => { const l = o[1] + s * Math.sin(a) + 1; return { rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }; });
  let d = 0.1;
  const L = also.map((x) => { const r = { kind: x.kind, at: { p: o.map((v, i) => v + n[i] * d), q: Z(a) } }; d += x.th; return r; }), p = o.map((v, i) => v + n[i] * d);
  const w = live([{ kind: '비탈', at: { p: o, q: Z(a) } }, ...L, ...(load ? [{ kind: '짐', at: { p, q: Z(a) } }] : [])], { S, truth, kinds: { 비탈: { mat, parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] }, ...(load ? { 짐: load } : {}), 짚자리: box('마른풀', [0.5, 0.01, 0.4]), 천자리: box('천', [0.5, 0.01, 0.4]) }, people: who ? [man(1, p, { body, ...who })] : [] });
  const k = who ? w.k(1) : all(w, '짐')[0].k, q = at(w, k);
  if (die) submit(w, [['bodies.die', k, now(w), 'x']]);
  w.run(sec);
  return w.T.of(k) ? far(at(w, k), q) : 99;
};
const start = (o) => { let lo = 2, hi = 46; if (slope(hi, o) < 0.05) return '46도까지 섬'; while (hi - lo > 1) { const m = Math.round((lo + hi) / 2); slope(m, o) > 0.05 ? (hi = m) : (lo = m); } return hi + '도'; };
const W = [0.12, 0.1, 0.12];
const floor = (x = {}) => ({ 바닥: { mat: x.mat ?? '나무', parts: [{ block: [0, 0.03, 0], h: [x.long ?? 3.5, 0.03, 1.5] }] } });
const G = {
  각도: () => {
    for (const [n, o] of [['나무+나무', { load: box('나무', W) }], ['무게 0.1배', { load: box('나무', W, { fill: 0.1 }) }], ['무게 10배', { load: box('나무', W, { fill: 10 }) }], ['조각 둘(온 모양 같음)', { load: { mat: '나무', parts: [{ block: [-0.06, 0.1, 0], h: [0.06, 0.1, 0.12] }, { block: [0.06, 0.1, 0], h: [0.06, 0.1, 0.12] }] } }], ['천 짐', { load: box('천', W) }], ['흙 짐', { load: box('흙', W) }], ['밀랍 비탈', { mat: '밀랍', load: box('나무', W) }], ['거친 0.06(얼음 비슷)', { truth: { 비탈: { rub: 0.06 }, 짐: { rub: 0.06 } }, load: box('나무', W) }]]) console.log('시작 기울기', n, start(o));
  },
  젖음: () => {
    for (const wet of [0, 0.25, 0.5, 0.75, 1]) console.log('나무+나무, 비탈 젖음', wet, start({ S: [{ wet }], load: box('나무', W) }));
    for (const wet of [0, 1]) for (const mat of ['돌', '쇠', '흙']) console.log(mat, '비탈 젖음', wet, '돌 짐', start({ mat, S: [{ wet }], load: box('돌', W) }));
    console.log('젖은 나무 + 마른 천 깔개', start({ S: [{ wet: 1 }, {}], also: [{ kind: '천자리', th: 0.02 }], load: box('나무', W) }), '· 젖은 천 깔개', start({ S: [{ wet: 1 }, { wet: 1 }, { wet: 1 }], also: [{ kind: '천자리', th: 0.02 }], load: box('나무', W) }));
  },
  몸비탈: () => {
    for (const [n, x] of [['선 어른', {}], ['누운 어른', { at: { pose: 'lie' } }], ['선 아이', { tall: 1.1, kg: 18 }], ['거인', { tall: 3.4, kg: 504, strong: 48 }]]) for (const [m, S] of [['마름', [{}]], ['젖음', [{ wet: 1 }]]]) console.log(n, m, start({ S, who: x, sec: 8 }));
    console.log('거친 0.02 비탈에 선 어른', start({ who: {}, truth: { 비탈: { rub: 0.02 } }, sec: 8 }));
  },
  // 같은 무게와 겉의 산 이, 숨진 이, 살로 된 물건
  숨진비탈: () => {
    for (const deg of [28, 40]) for (const wet of [0, 1]) for (const [n, die, lie] of [['누운 산 이', 0, 1], ['누운 숨진 이', 1, 1], ['같은 살 물건', 2, 1]]) {
      const a = deg * RAD, nn = [-Math.sin(a), Math.cos(a), 0], o = [0, 1.5 * Math.sin(a) + 0.05, 0], p = o.map((v, i) => v + nn[i] * 0.1), legs = [[-1.2, -0.5], [-1.2, 0.5], [1.2, -0.5], [1.2, 0.5]].map(([s, z]) => { const l = o[1] + s * Math.sin(a) + 1; return { rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }; });
      const w = live([{ kind: '비탈', at: { p: o, q: Z(a) } }, ...(die === 2 ? [{ kind: '살덩이', at: { p, q: Z(a) } }] : [])], { S: [{ wet }], kinds: { 비탈: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] }, 살덩이: { mat: '살', parts: [{ block: [0, 0.14, 0], h: [0.14, 0.14, 0.5], fill: 0.8 }] } }, people: die === 2 ? [] : [man(1, p, { body, at: { pose: 'lie' } })] });
      const k = die === 2 ? all(w, '살덩이')[0].k : w.k(1);
      if (die === 1) submit(w, [['bodies.die', k, now(w), 'x']]);
      const q = at(w, k); w.run(8);
      console.log(`비탈 ${deg}도 젖음 ${wet}`, n, '간 m', w.T.of(k) ? f2(far(at(w, k), q)) : '땅 끝까지');
    }
  },
  걷기: () => {
    for (const [n, rub, S, mat] of [['나무', undefined, {}], ['젖은 나무', undefined, { wet: 1 }], ['젖은 돌', undefined, { wet: 1 }, '돌'], ['젖은 흙', undefined, { wet: 1 }, '흙'], ['0.3', 0.3, {}], ['0.1', 0.1, {}], ['0.05', 0.05, {}], ['0.02', 0.02, {}], ['0.005', 0.005, {}], ['0', 0, {}]]) {
      const L = [];
      for (const [who, x] of [['어른', {}], ['아이', { tall: 1.1, kg: 18, strong: 5 }], ['거인', { tall: 3.4, kg: 504, strong: 48 }]]) for (const pace of who === '어른' ? [0.3, 1] : [0.3]) {
        const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }], { S: [S], kinds: floor({ mat }), truth: rub === undefined ? {} : { 바닥: { rub } }, people: [man(1, [-3.2, 0.06, 0], { body, dir: [1, 0], ...x })], plans: { 1: [[{ act: { do: 'go', path: [[3.2, 0.06, 0]], pace } }], [rest(999)]] } }), p = at(w, w.k(1));
        w.run(2);
        L.push(`${who}${pace === 1 ? ' 뜀' : ''} ${f2(far(at(w, w.k(1)), p) / 2)}m/s`);
      }
      console.log('바닥', n, L.join(' · '));
    }
  },
  멈춤: () => {
    for (const rub of [0.6, 0.05, 0.02]) {
      const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }], { kinds: floor(), truth: { 바닥: { rub } }, people: [man(1, [-3.2, 0.06, 0], { body, dir: [1, 0] })], plans: { 1: [[{ ...go([3.2, 0.06, 0]), act: { do: 'go', path: [[3.2, 0.06, 0]], pace: 1 }, for: 2 }], [rest(99)]] } }), k = w.k(1), L = [];
      for (let i = 0; i < 6; i++) { w.run(1); L.push(f2(at(w, k)[0])); }
      console.log('뛰다 2초에 섬. 거친 만큼', rub, 'x', L.join(' '), w.T.pose(k));
    }
  },
  맞음: () => { for (const [n, rub, S] of [['마름', undefined, {}], ['젖음', undefined, { wet: 1 }], ['0.02', 0.02, {}]]) for (const [m, x] of [['어른', {}], ['아이', { tall: 1.1, kg: 18 }], ['같은 무게 나무 짐', null]]) {
    const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, ...(x ? [] : [{ kind: '짐', at: { p: [0, 0.06, 0] } }])], { S: [S], kinds: { ...floor(), 짐: box('나무', [0.2, 0.35, 0.2], { fill: 63 / (560 * 0.112) }) }, truth: rub === undefined ? {} : { 바닥: { rub } }, people: x ? [man(1, [0, 0.06, 0], { body, ...x })] : [] }), k = x ? w.k(1) : all(w, '짐')[0].k, p = at(w, k);
    submit(w, [['blows.put', { on: k, p: [-0.17, 0.4, 0], dir: [1, 0, 0], J: 40, P: 100, E: 40, round: 0.1, hard: 1e5 }]]);
    w.run(8);
    console.log('100Ns 로 맞음', n, m, '밀려난 m', f2(far(at(w, k), p)));
  } },
  밀기: () => { for (const [n, rub, S] of [['나무', undefined, {}], ['젖은 나무', undefined, { wet: 1 }], ['0.05', 0.05, {}], ['0.005', 0.005, {}]]) for (const kg of [10, 60, 300]) for (const srub of [undefined, 6]) {
    const h = 0.3, w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: '큰돌', at: { p: [0.9, 0.06, 0] } }], { S: [S], kinds: { ...floor(), 큰돌: box('돌', [h, 0.35, h], { fill: kg / (2500 * 8 * h * h * 0.35) }) }, truth: { ...(rub === undefined ? {} : { 바닥: { rub } }), ...(srub ? { 큰돌: { rub: srub } } : {}) }, people: [man(1, [0.1, 0.06, 0], { body, dir: [1, 0] })], plans: { 1: [[force({ p: [0.9, 0.06, 0], like: '큰돌', at: [0.6, 0.4, 0] }, [1, 0, 0], 1, 5)], [rest(99)]] } }), s = all(w, '큰돌')[0], a = at(w, s), b = at(w, w.k(1));
    w.run(7);
    console.log('밀기 · 바닥', n, `돌 ${kg}kg 돌의 거친 만큼 ${srub ?? 0.6}`, '돌', f2(far(at(w, s), a)), '사람', f2(far(at(w, w.k(1)), b)), w.own.bodies.read.of(w.k(1)).felt.map((x) => x.what).join(' '));
  } },
  끌기: () => { for (const [n, rub, S] of [['나무', undefined, {}], ['젖은 나무', undefined, { wet: 1 }], ['0.05', 0.05, {}], ['0.005', 0.005, {}]]) for (const lrub of [undefined, 6, 0.02]) for (const how of ['쥐고', '등에']) {
    const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: '통목', at: { p: [0.2, 0.06, 0] } }], { S: [S], kinds: { ...floor(), 통목: box('나무', [1, 0.09, 0.09]) }, truth: { ...(rub === undefined ? {} : { 바닥: { rub } }), ...(lrub ? { 통목: { rub: lrub } } : {}) }, people: [man(1, [-1.1, 0.06, 0], { body, dir: [1, 0] })], plans: { 1: [[...(how === '쥐고' ? [grip([0.2, 0.06, 0], '통목', 1, {}), ] : [rest(3)]), { act: { do: 'go', path: [[-3.2, 0.06, 0]], pace: 0.3 } }], [rest(99)]] } }), o = all(w, '통목')[0];
    if (how === '쥐고') void 0; else submit(w, [['things.move', o.k, 1, o.at, { back: w.k(1) }]]);
    const s = at(w, o), L = [], x0 = at(w, w.k(1))[0];
    for (let i = 0; i < 8; i++) { w.run(1); L.push(f2(at(w, w.k(1))[0])); }
    const q = w.T.of(o.k).at;
    console.log(`끌기(${how}) 통목 ${Math.round(w.T.kg(o.k))}kg · 바닥`, n, '짐의 거친 만큼', lrub ?? 0.6, '사람 x', L.join(' '), '짐 간 m', f2(far(at(w, o), s)), q.hand ? '쥠' : q.back ? '짐' : '놓침', q.low ? '한 끝 끌림' : '');
  } },
  손: () => { for (const [n, rub, S] of [['마름', undefined, {}], ['젖음', undefined, { wet: 1 }], ['거친 0.02(기름 비슷)', 0.02, {}], ['거친 0', 0, {}]]) for (const kg of [5, 30]) {
    const w = live([{ kind: '덩이돌', at: { p: [0, 0, 0.5] } }], { S: [S], kinds: { 덩이돌: box('돌', [0.1, 0.1, 0.1], { fill: kg / 20 }) }, truth: rub === undefined ? {} : { 덩이돌: { rub } }, people: [man(1, [0, 0, 0], { body }), man(2, [0, 0, 1.2], { body, dir: [0, -1] })], plans: { 1: [[grip([0, 0, 0.5], '덩이돌'), rest(3), go([0, 0, -2]), rest(99)]] } });
    w.run(12);
    const o = all(w, '덩이돌')[0];
    console.log('쥐기 · 겉', n, kg + 'kg', o.at.hand ? '쥐고 있음' : '놓침', at(w, o).map(f2).join(','));
  } },
  빼기: () => { for (const top of [0, 20, 100, 400]) for (const [n, rub] of [['0.6', undefined], ['0.05', 0.05]]) {
    const w = live([{ kind: '깔린널', at: { p: [0.9, 0, 0] } }, ...(top ? [{ kind: '누름돌', at: { p: [0.9, 0.06, 0] } }] : [])], { kinds: { 깔린널: box('나무', [0.6, 0.03, 0.2]), 누름돌: box('돌', [0.25, 0.2, 0.2], { fill: top / 200 }) }, truth: rub === undefined ? {} : { 깔린널: { rub } }, people: [man(1, [-0.1, 0, 0], { body, dir: [1, 0] })], plans: { 1: [[force({ p: [0.9, 0, 0], like: '깔린널', at: [0.3, 0.03, 0] }, [1, 0, 0], 1, 5)], [rest(99)]] } }), a = all(w, '깔린널')[0], b = all(w, '누름돌')[0], p = at(w, a), q = b && at(w, b);
    w.run(7);
    console.log('눌린 널 밀기 · 위의 돌', top, '널의 거친 만큼', n, '널', f2(far(at(w, a), p)), '돌', b ? f2(far(at(w, b), q)) : '-');
  } },
  땅: () => { const N = 32; for (const [n, damp] of [['마른 흙', 0], ['반', 0.5], ['촉촉', 0.7], ['흠뻑', 1]]) {
    const w = live([], { people: [man(1, [-3, 0, 0], { body, dir: [1, 0] })], plans: { 1: [[{ act: { do: 'go', path: [[3, 0, 0]], pace: 1 } }], [rest(99)]] }, more: { ground: { damp } } }), p = at(w, w.k(1));
    w.run(2);
    console.log('땅', n, '뛰는 빠르기', f2(far(at(w, w.k(1)), p) / 2), '문질림', w.bench.from ? f2(w.bench.from.glide.foot(w.k(1))?.mu ?? -1) : '');
  } },
};
const FL = { of: { 전분: 0.7, 단백질: 0.12, 물: 0.12, 섬유: 0.05, 광물: 0.01 }, grain: 0.00015, leak: 0.3 };
const mash = (kind, kg, L, more = [], kinds = {}, water = '물', work = 1) => {
  const w = live([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n: kg, at: { in: 0 } }, ...(L ? [{ kind: water, n: L, at: { in: 0 } }] : []), ...more], { kinds: { 가루: { mat: '낟알', flows: 1 }, 물: { mat: '물', flows: 1 }, ...kinds }, truth: { 가루: FL } }), o = () => all(w, kind).sort((a, b) => b.n - a.n)[0];
  submit(w, [['things.turn', o().k, { work: { knead: 4e4 * kg * work } }]]);
  w.run(1);
  return { w, o };
};
Object.assign(G, {
  이김: () => { for (const [k, kg, L, water, work] of [['가루', 1, 0.05], ['가루', 1, 0.1], ['가루', 1, 0.15], ['가루', 1, 0.6], ['가루', 1, 0.6, '개울물'], ['가루', 1, 0.6, '물', 0.1], ['가루', 1, 0.6, '물', 0.5], ['가루', 5, 3], ['가루', 1, 0.8], ['가루', 1, 0.9], ['흙', 1, 0.08], ['흙', 1, 0.3], ['흙', 1, 0.4]]) { const { w, o } = mash(k, kg, L, [], {}, water ?? '물', work ?? 1), q = o(); console.log('이김', k, kg, '물', L, water ?? '물', '일', work ?? 1, '|', q.shape ? '덩이' : w.T.soaked(q.k) > 1 ? '흐름' : '부스러기', '붙은 몫', f2(q.s.knit ?? 0), '버팀Pa', Math.round(w.T.stands(q.k)), '무게', q.n.toFixed(3)); } },
  붙임: () => {
    const hold = (k, L, { dry, wall = '돌', wet = 0, swap, wrub } = {}) => { let ok = null; for (const A of [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002]) {
      const { w, o } = mash(k, 1, L, [{ kind: '벽붙', at: { p: [3, 0, 0] } }], { 벽붙: { mat: wall, parts: [{ block: [0, 0.6, 0], h: [0.05, 0.6, 0.5] }] } });
      if (dry) w.own.things.do.turn(o().k, { sere: dry });
      if (wet) w.own.things.do.turn(all(w, '벽붙')[0].k, { wet });
      const h = o().shape[0].h, W0 = all(w, '벽붙')[0].k, J = { a: o().k, pa: [h[0], h[1], 0], b: W0, pb: [-0.05, 0.6 + h[1], 0], by: { glue: 1, area: A }, firm: 1 };
      submit(w, [['things.move', o().k, 1, o().at, { p: [2.95 - h[0], 0.6, 0] }], ['joins.tie', swap ? { ...J, a: J.b, pa: J.pb, b: J.a, pb: J.pa } : J]]);
      w.run(5); if (at(w, o())[1] > 0.55) ok = A; else break; } return ok; };
    for (const [n, k, L, x] of [['반죽', '가루', 0.6, {}], ['젖은 진흙', '흙', 0.2, {}], ['무른 진흙', '흙', 0.3, {}], ['마른 진흙', '흙', 0.2, { dry: 0.9 }], ['마른 반죽', '가루', 0.6, { dry: 0.9 }], ['진흙을 나무벽에', '흙', 0.2, { wall: '나무' }], ['진흙을 밀랍벽에', '흙', 0.2, { wall: '밀랍' }], ['진흙을 쇠벽에', '흙', 0.2, { wall: '쇠' }], ['진흙을 흠뻑 젖은 나무벽에', '흙', 0.2, { wall: '나무', wet: 1 }], ['진흙을 천벽에', '흙', 0.2, { wall: '천' }], ['진흙과 돌벽, a와 b를 바꿔 적음', '흙', 0.2, { swap: 1 }]]) console.log('버틴 가장 작은 넓이(㎡)', n, hold(k, L, x));
  },
});
export { slope, start, floor, mash, at, far, f2, W, Z };
if (process.argv[1].endsWith('hold.mjs')) for (const n of process.argv.slice(2)) { const t = Date.now(); try { G[n](); } catch (e) { console.log(n, '못 돌림', (e.stack ?? String(e)).slice(0, 500)); } console.log(`-- ${n} ${((Date.now() - t) / 1000).toFixed(1)}초`); }
