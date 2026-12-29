// 장면 방의 목록. 방마다 작은 세계 하나를 세운다. 무엇이 일어나는지는 적지 않는다: 처음에 무엇이 어디 있는지와, 시킨 몸짓이 있으면 그것만 적는다
// { id, set 묶음, name, say 처음 장면, look 볼 것, pick [[열쇠, 이름, [[보이는 말, 값], …]], …], make(o) → { w, each(w, 초), tell(w) → 지금 잰 것 }, eye { at, far, yaw }, run 볼 초, fast 처음 빠르기 }
import fs from 'node:fs';
import { world, man, rest, pose, grip, force, tub } from '../engine/test/kit.js';
import { more } from '../engine/test/tools.js';
import { scene, ground } from '../engine/test/kit4.js';
import { home } from '../engine/test/home.js';
import { laid } from '../engine/test/lives.js';
import { load } from '../engine/0-land/load.js';
import { facing } from '../engine/0-kernel/shape.js';
import { bodyShape } from '../engine/0-kernel/body.js';
const RIVER = load('river'),
  BROOK = load('brook'),
  LIVED = JSON.parse(fs.readFileSync('lived.json')),
  copy = (o) => structuredClone(o),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  now = (w) => w.own.time.read.now(),
  all = (w, kind) => w.own.things.read.all().filter((o) => o.kind === kind),
  at = (w, k) => w.own.things.read.at(k, now(w)).p,
  body = (w, i = 1) => w.own.bodies.read.of(w.k(i)),
  hurt = (w, i = 1) => Math.round(Object.values(body(w, i).wounds).reduce((s, v) => s + v, 0)),
  m = (v, n = 1) => (+v).toFixed(n),
  /* 온도를 바꾸고 그 초부터 닿은 것으로 센다 */ heat = (w, k, T) => {
    w.own.things.do.turn(k, { heat: T - (w.own.things.read.of(k).s.heat ?? 0) });
    const o = w.own.things.read.of(k);
    if (!o.at.hand) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0);
  },
  walk = (pace, ...path) => ({ act: { do: 'go', path, pace } });
const BODY = { 아이: { tall: 1.1, kg: 18, strong: 3, age: 6 }, 어른: {}, 거인: { tall: 3.4, kg: 504, strong: 48 } };
// 제 마음으로 고르는 사람이 사는 마당
const KINDS = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'],
  mind = (P, F, o = {}) => {
    const L = laid(F),
      kinds = Object.fromEntries(KINDS.map((k) => [k, copy(BROOK.known.kinds[k])]));
    return home(
      P.map((q, i) => man(i + 1, q.p, { ...q, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...q.nature }, body: { hunger: 20, thirst: 10, tired: 5, sleepy: 5, gut: 0, ...q.body } })),
      L.F,
      { ground: o.ground ?? ground(), sky: o.sky, start: (o.h ?? 10) * 3600, more: { kinds, mats: copy(BROOK.truth.mats), truth: BROOK.truth.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived: copy(LIVED) }, top: L.top } },
    );
  };
const eaten = (w, i = 1) => w.did(i).filter((d) => d.do === 'gulp' && !d.no).length;

