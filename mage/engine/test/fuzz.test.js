// 네 사람이 뜻 없이 아무 몸짓이나 한다. 무엇을 하든 엔진이 멈추지 않고, 있을 수 없는 상태가 생기지 않는다
// 판을 더 돌리려면: FUZZ=2000 node --test engine/test/fuzz.test.js
import test from 'node:test';
import ok from 'node:assert/strict';
import { build } from '../3-run/build.js';
import { land, man } from './kit.js';
const COUNT = +(process.env.FUZZ ?? 60),
  FROM = +(process.env.FROM ?? 1);
// 힘과 이어짐의 몸짓에 걸릴 것들
const MORE = {
  kinds: { 끈: { mat: '꼰풀', parts: [{ block: [0, 0.025, 0], h: [0.07, 0.025, 0.07], cord: 0.006, lay: 0.84 }], per: 4 }, 도끼: { mat: '돌', edge: { th: 0.002, wd: 0.1 }, parts: [{ block: [0, 0.03, 0], h: [0.05, 0.03, 0.2] }], fill: 0.4 }, 막대: { mat: '나무', parts: [{ rod: [[-0.6, 0.02, 0], [0.6, 0.02, 0]], r: 0.02 }] }, 진흙: { mat: '흙', flows: 1, vol: 1 / 1600, use: ['흙'] } },
  mats: { 꼰풀: { dens: 500, hard: 8e6, pile: { hard: 2e5, solid: 1500 }, soft: 1, grain: 0.003, yarn: { pull: 26e6, shear: 6e6 } }, 돌: { dens: 2500, hard: 1e9, hold: 6e6, stiff: 5.2e10 } },
  truth: {},
};
const dice = (s) => () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
const play = (S, saved) => {
  const R = dice(S * 7919),
    pick = (L) => L[Math.floor(R() * L.length)],
    dir = () => [R() * 2 - 1, R() * 2 - 1.2, R() * 2 - 1],
    spot = () => [Math.round(R() * 300 - 150) / 100, 0, Math.round(R() * 300 - 150) / 100],
    /* 처음부터 서로 파고든 채로 놓지는 않는다. 속이 빈 것끼리 벽이 엇갈려 끼면 풀 길이 없다 */ PUT = [],
    lone = () => {
      let p = spot();
      for (let i = 0; i < 40 && PUT.some((q) => (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]) < 0.36); i++) p = spot();
      PUT.push(p);
      return p;
    },
    F = Array.from({ length: 7 }, () => pick(['빵', '빵', '콩', '잔', '통', '함', '받침', '상', '널', '끈', '끈', '도끼', '막대', '저고리', '자루'])).map((kind) => ({ kind, n: kind === '콩' ? 20 : kind === '빵' ? pick([1, 2, 0.3]) : 1, at: { p: lone() } }));
  F.push({ kind: '통', at: { p: lone() } }, { kind: '물', n: 3, at: { in: F.length } }, { kind: '진흙', n: 1, at: { p: lone() } });
  const people = [1, 2, 3, 4].map((k) => man(k, lone(), k === 4 ? { tall: 1.1, kg: 18, strong: 4, age: 6 } : {})),
    done = [];
  let W;
  const point = () => {
    const T = W.bench.own.things.read,
      o = pick(T.all().filter((x) => x.at.gut === undefined && !(x.at.in !== undefined && T.of(x.at.in).at.gut !== undefined)));
    let i = o;
    while (i.at.in !== undefined) i = T.of(i.at.in);
    return { p: T.at(i.k, W.bench.own.time.read.now()).p, like: o.kind };
  };
  // 아무나 한 사람을 얼굴로 가리킨다
  const face = () => {
    const b = pick(W.bench.own.bodies.read.all());
    return { p: W.bench.own.things.read.at(b.k, W.bench.own.time.read.now()).p, face: b.face };
  };
  const act = {
    go: () => ({ act: { do: 'go', path: [spot()], pace: 0.3 } }),
    grip: () => ({ act: { do: 'join', how: 'grip', what: point(), n: pick([1, 1, 2, 5]) } }),
    lay: () => ({ act: { do: 'join', how: 'lay', what: { hand: pick([0, 0, 1]) }, to: { p: pick([spot(), point().p]) } } }),
    put: () => ({ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { in: point() } } }),
    drop: () => ({ act: { do: 'part', how: 'drop', what: { hand: pick([0, 1]) } } }),
    gulp: () => ({ act: { do: 'gulp', what: point(), n: 1 }, for: pick([3, 20, 200]) }),
    bite: () => ({ act: { do: 'gulp', what: { hand: 0 }, n: 1 }, for: pick([3, 20]) }),
    // 사람과 사람 사이: 내밀기 · 입기와 입히기 · 지기와 업기 · 내려놓기 · 손 얹기 · 당기기 · 치기
    hand: () => ({ act: { do: 'join', how: 'lay', what: { hand: pick([0, 0, 1]) }, to: { hand: face() }, ...pick([{}, { n: 1 }]) }, for: pick([3, 20]) }),
    wear: () => ({ act: { do: 'join', how: 'lay', what: { hand: pick([0, 1]) }, to: { worn: pick([1, 1, face()]) } } }),
    strip: () => ({ act: { do: 'join', how: 'grip', what: { worn: pick([0, 1]) }, n: 1 } }),
    back: () => ({ act: { do: 'join', how: 'lay', what: pick([{ hand: 0 }, point(), face(), face()]), to: { back: 1 } } }),
    down: () => ({ act: { do: 'join', how: 'lay', what: { back: 0 }, to: { p: pick([spot(), point().p]) } } }),
    touch: () => ({ act: { do: 'join', how: 'lay', what: { self: 1 }, to: { hand: face() } } }),
    tug: () => ({ act: { do: 'force', with: null, on: { hand: pick([0, 0, 1]) }, dir: [0, 0, 1], size: pick([0.3, 1]) } }),
    hit: () => ({ act: { do: 'force', with: null, on: face(), dir: [0, 0, 1], size: pick([0.3, 1]) } }),
    rest: () => ({ act: { do: 'rest' }, for: pick([1, 2, 5]) }),
    /* 힘 주기: 아무것에나 아무 쪽으로. 땅을 치면 파이고, 쥔 것을 당기면 꺾이거나 뺏긴다 */ force: () => ({ act: { do: 'force', with: pick([null, { hand: 0 }]), on: pick([point(), point(), { hand: 0 }, { p: spot() }]), dir: dir(), size: pick([0.3, 0.7, 1]) }, for: pick([1, 4, 30]) }),
    toss: () => ({ act: { do: 'force', with: null, on: { hand: 0 }, dir: dir(), size: pick([0.3, 1]) }, for: 1, let: 1 }),
    lift: () => ({ act: { do: 'join', how: 'grip', what: point(), n: 1 }, till: { give: 1 }, for: 8 }),
    wind: () => ({ act: { do: 'join', how: 'wind', what: { hand: pick([0, 1]) }, to: { p: point().p } }, for: pick([20, 90]) }),
    stick: () => ({ act: { do: 'join', how: 'stick', what: { hand: 0 }, to: { p: point().p } } }),
    peel: () => ({ act: { do: 'part', how: 'peel', what: point() }, for: pick([5, 60]) }),
    ...Object.fromEntries(['sit', 'stand', 'lie', 'kneel', 'crawl'].map((pose) => [pose, () => ({ act: { do: 'pose', pose, ...pick([{}, { at: point().p }]) } })])),
  };
  const minds = {
    born: (q) => ({ key: q.key }),
    receive: (m, v) => (v.floor ? { look: 0, think: 0 } : { look: 0, think: !v.self.act || v.felt.length ? 1 : 0 }),
    judge: (m) => {
      const a = act[pick(['go', 'go', 'grip', 'grip', 'grip', ...Object.keys(act)])]();
      done.push([m.key, JSON.stringify(a.act).slice(0, 120)]);
      return { acts: [a], why: '막' };
    },
  };
  W = build(land(F, {}, MORE), { strict: true, people, minds });
  const T = W.bench.own.things.read,
    whole = (v) => Math.abs(v - Math.round(v)) < 1e-6;
  try {
    for (let i = 0; i < 12; i++) {
      W.run(10);
      for (const o of T.all()) {
        ok.ok(['빵', '콩', '물', '진흙'].includes(o.kind) || whole(o.n), '쪼개졌다 ' + o.kind);
        /* 판 자리에서는 땅도 낮다 */ if (o.at.p && !o.at.on) ok.ok(o.at.p[1] > (W.bench.own.ground.read.y(o.at.p[0], o.at.p[2]) ?? -99) - 0.05, '땅 밑이다 ' + o.kind + ' ' + o.at.p);
        /* 걸친 것은 옷뿐이고, 등에 진 이를 따라가면 언젠가 땅에 닿는다 */ if (o.at.worn) ok.equal(o.kind, '저고리');
        let n = 0;
        for (let i = o; i && n < 9; n++) i = T.of(i.at.hand?.[0] ?? i.at.back ?? i.at.on ?? i.at.in ?? i.at.worn ?? i.at.gut);
        ok.ok(n < 9, '서로를 쥐고 있다 ' + o.kind);
        if (o.at.hand) ok.ok(new Set(o.at.hand).size === o.at.hand.length && o.at.hand.every((h) => W.bench.own.bodies.read.of(h)), '손이 아니다');
      }
    }
  } catch (e) {
    e.message = `판 ${S}: ${e.message}\n${done
      .slice(-8)
      .map((x) => x.join(' '))
      .join('\n')}`;
    throw e;
  }
};
test(`아무 몸짓이나 해도 멈추지 않고 있을 수 없는 상태가 없다 (${COUNT}판)`, () => {
  for (let S = FROM; S < FROM + COUNT; S++) play(S);
});
