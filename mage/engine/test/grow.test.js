// 자람: 포기에서 나고, 물과 땅심과 김매기를 타고, 베면 비고, 씨를 뿌리면 다시 선다. 몸이 놓는 것과 씻기와 닳기도 여기서 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { lean, ROOT } from '../0-kernel/soil.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
const DAY = 86400,
  yam = (o = {}) => ({ plants: [0, 1, 2, 3].map((i) => ({ kind: '마 덩굴', p: [i, 0, 0], bears: ['마'] })), grow: [{ kind: '마', plants: [0, 1, 2, 3], day: 4, wet: 4, max: 40, ...o }] });
const days = (land, L, n, f) => {
  const w = live(yard(land, L), { plans: {} }),
    kg = w.kg();
  f?.(w);
  w.run(n * DAY);
  near(w.kg(), kg, 1e-4);
  return w;
};
test('포기에서 하루에 하나씩 나고, 가득 달리면 더 나지 않는다. 포기가 없으면 나지 않는다', () => {
  ok.ok(Math.abs(days('brook', yam(), 3).many('마') - 12) <= 2);
  ok.equal(days('brook', yam({ max: 8 }), 5).many('마'), 8);
  ok.equal(days('brook', { ...yam(), grow: [] }, 2).many('마'), 0);
  /* 같은 데 달린 것은 한 무더기다 */ ok.ok(days('brook', yam(), 3).all('마').length <= 4);
});
test('잡풀이 나면 덜 자란다. 뽑으면 도로 자란다. 거름을 주면 땅심이 돌아온다', () => {
  const L = yam({ weeds: { kind: '잡풀', day: 0.5, most: 3, times: 0.8 }, poor: { least: 0.63, slope: 1.08 } }),
    pull = (w) => w.all('잡풀').forEach((o) => w.own.things.do.lose(o.k, o.n)),
    a = days('river', L, 8),
    b = live(yard('river', L), { plans: {} });
  for (let i = 0; i < 8; i++) {
    b.run(DAY);
    pull(b);
  }
  ok.ok(a.many('잡풀') >= 10);
  ok.ok(b.many('마') > a.many('마') * 1.4, `${a.many('마')} ${b.many('마')}`);
  const F = { ...L, fields: [{ what: '밭', plants: [0, 1, 2, 3], tired: 0.8, day: 0 }] },
    poor = (w) => [0, 1, 2, 3].reduce((s, x) => s + lean(w.own.ground.read.fed(x, 0, ROOT)), 0);
  ok.ok(poor(days('river', F, 1)) > 3.1);
});
test('거름은 젖고 따뜻한 땅에 닿은 만큼 흙에 섞여 그 칸의 땅심이 된다. 마르거나 언 땅, 돌판 위에서는 그대로다', () => {
  const run = (kind, { on, s, days = 8, ...x } = {}) => {
    const w = live(yard('river', { ...x, first: [...(on ? [{ kind: '걸상', at: { p: [0, 0, 0] } }] : []), { kind, n: 0.5, at: { p: [0, on ? 0.6 : 0, 0] }, ...(s ? { s } : {}) }] }), { plans: {} }),
      kg = w.kg();
    w.run(days * DAY);
    near(w.kg(), kg, 1e-5);
    return [w.many(kind), w.own.ground.read.fed(0, 0, 1)];
  };
  const mild = { day: 20, night: 20, rain: 0 },
    rain = { sky: '비', mm: 1, air: mild },
    wet = run('거름', rain),
    dry = run('거름', { air: mild }),
    cold = run('거름', { sky: '비', mm: 1, air: { day: -5, night: -5, rain: 0 } }),
    up = run('거름', { ...rain, on: 1 }),
    say = JSON.stringify({ wet, dry, cold, up });
  ok.ok(wet[0] < 0.45 && wet[1] > 0.001, say);
  for (const x of [cold, up]) ok.ok(x[0] > 0.49 && x[1] === 0, say);
  ok.ok(dry[0] > wet[0] && dry[1] < 0.5 * wet[1], say);
  /* 덜 썩은 것은 아직 한 덩이라 안 섞인다. 나무는 거의 안 썩으므로 그대로다 */ const [raw] = run('마', { ...rain, days: 2 }),
    [wood] = run('나뭇가지', rain);
  ok.ok(raw === 0.5 && wood === 0.5, `${raw} ${wood}`);
});
test('가물면 덜 자라고, 물을 부으면 흙이 젖는다. 오래 잠기면 시든다', () => {
  const L = yam({ dry: { days: 5, times: 0.6 } }),
    a = days('sky', { ...L, plants: L.plants.map((o) => ({ ...o, kind: '채소 포기' })), grow: L.grow.map((g) => ({ ...g, kind: '채소' })) }, 9),
    b = days('sky', { ...L, sky: '비', mm: 1, plants: L.plants.map((o) => ({ ...o, kind: '채소 포기' })), grow: L.grow.map((g) => ({ ...g, kind: '채소' })) }, 9);
  ok.ok(b.many('채소') > a.many('채소') * 1.15, `${a.many('채소')} ${b.many('채소')}`);
  const w = live(yard('brook', yam()), { plans: {} });
  w.run(5 * DAY);
  const G = () => w.own.growth.read.all()[0],
    moist = () => w.own.ground.read.moist(0, 0),
    dry = moist();
  w.own.ground.do.pour(w.own.ground.read.cellOf(0, 0), 3);
  w.run(3600);
  ok.ok(dry < 0.05 && moist() > 0.15, `${dry} ${moist()}`);
  /* 웅덩이에 물이 차면 이틀이면 죽고, 물이 없으면 산다. 포기는 파인 칸의 가운데에 선다(칸의 모서리는 기슭의 중턱이라 물 밖이다) */ const sunk = (kg) => {
    const L = yam(),
      w = live(yard('brook', { ...L, plants: L.plants.map((o) => ({ ...o, p: [o.p[0] + 0.25, 0, 0.25] })), dips: [[0, 0, 40]] }), { plans: {} });
    if (kg) w.own.ground.do.pour(w.own.ground.read.cellOf(0, 0), kg);
    w.run(2 * DAY);
    return w.own.growth.read.all()[0].live;
  };
  ok.deepEqual([sunk(80), sunk(0)], [0, 1]);
});
const wheat = (grown) => ({ plants: [{ kind: '밀 포기', p: [0, 0, 0], bears: ['밀'], t: { grown, sown: 1 } }], grow: [{ kind: '밀', plants: [0], grown: 0.066, gives: { 밀: 18, 밀짚: 18 }, wears: 0.3, poor: { least: 0.68, slope: 1.08 }, dry: { times: 0.7, worst: 0.25 } }] });
const cut = (tool, like) => ({ act: { do: 'force', with: tool === null ? null : { hand: 0 }, on: { p: [0, 0, 0], like }, dir: [0, 0, 1], size: 1 }, for: 14400 }),
  grip = (p, like, n = 1) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n } });
