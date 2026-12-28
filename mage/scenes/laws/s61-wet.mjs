// 카드 189 · 190. 받는 만큼과 나누기
import { live, film, wets, cut, box, ground, man, cell, r, go, tub } from './s61-kit.mjs';
const sum = (L) => L.reduce((a, b) => a + b, 0),
  pit = (cm, h = 2) => ground((x, z) => (Math.abs(x) < h && Math.abs(z) < h ? -30 : 0), (x, z) => (Math.abs(x) < h && Math.abs(z) < h ? cm : 0)),
  tubOf = (n, L) => [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }, ...L.map((k) => ({ ...(typeof k === 'string' ? { kind: k } : k), at: { in: 0 } }))];
const 살 = { of: { 물: 0.7, 전분: 0.3 }, leak: 1 };
go({
  // 같은 나무 널이 열 분 동안: 비 · 담긴 물 · 고인 물 · 한 번에 쏟은 물
  길넷: () => ({
    담긴물: wets(live(tubOf(40, ['널']), { sec: 610 }), '널'), 고인물: wets(live([{ kind: '널', at: { p: [0.25, -0.3, 0.25] } }], { sec: 610, g: pit(25) }), '널'),
    센비: wets(live([{ kind: '널', at: { p: [0, 0, 0] } }], { sec: 610, rain: 60 }), '널'), 쏟음1초: wets(live([{ kind: '널', at: { p: [0, 0, 0] } }, { kind: '물', n: 40, at: { p: [0, 0.6, 0] } }], { sec: 3 }), '널'),
  }),
  // 10kg 을 한 번에, 1kg 씩 열 번(2초 사이), 0.1kg 씩 백 번. 나무 널이 받은 물
  나눠붓기: () => [1, 2, 10, 40].map((n) => { const w = live([{ kind: '널', at: { p: [0, 0, 0] } }], { sec: 0 }); for (let i = 0; i < n; i++) { w.bench.sub.submit([['things.gain', { kind: '물', n: 10 / n }, { p: [0, 0.5, 0] }, '하늘이 내림']], 0, '감사'); w.run(1); } w.run(2); return [n + '번', wets(w, '널')[0], '걸린 초', n + 2, '다 머금으면', w.T.sips(w.find('널').k)]; }),
  // 겉과 틈의 물이 두께를 읽나
  두께: () => [0.005, 0.02, 0.05, 0.2].map((h) => { const w = live([{ kind: '것', at: { p: [0.25, -0.9, 0.25] } }], { sec: 610, g: ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -90 : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? 80 : 0)), kinds: { 것: { mat: '나무', parts: [{ block: [0, h, 0], h: [h, h, h], fill: 2.2 }] } } }), o = w.find('것'); return ['반두께 ' + h, '젖은 몫', o.s.wet, 'kg', film(w, o), '겉 1㎡마다', film(w, o) / (24 * h * h)]; }),
  // 마른 뿌리가 도로 품기: 두께와 조각 수
  조각수: () => [0.01, 0.03].map((h) => ['반두께 ' + h, ...[1, 2, 3].map((n) => { const w = live(tubOf(20, [{ kind: '뿌리' }]), { S: [{}, {}, { sere: 0.8 }], sec: 1210, kinds: { 뿌리: cut('날것', [h, h, h], n) }, truth: { 뿌리: 살 } }); return ['상자 ' + n ** 3, '남은 마름', w.find('뿌리').s.sere]; })]),
  // 세운 널과 누운 널. 5cm 물에 섬 · 비 맞음
  세움: () => { const Q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2], k = { 긴널: box('나무', [0.3, 0.02, 0.5]) }; return ['누움', '세움'].map((n) => { const q = n === '세움' ? { q: Q } : {}, y = n === '세움' ? 0.5 : 0, A = live([{ kind: '긴널', at: { p: [0.25, -0.3 + y, 0.25], ...q } }], { sec: 610, g: pit(5), kinds: k }), B = live([{ kind: '긴널', at: { p: [0, y, 0], ...q } }], { sec: 610, rain: 5, kinds: k }), z = (w) => w.T.boxes(w.find('긴널').k, 0).map((b) => b.c[1] + b.e[1]); return [n, '5cm 물에서 젖은 몫', A.find('긴널').s.wet, '윗낯 높이', z(A), '비로 받은 kg', wets(B, '긴널')[0], z(B)]; }); },
  빠르기: () => [0, 0.005, 0.05, 0.5, 5].map((dry) => { const w = live(tubOf(40, ['젖널']), { sec: 610, kinds: { 젖널: box('시험', [0.3, 0.02, 0.2]) }, mats: undefined, truth: {}, ...((m) => ({ mats: { 시험: m } }))({ dens: 560, c: 1700, lead: 0.12, sip: 0.35, dry, hard: 3e7, hold: 3e7, stiff: 9e9 }) }); return [dry, w.find('젖널').s.wet ?? 0]; }),
  // 190. 천 셋이 물을 나눈다. 넣은 차례를 바꾼다
  셋: () => [0.1, 1, 10].flatMap((n) => [['천', '솜', '큰천'], ['큰천', '천', '솜']].map((L) => { const w = live(tubOf(n, L), { sec: 610 }); return [n + 'L ' + L.join(), Object.fromEntries(['천', '솜', '큰천'].map((k) => [k, wets(w, k)[0]])), '남은 물', sum(w.T.all().filter((o) => o.kind === '물').map((o) => o.n)), '어긋난 kg', w.even()]; })),
  여럿: () => [1, 4, 16].map((n) => { const w = live(tubOf(1, Array(n).fill('천')), { sec: 610 }), u = live(tubOf(1, [{ kind: '천', n }]), { sec: 610 }); return [n + '장', '따로', sum(wets(w, '천')), '한 무더기', sum(wets(u, '천'))]; }),
  // 산 몸과 죽은 몸이 천과 같은 칸에 있다. 물 0.5kg(2mm)
  산몸: () => [1, 0].map((alive) => { const w = live([{ kind: '큰천', at: { p: [0.25, -0.3, 0.25] } }], { sec: 0, g: pit(0, 0.5), people: [man(1, [0.25, -0.3, 0.25], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })] }); if (!alive) w.own.bodies.do.die(w.k(1), w.own.time.read.now(), '감사'); w.own.ground.do.pour(cell(0.25, 0.25), 4); const a = w.own.ground.read.depth(cell(0.25, 0.25)); w.run(610); return [alive ? '산 몸' : '죽은 몸', '물 깊이 m', a, '몸이 받은 kg', film(w, w.T.of(w.k(1))), '천이 받은 kg', wets(w, '큰천')[0], '칸에 남음', w.own.ground.read.depth(cell(0.25, 0.25)), w.even()]; }),
  // 가루 둘을 한 그릇에서 함께 치댄다. 물 0.3kg
  치대기: () => [['밀가루', '메밀가루'], ['메밀가루', '밀가루']].map((L) => { const w = live([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: 0.3, at: { in: 0 } }, ...L.map((kind) => ({ kind, n: 1, at: { in: 0 } }))], { sec: 0 }); const g = (k) => ['things.turn', w.find(k).k, { work: { knead: 5e3 } }]; const no = ['밀가루', '메밀가루'].map((k) => [k, w.find(k).k]); w.bench.sub.submit(L.map(g), 0, '감사'); w.run(1); return ['번호 앞선 것 ' + no.sort((a, b) => a[1] - b[1])[0][0], Object.fromEntries(['밀가루', '메밀가루'].map((k) => [k, w.T.all().filter((o) => o.kind === k).map((o) => ({ kg: w.T.kg(o.k), 든물: w.T.damp(o.k) * o.n * w.T.form(o.k).kg }))])), '남은 물', sum(w.T.all().filter((o) => o.kind === '물').map((o) => o.n))]; }),
  // 한 그릇에 물 두 가지
  두물: () => [['물', '찻물'], ['찻물', '물']].map((L) => { const w = live([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: L[0], n: L[0] === '물' ? 0.1 : 2, at: { in: 0 } }, { kind: L[1], n: L[1] === '물' ? 0.1 : 2, at: { in: 0 } }, { kind: '큰천', at: { in: 0 } }], { sec: 610 }); return [L.join(' 먼저, '), '천', wets(w, '큰천')[0], Object.fromEntries(['물', '찻물'].map((k) => [k, sum(w.T.all().filter((o) => o.kind === k).map((o) => o.n))]))]; }),
  // 2m 웅덩이(칸 열여섯, 물 1cm = 40kg)에 큰 천 한 장과 작은 천 열여섯
  넓은천: () => { const g = pit(1, 1), A = live([{ kind: '홑청', at: { p: [0.01, -0.3, 0.01] } }], { sec: 610, g, kinds: { 홑청: box('천', [0.98, 0.005, 0.98]) } }), B = live([-0.75, -0.25, 0.25, 0.75].flatMap((x) => [-0.75, -0.25, 0.25, 0.75].map((z) => ({ kind: '쪽', at: { p: [x, -0.3, z] } }))), { sec: 610, g, kinds: { 쪽: box('천', [0.245, 0.005, 0.245]) } }); return { 한장: sum(wets(A, '홑청')), 다머금으면: A.T.sips(A.find('홑청').k), 열여섯장: sum(wets(B, '쪽')) }; },
  // 비: 포갠 천 셋과 물의 합. 열 분에 10mm/h
  비의합: () => { const out = (first) => { const w = live(first, { sec: 1810, rain: 10 }), o = w.out(); return { 내린kg: o['하늘이 내림'], 천: wets(w, '천'), 땅: w.own.ground.read.total(), 어긋난: w.even() }; }; return { 빈땅: out([]), 포갠셋: out([0, 1, 2].map((i) => ({ kind: '천', at: { p: [0, 0.02 * i, 0] } }))), 스무장: ((x) => ({ ...x, 천: sum(x.천) }))(out(Array.from({ length: 40 }, (_, i) => ({ kind: '천', at: { p: [-3 + (i % 8) * 0.7, 0, -2 + Math.floor(i / 8) * 0.7] } })))) }; },
  // 달군 돌이 비를 맞나
  뜨거운비: () => [0, 60].map((rain) => { const w = live([{ kind: '돌널', at: { p: [0, 0, 0] } }], { S: [{ heat: 500 }], sec: 600, rain }), L = []; for (let i = 0; i < 3; i++) { L.push(w.find('돌널').s.heat); w.run(600); } return ['비 ' + rain + 'mm', L]; }),
  달림: () => { const w = live([{ kind: '달걀', at: { p: [1, 0, 0] } }], { sec: 0, rain: 10 }); w.own.things.do.gain({ kind: '달걀', n: 1, s: {} }, { twig: 77, p: [0, 1, 0] }, 991); w.run(1210); return w.T.all().filter((o) => o.kind === '달걀').map((o) => [o.at.twig ? '달린 것' : '땅의 것', o.s.wet ?? 0]); },
});
