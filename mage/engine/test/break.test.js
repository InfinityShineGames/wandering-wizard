// 깨짐. 떨어지든 맞든 휘두르든 식 하나다: 둘 가운데 무른 쪽이 눌리며 삼키고, 남은 힘이 재질의 세기와 두께와 모양을 넘으면 깨진다. 강가의 진짜 재질과 모양으로 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, grip, rest, force, lay, tub } from './kit.js';
import { more } from './tools.js';
import { load } from '../0-land/load.js';
import { cracks, dents } from '../0-kernel/harm.js';
import { cleave, crumbs, longOf } from '../0-kernel/cleave.js';
import { wallsOf } from '../0-kernel/walls.js';
import { boxOf, volumeOf } from '../0-kernel/shape.js';
const L = load('river'),
  slab = { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.8, 0.15, 0.8] }] };
// 강가의 물건들을 시험 땅에 들인다
const bring = (kinds, x = {}) => ({ ...more, kinds: { ...more.kinds, 판돌: slab, ...Object.fromEntries(kinds.map((k) => [k, L.known.kinds[k]])), ...x }, mats: { ...more.mats, ...L.truth.mats }, truth: { ...more.truth, ...Object.fromEntries(kinds.map((k) => [k, L.truth.kinds[k]])) } });
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  broke = (w, kind) => all(w, kind).some((o) => o.marks?.broken);
const fall = (w, kind, p) => {
  const o = all(w, kind)[0],
    t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, { way: [p], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
};
const dropped = (kind, h, on) => {
  const w = world([man(1, [-3, 0, 0])], [...(on ? [{ kind: '판돌', at: { p: [0, 0, 0] } }] : []), { kind, at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring([kind]) });
  fall(w, kind, [0, h + (on ? 0.3 : 0), 0]);
  w.run(4);
  return w;
};
test('질그릇은 2m에서 떨어지면 깨지고 한 뼘에서는 안 깨진다. 바위에는 훨씬 낮게도 깨진다. 나무 그릇은 어디에 떨어져도 멀쩡하다', () => {
  const hit = (kind, h, on) => broke(dropped(kind, h, on), kind);
  for (const kind of ['솥', '요강', '재 단지']) {
    ok.ok(hit(kind, 2), kind);
    ok.ok(!hit(kind, 0.1), kind);
    ok.ok(hit(kind, 0.3, 1), kind + ' 바위');
  }
  for (const on of [0, 1]) ok.ok(!hit('그릇', 3, on), '나무 그릇');
});
test('달걀은 톡 쳐도 깨지고 조개는 바위에 떨어뜨려야 깨진다. 껍데기의 재질과 두께에서 나온다', () => {
  const hit = (kind, h, on) => broke(dropped(kind, h, on), kind);
  ok.ok(hit('달걀', 0.05, 1) && hit('달걀', 2) && !hit('달걀', 0.1));
  ok.ok(hit('조개', 1, 1) && !hit('조개', 1));
  /* 짝: 껍데기가 열 배 두꺼우면 바위에 1m에서 떨어져도 멀쩡하다 */ const w = world([man(1, [-3, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '달걀', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: (() => ((b) => ({ ...b, truth: { ...b.truth, 달걀: { ...b.truth.달걀, rind: { mat: '달걀껍데기', th: 0.0036 } } } }))(bring(['달걀'])))() });
  fall(w, '달걀', [0, 1.3, 0]);
  w.run(4);
  ok.ok(!broke(w, '달걀'));
});
const struck = (tool, { on = '요강', dir = [0, 0, 1], at = [0, 0.13, 0.4], size = 1, sec = 1, who = {}, x = {} } = {}) => {
  const w = world([man(1, [0, 0, 0], who)], [{ kind: on, at: { p: [0, 0, 0.55] } }, ...(tool ? [{ kind: tool, at: { p: [0.3, 0, 0.1] } }] : [])], { 1: [[...(tool ? [grip([0.3, 0, 0.1], tool)] : []), force({ p: [0, 0, 0.55], like: on, at }, dir, size, sec, tool ? { with: 0 } : {}), rest(99)]] }, { more: bring(['요강', '솥'], { 베개: { mat: '천', parts: [{ block: [0, 0.06, 0], h: [0.2, 0.06, 0.15] }], fill: 0.4 }, ...x }) });
  w.run(6);
  return w;
};
test('때린 것이 무엇인지에 따라 항아리가 깨지기도 하고 안 깨지기도 한다. 옆으로 치든 내리치든 같다', () => {
  for (const [dir, at] of [[[0, 0, 1], [0, 0.13, 0.4]], [[0, -1, 0], [0, 0.26, 0.55]]]) {
    ok.ok(broke(struck('망치', { dir, at }), '요강'), '망치 ' + dir);
    ok.ok(!broke(struck('베개', { dir, at }), '요강'), '베개 ' + dir);
  }
  ok.ok(!broke(struck(null), '요강'), '맨손');
  /* 짝: 망치도 가만히 갖다 대면 안 깨진다 */ ok.ok(!broke(struck('망치', { size: 0.004 }), '요강'));
});
test('휘두른 것도 저가 준 만큼 받는다. 요강을 바위에 휘두르면 요강이 깨지고, 짚단에 휘두르면 안 깨진다', () => {
  const run = (on) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: on, at: { p: [0, 0, on === '판돌' ? 1.3 : 0.7] } }, { kind: '요강', at: { p: [0.35, 0, 0.1] } }], { 1: [[grip([0.35, 0, 0.1], '요강'), force({ p: [0, 0, on === '판돌' ? 1.3 : 0.7], like: on, at: [0, 0.2, 0.52] }, [0, -0.3, 1], 0.7, 1, { with: 0 }), rest(99)]] }, { more: bring(['요강'], { 짚단: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }], fill: 0.4 } }) });
    w.run(6);
    return broke(w, '요강');
  };
  ok.ok(run('판돌'));
  ok.ok(!run('짚단'));
});
test('밑이 둥근 판인 그릇은 떨어지면 땅에 앉는다. 앞에서는 밑을 공으로 보아 솥이 18cm 떠서 섰다', () => {
  for (const kind of ['솥', '요강', '양동이', '물통', '대야', '그릇']) {
    const w = dropped(kind, 0.06),
      o = all(w, kind)[0],
      low = Math.min(...w.T.boxes(o.k, w.own.time.read.now()).map((b) => b.c[1] - b.e[1]));
    ok.ok(o.at.p && Math.abs(low) < 0.01, kind + ' ' + low);
  }
});
test('흙벽은 망치 한 번에 안 뚫리고 통나무로 들이받으면 뚫린다. 벽이라서가 아니라 재질과 두께와 때린 것의 무게에서', () => {
  const at = (kind, E, kg, round, thick = 1) => {
    const p = L.known.kinds[kind].parts[0],
      m = L.truth.mats[p.mat];
    return cracks({ E, kg, round, hard: Math.min(m.hard, 3e7), hold: m.hold, stiff: m.stiff, dens: m.dens, th: 2 * p.th * thick, span: Math.min(p.a, p.b) });
  };
  ok.ok(at('앞벽', 55, 2.7, 0.012) < 1);
  ok.ok(at('앞벽', 200, 100, 0.12) > 1);
  /* 짝: 같은 흙벽도 세 배 두꺼우면 그 통나무를 버티고, 절반이면 큰 메 한 번에 뚫린다 */ ok.ok(at('앞벽', 200, 100, 0.12, 3) < 1);
  ok.ok(at('앞벽', 150, 6, 0.03) < 1 && at('앞벽', 150, 6, 0.03, 0.5) > 1);
});
test('맞은 조각이 깨진다. 한쪽만 두꺼운 항아리는 두꺼운 쪽을 치면 멀쩡하고 얇은 쪽을 치면 깨진다', () => {
  const K = L.known.kinds.요강,
    /* 치는 사람은 -z 쪽에 있다 */ half = (side) => ({ mat: K.mat, parts: K.parts.map((p) => (p.plate && p.plate[2] * side > 0.02 ? { ...p, th: p.th * 6 } : p)) }),
    run = (side) => broke(struck('망치', { on: '항아리', size: 0.08, x: { 항아리: half(side) } }), '항아리');
  ok.ok(!run(-1), '앞이 두껍다');
  ok.ok(run(1), '뒤가 두껍다');
});
test('껍데기인지는 이름이 아니라 조각이 이어진 모양에서 나온다. 둥글게 두른 벽은 껍데기, 네모난 상자의 옆은 판이다', () => {
  const pot = wallsOf(L.known.kinds.요강.parts.map(boxOf)),
    side = pot[0];
  ok.ok(Math.abs(side.curve - 0.11) < 0.02 && pot.at(-1).curve === 0 && pot.at(-1).corners.length === 8, JSON.stringify([side, pot.at(-1)]));
  const box = wallsOf([[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => ({ c: [x * 0.2, 0, z * 0.2], h: x ? [0.01, 0.2, 0.2] : [0.2, 0.2, 0.01], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], e: x ? [0.01, 0.2, 0.2] : [0.2, 0.2, 0.01] })));
  ok.ok(box.every((w) => w.curve === 0 && w.corners.length === 2), JSON.stringify(box));
  /* 덩이는 벽이 아니다 */ ok.deepEqual(wallsOf([boxOf({ block: [0, 0, 0], h: [0.1, 0.08, 0.12] })]), [null]);
});
test('물이 가득 든 나무 양동이는 내려놓아도 멀쩡하다. 어깨 높이에서 돌바닥에 떨어뜨리면 깨져 물이 쏟아지고, 무릎 높이나 빈 것이면 멀쩡하다', () => {
  const held = (w) => all(w, '물').reduce((n, o) => n + (o.at.in !== undefined ? o.n : 0), 0),
    B = (first, plans, people = [man(1, [0, 0, 0])]) => world(people, first, plans, { more: bring(['양동이']) }),
    a = B([{ kind: '양동이', at: { p: [0, 0, 0.5] } }, { kind: '물', n: 11, at: { in: 0 } }], { 1: [[grip([0, 0, 0.5], '양동이'), rest(3), lay(0, { p: [0, 0, 0.6] }), rest(99)]] });
  a.run(12);
  ok.ok(all(a, '양동이')[0].at.p && !broke(a, '양동이') && held(a) === 11, JSON.stringify(all(a, '양동이')[0].at));
  const down = (h, water) => {
    const w = B([{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [2, 0, 0] } }, ...(water ? [{ kind: '물', n: water, at: { in: 1 } }] : [])], { 1: [[rest(99)]] }, [man(1, [-3, 0, 0])]);
    fall(w, '양동이', [0, 0.3 + h, 0]);
    w.run(5);
    return w;
  };
  const b = down(1.45, 11);
  ok.ok(broke(b, '양동이') && held(b) < 5, '' + held(b));
  ok.ok(!broke(down(0.4, 11), '양동이') && !broke(down(1.45, 0), '양동이'));
});
test('깔개 위에 떨어진 솥은 깔개가 두꺼울수록 높은 데서야 깨진다. 얇은 깔개는 다 눌리고 밑의 돌이 친다', () => {
  const run = (th, h) => {
    const w = world([man(1, [-3, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '깔개', at: { p: [0, 0.3, 0] } }, { kind: '솥', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring(['솥'], { 깔개: { mat: '마른풀', parts: [{ block: [0, th / 2, 0], h: [0.8, th / 2, 0.8] }] } }) });
    fall(w, '솥', [0, 0.3 + th + h, 0]);
    w.run(4);
    return broke(w, '솥');
  };
  const top = [0.002, 0.02, 0.1].map((th) => [0.5, 2, 4, 10, 20].map((h) => (run(th, h) ? 1 : 0)).join(''));
  ok.deepEqual(top, ['11111', '00111', '00001']);
});
test('깨진 그릇의 물도 떨어지는 물이다. 밑의 통에 고이고, 넓은 마루에는 퍼져 머물고, 좁은 데서는 넘쳐 땅으로 간다', () => {
  const run = (kind, parts, h) => {
    const w = world([man(1, [-6, 0, -6])], [{ kind, at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [6, 0, 6] } }, { kind: '물', n: 5, at: { in: 1 } }], { 1: [[rest(99)]] }, { more: bring(['솥', '물'], { [kind]: { mat: '나무', parts } }), ground: { rain: '물' } });
    fall(w, '솥', [0, h, 0]);
    w.run(3);
    ok.ok(broke(w, '솥'), kind);
    const g = w.own.ground.read,
      o = all(w, kind)[0];
    let low = 0;
    for (let c = 0; c < 1024; c++) low += g.pool(c)?.kg ?? 0;
    return { low, in: w.T.in(o.k).reduce((s, x) => s + x.n, 0), wet: (o.s.wet ?? 0) * w.T.dry(o.k) * 0.35 };
  };
  const deck = (a) => [{ block: [0, 2, 0], h: [a, 0.05, a] }, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => ({ block: [x * (a - 0.1), 0.975, z * (a - 0.1)], h: [0.05, 0.975, 0.05] }))],
    vat = run('큰통', tub([0.45, 0.3, 0.45], 0.02), 2),
    wide = run('다락', deck(1.5), 4.5),
    small = run('시렁', deck(0.35), 4.5);
  ok.ok(vat.in > 4.4 && vat.low < 0.1, JSON.stringify(vat));
  ok.ok(wide.wet > 4.4 && wide.low < 0.1, JSON.stringify(wide));
  /* 짝: 좁은 마루에서는 넘친다 */ ok.ok(small.low > 3 && small.wet > 0.5, JSON.stringify(small));
});
test('질긴 것은 깨지기 앞에 우그러지며 삼킨다. 까닭은 쇠라는 이름이 아니라 끊길 때까지 늘어나는 몫이다', () => {
  const box = (mat) => ({ 궤: { mat, parts: tub([0.2, 0.15, 0.2], 0.01, 1) } }),
    run = (h, draw) => {
      const more = bring([], box('쇠'));
      const w = world([man(1, [-3, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '궤', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: { ...more, mats: { ...more.mats, 쇠: { ...more.mats.쇠, draw } } } });
      fall(w, '궤', [0, 0.3 + h, 0]);
      w.run(4);
      return { broke: broke(w, '궤'), dent: all(w, '궤')[0].marks?.dent ?? 0 };
    },
    low = run(1, 0.25),
    high = run(6, 0.25);
  ok.ok(!low.broke && !high.broke && low.dent > 0 && high.dent > low.dent, JSON.stringify([low, high]));
  /* 짝: 늘어나지 않는 쇠(무쇠)라면 같은 데서 깨진다 */ ok.ok(run(1, 0).broke);
  /* 뾰족한 데로 맞으면 덜 삼킨다. 얇아도 덜 삼킨다 */ const W = (x) => dents({ hold: 2.5e8, th: 0.005, draw: 0.25, span: 0.1, round: 0.01, ...x });
  ok.ok(W({}) > 300 && W({}) < 1400, '' + W({}));
  ok.ok(W({ round: 0.003 }) < 0.3 * W({}) && Math.abs(W({ th: 0.0025 }) - 0.5 * W({})) < 1 && !W({ draw: 0 }));
});
test('판은 제 면에 곧게 맞은 몫만 휜다. 세워 떨어진 널은 멀쩡하고, 같은 널이 누워 턱에 떨어지면 부러진다', () => {
  const run = (q, z, h) => {
    const x = { 널: { mat: '나무', parts: [{ plate: [0, 0.5, 0], u: [0, 1, 0], v: [1, 0, 0], a: 0.5, b: 0.25, th: 0.007 }] }, 턱: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.6, 0.15, 0.04] }] } },
      w = world([man(1, [-3, 0, 0])], [{ kind: '턱', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring([], x) }),
      o = all(w, '널')[0],
      t = w.own.time.read.now();
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, 0.3 + h, z]], from: t, v: 0, end: t + 1, q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
    w.run(4);
    return broke(w, '널');
  };
  for (const h of [1, 5]) ok.ok(!run([0, 0, 0, 1], 0, h) && run([Math.SQRT1_2, 0, 0, Math.SQRT1_2], -0.5, h), h + 'm');
});
test('모서리로 떨어진 솥은 높을수록 세게 받고, 한번 깨지기 시작한 높이 위에서는 늘 깨진다', () => {
  const edge = [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)],
    run = (h, q) => {
      const w = world([man(1, [-3, 0, 0])], [{ kind: '솥', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring(['솥']) }),
        o = all(w, '솥')[0],
        t = w.own.time.read.now();
      w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, h, 0]], from: t, v: 0, end: t + 1, q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
      w.run(4);
      return broke(w, '솥') ? 1 : 0;
    },
    H = [0.2, 0.3, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1].map((h) => run(h, edge));
  ok.ok(!H[0] && H.at(-1) && H.every((v, i) => !i || v >= H[i - 1]), H.join(''));
  /* 짝: 반듯이 떨어지면 여러 데가 나눠 받아 더 높은 데서야 깨진다 */ ok.ok(run(0.55, edge) && !run(0.55, [0, 0, 0, 1]));
});
test('여럿이 겹쳐 떨어져도 저마다 멎는다. 하나가 떨고 있다고 다 함께 다시 떨어지지 않는다', () => {
  const N = 5,
    F = [{ kind: '판돌', at: { p: [0, 0, 0] } }, ...Array.from({ length: N }, (_, i) => ({ kind: '솥', at: { p: [3, 0, i - 2] } }))],
    w = world([man(1, [-6, 0, -6])], F, { 1: [[rest(99)]] }, { more: bring(['솥']) }),
    t = w.own.time.read.now();
  all(w, '솥').forEach((o, i) => w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0.05 * (i % 2), 1.3 + i * 0.35, 0.03 * (i % 3)]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]));
  const moving = () => w.T.all().filter((o) => o.at.way).length,
    M = [];
  for (let s = 0; s < 8; s++) {
    w.run(1);
    M.push(moving());
  }
  ok.ok(M[0] > 0 && M.at(-1) === 0, M.join());
});
test('세게 부딪힐수록 잘게 부서진다. 깨지고 남은 힘이 새 겉을 여는 만큼이고, 무게는 그대로다', () => {
  const run = (h, splits) => {
      const more = bring(['솥']),
        m = splits ? { ...more, mats: { ...more.mats, 질그릇: { ...more.mats.질그릇, splits } } } : more,
        w = world([man(1, [-3, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: m }),
        was = w.T.kg(all(w, '솥')[0].k);
      fall(w, '솥', [0, 0.3 + h, 0]);
      w.run(5);
      ok.ok(Math.abs(all(w, '솥').reduce((s, o) => s + w.T.kg(o.k), 0) - was) < 1e-6 && !all(w, '솥').some((o) => o.at.way), h + 'm');
      return all(w, '솥').reduce((s, o) => s + o.n, 0);
    },
    N = [0.3, 3, 9, 20].map((h) => run(h));
  ok.ok(N[0] === 2 && N.every((v, i) => !i || v > N[i - 1]) && N[3] > 50, N.join());
  /* 짝: 새 겉을 여는 데 열 배가 드는 재질이면 훨씬 굵게 깨진다 */ ok.ok(run(20, 600) < 0.3 * N[3], '' + run(20, 600));
});
test('부스러기는 거의 정육면체다. 그것을 다시 가르거나 깨도 무게가 그대로다', () => {
  for (const o of [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12] }, { block: [0, 0.02, 0], h: [0.4, 0.02, 0.1] }, { rod: [[-0.5, 0.02, 0], [0.5, 0.02, 0]], r: 0.02 }, { rod: [[0, 0, 0], [0, 0.02, 0]], r: 0.2 }])
    for (const n of [2, 4, 9, 100, 16000]) {
      const e = crumbs(o, n),
        h = boxOf(e.part).h,
        V = volumeOf(o);
      ok.ok(Math.abs(e.n * volumeOf(e.part) - V) < 1e-9 && e.n >= n - 0.5 && (n < 9 || e.n < 1.4 * n), JSON.stringify([o, n, e]));
      if (n >= 100) ok.ok(Math.max(...h) < 2.1 * Math.min(...h), JSON.stringify([n, h]));
      const two = cleave([e.part], 0, 0.2 * longOf(e.part).l);
      ok.ok(Math.abs(two.flat().reduce((s, p) => s + volumeOf(p), 0) - volumeOf(e.part)) < 1e-9);
    }
  /* 부서진 무더기 위에 또 떨어져도 세계가 선다 */ const box = (h) => ({ mat: '돌', parts: [{ block: [0, h[1], 0], h }] }),
    w = world([man(1, [0, 0, -6])], [{ kind: '바닥돌', at: { p: [0, 0, 0] } }, { kind: '덩이', at: { p: [0, 0.6, 0] } }, { kind: '판', at: { p: [0, 3.8, 0] } }], { 1: [[rest(99)]] }, { more: { ...more, kinds: { ...more.kinds, 덩이: box([0.12, 0.1, 0.12]), 바닥돌: box([1.5, 0.3, 1.5]), 판: box([0.6, 0.05, 0.6]) }, mats: { ...more.mats, ...L.truth.mats } } });
  w.run(6);
  ok.ok(all(w, '덩이').reduce((s, o) => s + o.n, 0) > 9);
});
test('한 번 떨어진 일은 한 번 쓴다. 흙에 박히며 쓴 만큼은 덜 깨진다', () => {
  const run = (hard) => {
    const box = (h) => ({ mat: '돌', parts: [{ block: [0, h[1], 0], h }] }),
      w = world([man(1, [0, 0, -6])], [{ kind: '덩이', at: { p: [0, 0, 0] } }, { kind: '판', at: { p: [0, 2.2, 0] } }], { 1: [[rest(99)]] }, { more: { ...more, kinds: { ...more.kinds, 덩이: box([0.12, 0.1, 0.12]), 판: box([0.6, 0.05, 0.6]) }, mats: { ...more.mats, 돌: L.truth.mats.돌, 흙: { ...L.truth.mats.흙, hard } } } });
    w.run(4);
    return ['덩이', '판'].map((k) => all(w, k).reduce((s, o) => s + o.n, 0));
  };
  const [soft, firm] = [1.4e6, 1e12].map(run);
  ok.ok(soft[0] < 3 && firm[0] > 9 && soft[1] < firm[1], JSON.stringify([soft, firm]));
});
test('한 번에 못 깨는 세기도 거듭 맞으면 깨진다. 버티는 힘에 가까울수록 몇 번 만에, 멀면 아무리 맞아도 멀쩡하다. 깨진 조각은 새것이다', () => {
  const many = (kind) => {
    const hits = (E, most) => {
        const w = world([man(1, [-3, 0, 0])], [{ kind, at: { p: [0, 0, 0] } }], { 1: [[rest(9999)]] }, { more: bring([kind]) });
        w.run(1);
        for (let i = 1; i <= most; i++) {
          const o = all(w, kind)[0],
            f = w.T.form(o.k),
            p = w.T.at(o.k, w.own.time.read.now()).p;
          w.bench.sub.submit([['blows.put', { on: o.k, p: [p[0], p[1] + f.hi[1] / 2, p[2] + f.lo[2]], dir: [0, 0, 1], J: E, P: Math.sqrt(6 * E), E, round: 0.03, hard: 1e9 }]]);
          w.run(1);
          if (all(w, kind).length > 1 || broke(w, kind)) return [i, all(w, kind).every((x) => !x.marks?.worn)];
        }
        return [Infinity, true];
      };
    let lo = 1e-4, hi = 200;
    for (let i = 0; i < 24; i++) hits(Math.sqrt(lo * hi), 1)[0] === 1 ? (hi = Math.sqrt(lo * hi)) : (lo = Math.sqrt(lo * hi));
    /* 힘은 세기의 제곱근을 따른다 */ return [0.99, 0.93, 0.7].map((r) => hits(hi * r * r, 200));
  };
  const [near, mid, far] = many('솥');
  ok.ok(near[0] <= 3 && mid[0] > 20 && mid[0] < 60 && far[0] === Infinity && near[1] && mid[1], JSON.stringify([near, mid, far]));
});
test('얹힌 무게는 무엇이든 밑을 누른다: 돌도 흙무더기도 담긴 흙도 같은 무게면 같이 깨고, 누운 몸도 그만큼 다친다', () => {
  const E = [-0.1, 0.1].flatMap((x) => [-0.1, 0.1].map((z) => ({ kind: '달걀', at: { p: [x, 0, z] } }))),
    slate = (h, x = {}) => ({ mat: '나무', parts: [{ block: [0, h[1], 0], h }], ...x }),
    stone = (kg) => ({ mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.15, 0.15, 0.15], fill: kg / 0.027 / L.truth.mats.돌.dens }] }),
    /* 닿게 놓고, 얹은 것을 조금 옮겨 누르게 한다 */ run = (top, kg) => {
      const y = 0.0642,
        w = world([man(1, [-4, 0, 0])], [...E, { kind: '판', at: { p: [0, 0.0541, 0] } }, ...(top === '없음' ? [] : top === '담긴 흙' ? [{ kind: '함', at: { p: [0, y, 0] } }, { kind: '흙', n: kg, at: { in: 5 } }] : [{ kind: top, n: top === '흙' ? kg : 1, at: { p: [0, y, 0] } }])], { 1: [[rest(99)]] }, { more: bring(['달걀', '흙'], { 판: slate([0.2, 0.005, 0.2]), 돌짐: stone(kg) }) }),
        o = all(w, top === '담긴 흙' ? '함' : top)[0];
      w.run(1);
      if (o) ((q) => w.bench.sub.submit([['things.move', q.k, q.n, q.at, { ...q.at, p: [0.004, q.at.p[1], 0] }]]))(w.T.of(o.k));
      w.run(5);
      return all(w, '달걀').filter((e) => !e.marks?.broken).length;
    };
  for (const top of ['돌짐', '흙']) ok.deepEqual([1, 20, 300].map((kg) => run(top, kg)), [4, 0, 0], top);
  ok.deepEqual([run('없음', 0), run('담긴 흙', 20)], [4, 0]);
  const lying = (top, kg) => {
    const w = world([man(1, [0, 0, 0], { at: { pose: 'lie' } })], [{ kind: top, n: top === '흙' ? kg : 1, at: { p: [0, 0.3, 0] } }], { 1: [[rest(99)]] }, { more: bring(['흙'], { 돌짐: stone(kg) }) });
    w.run(5);
    return [w.bench.from.burden(w.k(1)), w.own.bodies.read.of(w.k(1)).wounds.body ?? 0];
  };
  for (const kg of [20, 200, 600]) {
    const [a, b] = ['돌짐', '흙'].map((top) => lying(top, kg));
    ok.ok(Math.abs(a[0] - kg) < 0.06 * kg && Math.abs(b[0] - kg) < 0.06 * kg, `${kg}: ${a} ${b}`);
    ok.ok(kg < 50 ? a[1] < 0.1 && b[1] < 0.1 : b[1] > 3 && a[1] > b[1], `${kg}: ${a} ${b}`);
  }
});
test('누르는 무게는 언제 늘든 밑에 간다: 얹힌 통에 부어도 깨진다. 조금씩 부으나 한꺼번에 부으나 같고, 덜어 낸 것과 그대로 있는 것은 아무것도 안 한다', () => {
  const E = [-0.1, 0.1].flatMap((x) => [-0.1, 0.1].map((z) => ({ kind: '달걀', at: { p: [x, 0, z] } }))),
    kinds = { 판: { mat: '나무', parts: [{ block: [0, 0.005, 0], h: [0.2, 0.005, 0.2] }] }, 함: { mat: '나무', holds: 20, opens: 1, parts: tub([0.18, 0.2, 0.18], 0.01) } },
    run = (had, pours) => {
      const w = world([man(1, [-4, 0, 0])], [...E, { kind: '판', at: { p: [0, 0.0541, 0] } }, { kind: '함', at: { p: [0, 0.0642, 0] } }, { kind: '함', at: { p: [2, 0, 0] } }, { kind: '흙', n: 24, at: { in: 6 } }, ...(had ? [{ kind: '흙', n: had, at: { in: 5 } }] : [])], { 1: [[rest(99)]] }, { more: bring(['달걀', '흙'], kinds) }),
        [a, b] = all(w, '함').sort((x, y) => Math.abs(w.T.at(x.k, 0).p[0]) - Math.abs(w.T.at(y.k, 0).p[0])).map((o) => o.k);
      w.run(3);
      for (const n of pours) {
        const o = w.T.in(n > 0 ? b : a)[0];
        w.bench.sub.submit([['things.move', o.k, Math.abs(n), o.at, { in: n > 0 ? a : b }]]);
        w.run(1);
      }
      w.run(20);
      const L = all(w, '달걀');
      return [L.filter((e) => !e.marks?.broken).length, L.reduce((s, e) => s + (e.marks?.worn ?? 0), 0)];
    };
  ok.equal(run(0, [])[0], 4);
  ok.equal(run(0, [24])[0], 0);
  /* 못 깨는 무게: 스무 번에 나눠 부어도 한 번 눌린 만큼만 지친다 */ const some = [5, 10, 14].map((kg) => [run(0, [kg]), run(0, Array(20).fill(kg / 20))]);
  for (const [one, many] of some) ok.ok(one[0] === many[0] && Math.abs(one[1] - many[1]) <= 1e-3 + 0.05 * one[1], JSON.stringify(some));
  /* 덜어 내면 더 지치지 않는다 */ const [kept, less] = [run(12, []), run(12, [-8])];
  ok.ok(less[0] === kept[0] && less[1] <= kept[1] + 1e-9, JSON.stringify([kept, less]));
});
test('깨져도 무게는 그대로다. 때가 묻었든 젖었든 말랐든 먹던 것이든 포갠 것이든 속이 달라진 것이든, 조각을 다 더하면 앞의 것이다', () => {
  const run = (kind, many, x) => {
    const w = world([man(1, [-4, 0, 0])], [{ kind, n: x.n ?? 1, at: { p: [0, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring([kind, '흙']) }),
      k = all(w, kind)[0].k,
      { do: D } = w.own.things;
    if (x.s) D.turn(k, x.s);
    if (x.of) D.turn(k, { of: { [Object.keys(L.truth.stuff).find((n) => L.truth.stuff[n].boils !== undefined)]: 0.03 * w.T.kg(k) } });
    if (x.dirt) D.gain({ kind: '흙', n: x.dirt }, { smear: k }, 77);
    const at = w.T.of(k),
      was = [w.T.total(), at.n, w.T.meal(at).kcal * at.n];
    ok.ok(w.bench.sub.submit(w.bench.from.cut(k, 0, 0, { broken: 1 }, { many }), 1));
    const P = all(w, kind);
    ok.ok(P.length > 1 && Math.abs(w.T.total() - was[0]) < 1e-9, `${kind} ${many} ${JSON.stringify(x)}: ${w.T.total() - was[0]}`);
    /* 속도 그대로 나뉜다: 다 먹으면 얻는 것이 같다 */ ok.ok(Math.abs(P.reduce((s, o) => s + w.T.meal(o).kcal * o.n, 0) - was[2]) < 1e-6 * Math.max(1, was[2]), `${kind} ${JSON.stringify(x)}`);
  };
  for (const kind of ['조개', '달걀']) for (const many of [2, 6]) for (const x of [{}, { dirt: 0.02 }, { s: { wet: 0.7 } }, { s: { sere: 0.4 } }, { n: 0.6 }, { n: 3 }, { of: 1 }, { n: 0.78, dirt: 0.02, s: { wet: 0.7, sere: 0.3 }, of: 1 }]) run(kind, many, x);
});
test('담긴 것도 담은 것과 함께 멈춘다: 나무 함이 바위에 떨어지면 함은 멀쩡해도 속의 달걀은 깨진다. 두꺼운 짚 위면 안 깨진다', () => {
  const by = (h, on) => {
    const w = world([man(1, [-3, 0, 0])], [{ kind: on, at: { p: [0, 0, 0] } }, { kind: '함', at: { p: [3, 0, 0] } }, { kind: '달걀', at: { in: 1 } }], { 1: [[rest(99)]] }, { more: bring(['달걀'], { 짚: { mat: '마른풀', parts: [{ block: [0, 0.15, 0], h: [0.8, 0.15, 0.8] }], fill: 0.3 } }) });
    fall(w, '함', [0, h + 0.3, 0]);
    w.run(6);
    return [broke(w, '함'), broke(w, '달걀')].map(Number);
  };
  ok.deepEqual([by(1, '판돌'), by(0.01, '판돌'), by(0.3, '짚')], [[0, 1], [0, 0], [0, 0]]);
});
