// 감사(카드 16 ~ 19)의 장면. node scenes/laws/j3.mjs <이름 …>. 뺀 엔진은 j3-cut.sh 가 /tmp/j3-<번호> 에 만든다
import { calm } from '../../engine/0-kernel/air.js'; import { steady } from '../../engine/test/skies.js';
import { world, man, rest, grip, tug } from '../../engine/test/kit.js';
import { scene, wild, ground, N } from '../../engine/test/kit4.js';
import { more as tools } from '../../engine/test/tools.js';
const J = JSON.stringify,
  r2 = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = {
    이불: box('천', [0.6, 0.02, 0.9], { fill: 0.25 }),
    딴이름: box('천', [0.6, 0.02, 0.9], { fill: 0.25 }),
    덩이돌: box('돌', [0.12, 0.1, 0.12]),
    돌판: box('돌', [0.6, 0.05, 1]),
    큰돌: box('돌', [0.3, 0.15, 0.3]),
    얇은널: box('나무', [0.7, 0.01, 0.95]),
    짚단2: box('마른풀', [0.7, 0.1, 0.95], { fill: 0.15 }),
  },
  me = (w, key = 1) => w.own.bodies.read.all().find((b) => b.key === key),
  T = (w, o) => (w.T.of(o.k)?.s.heat === undefined ? '바깥' : r2(w.T.of(o.k).s.heat)),
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind);
// 누워 가만히 있는 사람 하나. bed 밑에 깐 것, cover 덮은 것, S 물건마다의 처음 상태, wet 젖은 것의 종류
const lie = ({ first = [], S = [], bed, cover, cs = {}, wears = 1, cold = 0, air = [5, 5], sky = '안개', at = 23, wet = [], wh, none } = {}) => {
  const y = bed ? 2 * kinds[bed].parts[0].h[1] : 0,
    w = scene([...first, ...(bed ? [{ kind: bed, at: { p: [0, 0, 0] } }] : [])], {
      people: [man(1, [0, y, 0], { at: { p: none ? [6, 0, 6] : [0, y, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold }, clad: Array.from({ length: wears }, () => ({ kind: '옷' })) })],
      plans: { 1: [[rest(1e6)]] },
      sky,
      more: { kinds, top: { start: at * 3600, first: S.map((s) => ({ s })), sky: { ...wild(sky).top.sky, air: { day: air[0], night: air[1], rain: 0 } } } },
    }),
    D = w.own.things.do;
  if (cover) D.gain({ kind: cover, n: 1, s: cs }, { on: w.k(1), p: [0, w.T.form(w.k(1)).hi[1], 0] }, 999);
  for (const o of w.T.all()) if (wet.includes(o.kind)) D.turn(o.k, { wet: 1 });
  if (wh !== undefined) for (const o of w.T.worn(w.k(1))) D.turn(o.k, { heat: wh });
  return w;
};
// 물: 가운데 x 1 ~ 5 의 물길이 +z 로 흐른다. q 가 물의 양(빠르기)
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] },
  bed = (x) => (x > 1 && x < 5 ? -150 : 0),
  brook = (deep) => ground((x) => (x > 1 && x < 5 ? -20 - deep : 0), (x) => (x > 1 && x < 5 ? deep : 0), RIVER),
  stream = (q) => ({ ground: { stream: { q, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } }),
  slopes = (slope, q) => ({ ground: { stream: { q, slope, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } });
void bed;
// 바람 v 에 F 를 쥔 이들. hold 쥔 사람의 수
const held = (kind, v, { n = 1, strong = 12, arm = 0, sick = 0, sec = 3000, act } = {}) => {
  const X = [0, 0.5],
    w = world(X.slice(0, n).map((x, i) => man(i + 1, [x, 0, 0], { strong })), [{ kind, at: { p: [0.25 * (n - 1), 0, 0.4] } }], Object.fromEntries(X.map((x, i) => [i + 1, [[grip([0.25 * (n - 1), 0, 0.4], kind), ...(act ? [act] : []), rest(9000)]]])), { more: { ...tools, kinds: { ...tools.kinds, 덮개: { mat: '나무', parts: [{ block: [0, 0.7, 0], h: [1.2, 0.7, 0.01] }], fill: 0.2 }, 돛: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [2.4, 1.2, 0.004] }], fill: 0.2 } } } });
  w.own.sky.do.turn(calm(steady({ wind: v, to: [0, 1] })));
  w.run(60);
  const h0 = all(w, kind)[0].at.hand?.length ?? 0;
  if (arm) w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', arm]], 0);
  if (sick) w.bench.sub.submit([['bodies.ail', w.k(1), sick]], 0);
  w.run(sec);
  return h0 + '→' + (all(w, kind)[0]?.at.hand?.length ?? 0);
};
// 떠 있는 것을 물가에 박은 기둥에 묶는다. tie false 면 안 묶는다
const moor = ({ kind = '통나무', q = 3, slope = 0.0004, deep = 130, rope = '끈', firm = 0.7, tie = 1, sec = [60, 120, 300, 900], still, flat, wind = 0, y } = {}) => {
  const K = { 기둥: { mat: '나무', parts: [{ rod: [[0, -2, 0], [0, 1.6, 0]], r: 0.06 }] }, 끈: tools.kinds.끈, 노끈: tools.kinds.끈, 긴널: box('나무', [0.15, 0.04, 1.2]), 뗏목: box('나무', [0.5, 0.05, 1]) },
    half = { 통나무: 1.5, 긴널: 1.2, 뗏목: 1 }[kind],
    w = scene([{ kind: '기둥', at: { p: [1.2, 0, 0] } }, { kind, at: { p: [1.3 + half, y ?? -0.32, 0], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }, { kind: rope, at: { p: [-1, 0, 0] } }], { ground: flat ?? brook(deep), more: { ...slopes(slope, still ? 0 : q), kinds: K, truth: { 끈: { tie: 170 }, 노끈: { tie: 6 } } } }),
    t = () => w.own.time.read.now(),
    a = w.find('기둥'),
    o = w.find(kind),
    r = w.find(rope),
    ang = () => { const b = w.T.boxes(o.k, t())[0], ax = [b.u, b.v, b.w][[b.h[0], b.h[1], b.h[2]].indexOf(Math.max(...b.h))]; return Math.round((Math.atan2(Math.abs(ax[2]), Math.abs(ax[0])) * 180) / Math.PI); },
    L = [];
  if (wind) w.own.sky.do.turn(calm(steady({ wind, to: [0, 1] })));
  if (tie) {
    const p = w.T.at(o.k, t()).p, h = p[1] + 0.12;
    /* 그것의 가까운 끝을 기둥에 */ const near = [-1, 1].map((s) => s * half * 0.95).map((z) => [0, 0.1, z]).sort((m, n) => dist(at(w, o, m), [1.2, 0, 0]) - dist(at(w, o, n), [1.2, 0, 0]))[0];
    w.bench.sub.submit([['things.move', r.k, 1, r.at, { hung: a.k, on: a.k, p: [0.06, h, 0] }], ['joins.tie', { a: a.k, pa: [0.06, h, 0], b: o.k, pb: near, by: { k: r.k, turns: 6 }, firm }]], 0);
  }
  const v = w.own.ground.read.run(3, 0);
  let s = 0;
  for (const n of sec) { w.run(n - s); s = n; L.push(w.T.of(o.k) ? `${n}초 ${ang()}도 [${w.T.at(o.k, t()).p.map(r2)}]${w.own.joins.read.of(o.k).length ? '' : ' 안 묶임'}` : n + '초 떠나감'); }
  return `물 ${r2(v[1])}m/s: ` + L.join(' · ');
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
import { spin } from '../../engine/0-kernel/shape.js';
const at = (w, o, m) => { const p = w.T.at(o.k, w.own.time.read.now()); return spin(p.q, m).map((v, i) => v + p.p[i]); };
const S = {
  '16ㄱ': () => { const w = lie({ air: [12, 12], sky: '맑음', first: [{ kind: '옷', at: { p: [3, 0, 0] } }], wet: ['옷'] }), L = []; for (let i = 0; i < 4; i++) { w.run(1800); L.push(`${(i + 1) / 2}시간 입은 것 ${r2(w.T.worn(w.k(1))[0].s.wet ?? 0)} ${T(w, w.T.worn(w.k(1))[0])} / 땅 ${r2(all(w, '옷').find((o) => o.at.p)?.s.wet ?? 0)}`); } return L.join(' · '); },
  '16ㄱ불': () => { const w = lie({ air: [12, 12], first: [{ kind: '옷', at: { p: [3, 0, 0] } }, { kind: '덩이돌', at: { p: [1.5, 0, 0] } }], S: [{}, { heat: 150 }], wet: ['옷'] }), L = []; for (let i = 0; i < 4; i++) { w.run(1800); L.push(`${(i + 1) / 2}시간 입은 것 ${r2(w.T.worn(w.k(1))[0].s.wet ?? 0)} ${T(w, w.T.worn(w.k(1))[0])} / 땅 ${r2(all(w, '옷').find((o) => o.at.p)?.s.wet ?? 0)}`); } return L.join(' · '); },
  '16ㄴ': () => [0, 1].map((none) => { const w = none ? lie({ air: [12, 12], sky: '맑음', none, first: [{ kind: '이불', at: { p: [0, 0, 0] } }], wet: ['이불'] }) : lie({ air: [12, 12], sky: '맑음', cover: '이불', wet: ['이불'] }); w.run(7200); const o = all(w, '이불')[0]; return `${none ? '땅에 편 것' : '덮은 것'}: 젖음 ${r2(o.s.wet ?? 0)} 온도 ${T(w, o)}`; }).join(' · '),
  '16ㄷ': () => { const w = lie({ wears: 3, first: [{ kind: '덩이돌', at: { p: [1.5, 0, 0] } }], S: [{ heat: 100 }] }); w.run(1800); return w.T.worn(w.k(1)).map((o) => T(w, o)).join(' / ') + ' 추위 ' + r2(me(w).g.cold); },
  '16ㄹ': () => ['입음 60', '입음 바깥', '덮음 60', '덮음 바깥'].map((n) => { const hot = n.includes('60'), on = n.includes('입음'); const w = on ? lie({ wears: 1, cold: 40, ...(hot ? { wh: 60 } : {}) }) : lie({ wears: 0, cold: 40, cover: '덮는옷', cs: hot ? { heat: 60 } : {} }); w.run(1800); return `${n}: 추위 ${r2(me(w).g.cold)}`; }).join(' · '),
  '17ㄱ': () => [undefined, 6, 8, 10, 12, 16, 20, 35].map((h) => { const w = lie({ bed: '돌판', S: [h ? { heat: h } : {}] }); w.run(60); const a = T(w, all(w, '돌판')[0]), c = me(w).g.cold; w.run(3540); return `${h ?? '5(바깥)'}도: 한 분 뒤 돌 ${a} 추위 ${r2(c)}, 한 시간 뒤 돌 ${T(w, all(w, '돌판')[0])} 추위 ${r2(me(w).g.cold)}`; }).join('\n    '),
  '17ㄱ-짧게': () => [undefined, 8, 12, 20, 35].map((h) => { const w = lie({ bed: '돌판', S: [h ? { heat: h } : {}] }); const C = w.T.kg(all(w, '돌판')[0].k) * 850, b0 = me(w).g.cold; w.run(120); const b1 = me(w).g.cold; w.run(60); const o = all(w, '돌판')[0]; return `${h ?? 5}도 세 번째 분의 추위 ${r2((me(w).g.cold - b1) * 60)}/시간 돌 ${T(w, o)} 돌의 열그릇 ${Math.round(C / 1000)}kJ/도 (${b0})`; }).join('\n    '),
  '17ㄴ': () => [undefined, 3, 60].map((h) => { const w = lie({ wears: 0, air: [30, 30], at: 11, first: [{ kind: '덩이돌', at: { p: [0.29, 0, 0] } }], S: [h ? { heat: h } : {}] }); w.run(120); const a = T(w, all(w, '덩이돌')[0]); w.run(3480); return `${h ?? '30(바깥)'}도 돌: 두 분 뒤 ${a}, 한 시간 뒤 추위 ${r2(me(w).g.cold)} 목마름 ${r2(me(w).g.thirst)}`; }).join(' · '),
  '17ㄷ': () => ['얇은널', '짚단2', '돌판'].map((bed) => { const w = lie({ bed }); w.run(7200); return `${bed} 두 시간 뒤 ${T(w, all(w, bed)[0])} 추위 ${r2(me(w).g.cold)}`; }).join(' · '),
  '17ㄷ덮개': () => { const w = lie({ cover: '이불' }); w.run(7200); return '두 시간 덮은 이불 ' + T(w, all(w, '이불')[0]); },
  '17ㄹ': () => { const f = (x) => { const w = scene([{ kind: '덩이돌', at: { p: [0, 0, 0] } }, { kind: '돌판', at: { p: [x, 0, 0] } }], { more: { kinds, top: { first: [{ s: { heat: 300 } }, {}] } } }); w.run(600); return [T(w, all(w, '덩이돌')[0]), T(w, all(w, '돌판')[0])]; }; return `닿음 ${f(0.72)} · 떨어짐 ${f(3)}`; },
  '17ㅂ': () => [['덩이돌', 11], ['덩이돌', 14], ['큰돌', 15], ['큰돌', 25], ['돌판', 10]].map(([kind, h]) => { const w = scene([{ kind, at: { p: [0, 0, 0] } }], { sky: '안개', more: { kinds, top: { start: 0, first: [{ s: { heat: h } }], sky: { ...wild('안개').top.sky, air: { day: 5, night: 5, rain: 0 } } } } }), L = []; for (const n of [1, 5, 18, 48]) { w.run(n * 3600); L.push(T(w, all(w, kind)[0])); } return `${kind} ${h}도, 바깥 5도: 1 · 6 · 24 · 72시간 뒤 ${L.join(' ')}`; }).join('\n    '),
  '17ㅅ': () => [['돌판 위에 누움', { bed: '돌판', S: [{ heat: 60 }] }], ['돌 .26', { first: [{ kind: '덩이돌', at: { p: [0.26, 0, 0] } }], S: [{ heat: 60 }] }], ['돌 .29', { first: [{ kind: '덩이돌', at: { p: [0.29, 0, 0] } }], S: [{ heat: 60 }] }], ['짚 위에 누움', { bed: '짚단2', S: [{ heat: 60 }] }], ['이불 덮음', { cover: '이불', cs: { heat: 60 } }]].map(([n, x]) => { const w = lie({ wears: 0, ...x }), k = w.k(1), o = w.T.all().find((q) => kinds[q.kind]), B = w.bench.from.bonds, x0 = B.of(o.k).find((q) => q.k === k), M = w.bench.from.mantle(k); return `${n}: 닿은 넓이 ${x0 ? x0.S.toFixed(4) : 0}㎡ 1도에 ${x0 ? B.pass(o.k, x0).toFixed(3) : 0}W · 몸의 겉 ${r2(M.A)}㎡ 가운데 이것을 지나 나가는 열 ${r2(M.by(o.k))}W/㎡ · 온몸 ${r2(M.out(0.11))}W/㎡`; }).join('\n    '),
  '17ㅌ': () => ['옷', '덩이돌', '큰돌', '돌판', '이불', '얇은널'].map((kind) => { const w = lie({ none: 1, first: [{ kind, at: { p: [0, 0, 0] } }], S: [{ heat: 40 }] }), o = all(w, kind)[0], R = w.bench.from.burn.rind(o.k), c = { 옷: 1300, 이불: 1300, 얇은널: 1700 }[kind] ?? 850, C = w.T.kg(o.k) * c; w.run(60); const T1 = w.T.of(o.k).s.heat; return `${kind}: 온 무게 ${r2(C / 1000)}kJ/도, 셈에 쓴 것 ${r2((R.C * R.part) / 1000)}kJ/도(part ${r2(R.part)}), 겉 ${r2(R.A)}㎡, 한 분 뒤 ${r2(T1)}도`; }).join('\n    '),
  '17ㅈ': () => [['손에 쥔 돌', 'hand'], ['등에 진 돌', 'back']].map(([n, to]) => [undefined, 15, 30, 60, 120].map((h) => { const w = lie({ wears: 0, first: [{ kind: '덩이돌', at: { p: [0.6, 0, 0] } }], S: [h ? { heat: h } : {}] }), o = all(w, '덩이돌')[0]; w.bench.sub.submit([['things.move', o.k, 1, o.at, to === 'hand' ? { hand: [w.k(1)] } : { back: w.k(1) }]], w.k(1)); w.run(600); return `${h ?? 5}도 ${r2(me(w).g.cold)}${all(w, '덩이돌')[0].at[to] ? '' : '(놓침)'}`; }).join(' ')).map((x, i) => ['손', '등'][i] + ' ' + x).join('\n    '),
  '17ㅊ': () => [undefined, 30, 60, 90].map((h) => { const w = lie({ wears: 0, cover: '이불', cs: h ? { heat: h } : {} }); w.run(600); return `${h ?? 5}도 이불 덮고 열 분 추위 ${r2(me(w).g.cold)} 이불 ${T(w, all(w, '이불')[0])}`; }).join(' · '),
  '17ㅋ': () => [undefined, 15, 45, 80].map((h) => { const w = lie({ wears: 0, first: [{ kind: '덩이돌', at: { p: [0.26, 0, 0] } }], S: [h ? { heat: h } : {}] }); w.run(1200); return `${h ?? 5}도 ${r2(me(w).g.cold)} 돌 ${T(w, all(w, '덩이돌')[0])}`; }).join(' · '),
  '17ㅇ': () => [undefined, 11].map((h) => { const w = lie({ wears: 0, first: [{ kind: '덩이돌', at: { p: [0.29, 0, 0] } }], S: [h ? { heat: h } : {}] }), L = []; for (let i = 0; i < 3; i++) { w.run(3600 * (i ? 4 : 1)); L.push(`${1 + 4 * i}시간 돌 ${T(w, all(w, '덩이돌')[0])} 추위 ${r2(me(w).g.cold)}`); } return `${h ?? 5}도 돌을 안은 맨몸: ` + L.join(' · '); }).join('\n    '),
  '16ㄱ걸침': () => { const w = lie({ air: [12, 12], sky: '맑음', first: [{ kind: '상', at: { p: [3, 0, 0] } }, { kind: '옷', at: { p: [3, 0.7, 0] } }], wet: ['옷'] }); w.run(7200); return `두 시간 뒤 입은 것 ${r2(w.T.worn(w.k(1))[0].s.wet ?? 0)} · 상 위에 놓은 것 ${r2(all(w, '옷').find((o) => o.at.p).s.wet ?? 0)}`; },
  '18ㅁ': () => ['그냥 쥠', '온 힘으로 당김'].map((n, i) => n + ' ' + [12, 13, 14, 15, 16, 18].map((v) => v + ':' + held('덮개', v, i ? { act: { act: { do: 'force', with: null, on: { hand: 0 }, dir: [0, 0, -1], size: 1 }, for: 9000 } } : {})).join(' ')).join(' · '),
  '18ㅂ': () => [6, 9, 12, 14, 20].map((kg) => { const run = (x) => { const w = world([man(1, [0, 0, 0])], [{ kind: '추', at: { p: [0, 0, 0.4] } }], { 1: [[grip([0, 0, 0.4], '추'), rest(9000)]] }, { more: { kinds: { 추: box('나무', [0.1, 0.1, kg / 560 / 0.04 / 2]) } } }); w.run(20); if (x === 1) w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', 90]], 0); if (x === 2) w.bench.sub.submit([['bodies.ail', w.k(1), 60]], 0); w.run(30); return all(w, '추')[0].at.hand ? 1 : 0; }; return `${kg}kg(${Math.round(kg * 9.8)}N) 성함 ${run(0)} 팔 다침 ${run(1)} 앓음 ${run(2)}`; }).join(' · '),
  '16ㅁ': () => [0, 1, 3].map((wears) => [undefined, 60, 200, 500].map((h) => { const w = lie({ wears, first: [{ kind: '덩이돌', at: { p: [0.5, 0, 0] } }], S: [h ? { heat: h } : {}] }); w.run(1800); return `${wears}벌 ${h ?? 5}도 → ${r2(me(w).g.cold)}`; }).join(' · ')).join('\n    '),
  '16ㅂ': () => [0, 3].map((wears) => [0, 1].map((lit) => { const w = lie({ wears, first: [{ kind: '가지', at: { p: [1, 0, 0] } }, { kind: '옷', at: { p: [1, 0, 1] } }], wet: ['옷'] }); if (lit) { const o = all(w, '가지')[0]; w.own.things.do.turn(o.k, { heat: 500 }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); } w.run(1800); return `${wears}벌 불 ${lit} 추위 ${r2(me(w).g.cold)}` + (wears ? ' 입은 것 ' + w.T.worn(w.k(1)).map((o) => T(w, o) + '/' + r2(o.s.wet ?? 0)).join(' ') : ''); }).join(' · ')).join('\n    '),
  '17ㅁ': () => [0, 1, 3].map((wears) => [undefined, 45, 80].map((h) => { const w = lie({ wears, first: [{ kind: '덩이돌', at: { p: [0.29, 0, 0] } }], S: [h ? { heat: h } : {}] }); w.run(1800); return `${wears}벌 ${h ?? 5}도 → 추위 ${r2(me(w).g.cold)}`; }).join(' · ')).join('\n    '),
  '18ㄱ': () => [0.0004, 0.001, 0.004, 0.02].map((slope) => { const w = scene([{ kind: '늘인널', at: { p: [-3, 1, 0] } }], { ground: brook(80), people: [man(1, [3, -1, 0])], plans: { 1: [[rest(1e6)]] }, more: { ...slopes(slope, 3), kinds: { 늘인널: { mat: '나무', parts: [{ block: [0, -0.5, 0], h: [0.6, 0.5, 0.004] }], fill: 1 } } } }), o = all(w, '늘인널')[0]; w.bench.sub.submit([['things.move', o.k, 1, o.at, { hand: [w.k(1)] }]], w.k(1)); w.run(5); const a = !!all(w, '늘인널')[0]?.at.hand, C = w.bench.from.currents(o.k, 0), F = C.reduce((s, [, f]) => s + Math.hypot(f[0], f[2]), 0); w.run(3600); return `물 ${r2(w.own.ground.read.run(3, 0)[1])}m/s 물이 미는 힘 ${Math.round(F)}N(손 270N): 쥠 ${a} → 한 시간 뒤 ${!!all(w, '늘인널')[0]?.at.hand} 사람 ${J(w.at(1).map(r2))}`; }).join('\n    '),
  '18ㄴ': () => ['성함', '팔 다침 90', '앓음 60', '온 힘으로 당기는 중'].map((n, i) => n + ' ' + [6.6, 7, 8, 9, 10, 11, 12].map((v) => v + 'm/s ' + held('덮개', v, { arm: i === 1 ? 90 : 0, sick: i === 2 ? 60 : 0, ...(i === 3 ? { act: { act: { do: 'force', with: null, on: { hand: 0 }, dir: [0, 0, -1], size: 1 }, for: 9000 } } : {}) })).join(' ')).join('\n    '),
  '18ㄴ당김': () => [[0, 0], [90, 0], [0, 60]].map(([arm, sick]) => { const w = world([man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0], { strong: 7 })], [{ kind: '빵', n: 3, at: { p: [0, 0, 0] } }], { 1: [[grip([0, 0, 0], '빵', 3), rest(9000)]], 2: [[rest(3), grip([-0.4, 0.93, 0.3], '빵', 3), rest(30), tug(), rest(9)]] }); w.run(10); if (arm) w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', arm]], 0); if (sick) w.bench.sub.submit([['bodies.ail', w.k(1), sick]], 0); w.run(40); return `팔 ${arm} 앓음 ${sick}: 쥔 이 ${J(w.show('빵')[0][1].hand)}`; }).join(' · '),
  '18ㄷ': () => [10, 14, 22, 40].map((v) => `바람 ${v}: 혼자 ${held('덮개', v)} 둘 ${held('덮개', v, { n: 2 })}`).join(' · '),
  '18ㄹ': () => [5, 6, 6.4, 6.6, 8].map((v) => `바람 ${v}: 돛 ${held('돛', v)}`).join(' · ') + ' · 센 바람 22 를 44분 동안 맞은 덮개 ' + held('덮개', 22, { sec: 2500 }) + ' 45분 넘게 ' + held('덮개', 22, { sec: 2700 }),
  '19ㄱ': () => [0.0001, 0.0004, 0.002, 0.008].map((slope) => moor({ slope })).join('\n    '),
  '19ㄱ물 붇기': () => [0, 1].map((again) => { const K = { 기둥: { mat: '돌', parts: [{ rod: [[0, -2, 0], [0, 1.6, 0]], r: 0.06 }] }, 끈: { ...tools.kinds.끈, mat: '질긴것' } }, w = scene([{ kind: '기둥', at: { p: [1.2, 0, 0] } }, { kind: '통나무', at: { p: [2.8, -0.32, 0], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }, { kind: '끈', at: { p: [-1, 0, 0] } }], { ground: brook(130), more: { ...slopes(0.0004, 1), kinds: K, mats: { 뜬것: { dens: 500, hard: 3e7, hold: 34e6, stiff: 9e9 }, 질긴것: { dens: 500, hard: 8e6, soft: 1 } }, truth: { 끈: { tie: 1000 } } } }), o = w.find('통나무'), a = w.find('기둥'), r = w.find('끈'), h = -0.2;
    w.bench.sub.submit([['things.move', r.k, 1, r.at, { hung: a.k, on: a.k, p: [0.06, h, 0] }], ['joins.tie', { a: a.k, pa: [0.06, h, 0], b: o.k, pb: [0, 0.1, at(w, o, [0, 0.1, 1.4])[0] < 2 ? 1.4 : -1.4], by: { k: r.k, turns: 6 }, firm: 0.7 }]], 0);
    const see = () => { if (!w.T.of(o.k)) return '떠나감'; const b = w.T.boxes(o.k, w.own.time.read.now())[0], ax = [b.u, b.v, b.w][b.h.indexOf(Math.max(...b.h))]; return `물 ${r2(w.own.ground.read.run(3, 0)[1])}m/s ${Math.round((Math.atan2(Math.abs(ax[2]), Math.abs(ax[0])) * 180) / Math.PI)}도 미는 힘 ${Math.round(w.bench.from.currents(o.k, 0).reduce((s, [, f]) => s + Math.hypot(f[0], f[2]), 0))}N`; };
    w.run(300); const L = [see()]; w.own.sky.do.turn({ now: '비', rain: 40 }); for (let i = 0; i < 3; i++) { w.run(600); L.push(see()); if (again && i === 1 && w.T.of(o.k)) { /* 건드려 다시 세게 한다 */ w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { ...w.T.of(o.k).at }]], 0); L.push('(건드림)'); } } return L.join(' → '); }).join('\n    '),
  '19ㄴ': () => moor({ flat: ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0)) }),
  '19ㄹ': () => [0.0001, 0.0004, 0.002].map((slope) => moor({ slope, sec: [1, 60, 61, 62, 63, 65, 70, 120] })).join('\n    ') + '\n    느슨한 매듭 ' + moor({ firm: 0.3, slope: 0.0001 }),
  '19ㄷ': () => moor({ rope: '노끈', firm: 0.7 }) + '\n    안 묶음 ' + moor({ tie: 0 }),
  '19ㅁ': () => ['긴널', '뗏목'].map((kind) => kind + ' ' + moor({ kind, y: -0.26 })).join('\n    '),
  '19ㅂ': () => '고인 물에 바람 14: ' + moor({ flat: ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0)), wind: 14 }) + '\n    안 묶고 바람 14: ' + moor({ tie: 0, flat: ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0)), wind: 14 }),
};
kinds.덮는옷 = { mat: '천', parts: [{ block: [0, 0.005, 0], h: [0.45, 0.005, 0.85] }], fill: 1 };
for (const k of process.argv.slice(2)) { const t = Date.now(); try { console.log(`${k} | ${S[k]()}  (${Math.round((Date.now() - t) / 100) / 10}초)`); } catch (e) { console.log(k, '| 멈춤', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join(' ')); } }
