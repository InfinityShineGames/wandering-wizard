// 카드 191. 떨어지는 물
import { live, film, wets, ground, man, r, go } from './s61-kit.mjs';
const sum = (L) => L.reduce((a, b) => a + b, 0),
  pour = (n, y = 1, p = [0, 0]) => ({ kind: '물', n, at: { p: [p[0], y, p[1]] } }),
  run = (first, n, x = {}) => live([...first, pour(n, x.y, x.p)], { sec: 5, ...x }),
  body = { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } };
go({
  포갠: () => [0.05, 0.5, 1, 3, 10].map((n) => { const w = run([0, 1, 2].map((i) => ({ kind: '천', at: { p: [0, 0.02 * i, 0] } })), n); return [n + 'kg', '밑에서부터', w.T.all().filter((o) => o.kind === '천').sort((a, b) => a.at.p[1] - b.at.p[1]).map((o) => film(w, o)), '땅', w.own.ground.read.total(), '어긋난', w.even()]; }),
  '비로 포갠': () => { const w = live([0, 1, 2].map((i) => ({ kind: '천', at: { p: [0, 0.02 * i, 0] } })), { sec: 1210, rain: 10 }); return w.T.all().filter((o) => o.kind === '천').sort((a, b) => a.at.p[1] - b.at.p[1]).map((o) => film(w, o)); },
  막힌낯: () => ['널', '흙널', '돌널', '쇠널', '밀랍널'].map((k) => { const w = run([{ kind: k, at: { p: [0, 0, 0] } }], 5); return [k, wets(w, k)[0], '낯에 2.7mm 면 0.864', '땅', w.own.ground.read.total(), w.even()]; }),
  더미: () => [['재', {}], ['밀가루', {}], ['재', { shape: [{ block: [0, 0.03, 0], h: [0.1, 0.03, 0.1], fill: 1 }] }]].map(([kind, x]) => { const w = run([{ kind, n: x.shape ? 1 : 2, ...x, at: { p: [0, 0, 0] } }], 1); return [kind + (x.shape ? ' 덩이' : ' 더미'), wets(w, kind), '땅', w.own.ground.read.total()]; }),
  담긴것: () => ['짚통', '통'].map((k) => { const w = run([{ kind: k, at: { p: [0, 0, 0] } }, { kind: '천', at: { in: 0 } }], 3, { sec: 5 }), a = wets(w, '천')[0]; w.run(1200); return [k, '천 5초', a, '천 스무 분', wets(w, '천')[0], '통', wets(w, k)[0], '땅', w.own.ground.read.total()]; }),
  곁: () => [0, 0.6].map((h) => { const w = run([{ kind: '상', at: { p: [-0.6, 0, 0] } }, { kind: '천', at: { p: [h ? -0.35 : 0.28, h, 0] } }], 2, { p: [h ? -0.05 : -0.05, 0], y: 1.5 }); return [h ? '상 위' : '땅', wets(w, '천')[0], w.T.at(w.find('천').k, 0).p]; }),
  // 몸: 어른 · 아이 · 산 것 · 죽은 것, 입은 옷
  몸: () => [['어른', 1.7, 63, 1], ['아이', 1.0, 16, 1], ['죽은 어른', 1.7, 63, 0]].map(([n, tall, kg, alive]) => { const w = live([], { sec: 0, people: [man(1, [0, 0, 0], { tall, kg, ...body })] }); if (!alive) w.own.bodies.do.die(w.k(1), w.own.time.read.now(), '감사'); return [n, ...[0.1, 1, 10].map((q) => { w.bench.sub.submit([['things.gain', { kind: '물', n: q }, { p: [0, 2.2, 0] }, '하늘이 내림']], 0, '감사'); w.run(5); return [q + 'kg', film(w, w.T.of(w.k(1)))]; }), '땅', w.own.ground.read.total(), w.even()]; }),
  달걀: () => [0.001, 0.1].map((n) => { const w = run([{ kind: '달걀', at: { p: [0, 0, 0] } }], n); return [n, wets(w, '달걀')[0], '다 머금으면', w.T.sips(w.find('달걀').k)]; }),
  달군돌: () => [0, 0.05, 0.5, 5, 50].map((n) => { const w = n ? run([{ kind: '돌널', at: { p: [0, 0, 0] } }], n, { S: [{ heat: 500 }], sec: 3 }) : live([{ kind: '돌널', at: { p: [0, 0, 0] } }], { S: [{ heat: 500 }], sec: 3 }); return [n, '온도', w.find('돌널').s.heat, '김', w.out()['마름'] ?? 0, '땅', w.own.ground.read.total(), w.even()]; }),
  // 비 · 쏟음이 같은 무더기를 어떻게 세나
  무더기: () => [1, 10].map((n) => ['널 ' + n + '장', '쏟음 100kg', sum(wets(run([{ kind: '널', n, at: { p: [0, 0, 0] } }], 100), '널')), '비 10mm/h 열 분', sum(wets(live([{ kind: '널', n, at: { p: [0, 0, 0] } }], { sec: 610, rain: 10 }), '널'))]),
});
