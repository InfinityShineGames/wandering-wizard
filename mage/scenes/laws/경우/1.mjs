// 1 지닌 것
import { live, go, all, heat, pos, submit, box, tub, man, body, inside, bod, r, now } from './lib.mjs';
const pail = { 양동이꼴: { mat: '나무', holds: 9, opens: 1, parts: tub([0.12, 0.13, 0.12], 0.008) }, 쇠통: { mat: '쇠', holds: 9, opens: 1, parts: tub([0.12, 0.13, 0.12], 0.004) }, 큰통: { mat: '나무', holds: 60, opens: 1, parts: tub([0.4, 0.3, 0.4], 0.02) }, 흙솥: { mat: '질그릇', holds: 9, opens: 1, parts: tub([0.12, 0.13, 0.12], 0.008) } };
const FLOW = { 물: { mat: '물', flows: 1 } };
const pour = (name, T0, liq, T1, kg, sec) => {
  const w = live([{ kind: name, at: { p: [0, 0, 0] } }, { kind: liq, n: kg, at: { p: [0, 0.6, 0] } }], { S: [{ heat: T0, core: T0 }, { heat: T1, core: T1 }], T: 10, kinds: pail });
  const v = all(w, name)[0], c = w.T.warmth(v.k), m = kg * (liq === '물' ? 4190 : w.T.warmth(all(w, liq)[0].k) / kg), want = (c * T0 + m * T1) / (c + m);
  const L = [];
  for (const s of sec) { w.run(s); const q = all(w, liq)[0]; L.push([s + '초 더', '물', q && [q.n, heat(w, q, 10), q.at.in !== undefined ? '안' : '밖'], '그릇', heat(w, v, 10)]); }
  return { 그릇kg: w.T.kg(v.k), 식: want, L };
};
go({
  섞임: () => [pour('양동이꼴', 10, '물', 90, 2, [1, 1, 60, 120]), pour('쇠통', 10, '물', 90, 2, [1, 1, 60, 120]), pour('흙솥', 10, '국', 90, 2, [1, 1, 60, 120]), pour('흙솥', 400, '물', 10, 2, [1, 1, 60, 120])],
  // 가루에 물과 달걀을 넣고 이긴다. 이기는 일은 손이 내는 것과 같은 자리(work.knead)에 바로 준다. 물은 앞에나 뒤에
  이김: () => [['밀', 0, 0.45, ['물먼저', '물나중']], ['메밀', 1, 0.4, ['물먼저']]].flatMap(([f, eggs, water, Q]) => Q.map((how) => {
    const w = live([{ kind: '흙솥', at: { p: [0, 0, 0] } }, { kind: f, n: 0.8, at: { in: 0 } }, ...Array.from({ length: eggs }, () => ({ kind: '달걀', at: { p: [0, 0.6, 0] } })), { kind: '물', n: water, at: how === '물먼저' ? { in: 0 } : { in: 2 + eggs + 1 } }, { kind: '쇠통', at: { p: [3, 0, 0] } }], { S: [{}, { fine: 60000 }], kinds: { ...pail, ...FLOW } });
    const o = () => all(w, f).sort((a, b) => b.n - a.n)[0], knead = (J) => { for (let i = 0; i < 20; i++) { submit(w, [['things.turn', o().k, { work: { knead: J / 20 } }]]); w.run(1); } };
    const sums = () => w.T.all().filter((x) => ['달걀', f, '물'].includes(x.kind)).map((x) => inside(w, x)).reduce((a, q) => ({ 물: a.물 + (q.물 ?? 0), 단백질: a.단백질 + (q.단백질 ?? 0) }), { 물: 0, 단백질: 0 });
    w.run(2); const was = sums(); if (how === '물나중') { knead(200); const q = all(w, '물')[0]; if (q) submit(w, [['things.move', q.k, q.n, q.at, { in: all(w, '흙솥')[0].k }]]); }
    knead(3000); const q = inside(w, o());
    return { 가루: f, 달걀: eggs, how, 덩이: q.kg, 물: q.물, 단백질: q.단백질, 앞의합: was, 뒤의합: sums(), 달걀남음: all(w, '달걀').length, 물남음: all(w, '물').map((x) => x.n), 모양: !!o().shape };
  })),
  // 같은 통에서 찬 물과 더운 물, 찬 국과 더운 국이 만난다. 담긴 채로
  둘섞임: () => ['물', '국'].map((q) => { const w = live([{ kind: '쇠통', at: { p: [0, 0, 0] } }, { kind: '쇠통', at: { p: [1, 0, 0] } }, { kind: q, n: 1, at: { in: 0 } }, { kind: q, n: 3, at: { in: 1 } }], { S: [{ heat: 10 }, {}, { heat: 10 }, { heat: 90 }], T: 10, kinds: pail }), [a, b] = all(w, q), v = all(w, '쇠통')[0]; submit(w, [['things.move', b.k, 3, b.at, { in: v.k }]]); const c = all(w, q); const T0 = c.map((o) => [o.n, heat(w, o, 10)]); w.run(65); return { q, 섞은즉시: T0, 식: (10 + 270) / 4, 한분뒤: all(w, q).map((o) => [o.n, heat(w, o, 10)]), 통: heat(w, v, 10) }; }),
  // 물 1.5L 를 뱃속에 넣고 일곱 시간. 그 뒤 요강에 본다
  몸: () => [['아이', 15, 1.0], ['어른', 63, 1.7]].map(([n, kg, tall]) => {
    const w = live([{ kind: '물', n: 1.5, at: { p: [4, 0.5, 0] } }, { kind: '요강', at: { p: [0.2, 0, 0] } }], { h: 8, T: 24, people: [man(1, [0, 0, 0], { kg, tall, age: kg < 30 ? 4 : 30, body: { ...body, thirst: 40 } })], plans: { 1: [[{ act: { do: 'rest' }, for: 7 * 3600 - 5 }], [{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }]] } }), k = w.k(1), q = all(w, '물')[0], b = () => bod(w, 1).g;
    const W = () => ({ 몸: w.T.dry(k), 배: w.T.gut(k).reduce((s, o) => s + w.T.kg(o.k), 0), 요강: w.T.in(all(w, '요강')[0].k).reduce((s, o) => s + w.T.kg(o.k), 0), 겉물: w.T.kg(k) - w.T.dry(k), 목마름: b().thirst, 오줌: b().full, 바깥: { ...w.out() } });
    submit(w, [['things.move', q.k, 1.5, q.at, { gut: k }]]); const a = W(); w.run(7 * 3600 - 10); const m = W(); w.run(300); return { n, a, 일곱시간: m, 본뒤: W() };
  }),
  // 물 1L 를 마른 것 셋이 나눠 받는다. 차례를 바꾼다
  나눔: () => [['큰통', '옷', [0, 1, 2]], ['큰통', '옷', [2, 1, 0]], ['흙솥', '짚뭉치', [0, 1, 2]]].map(([pot, cloth, ord]) => {
    const S = [0, 0.3, 0.6], w = live([{ kind: pot, at: { p: [0, 0, 0] } }, { kind: '물', n: 1, at: { in: 0 } }, ...ord.map(() => ({ kind: cloth, at: { in: 0 } }))], { S: [{}, {}, ...ord.map((i) => (S[i] ? { wet: S[i] } : {}))], kinds: { ...pail, 짚뭉치: box('마른풀', [0.08, 0.04, 0.08]) } });
    const f = () => all(w, cloth).map((o) => [w.T.of(o.k).s.wet ?? 0, (w.T.of(o.k).s.wet ?? 0) * w.T.sips(o.k)]), sea = () => all(w, '물').reduce((s, o) => s + o.n, 0), a = f(), s0 = sea(); w.run(605); const c = f();
    return { pot, cloth, 앞: a, 앞물: s0, 뒤: c, 남은물: sea(), 합의차: sea() + c.reduce((s, x) => s + x[1], 0) - s0 - a.reduce((s, x) => s + x[1], 0), 하늘로: w.out()['마름'] ?? 0 };
  }),
  // 빈 통을 기울이고, 빈 배로 볼일을 본다. 짝: 물 든 통
  없음: () => [0, 2].map((n) => { const w = live([{ kind: '양동이꼴', at: { p: [1, 0, 0] } }, { kind: '흙솥', at: { p: [2, 0, 0] } }, ...(n ? [{ kind: '물', n, at: { in: 0 } }, { kind: '물', n, at: { in: 1 } }] : [])], { kinds: pail, people: [man(1, [0, 0, 0], { body })], plans: { 1: [[{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }]] } }), kg = () => [w.T.total(), w.own.ground.read.total(), w.own.sky?.read?.total?.() ?? 0]; const a = kg(); for (const k of ['양동이꼴', '흙솥']) { const o = all(w, k)[0]; submit(w, [['things.move', o.k, 1, o.at, { p: [o.at.p[0], 0.15, 0], q: [0, 0, 0.7071068, 0.7071068] }]]); } w.run(40); return { 물: n, 앞: a, 뒤: kg(), 바깥: { ...w.out() }, 그릇의물: all(w, '물').map((o) => [o.n, o.at.in !== undefined]) }; }),
});
