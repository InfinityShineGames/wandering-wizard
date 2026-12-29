// 두 갈래의 법칙이 만나는 데: 불과 이어짐, 젖음과 무게, 흐르는 물과 이어짐. 까닭을 뒤집은 짝을 함께 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { scene, ground, N } from './kit4.js';
const kinds = {
    기둥: { mat: '나무', parts: [{ rod: [[0, -0.6, 0], [0, 1.6, 0]], r: 0.05 }] },
    말뚝: { mat: '나무', parts: [{ rod: [[0, -0.6, 0], [0, 1.6, 0]], r: 0.05 }] },
    장대: { mat: '굵은나무', parts: [{ rod: [[-1.2, 0.04, 0], [1.2, 0.04, 0]], r: 0.04 }] },
    서까래: { mat: '굵은나무', parts: [{ rod: [[0, 0.03, -1.6], [0, 0.03, 1.6]], r: 0.03 }] },
    이엉: { mat: '마른풀', parts: [{ block: [0, 0.15, 0], h: [0.6, 0.15, 1.2] }], fill: 0.5 },
    돌담: { mat: '돌', parts: [{ block: [0, 0.6, 0], h: [1, 0.6, 0.2] }] },
    끈: { mat: '꼰풀', parts: [{ block: [0, 0.025, 0], h: [0.07, 0.025, 0.07], cord: 0.006, lay: 0.84 }], per: 4 },
  },
  mats = { 꼰풀: { soft: 1, dens: 500, hard: 8e6, pile: { hard: 2e5, solid: 1500 }, of: { 셀룰로스: 0.6, 나무질: 0.34, 광물: 0.06 }, crit: 9000, sip: 0.9, wick: 0.1, grain: 0.003, yarn: { pull: 26e6, shear: 6e6 } } },
  truth = {};
const one = (w, k) => w.T.all().find((o) => o.kind === k),
  all = (w, k) => w.T.all().filter((o) => o.kind === k),
  at = (w, o) => w.T.at(o.k, w.own.time.read.now()).p;
