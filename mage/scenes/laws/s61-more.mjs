// 카드 189 · 190 · 191. 거르는 줄마다 한 장면
import { live, film, wets, box, ground, man, cell, go, scene } from './s61-kit.mjs';
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname,
  Y = await import(E + '/test/yard.js');
const sum = (L) => L.reduce((a, b) => a + b, 0),
  one = (x, z) => x > 0 && x < 0.5 && z > 0 && z < 0.5,
  C = cell(0.25, 0.25),
  hole = ground((x, z) => (one(x, z) ? -100 : 0)),
  body = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 },
  pond = (cm) => ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -100 : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? cm : 0));
go({
  얕은물: () => [0.5, 0.9, 1.1, 1.5, 3].map((kg) => { const w = live([{ kind: '큰천', at: { p: [0.25, -1, 0.25] } }], { sec: 0, g: hole }); w.own.ground.do.pour(C, kg); w.run(1810); return [kg + 'kg (' + kg * 4 + 'mm)', '천', wets(w, '큰천')[0], '칸에 남음 kg', w.own.ground.read.depth(C) * 250]; }),
  적은담긴물: () => [0.03, 0.049, 0.051, 0.1].map((n) => { const w = live([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }, { kind: '천', at: { in: 0 } }], { sec: 610 }); return [n, '천', wets(w, '천')[0]]; }),
  키: () => [0.02, 0.1, 0.5, 1.2].map((h) => { const w = live([{ kind: '기둥', at: { p: [0.25, -1, 0.25] } }], { sec: 3 * 3600, g: pond(1), kinds: { 기둥: box('나무', [0.05, h, 0.05]) } }); return ['키 ' + 2 * h, '물 1cm에서 젖은 몫', w.find('기둥').s.wet ?? 0]; }),
  산몸: () => [1, 0].map((alive) => { const kg = 1.25, w = live([{ kind: '쪽', at: { p: [0.25, -1, 0.43] } }], { sec: 0, g: hole, people: [man(1, [0.25, -1, 0.15], { body })], kinds: { 쪽: box('천', [0.15, 0.03, 0.06]) } }); if (!alive) w.own.bodies.do.die(w.k(1), w.own.time.read.now(), '감사'); w.own.ground.do.pour(C, kg); w.run(610); return [(alive ? '산 몸 ' : '죽은 몸 ') + kg + 'kg', '몸', film(w, w.T.of(w.k(1))), '천', wets(w, '쪽')[0], '다 머금으면', w.T.sips(w.find('쪽').k), '남음', w.own.ground.read.depth(C) * 250]; }),
  선널: () => ['누움', '세움'].map((n) => { const q = n === '세움' ? { q: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] } : {}, w = live([{ kind: '긴널', at: { p: [0.25, -1 + (n === '세움' ? 0.5 : 0), 0.25], ...q } }], { sec: 610, g: pond(40), kinds: { 긴널: box('돌섞인나무', [0.3, 0.02, 0.5]) }, mats: { 돌섞인나무: { dens: 2000, c: 1000, lead: 1, sip: 0.35, wick: 0.0033, hard: 3e7, hold: 3e7, stiff: 9e9 } } }), o = w.find('긴널'), b = w.T.boxes(o.k, 0)[0]; return [n, '밑 ~ 위', b.c[1] - b.e[1], b.c[1] + b.e[1], '물낯', w.own.ground.read.level(0.25, 0.25), '젖은 몫', o.s.wet ?? 0]; }),
  웅덩이비: () => [0, 1].map((dry) => { const w = live([{ kind: '큰천', at: { p: [0.25, dry ? 0 : -1, 0.25] } }], { sec: 3 * 3600, rain: 5, g: dry ? ground() : ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -100 : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? 1 : 0)), tight: 0 }); return [dry ? '맨땅에서 비' : '얕은 웅덩이에서 비', '젖은 몫', w.find('큰천').s.wet, '물 깊이', w.own.ground.read.depth(C)]; }),
  짚통: () => { const w = live([{ kind: '짚통', at: { p: [0, 0, 0] } }, { kind: '천', at: { in: 0 } }, { kind: '물', n: 60, at: { p: [0, 1, 0] } }], { sec: 5 }); return { 천: wets(w, '천')[0], 짚통: wets(w, '짚통')[0], '짚통이 다 머금으면': w.T.sips(w.find('짚통').k), 땅: w.own.ground.read.total() }; },
  // 비를 맞는 사람이 옷을 한 벌 · 네 벌 입었다. 열 분에 10mm/h. 몸 위에서 본 넓이는 0.12㎡
  겹옷: () => [1, 4].map((n) => { const w = live(Array.from({ length: n }, () => ({ kind: '옷', at: { p: [3, 0, 3] } })), { sec: 0, rain: 10, people: [man(1, [0, 0, 0], { body })] }); for (const o of w.T.all().filter((x) => x.kind === '옷')) w.bench.sub.submit([['things.move', o.k, 1, o.at, { worn: w.k(1), i: 0 }]], 0, '감사'); w.run(610); return [n + '벌', wets(w, '옷'), '몸', film(w, w.T.of(w.k(1))), '합', sum(wets(w, '옷')) + film(w, w.T.of(w.k(1)))]; }),
  // 때 묻은 옷과 깨끗한 옷을 한 그릇에서 빤다
  빨래: () => { const w = Y.live(Y.yard('brook', { first: [{ kind: '양동이', at: { p: [0, 0, 0] } }, { kind: '개울물', n: 1.4, at: { in: 0 } }, { kind: '재', n: 0.15, at: { in: 0 } }, { kind: '옷', n: 1, marks: { soil: 1 }, at: { in: 0 } }, { kind: '옷', n: 1, at: { in: 0 } }] }), { plans: {} }), T = w.bench.own.things.read, L = () => T.all().filter((o) => o.kind === '옷').map((o) => [o.marks ?? {}, (o.s.wet ?? 0) * T.sips(o.k), o.s.work ?? {}]), W = () => T.all().filter((o) => o.kind === '개울물').map((o) => o.n); w.bench.sub.submit([['things.turn', T.all().find((o) => o.kind === '옷' && o.marks?.soil).k, { work: { rub: 6e4 } }]], 0, '감사'); w.run(1); const a = L(), b = W(); w.run(1200); return ['1초 뒤', a, b, '스무 분 뒤', L(), W()]; },
});