export const LIST = [
  {
    id: 'giant',
    set: '힘',
    name: '거인과 판자',
    say: '누운 사람 위에 판자가 있습니다. 3초 뒤에 일어납니다.',
    look: '판자가 들려서 비키나, 부러지나, 사람이 못 일어나나',
    pick: [
      ['who', '일어나는 몸', [['아이 18kg', '아이'], ['어른 63kg', '어른'], ['거인 504kg', '거인']]],
      ['how', '판자는', [['그냥 얹힘', ''], ['양 끝에 못', '못'], ['돌 두 덩이', '짐'], ['돌 천장 밑', '천장']]],
      ['th', '두께', [['2cm', 0.02], ['5cm', 0.05]]],
    ],
    first: { who: '거인', how: '짐', th: 0.02 },
    eye: { at: [0, 0.9, 0], far: 7.5, yaw: 0.5 },
    run: 20,
    make: ({ who, how, th }) => {
      const { tall = 1.7, kg = 63 } = BODY[who],
        /* 누운 몸 바로 위 */ top = 2 * bodyShape('lie', tall, kg, 1000)[0].r + 0.001,
        M = { ...more, kinds: { ...more.kinds, 판자: box('나무', [1, th / 2, 0.15]), 말뚝: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1, 0]], r: 0.06 }] }, 돌짐: box('돌', [0.2, 0.15, 0.2]), 천장: { mat: '돌', parts: [{ block: [0, top + 0.27, 0], h: [1.2, 0.06, 0.6] }, ...[-1.1, 1.1].map((x) => ({ block: [x, (top + 0.21) / 2, 0], h: [0.1, (top + 0.21) / 2, 0.6] }))] } } },
        F = [{ kind: '판자', at: { p: [0, top, 0] } }];
      if (how === '못') F.push({ kind: '말뚝', at: { p: [-0.9, 0, 0] } }, { kind: '말뚝', at: { p: [0.9, 0, 0] } });
      if (how === '짐') F.push({ kind: '돌짐', at: { p: [-0.7, top + th, 0] } }, { kind: '돌짐', at: { p: [0.7, top + th, 0] } });
      if (how === '천장') F.push({ kind: '천장', at: { p: [0, 0, 0] } });
      const w = world([man(1, [0, 0, 0], { ...BODY[who], dir: [0, 1], at: { pose: 'lie' } })], F, { 1: [[rest(3), pose('stand')], ...[1, 2, 3].map(() => [rest(2), pose('stand')]), [rest(9000)]] }, { more: M });
      if (how === '못') for (const s of [0, 1]) w.bench.sub.submit([['joins.tie', { a: all(w, '판자')[0].k, pa: [s ? 0.9 : -0.9, th / 2, 0], b: all(w, '말뚝')[s].k, pb: [0, top + th / 2, 0], by: { fit: 1 }, firm: 1 }]], 0);
      return { w, tell: () => [['자세', { stand: '일어섬', lie: '누움', sit: '앉음', crawl: '김' }[w.own.things.read.pose(w.k(1))]], ['판자', `${all(w, '판자').length}토막`], ['상처', hurt(w)]] };
    },
  },
  {
    id: 'plank',
    set: '힘',
    name: '구덩이에 걸친 널',
    say: '2m 구덩이 위에 널 하나가 걸쳐 있습니다. 한 사람이 건너갑니다.',
    look: '다리라는 표시는 없습니다. 널의 두께와 몸무게만으로 건너거나 부러집니다',
    pick: [
      ['who', '건너는 몸', [['아이 18kg', '아이'], ['어른 63kg', '어른'], ['거인 504kg', '거인']]],
      ['th', '널의 두께', [['8mm', 0.004], ['3cm', 0.015], ['6cm', 0.03]]],
      ['prop', '가운데', [['비었음', 0], ['기둥으로 받침', 1]]],
    ],
    first: { who: '어른', th: 0.004, prop: 0 },
    eye: { at: [0, -0.2, 0], far: 8, yaw: 0.35 },
    run: 22,
    make: ({ who, th, prop }) => {
      const gap = ground((x) => (Math.abs(x) < 1 ? -160 : 0)),
        w = world([man(1, [-3, 0, 0], BODY[who])], [{ kind: '다리널', at: { p: [0, 0, 0] } }, ...(prop ? [{ kind: '버팀', at: { p: [0, -1.6, 0] } }] : [])], { 1: [[rest(2), walk(0.3, [3, 0, 0])], [rest(9000)]] }, { more: { ...more, kinds: { ...more.kinds, 다리널: box('나무', [1.4, th, 0.3]), 버팀: { mat: '나무', parts: [{ rod: [[0, -0.6, 0], [0, 1.6, 0]], r: 0.1 }] } } }, ground: gap });
      return { w, tell: () => [['자리', `${m(w.at(1)[0])}m`], ['높이', `${m(w.at(1)[1])}m`], ['널', `${all(w, '다리널').length}토막`], ['상처', hurt(w)]] };
    },
  },
  {
    id: 'frame',
    set: '힘',
    name: '기둥 하나를 빼면',
    say: '기둥 넷과 보 넷을 이은 뼈대입니다. 5초에 기둥 하나, 15초에 하나를 더 뺍니다.',
    look: '하나로는 버티는지, 둘이면 어느 쪽으로 무너지는지',
    pick: [['n', '빼는 기둥', [['안 뺌', 0], ['하나', 1], ['둘', 2]]]],
    first: { n: 2 },
    eye: { at: [0, 1, 0], far: 9, yaw: 0.6 },
    run: 40,
    make: ({ n }) => {
      const K = { ...more.kinds, 얕은기둥: { mat: '나무', parts: [{ rod: [[0, -0.05, 0], [0, 2, 0]], r: 0.07 }] }, 긴보: { mat: '나무', parts: [{ rod: [[-1.2, 0.05, 0], [1.2, 0.05, 0]], r: 0.05 }] } },
        Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2],
        w = world([man(1, [0, 0, 6])], [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ kind: '얕은기둥', at: { p: [x, 0, z] } })), ...[-1, 1].map((z) => ({ kind: '긴보', at: { p: [0, 2, z] } })), ...[-1, 1].map((x) => ({ kind: '긴보', at: { p: [x, 2.1, 0], q: Q } }))], { 1: [[rest(90000)]] }, { more: { ...more, kinds: K } }),
        post = (x, z) => all(w, '얕은기둥').find((o) => Math.abs(at(w, o.k)[0] - x) < 0.1 && Math.abs(at(w, o.k)[2] - z) < 0.1);
      for (const b of all(w, '긴보')) {
        const a = w.T.at(b.k, 0),
          side = Math.abs(a.q[1]) > 0.1;
        for (const e of [-1, 1]) w.bench.sub.submit([['joins.tie', { a: b.k, b: post(side ? a.p[0] : e, side ? -e : a.p[2]).k, pa: [e, 0.05, 0], pb: [0, a.p[1] + 0.05, 0], by: { fit: 1 }, firm: 1 }]]);
      }
      const out = (o) => o && w.bench.sub.submit([...w.own.joins.read.of(o.k).map((j) => ['joins.untie', j.i]), ['things.lose', o.k, 1, o.at, '시험']]);
      return { w, each: (s) => (s === 5 && n > 0 ? out(post(-1, -1)) : s === 15 && n > 1 ? out(all(w, '얕은기둥')[0]) : 0), tell: () => [['가장 높은 보', `${m(Math.max(...all(w, '긴보').map((o) => at(w, o.k)[1])))}m`], ['이은 데', w.own.joins.read.all().length]] };
    },
  },
  {
    id: 'pail',
    set: '힘',
    name: '떨어진 그릇',
    say: '그릇 하나를 돌바닥 위에서 놓습니다.',
    look: '같은 높이라도 물이 든 쪽이 무거워서 깨집니다. 깔개가 있으면 다릅니다',
    pick: [
      ['kind', '그릇', [['나무 양동이', '양동이'], ['질그릇 솥', '솥']]],
      ['h', '높이', [['무릎 0.4m', 0.4], ['어깨 1.45m', 1.45], ['3m', 3]]],
      ['water', '속', [['빔', 0], ['물 11kg', 11]]],
      ['on', '바닥', [['돌', 0], ['짚 깔개', 1]]],
    ],
    first: { kind: '양동이', h: 1.45, water: 11, on: 0 },
    eye: { at: [0, 0.8, 0], far: 6, yaw: 0.5 },
    run: 9,
    make: ({ kind, h, water, on }) => {
      const has = kind,
        w = world([man(1, [-3, 0, 0], { dir: [1, 0] })], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: has, at: { p: [2, 0, 0] } }, ...(water ? [{ kind: '물', n: water, at: { in: 1 } }] : []), ...(on ? [{ kind: '깔개', at: { p: [0, 0.3, 0] } }] : [])], { 1: [[rest(9000)]] }, { more: { ...more, kinds: { ...more.kinds, 판돌: box('돌', [0.8, 0.15, 0.8]), 깔개: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.6, 0.1, 0.6], fill: 0.3 }] }, [has]: RIVER.known.kinds[has] }, mats: { ...more.mats, ...RIVER.truth.mats }, truth: { ...more.truth, [has]: RIVER.truth.kinds[has] } } }),
        held = () => all(w, '물').reduce((n, o) => n + (o.at.in !== undefined ? o.n : 0), 0);
      return {
        w,
        each: (s) => {
          if (s !== 2) return;
          const o = all(w, has)[0],
            t = now(w);
          w.bench.sub.submit([['things.move', o.k, o.n, o.at, { way: [[0, 0.3 + (on ? 0.2 : 0) + h, 0]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
        },
        tell: () => [['그릇', all(w, has).some((o) => o.marks?.broken) || all(w, has).length !== 1 ? `깨짐 ${all(w, has).length}토막` : '성함'], ...(water ? [['든 물', `${m(held())}kg`]] : [])],
      };
    },
  },
  {
    id: 'slope',
    set: '힘',
    name: '비탈 오르기',
    say: '10m 오르막을 오릅니다. 비 오는 날은 30분 맞은 뒤에 떠납니다.',
    look: '발이 땅을 미는 만큼만 갑니다. 젖고 가파를수록 느려지다 미끄러집니다',
    pick: [
      ['s', '기울기', [['완만 0.1', 0.1], ['0.3', 0.3], ['가파름 0.6', 0.6]]],
      ['wet', '땅', [['마름', 0], ['비에 젖음', 1]]],
      ['pace', '걸음', [['걷기', 0.3], ['뛰기', 1]]],
    ],
    first: { s: 0.3, wet: 1, pace: 0.3 },
    eye: { at: [-6, 1.3, 0], far: 9, yaw: 0.25, follow: 1 },
    run: 40,
    make: ({ s, wet, pace }) => {
      const y = (x) => (x + 7) * 100 * s,
        soak = wet ? 1800 : 0,
        w = scene([], { sky: wet ? { rain: 20, wind: 1 } : '맑음', ground: ground(y), people: [man(1, [-6, y(-6) / 100, 0.25], { dir: [1, 0] })], plans: { 1: [[rest(soak + 2), walk(pace, [4, y(4) / 100, 0.25])], [rest(9000)]] } });
      if (soak) w.run(soak);
      return { w, tell: () => [['간 거리', `${m(w.at(1)[0] + 6)}m`], ['지침', Math.round(body(w).g.tired)]] };
    },
  },
  {
    id: 'spread',
    set: '불',
    name: '불이 옮아가기',
    say: '불붙은 가지 옆에 짚단과 통널이 줄지어 있습니다.',
    look: '닿을 만큼 가까운 마른 것에만 옮습니다. 젖은 것은 마른 뒤에 붙습니다',
    pick: [
      ['gap', '사이', [['한 뼘', 0.62], ['두 뼘', 0.85], ['멀리', 1.6]]],
      ['wet', '짚단', [['마름', 0], ['젖음', 1]]],
      ['sky', '하늘', [['맑음', '맑음'], ['비', '비']]],
    ],
    first: { gap: 0.62, wet: 0, sky: '맑음' },
    eye: { at: [0.9, 0.4, 0], far: 6, yaw: 0.5 },
    run: 3600,
    fast: 30,
    make: ({ gap, wet, sky }) => {
      const w = scene([{ kind: '가지', at: { p: [-0.8, 0, 0] } }, ...[0, 1, 2].map((i) => ({ kind: i < 2 ? '짚단' : '통널', at: { p: [-0.8 + (i === 0 ? 0.42 : 0.42 + gap * i + (i > 1 ? 0.05 : 0)), 0, 0] } }))], { sky, light: [['가지', 0]], more: { kinds: { 통널: { mat: '나무', parts: [{ block: [0, 0.25, 0], h: [0.3, 0.25, 0.6] }], fill: 0.2 } }, top: { first: [{}, { s: wet ? { wet: 1 } : {} }, { s: wet ? { wet: 1 } : {} }, {}] } } });
      return { w, tell: () => [['타는 것', w.fires().length], ['남은 짚단', all(w, '짚단').length], ['통널', all(w, '통널').length ? `${Math.round(all(w, '통널')[0].s.heat ?? 0)}도` : '다 탐']] };
    },
  },
  {
    id: 'grasp',
    set: '불',
    name: '뜨거운 돌 쥐기',
    say: '앞의 돌을 쥡니다. 모르고 쥐거나, 아플 줄 알고 버틸 마음으로 쥡니다.',
    look: '손은 생각하기 앞에 펴집니다. 알고 버티면 데면서도 쥐고 있습니다',
    pick: [
      ['T', '돌의 온도', [['40도', 40], ['60도', 60], ['100도', 100]]],
      ['bear', '마음', [['모름', 0], ['버틸 마음', 100]]],
    ],
    first: { T: 100, bear: 0 },
    eye: { at: [0, 0.95, 0.2], far: 4.3, yaw: 0.7 },
    run: 20,
    make: ({ T, bear }) => {
      const B = (g) => (bear ? { ...g, act: { ...g.act, bear } } : g),
        w = scene([{ kind: '주먹돌', at: { p: [-0.1, 0, 0.35] } }], { sky: '맑음', people: [man(1, [0, 0, 0], { dir: [0, 1], body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 } })], plans: { 1: [[rest(3), B(grip([-0.1, 0, 0.35], '주먹돌')), B(rest(1e6))]] }, more: { kinds: { 주먹돌: box('돌', [0.07, 0.07, 0.07]) } } });
      heat(w, w.find('주먹돌').k, T);
      return { w, tell: () => [['손', w.T.held(w.k(1)).length ? '쥐고 있음' : '빈손'], ['팔의 상처', m(body(w).wounds.arm ?? 0)], ['돌', `${Math.round(w.find('주먹돌').s.heat)}도`]] };
    },
  },
  {
    id: 'sleeper',
    set: '불',
    name: '자는 이의 자리가 뜨거워지면',
    say: '돌판 위에서 자고 있습니다. 5초에 돌판의 온도가 바뀝니다.',
    look: '자는 몸도 물러납니다. 미지근하면 그대로 잡니다. 천천히 데워지면 몸은 모릅니다',
    pick: [['T', '돌판', [['30도', 30], ['60도', 60], ['120도', 120]]], ['slow', '데워지기', [['갑자기', 0], ['30초에 걸쳐', 1]]]],
    first: { T: 60, slow: 0 },
    eye: { at: [0, 0.3, 0], far: 5, yaw: 0.6 },
    run: 60,
    make: ({ T, slow }) => {
      const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [man(1, [0, 0.1, 0], { dir: [0, 1], body: { hunger: 20, thirst: 20, tired: 60, sleepy: 80, gut: 0 }, at: { pose: 'lie' } })], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 판돌: box('돌', [0.5, 0.05, 0.95]) } } }),
        k = w.find('판돌').k;
      w.own.bodies.do.sleep(w.k(1), now(w));
      return { w, each: (s) => (slow ? s >= 5 && s < 35 && heat(w, k, 22 + ((T - 22) * (s - 4)) / 30) : s === 5 && heat(w, k, T)), tell: () => [['잠', body(w).asleep ? '잔다' : '깸'], ['돌판', `${Math.round(w.find('판돌').s.heat ?? 22)}도`], ['물러난 거리', `${m(Math.hypot(w.at(1)[0], w.at(1)[2]))}m`], ['상처', hurt(w)]] };
    },
  },
  {
    id: 'float',
    set: '물',
    name: '뜨고 가라앉기',
    say: '마른 구덩이에 여러 물건이 있습니다. 5분에 걸쳐 물이 차오릅니다.',
    look: '나무, 돌, 얇은 널, 빈 통이 저마다 제 무게만큼 잠깁니다',
    pick: [['cm', '차는 물', [['20cm', 20], ['60cm', 60], ['1m', 100]]]],
    first: { cm: 100 },
    eye: { at: [0, -0.6, 0], far: 7.5, yaw: 0.5 },
    run: 420,
    fast: 30,
    make: ({ cm }) => {
      const pit = (x, z) => Math.abs(x) < 2 && Math.abs(z) < 1.5,
        w = scene([{ kind: '큰토막', at: { p: [-1.2, -1.1, 0.4] } }, { kind: '돌덩이', at: { p: [-0.4, -1.1, -0.4] } }, { kind: '넓은널', at: { p: [0.5, -1.1, 0.4] } }, { kind: '빈통', at: { p: [1.3, -1.1, -0.4] } }], { ground: ground((x, z) => (pit(x, z) ? -110 : 0)), people: [man(1, [0, 0, 3], { dir: [0, -1] })], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 큰토막: box('나무', [0.2, 0.2, 0.2]), 돌덩이: box('돌', [0.18, 0.15, 0.18]), 넓은널: box('나무', [0.4, 0.03, 0.3]), 빈통: { mat: '나무', holds: 40, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.015) } } } }),
        G = w.own.ground,
        cells = Array.from({ length: 1024 }, (_, c) => c).filter((c) => pit(...G.read.midOf(c)));
      /* 물 1cm 는 칸(0.25㎡)마다 2.5kg 이다 */ return { w, each: (s) => s % 5 === 0 && s <= 300 && cells.forEach((c) => G.do.pour(c, (cm / 60) * 2.5)), tell: () => [['물', `${Math.round(100 * G.read.water(0, 0))}cm`], ...['큰토막', '돌덩이', '넓은널', '빈통'].map((k) => [k, w.find(k) ? `${Math.round(100 * (w.bench.from.bath(w.find(k).k)?.part ?? 0))}% 잠김` : '떠남'])] };
    },
  },
  {
    id: 'swim',
    set: '물',
    name: '깊은 물에 빠진 몸',
    say: '2.4m 깊이의 물 한가운데에 사람이 있습니다. 1분 버티다 뭍으로 갑니다.',
    look: '몸은 저절로 뜨지 않습니다. 힘을 써서 버티고, 다하면 가라앉습니다',
    pick: [['tired', '몸', [['성함', 20], ['거의 지침', 99]]], ['go', '하려는 것', [['뭍으로', 1], ['그대로 버팀', 0]]]],
    first: { tired: 20, go: 1 },
    eye: { at: [1.5, -0.4, 0], far: 13, yaw: 0.5 },
    run: 600,
    fast: 5,
    make: ({ tired, go }) => {
      const pit = (x, z) => x > 0 && x < 6 && Math.abs(z) < 5,
        w = scene([], { people: [man(1, [3, -0.5, 0], { dir: [-1, 0], body: { hunger: 20, thirst: 20, tired, sleepy: 8, gut: 0 } })], plans: { 1: go ? [[rest(60), walk(0.8, [-1, 0, 0]), pose('stand'), rest(1e6)]] : [[rest(1e6)]] }, ground: ground((x, z) => (pit(x, z) ? -250 : 0), (x, z) => (pit(x, z) ? 235 : 0)) });
      return { w, tell: () => [['높이', `${m(w.at(1)[1])}m`], ['지침', Math.round(body(w).g.tired)], ['숨', body(w).alive ? '붙어 있음' : '끊어짐']] };
    },
  },
  {
    id: 'bread',
    set: '마음',
    name: '가는 길 옆에 생긴 먹을 것',
    say: '배고픈 사람이 길 끝의 먹을 것 더미로 갑니다. 가는 동안 길 옆에 같은 것이 생깁니다.',
    look: '「멈춰라」는 규칙은 없습니다. 새로 본 것이 가던 것보다 나으면 발길을 돌립니다',
    pick: [['side', '길 옆에', [['먹을 것이 생김', 1], ['안 생김', 0]]], ['hunger', '배고픔', [['조금 30', 30], ['60', 60], ['몹시 85', 85]]]],
    first: { side: 1, hunger: 60 },
    eye: { at: [0.6, 0.4, 3.2], far: 10, yaw: 1.1 },
    run: 600,
    make: ({ side, hunger }) => {
      const w = mind([{ p: [0, 0, 0], body: { hunger } }], Array.from({ length: 3 }, (_, i) => ({ kind: '익은 마', at: { p: [-0.35 + i * 0.35, 0, 7] } }))),
        some = all(w, '마')[0];
      let put = !side;
      return {
        w,
        each: () => {
          if (put || w.at(1)[2] < 1.2) return;
          put = true;
          const z = w.at(1)[2] + 0.8;
          for (const x of [1.4, 1.65, 1.9]) w.own.things.do.gain({ kind: '마', n: 1, s: copy(some.s), of: some.of && copy(some.of) }, { p: [x, 0, z] }, 9000000 + Math.round(x * 100));
        },
        tell: () => [['자리', `앞으로 ${m(w.at(1)[2])}m, 옆으로 ${m(w.at(1)[0])}m`], ['배고픔', Math.round(body(w).g.hunger)], ['남은 먹을 것', m(all(w, '마').reduce((n, o) => n + (o.at.gut === undefined ? o.n : 0), 0))]],
      };
    },
  },
  {
    id: 'gone',
    set: '마음',
    name: '가던 것이 없어지면',
    say: '7m 앞의 먹을 것으로 갑니다. 가는 동안 그것이 없어집니다. 옆 9m에 하나가 더 있습니다.',
    look: '없어진 것을 본 자리에서 발길을 돌리나',
    pick: [['take', '앞의 것', [['없어짐', 1], ['그대로', 0]]]],
    first: { take: 1 },
    eye: { at: [3.5, 0.3, 3], far: 13, yaw: 0.8 },
    run: 600,
    make: ({ take }) => {
      const w = mind([{ p: [0, 0, 0], body: { hunger: 60 } }], [{ kind: '익은 마', at: { p: [0, 0, 7] } }, { kind: '익은 마', at: { p: [7, 0, 0.5] } }]),
        A = all(w, '마').sort((a, b) => at(w, b.k)[2] - at(w, a.k)[2])[0].k;
      let done = !take;
      return {
        w,
        each: () => {
          if (done || w.at(1)[2] < 1.5) return;
          done = true;
          const o = w.own.things.read.of(A);
          w.own.things.do.move(A, o.n, o.at, { p: [-30, 0, 7] });
        },
        tell: () => [['자리', `앞 ${m(w.at(1)[2])}m, 옆 ${m(w.at(1)[0])}m`], ['배고픔', Math.round(body(w).g.hunger)], ['남은 먹을 것', m(all(w, '마').reduce((n, o) => n + (o.at.gut === undefined ? o.n : 0), 0))]],
      };
    },
  },
  {
    id: 'roll',
    set: '마음',
    name: '굴러 오는 것',
    say: '가만히 서 있는 사람에게 무엇이 굴러 옵니다. 시킨 것은 없습니다.',
    look: '보이는 데서 오는지, 맞으면 다치는지를 제가 알아서 비킵니다',
    pick: [
      ['what', '굴러 오는 것', [['돌', '구르는돌'], ['짚단', '구르는짚']]],
      ['deg', '오는 쪽', [['앞', 0], ['옆', 80], ['등 뒤', 180]]],
      ['off', '길', [['곧바로', 0], ['2m 비껴', 2]]],
    ],
    first: { what: '구르는돌', deg: 0, off: 0 },
    eye: { at: [0, 0.7, 3], far: 13, yaw: 1.1 },
    run: 16,
    make: ({ what, deg, off }) => {
      const R = 0.3,
        ball = { ...BROOK.known.kinds.돌, parts: [{ rod: [[-0.2, R, 0], [0.2, R, 0]], r: R }] },
        reed = BROOK.known.kinds.억새,
        kinds = { ...copy(BROOK.known.kinds), 구르는돌: ball, 구르는짚: { ...ball, mat: '마른풀', fill: 0.4, see: reed.see, hue: reed.hue } },
        w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 } })], [{ kind: what, at: { p: [6, 0, 6] } }], { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600, more: { kinds, known: { lived: copy(LIVED) } } });
      const me = w.k(1),
        a = (deg * Math.PI) / 180,
        u = [Math.sin(a), Math.cos(a)];
      let gone = 0;
      const p0 = at(w, me);
      w.bench.sub.submit([['things.move', me, 1, w.T.of(me).at, { p: p0, q: facing(0, 1) }]]);
      {
          const o = all(w, what)[0],
            P = [p0[0] + u[0] * 7 + u[1] * off, p0[1] + 0.05, p0[2] + u[1] * 7 - u[0] * off],
            t = now(w),
            v = 4;
          w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [P, [...P]], from: t, v: 0, end: t + 1, q: facing(u[0], u[1]), falls: 1, go: { v: [-u[0] * v, 0, -u[1] * v], w: [(-u[1] * v) / R, 0, (u[0] * v) / R] } }]]);
      }
      return {
        w,
        each: (s) => {
          gone = Math.max(gone, Math.hypot(w.at(1)[0] - p0[0], w.at(1)[2] - p0[2]));
        },
        tell: () => [['비킨 거리', `${m(gone)}m`], ['상처', m(hurt(w))]],
      };
    },
  },
  {
    id: 'ember',
    set: '마음',
    name: '곁의 이에게 불붙은 가지가',
    say: '앉아서 움직이지 못하는 사람의 몸에 불붙은 가지가 닿아 있습니다. 1.5m 옆에 한 사람이 있습니다.',
    look: '제 손을 데면서도 집어 치우나. 그 사람이 없거나 정이 없으면 다릅니다',
    pick: [
      ['near', '닿은 데', [['곁의 사람', 1], ['아무도 없음', 0]]],
      ['like', '사이', [['가까움', 60], ['남남', 0]]],
      ['kind', '인정', [['많음', 0.8], ['적음', 0.1]]],
    ],
    first: { near: 1, like: 60, kind: 0.8 },
    eye: { at: [0.1, 0.5, -0.8], far: 6, yaw: 0.9 },
    run: 40,
    make: ({ near, like, kind }) => {
      const L = laid([{ kind: '익은 마', at: { p: [-3, 0, 4] } }, { kind: '나뭇가지', at: { p: [0.3, 0, -1.5] } }]),
        w = home([man(1, [0, 0, 0], { face: 0, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 인정: kind }, likes: { 1: like }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0, gut: 0 } }), man(2, near ? [0, 0, -1.5] : [-6, 0, -6], { face: 1, at: { pose: 'sit' }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40, gut: 0 } })], L.F, { ground: ground(), start: 10 * 3600, force: { 2: [[{ act: { do: 'rest', bear: 100 }, for: 1e5 }]] }, more: { kinds: Object.fromEntries(KINDS.map((k) => [k, copy(BROOK.known.kinds[k])])), mats: copy(BROOK.truth.mats), truth: BROOK.truth.kinds, known: { lived: copy(LIVED) }, top: L.top } }),
        M = w.bench.minds.get(w.k(1)).save();
      /* 작은 마당에는 이웃 명부가 없어 사이를 손으로 넣는다 */ M.rel[1] = { like, sore: 0, no: -1e9, base: like };
      M.who[1] = { f: 0, nm: '세찬', told: 1 };
      w.own.fire.do.light({ k: all(w, '나뭇가지')[0].k, t: now(w) });
      return { w, tell: () => [['치운 이의 상처', m(hurt(w))], ['앉은 이의 상처', m(hurt(w, 2))]] };
    },
  },
  {
    id: 'four',
    set: '마음',
    name: '넷이 먹을 것 하나로',
    say: '배고픈 넷이 4m 밖에서 가운데의 마를 봅니다.',
    look: '저마다 제가 본 것으로 고릅니다. 누가 쥐고, 나머지는 무엇을 하나',
    pick: [['yams', '마', [['하나', 1], ['둘', 2], ['넷', 4]]]],
    first: { yams: 1 },
    eye: { at: [0, 0.5, 0], far: 11, yaw: 0.6 },
    run: 300,
    fast: 5,
    make: ({ yams }) => {
      const P = [[4, 0], [0, 4], [-4, 0], [0, -4]],
        w = mind(P.map(([x, z]) => ({ p: [x, 0, z], dir: [-x / 4, -z / 4], body: { hunger: 80, thirst: 5 } })), Array.from({ length: yams }, (_, i) => ({ kind: '마', at: { p: [0.2 * i, 0, 0] } })));
      return { w, tell: () => P.map((_, i) => [`${i + 1}번`, `배고픔 ${Math.round(body(w, i + 1).g.hunger)} · ${eaten(w, i + 1)}번 먹음`]) };
    },
  },
  {
    id: 'day',
    set: '마음',
    name: '혼자 사는 하루',
    say: '침대, 물, 먹을 것, 땔감이 있는 마당에 사람 하나가 아침부터 삽니다. 시킨 것은 없습니다.',
    look: '언제 먹고 마시고 눕는지. 빠르게 돌려 보세요',
    pick: [['h', '시작', [['아침 6시', 6], ['저녁 7시', 19]]], ['body', '몸', [['성함', 20], ['배고픔 70', 70]]]],
    first: { h: 6, body: 20 },
    eye: { at: [0.5, 0.3, 1], far: 14, yaw: 0.5 },
    run: 86400,
    fast: 60,
    make: ({ h, body: hunger }) => {
      const IN = (x, z) => x > 5 && x < 7 && z > -2.5 && z < 2.5,
        g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
      g.wet = g.water.map((v) => (v > 0 ? '개울물' : null));
      g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
      g.rain = '개울물';
      const w = mind([{ p: [0, 0, 1], at: { bed: 0 }, body: { hunger, thirst: 15 } }], [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [0, 0, 3.5] } }, ...Array.from({ length: 10 }, (_, i) => ({ kind: i % 2 ? '마' : '익은 마', at: { p: [-2 + (i % 5) * 0.4, 0, 5 + Math.floor(i / 5) * 0.5] } })), ...[0, 1, 2, 3].map((i) => ({ kind: '나뭇가지', at: { p: [2.5 + i * 0.3, 0, -2] } }))], { ground: g, h });
      return { w, tell: () => [['배고픔', Math.round(body(w).g.hunger)], ['목마름', Math.round(body(w).g.thirst)], ['졸음', Math.round(body(w).g.sleepy)], ['추위', Math.round(body(w).g.cold)]] };
    },
  },
];