// 끈 하나로 a 의 pa 와 b 의 pb 를 묶는다
// 매듭이 끝을 무는 힘 144N: 어른이 당기는 240N의 여섯 몫(땅의 자료와 같다)
const bind = (w, rope, a, pa, b, pb, turns) => w.bench.sub.submit([['things.move', rope.k, 1, rope.at, { hung: a.k, on: a.k, p: pa }], ['joins.tie', { a: a.k, pa, b: b.k, pb, by: { k: { of: 0 }, turns, pull: 144 } }]]);
test('타는 기둥은 가늘어지다 부러진다. 묶어 건 장대가 함께 떨어진다. 불이 없으면 그대로 서 있다', () => {
  const run = (lit) => {
    const w = scene([{ kind: '기둥', at: { p: [-1, 0, 0] } }, { kind: '말뚝', at: { p: [1, 0, 0] } }, { kind: '장대', at: { p: [0, 1.2, -0.09] } }, { kind: '끈', at: { p: [5, 0, 5] } }, { kind: '끈', at: { p: [5, 0, 5.4] } }], { light: lit ? [['기둥', 0]] : [], more: { kinds, mats, truth } }),
      [r, s] = all(w, '끈');
    /* 끈이 먼저 타지 않게 홈에 끼웠다 */ w.bench.sub.submit([['joins.tie', { a: one(w, '기둥').k, pa: [0, 1.24, -0.05], b: one(w, '장대').k, pb: [-1, 0.04, 0.04], by: { fit: 1 }, firm: 0.6 }]]);
    bind(w, s, one(w, '말뚝'), [0, 1.24, -0.05], one(w, '장대'), [1, 0.04, 0.04], 5);
    w.run(60);
    ok.ok(at(w, one(w, '장대'))[1] > 1.15, '묶어 둔 장대가 걸려 있다');
    const L = [];
    for (let i = 0; i < 48; i++) {
      w.run(300);
      const o = one(w, '장대');
      L.push(o ? at(w, o)[1] : -1);
    }
    ok.ok(w.even() < 1e-6);
    return L;
  };
  const hot = run(1);
  ok.ok(hot[0] > 1.1, '붙자마자 무너지지는 않는다 ' + hot.map((v) => v.toFixed(2)));
  ok.ok(hot.at(-1) < 0.9, hot.map((v) => v.toFixed(2)).join());
  ok.ok(run(0).every((v) => v > 1.15));
});
test('묶은 끈이 타 버리면 매듭이 풀려 떨어진다', () => {
  const run = (lit) => {
    const w = scene([{ kind: '말뚝', at: { p: [-1, 0, 0] } }, { kind: '말뚝', at: { p: [1, 0, 0] } }, { kind: '장대', at: { p: [0, 1.2, -0.09] } }, { kind: '끈', at: { p: [5, 0, 5] } }, { kind: '끈', at: { p: [5, 0, 5.4] } }], { light: lit ? [['끈', 0]] : [], more: { kinds, mats, truth } }),
      [a, b] = all(w, '말뚝');
    all(w, '끈').forEach((r, i) => bind(w, r, i ? b : a, [0, 1.24, -0.05], one(w, '장대'), [i ? 1 : -1, 0.04, 0.04], 5));
    w.run(1800);
    const o = one(w, '장대');
    return o ? at(w, o)[1] : -1;
  };
  ok.ok(run(1) < 1, '' + run(1));
  ok.ok(run(0) > 1.15, '' + run(0));
});
test('비에 젖은 이엉은 무거워져 가는 서까래를 부러뜨린다. 마른 날에는 그대로고, 굵은 서까래는 비에도 버틴다', () => {
  const run = (sky, r) => {
    const w = scene([{ kind: '돌담', at: { p: [0, 0, -1.5] } }, { kind: '돌담', at: { p: [0, 0, 1.5] } }, { kind: '서까래', at: { p: [-0.4, 1.2, 0] } }, { kind: '서까래', at: { p: [0.4, 1.2, 0] } }, { kind: '이엉', at: { p: [0, 1.2 + 2 * r, 0] } }], { sky, more: { kinds: { ...kinds, 서까래: { mat: '굵은나무', parts: [{ rod: [[0, r, -1.6], [0, r, 1.6]], r }] } }, mats, truth } }),
      kg = w.T.kg(one(w, '이엉').k);
    w.run(4 * 3600);
    const o = one(w, '이엉');
    return [w.T.kg(o.k) / kg, at(w, o)[1], all(w, '서까래').length];
  };
  const wet = run('비', 0.0185),
    dry = run('맑음', 0.0185),
    thick = run('비', 0.04);
  ok.ok(wet[0] > 1.3, '젖어 무거워졌다 ' + wet);
  ok.ok(wet[1] < 1 && wet[2] > 2, '서까래가 부러져 내려앉았다 ' + wet);
  ok.ok(Math.abs(dry[1] - 1.237) < 0.02 && dry[2] === 2, dry.join());
  ok.ok(thick[1] > 1.27 && thick[2] === 2, thick.join());
});
test('흐르는 물에 뜬 통나무는 떠내려가고, 말뚝에 묶은 것은 남는다. 끈이 약하면 끊고 떠내려간다', () => {
  const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: N }, (_, j) => [j * N + 12, 8]) }] },
    G = () => ground((x) => (Math.abs(x) < 2 ? -120 : 0), (x) => (Math.abs(x) < 2 ? 100 : 0), RIVER),
    STREAM = { ground: { stream: { q: 6, slope: 0.002, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } };
  const run = (turns, tie = 170) => {
    const w = scene([{ kind: '통나무', at: { p: [0, -0.3, -4], q: [0, 0.7071068, 0, 0.7071068] } }, { kind: '깊은말뚝', at: { p: [1.45, -1.2, -4.25] } }, { kind: '끈', at: { p: [6, 0, 6] } }], { ground: G(), more: { ...STREAM, kinds: { ...kinds, 깊은말뚝: { mat: '나무', parts: [{ rod: [[0, -1, 0], [0, 1.4, 0]], r: 0.07 }] } }, mats: { ...mats, 꼰풀: { ...mats.꼰풀, grain: 0.003, yarn: { ...mats.꼰풀.yarn, pull: (26e6 * tie) / 170 } } }, truth } });
    if (turns) bind(w, one(w, '끈'), one(w, '깊은말뚝'), [0, 1.05, 0.07], one(w, '통나무'), [-0.1, 0.12, 1.45], turns);
    w.run(1200);
    const o = one(w, '통나무');
    return o ? at(w, o)[2] : 99;
  };
  ok.ok(run(0) > 0, '떠내려간다 ' + run(0));
  /* 묶인 끝을 두고 돌아 하류로 눕는다: 반 길이만큼 내려간 데서 멎는다 */ const held = run(1);
  ok.ok(held > -3.2 && held < -2.4, '묶여 있다 ' + held);
  /* 짝: 여러 번 감은 것은 비트는 힘도 그만큼 버텨 덜 돈다 */ const stiff = run(8);
  ok.ok(stiff > -3.6 && stiff < held - 0.2, '덜 돈다 ' + stiff);
  ok.ok(run(1, 3) > 0, '끊고 간다 ' + run(1, 3));
});
test('마당을 덮은 얇은 빗물은 그릇을 띄우지 않고, 그릇이 밀어낼 만큼 깊은 물은 띄운다. 비탈의 얇은 물도 깊은 물이 아니다', () => {
  const run = (cm, f = () => 0) => {
    const w = scene([{ kind: '바구니', at: { p: [0.1, f(0.1, 0.1) / 100, 0.1] } }], { ground: ground(f, () => cm), more: { kinds, mats, truth } }),
      p = at(w, one(w, '바구니'));
    /* 고인 물은 곧 옆으로 빠지므로, 물이 있는 동안 가장 높이 뜬 데를 본다 */ let top = 0;
    for (let i = 0; i < 13; i++) {
      w.run(100);
      const o = one(w, '바구니');
      top = Math.max(top, o ? at(w, o)[1] - p[1] : 9);
    }
    return top;
  };
  ok.ok(Math.abs(run(1)) < 0.01, '얇은 물 ' + run(1));
  ok.ok(run(30) > 0.1, '깊은 물 ' + run(30));
  ok.ok(Math.abs(run(1, (x) => 20 * x)) < 0.03, '비탈 ' + run(1, (x) => 20 * x));
});