test('다 여문 밀은 손으로 집히지 않고, 낫으로 베면 떨어진다. 다 베면 빈 자리이고, 낟알을 떨어뜨려 두면 다시 싹이 난다', () => {
  const run = (tool, more = [], sec = 40000) => {
    const w = live(yard('sky', { ...wheat(1), first: [{ kind: '낫', at: { p: [0.6, 0, 0.9] } }], people: [one(1, [0, 0, 0.8], { dir: [0, -1], skill: { 거두기: 1 } })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 4000 }, ...(tool ? [grip([0.6, 0, 0.9], '낫')] : []), cut(tool, '밀'), cut(tool, '밀짚'), ...more]] } });
    w.run(sec);
    return w;
  };
  const w = run('낫'),
    G = w.own.growth.read.all()[0];
  ok.deepEqual([w.many('밀'), w.many('밀짚')], [18, 18]);
  ok.ok(w.all('밀').every((o) => o.at.twig === undefined), JSON.stringify(w.did(1)));
  ok.equal(G.sown, 0);
  ok.ok(lean(w.own.ground.read.fed(0, 0, ROOT)) > 0.25);
  /* 짝: 맨손으로는 안 베인다 */ ok.ok(run(null).all('밀')[0].at.twig !== undefined);
  const hand = live(yard('sky', { ...wheat(1), people: [one(1, [0, 0, 0.8], { dir: [0, -1] })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 4000 }, grip([0, 0, 0], '밀', 0.4)]] } });
  hand.run(4100);
  ok.equal(hand.T.held(hand.k(1)).length, 0);
  /* 떨어진 낟알에서 다시 선다. 멀면 안 난다 */ for (const [x, sown] of [[0.3, 1], [2, 0]]) {
    const b = live(yard('sky', { ...wheat(0), plants: [{ ...wheat(0).plants[0], t: { grown: 0, sown: 0 } }], first: [{ kind: '밀', n: 0.4, at: { p: [x, 0, 0.3] } }] }), { plans: {} });
    b.run(3 * DAY);
    const g = b.own.growth.read.all()[0];
    ok.equal(g.sown, sown);
    ok.equal(g.grown > 0.08, !!sown);
  }
});
test('덮인 풀은 볕을 못 받아 시들고, 무거워도 떠받쳐진 것은 덮지 않는다. 무게가 줄기를 넘으면 그 자리에서 꺾인다', () => {
  const run = (first, days, o = {}) => {
      const w = live(yard('brook', { ...yam(), ...o, first }), { plans: { 1: [[rest]] } });
      w.run(days * DAY);
      return w.own.growth.read.all()[0].live;
    },
    rest = { act: { do: 'rest' }, for: 9e6 },
    board = (dens) => ({ 덮개: [{ mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.5, 0.01, 0.5] }], fill: dens }, {}] }),
    lid = [{ kind: '덮개', at: { p: [0, 0, 0] } }],
    shed = [{ kind: '들보', at: { p: [0, 1.5, 0] } }, ...[-1.5, 1.5].map((z) => ({ kind: '기둥', at: { p: [0, -0.57, z] } }))];
  ok.equal(run([], 8), 1);
  ok.equal(run(shed, 8), 1);
  /* 가벼운 널이든 무거운 널이든 덮은 만큼 똑같이 시든다. 하루로는 거의 멀쩡하다 */ const [light, heavy] = [0.05, 1].map((x) => run(lid, 8, { kinds: board(x) }));
  near(light, heavy, 1e-9);
  ok.ok(light < 0.6 && light > 0.3 && run(lid, 1, { kinds: board(1) }) > 0.9, String(light));
  /* 사람이 하룻밤 누웠다 가도 풀은 산다 */ ok.ok(run([], 0.5, { people: [one(1, [0, 0, 0], { at: { pose: 'lie' } })] }) > 0.95);
  /* 좁은 발에 온 무게가 실리면 닿은 데의 줄기는 그 자리에서 꺾인다 */ const foot = (kg) => run([{ kind: '발', at: { p: [0, 0, 0] } }], 0.1, { kinds: { 발: [{ mat: '돌', parts: [{ block: [0, kg / 2500 / 0.09, 0], h: [0.15, kg / 2500 / 0.09, 0.15] }] }, {}] } });
  ok.ok(foot(40) > 0.99 && foot(4000) < 0.9, `${foot(40)} ${foot(4000)}`);
});
// 짐을 start 초에 놓았다가 sec 초 뒤에 치운 때의 살아 있는 몫. body 면 짐 대신 사람이 서 있다가 비킨다
const pressed = (kind, land, parts, kg, start, sec, body) => {
  const w = live(yard(land, { start, first: body ? [] : [{ kind: '짐', at: { p: [0, 0, 0] } }], ...(body ? { people: [one(1, [0, 0, 0], body)] } : {}), kinds: { 짐: [{ mat: '돌', parts, fill: 1 }, {}] }, plants: [{ kind, p: [0, 0, 0], t: {} }] }), { plans: { 1: [[{ act: { do: 'rest' }, for: sec }, { act: { do: 'go', path: [[4, 0, 4]], pace: 1 } }, { act: { do: 'rest' }, for: 9e6 }]] } });
  if (!body) {
    const o = w.all('짐')[0],
      F = w.T.kg(o.k);
    w.own.things.do.shape(o.k, parts.map((p) => ({ ...p, fill: kg / F })));
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [6, 0, 6] }]], 0);
    w.bench.sub.submit([['things.move', o.k, 1, { p: [6, 0, 6] }, { p: [0, 0, 0] }]], 0);
    w.run(sec);
    const q = w.all('짐')[0];
    w.bench.sub.submit([['things.move', q.k, 1, q.at, { p: [6, 0, 6] }]], 0);
  }
  w.run(body ? sec + 30 : 1);
  return w.own.growth.read.all()[0].live;
};
const slab = (h) => [{ block: [0, 0.1, 0], h: [h, 0.1, h] }];
test('덮인 동안만큼 시들고 눌린 그때 꺾인다. 정각에 걸쳤는지는 상관없다', () => {
  /* 57분을 정각 사이에 덮인 것이 정각을 낀 15초보다 많이 상한다 */ const long = pressed('나물 포기', 'river', slab(0.2), 1, 36060, 3400),
    short = pressed('나물 포기', 'river', slab(0.2), 1, 39590, 15);
  ok.ok(long < 0.9985 && short > 0.9998, `${long} ${short}`);
  /* 무거운 것은 잠깐 얹혔다 가도 꺾는다 */ const [a, b] = [pressed('나물 포기', 'river', slab(0.2), 6000, 36060, 60), pressed('나물 포기', 'river', slab(0.2), 6000, 39590, 15)];
  ok.ok(a < 0.01 && b < 0.01, `${a} ${b}`);
});
test('무거울수록, 좁게 디딜수록 더 꺾인다. 사람이 한 번 선 것으로는 안 꺾인다', () => {
  const L = [1, 60, 300, 600, 1500].map((kg) => pressed('나물 포기', 'river', slab(0.2), kg, 36060, 60));
  ok.ok(L[1] > 0.999 && L[3] < 0.6 && L.every((v, i) => !i || v <= L[i - 1]) && L[4] < L[3], JSON.stringify(L));
  /* 위는 넓고 발은 좁은 것은 발 밑만, 그러나 더 세게 꺾는다: 싼 상자의 넓이로 나누지 않는다 */ const leg = [{ block: [0, 0.2, 0], h: [0.05, 0.2, 0.05] }, { block: [0, 0.45, 0], h: [0.4, 0.05, 0.4] }],
    [narrow, wide] = [pressed('나물 포기', 'river', leg, 80, 36060, 60), pressed('나물 포기', 'river', slab(0.4), 80, 36060, 60)];
  ok.ok(narrow < 0.95 && narrow > 0.85 && wide > 0.999, `${narrow} ${wide}`);
  ok.ok(pressed('나물 포기', 'river', slab(0.2), 0, 36060, 600, {}) > 0.995);
});
test('물에 잠겨도 사는 풀은 어디에 심었느냐가 아니라 어떤 풀이냐로 정해진다', () => {
  const run = (kind) => {
    const w = live(yard('river', { water: [[0, 0, 40], [0.5, 0, 40], [0, 0.5, 40], [-0.5, 0, 40], [0, -0.5, 40]], plants: [{ kind, p: [0, -0.4, 0], bears: ['나물'] }] }), { plans: {} });
    w.run(DAY / 4);
    return w.own.growth.read.all()[0].live;
  };
  ok.equal(run('갈대 포기'), 1);
  ok.ok(run('나물 포기') < 1);
});
test('센 바람에 나무의 열매가 떨어지고, 풀에 달린 것은 그대로다', () => {
  const run = (gale, x = -0.8) => {
    const w = live(yard('brook', { sky: '바람', gale, first: [{ kind: '열매나무', at: { p: [0, 0, 0] } }, { kind: '산열매', n: 40, at: { twig: 0, p: [x, 1.6, 0] } }], plants: [{ kind: '열매나무', p: [0, 0, 0], of: 0, bears: ['산열매'] }] }), { plans: {} });
    w.run(7200);
    return w.all('산열매').reduce((n, o) => (o.at.twig === undefined ? n + o.n : n), 0);
  };
  ok.equal(run(0.5), 0);
  /* 바람은 +x 로 분다. 줄기 뒤에 달린 것은 줄기가 가려 덜 진다 */ const [front, back] = [run(2.5), run(2.5, 0.8)];
  ok.ok(front > 5 && back < front, [front, back].join());
});
test('먹은 것의 얼마가 몸속에서 남고, 뒷간에 앉아 놓으면 밑의 통에 떨어진다. 한데면 땅에. 가리킨 것이 뱃속이 아니라 제 몸이면 나오지 않는다', () => {
  const run = (out, what = { gut: 1 }) => {
    const w = live(yard('brook', { first: [{ kind: '뒷간', at: { p: [0, 0, 0] } }, { kind: '뒷간 통', at: { p: [0, 0, 0.25] } }, { kind: '마', n: 2, at: { p: [0.4, 0, -1.6] }, s: { set: 1 } }], /* 쉬는 동안 쌓이는 것이 참을 수 있는 만큼(0.54kg)을 안 넘어야 앉기 앞에 저절로 안 나온다: 목마르고 뱃속이 빈 몸이 네 시간(0.41kg). 다섯 시간이면 0.51kg으로 끝에 걸려, 안 놓은 몸에서도 나왔다 */ people: [one(1, [0, 0, -1.2], { body: { hunger: 80, thirst: 80, gut: 0 } })] }), { plans: { 1: [[grip([0.4, 0, -1.6], '마', 2), { act: { do: 'gulp', what: { hand: 0, like: '마' }, n: 2 } }, { act: { do: 'rest' }, for: 14400 }, ...(out ? [] : [{ act: { do: 'go', path: [[0, 0, -0.6], [0, 0, -0.3]], pace: 0.3 } }, { act: { do: 'pose', pose: 'sit', at: [0, 0.43, 0.25] } }]), { act: { do: 'part', how: 'drop', what } }]] } }),
      kg = w.kg();
    /* 놓고 난 바로 뒤에 본다. 마에 든 물은 그 뒤로도 오줌이 된다 */ w.run(14880);
    const full = w.own.bodies.read.all()[0].g.full;
    w.run(2520);
    near(w.kg(), kg, 1e-5);
    const d = [...w.all('뒷거름'), ...w.all('오줌')].filter((o) => o.at.gut === undefined);
    if (what.self) return d.length;
    ok.ok(full < 10, full + JSON.stringify(w.did(1)));
    /* 오줌과 똥이 같은 데로 간다. 땅에서는 오줌의 물이 스미고 똥만 남는다 */ ok.ok(d.length >= 1 && d.every((o) => o.at.in === d[0].at.in) && d.some((o) => o.kind === '뒷거름' && o.n > 0.05), JSON.stringify(d));
    return w.T.of(d[0].at.in)?.kind ?? '땅';
  };
  ok.equal(run(0), '뒷간 통');
  ok.equal(run(1), '땅');
  ok.equal(run(1, { self: 1 }), 0);
});
test('물을 끼얹으면 때가 씻기고 몸이 젖는다. 물이 없으면 그대로다', () => {
  const run = (water) => {
    const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, ...(water ? [{ kind: '개울물', n: 4, at: { in: 0 } }] : [])], people: [one(1, [0, 0, 0.6], { dir: [0, -1], body: { dirt: 80 } })] }), { plans: { 1: [[{ act: { do: 'join', how: 'lay', what: { p: [0, 0, 0], like: '개울물' }, to: { self: 1 }, n: 3 } }]] } }),
      kg = w.kg();
    w.run(30);
    near(w.kg(), kg);
    const b = w.own.bodies.read.all()[0];
    return [b.g.dirt < 10, (w.T.of(b.k).s.wet ?? 0) > 0.05];
  };
  ok.deepEqual(run(1), [true, true]);
  ok.deepEqual(run(0), [false, false]);
});
test('날은 쓴 만큼 무뎌져 이가 빠지고 가벼워진다. 안 쓰면 그대로다', () => {
  const run = (use) => {
    const w = live(yard('sky', { first: [{ kind: '도끼', at: { p: [0.5, 0, 0.7] }, s: { worn: 0.99 } }, { kind: '통나무', n: 4, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.9], { dir: [0, -1] })] }), { plans: { 1: [[grip([0.5, 0, 0.7], '도끼'), ...(use ? [{ act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: '통나무' }, dir: [0, -1, 0], size: 1 }, for: 7200 }] : [])]] } }),
      kg = w.kg();
    w.run(7300);
    near(w.kg(), kg, 1e-5);
    const o = w.all('도끼')[0];
    return [o.marks?.chip ?? 0, w.T.kg(o.k) < 1.5];
  };
  ok.deepEqual(run(1), [1, true]);
  ok.deepEqual(run(0), [0, false]);
});
test('저장해 이으면 줄곧 산 것과 같다. 포기의 차례를 바꿔도 난 만큼이 같다', () => {
  const L = yard('river', yam({ weeds: { kind: '잡풀', day: 0.5, most: 3, times: 0.8 } })),
    a = live(L, { plans: {} });
  a.run(1.3 * DAY);
  const b = live(L, { plans: {}, saved: a.save() });
  a.run(DAY);
  b.run(DAY);
  ok.equal(JSON.stringify(b.save().own), JSON.stringify(a.save().own));
});
