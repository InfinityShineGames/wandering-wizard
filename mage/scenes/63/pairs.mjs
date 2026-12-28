// 검토 63(대원칙)의 뒤집은 짝. node scenes/63/pairs.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard as farm, B as TRUTH } from '../tmp/kit.mjs';
import { yard, one, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
import { compared } from '../../engine/2-mind/think.js';
import { make as memory } from '../../engine/2-mind/memory.js';
import { make as ways } from '../../engine/2-mind/way.js';
import { make as tools } from '../../engine/2-mind/tools.js';
import { make as nature } from '../../engine/2-mind/nature.js';
import { make as recall } from '../../engine/2-mind/recall.js';
import { make as trust } from '../../engine/2-mind/trust.js';
import { make as ahead } from '../../engine/2-mind/ahead.js';
import { make as price } from '../../engine/2-mind/price.js';
import { world, man, rest } from '../../engine/test/kit.js';
import { credit } from '../../engine/2-mind/credit.js';
import { forget } from '../../engine/2-mind/once.js';
import { strand, twine } from '../../engine/0-kernel/yarn.js';
import { first, pass, show } from '../../engine/0-kernel/gene.js';
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, r(x, n)])) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v);
/* 한 사람이 잠깐 산 마당과, 그 마음을 들여다볼 셈들 */ const mind = (o) => {
  const w = farm({ H: 0.004, food: [], ...o }),
    m = w.bench.minds.get(w.k(1)).save(),
    C = compared.get(m).C,
    M = memory(C),
    W = ways(C, M),
    X = { ...tools(C, M, W), T: nature(C, M, W) },
    R = recall(C, M, X),
    B = trust(C, M, X, R),
    F = ahead(C, X, R, B),
    V = price(C, X, R, B, F);
  return { w, m, C, X, R, B, F, V, A: C.lore };
};
const know = (m, k, e) => {
  m.know[k] = { ...m.know[k], ...e };
  m.kv++;
  forget(m);
};
const P = {
  여럿: ['마 곁에 한 시간 앉았더니 까닭 모르게 10 추웠다. 마가 하나, 셋, 열둘. 그 앎으로 같은 자리의 다음 한 시간을 내다본다. 짐작: 배울 때는 몇 개든 하나로 치고 내다볼 때는 개수만큼 더해서, 열둘이면 열두 배를 내다본다', () => {
    for (const n of [1, 3, 12]) {
      const { m, R, B, F, A } = mind({ more: Array.from({ length: n }, (_, i) => ({ kind: '마', at: { p: [0.7 * Math.cos((i * 6.283) / n), 0, 1 + 0.7 * Math.sin((i * 6.283) / n)] } })) }),
        p = [0, 0, 1],
        me = { ...m.self, p, pose: 'sit', act: null },
        T = () => F.world(m, B.things(m)),
        see = () => F.rates(m, T(), p, 'sit', R.sky(m, p)).cold * 60,
        cues = B.about(m, me).map(([key, x]) => ({ key, x, b: R.belief(m, key), n: {}, one: A.span(key.split(' ')[0]) })),
        yam = cues.filter((c) => c.key.startsWith('n ') && A.looks[A.base(+c.key.split(' ')[1])].like === '마'),
        was = see(),
        raw = cues.reduce((s, c) => s + (c.b?.cold ?? 0) * c.x, 0),
        { know: K } = credit(cues, { cold: 40 }, { cold: 40 + raw + 10 }, { h: 1, idle: { cold: [1, 1] }, doubt: 0.6 }),
        got = K.filter(([k]) => yam.some((c) => c.key === k)).reduce((s, [, , v]) => s + v, 0);
      for (const [k, g, v] of K) if (yam.some((c) => c.key === k)) know(m, k, { [g]: v });
      console.log(' ', '마', n, '| 배울 때 센 마의 열쇠', yam.length, '| 마에게 돌린 추위(한 시간에)', r(got), '| 다음 한 시간에 마 때문에 추워질 줄로 내다본 것', r(see() - was), '| 배');
    }
  }],
  숨: ['1분 사이에 100이 나빠졌고, 그때 새로 있던 것은 하나다. 느낌만 바꾼다. 짐작: 추위와 다침은 그것 탓이 되는데 숨은 「저절로 그랬으려니」가 되어 거의 안 남는다', () => {
    const { A } = mind({}),
      idle = {};
    for (const pose of ['stand', 'sit', 'lie']) for (const i of A.skies.keys()) for (const [g, v] of Object.entries(A.bare(pose, i))) idle[g] = [Math.max(idle[g]?.[0] ?? 0, v), Math.max(idle[g]?.[1] ?? 0, -v)];
    for (const g of ['hurt', 'cold', 'sore', 'sick', 'breath']) {
      const { know: K, shock } = credit([{ key: '새것', x: 1 / 60, b: {}, n: {}, one: 1 }], { [g]: 0 }, { [g]: 100 }, { h: 1 / 60, idle, doubt: 0.6 });
      console.log(' ', g, '| 저절로 한 시간에 달라지던 만큼이라 여기는 값', r(idle[g] ?? 0), '| 100 가운데 그것 탓으로 배운 것', r((K[0]?.[2] ?? 0) / 60, 3), '| 놀랐나', shock);
    }
  }],
  돌아본: ['물 1kg을 마신 뒤 세 시간. 그 사이 둘레를 본 간격만 바꾼다. 짐작: 자주 본 사람일수록 마신 것이 마음에서 빨리 흐려진다', () => {
    for (const step of [1, 60, 1800, 10800]) {
      const { m, B, w } = mind({}),
        v = { did: [], self: structuredClone(m.self), weather: m.sky, felt: [], heard: [] };
      m.trace = { 'e 10': 1 };
      m.ep = null;
      B.learn(m, v);
      m.trace = { 'e 10': 1 };
      for (let t = 0; t < 10800; t += step) {
        m.t += step;
        forget(m);
        B.learn(m, v);
      }
      console.log(' ', step + '초마다', '| 세 시간 뒤 마음에 남은 몫', r(m.trace['e 10'], 3));
    }
  }],
  먼저: ['마 둘이 1m와 12m에 있다. 놓은 차례(번호)만 바꾼다. 짐작: 한 몫의 값을 종류마다 한 번만 세어, 먼저 적힌 마의 값이 둘 모두의 값이 된다', () => {
    for (const [n, L] of [['가까운 것 먼저', [1, 12]], ['먼 것 먼저', [12, 1]]]) {
      const { m, V } = mind({ more: L.map((d) => ({ kind: '마', at: { p: [-3 + 0.1, 0, 2 - d] } })), who: { body: { hunger: 55 } } }),
        t = V.tally(m);
      console.log(' ', n, '|', t.O.filter(({ o }) => o.t?.s.like === '마').map(({ o, use }) => ({ 거리: r(Math.hypot(o.t.p[0] - m.self.p[0], o.t.p[2] - m.self.p[2]), 1), '하나를 먹어 축나는 값': r(use, 1) })), '| 고른 것', JSON.stringify([m.doing?.what, m.doing?.key]));
    }
  }],
  냄새칸: ['배고픔 60인 사람 앞 1m에 반 넘게 썩은 마 셋, 4m에 성한 마 셋이 있다. 짝: 처음 기억의 냄새가 적힌 칸의 이름을 지금 코가 보내는 이름(smell.foul)으로 고친다. 다른 것은 같다. 짐작: 지금 기억으로는 썩은 마가 성한 마와 똑같은 것이라 가까운 썩은 것을 먹고, 이름만 고치면 성한 것을 먹는다', () => {
    const NOSE = ['foul', 'toast'],
      fix = (l) => {
        for (const q of l.look) {
          const S = Object.fromEntries(NOSE.filter((n) => q[n] !== undefined).map((n) => [n, q[n]]));
          for (const n of NOSE) delete q[n];
          if (Object.keys(S).length) q.smell = S;
        }
        for (const n of NOSE) {
          l.weigh.look['smell.' + n] = l.weigh.look[n];
          delete l.weigh.look[n];
        }
      };
    for (const [n, mut] of [['지금 기억', undefined], ['칸의 이름만 고친 기억', fix]]) {
      const w = farm({ H: 0, food: [], mut, who: { body: { hunger: 60, thirst: 5, gut: 0 } }, more: [...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [0.6 + i * 0.3, 0, 1.6] } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-0.3 + i * 0.3, 0, -3] } }))], init: (w) => {
          for (const o of w.T.all().filter((o) => o.kind === '마' && o.at.p[2] > 0)) w.own.things.do.turn(o.k, { rot: 0.6 });
        } });
      w.run(60);
      const m = w.bench.minds.get(w.k(1)).save(),
        A = compared.get(m).C.lore,
        look = w.bench.sense.round(w.k(1)).things.filter((o) => o.like === '마' || m.look[o.i]).map((o) => o.look).find((l) => l?.smell?.foul) ?? {},
        k = A.kin({ like: '마', n: 1, look });
      w.run(3600);
      const Y = w.T.all().filter((o) => o.kind === '마' && o.at.p),
        left = (bad) => r(Y.filter((o) => (o.s.rot ?? 0) > 0.3 === bad).reduce((s, o) => s + o.n, 0), 1);
      console.log(' ', n, '| 코와 눈에 온 것', JSON.stringify(look), '| 떠올린 겪은 것', k.base, JSON.stringify({ ...A.looks[k.base], g: undefined, like: undefined }), '닮은 만큼', r(k.sure), '| 한 시간 뒤 바닥에 남은 썩은 마', left(true), '성한 마', left(false), '| 앓음', r(w.own.bodies.read.of(w.k(1)).sick, 0), '| 배고픔', r(w.mind(1).self.g.hunger, 0));
    }
  }],
  짠것: ['삼킨 것이 앞으로 목마름을 8 바꿀 줄 안다. 부호만 바꾼다. 짐작: 풀 것은 벌써 친 것으로 세는데, 더 목마르게 할 것은 안 센다', () => {
    for (const v of [-8, 8]) {
      const { m, F, R } = mind({ who: { body: { thirst: 40 } } });
      m.trace = { 'e 0': 1 };
      know(m, 'l e 0', { thirst: v / 3 });
      console.log(' ', '앞으로 올 줄 아는 것', v, '| 느끼는 목마름', r(m.self.g.thirst), '| 셈의 처음 값', r(F.state(m).thirst));
    }
  }],
  끈: ['억새 한 다발의 무게와 온 모양은 같다. 조각만 긴 쪽으로 둘, 넷으로 나눠 적는다. 짐작: 가닥이 짧고 굵은 것이 되어 두 배, 네 배 버틴다', () => {
    const K = load('brook').known.kinds.억새,
      M = load('brook').truth.mats[K.mat],
      b = { block: [0, 0.05, 0], h: [0.4, 0.05, 0.05] },
      cut = (n) => Array.from({ length: n }, (_, i) => ({ block: [-0.4 + (0.8 * (i + 0.5)) / n, 0.05, 0], h: [0.4 / n, 0.05, 0.05] }));
    for (const n of [1, 2, 4]) {
      const f = { kg: 1, parts: cut(n) },
        t = twine({ V: 1 / (M.pile?.solid ?? M.dens), L: 0.8 / n, d: M.grain, shear: M.yarn.shear }, { F: 200 });
      console.log(' ', '조각', n, '| 안 꼰 다발', r(strand(f, M), 3), '| 꼬면(works.braid 가 재는 길이로)', r(t, 4));
    }
    void b;
  }],
  올: ['올의 길이와 굵기, 비비는 힘, 무게를 열 배와 십분의 일로. 짐작: 힘과 무게에는 이어지고, 올의 길이는 굵기의 스무 배에서 뚝 끊긴다', () => {
    const M = load('brook').truth.mats[load('brook').known.kinds.억새.mat],
      base = { V: 0.001, L: 0.8, d: M.grain, shear: M.yarn.shear },
      N = (o, F = 200) => ((t) => (t ? { r_mm: r(t.r * 1000), long: r(t.long), kJ: r(t.J / 1000), N: r((base.V * (o.V ? o.V / base.V : 1) / t.long) * M.yarn.pull * 0.1735) } : null))(twine({ ...base, ...o }, { F }));
    console.log('  처음', N({}));
    for (const F of [2, 20, 2000]) console.log('  비비는 힘', F, N({}, F));
    for (const L of [8, 0.08, 19.9 * M.grain, 20.1 * M.grain]) console.log('  올의 길이', r(L, 4), N({ L }));
    for (const V of [0.01, 0.0001]) console.log('  무게', V, N({ V }));
  }],
  반만: ['억새를 꼬는 일을 0, 반, 거의 다, 다 했다. 짐작: 다 되기 바로 앞까지 안 꼰 것과 똑같다가 한 번에 수십 배가 된다', () => {
    for (const k of [0, 0.5, 0.99, 1]) {
      const w = live(yard('brook', { first: [{ kind: '억새', at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1] })] }), { plans: { 1: [[{ act: { do: 'force', with: null, on: { p: [0, 0, 0], like: '억새' }, dir: [0, 0, -1], size: 1 }, for: 30 }, { act: { do: 'rest' }, for: 9 }]] } });
      w.run(35);
      const o = w.all('억새')[0],
        key = Object.keys(o.s.work ?? {})[0],
        J = w.bench.from.works.braid(o.k, { r: +key.slice(6) / 1e4 }).J;
      w.bench.sub.submit([['things.turn', o.k, { work: { [key]: k * J - o.s.work[key] } }]], 0, '대역');
      w.run(1);
      console.log(' ', '한 일의 몫', k, r(w.bench.from.strand(w.all('억새')[0].k), 3));
    }
  }],
  피: ['부모 둘의 타고난 값에서 아이 2만을 낳는다. 짐작: 아이들의 가운데가 부모의 가운데이고, 여러 대를 내려가도 가운데가 한쪽으로 안 밀린다', () => {
    for (const [a, b] of [[0.1, 0.1], [0.1, 0.9], [0, 1], [0.5, null]]) {
      const A = first(a, 1, '겁'),
        B = b === null ? null : first(b, 2, '겁'),
        L = Array.from({ length: 20000 }, (_, i) => show(pass(A, B, i, '겁'))),
        avg = L.reduce((s, v) => s + v, 0) / L.length;
      console.log(' ', '부모', a, b ?? '모름', '| 아이들의 가운데', r(avg, 3), '가장 작은 것', Math.min(...L), '가장 큰 것', Math.max(...L));
    }
    let G = Array.from({ length: 2000 }, (_, i) => first(i % 2 ? 0.2 : 0.8, i, '겁'));
    for (let g = 0; g <= 30; g++) {
      if (g % 10 === 0) ((V) => console.log('  ' + g + '대', '가운데', r(V.reduce((s, v) => s + v, 0) / V.length, 3), '흩어진 만큼', r(Math.sqrt(V.reduce((s, v) => s + (v - 0.5) ** 2, 0) / V.length), 3)))(G.map(show));
      G = G.map((_, i) => pass(G[(i * 7 + g) % G.length], G[(i * 13 + 5 * g + 1) % G.length], g * 1e5 + i, '겁'));
    }
  }],
  디딘널: ['두께 1.6cm, 너비 30cm, 길이 4m인 널을 3.6m 벌려 걸친다. 가운데에 63kg이 얹힌다. 짝: 돌인가, 선 사람인가. 손계산으로 43MPa라 나무(34MPa)는 부러진다. 짐작: 돌에는 부러지고 사람에는 휘지도 않는다', () => {
    const M = load('brook').truth.mats,
      c = Math.cbrt(63 / M.돌.dens) / 2,
      K = { 긴널: { mat: '나무', parts: [{ block: [0, 0.008, 0], h: [2, 0.008, 0.15] }] }, 굄: { mat: '돌', parts: [{ block: [0, 0.25, 0], h: [0.15, 0.25, 0.2] }] }, 짐: { mat: '돌', parts: [{ block: [0, c, 0], h: [c, c, c] }] } },
      F = [{ kind: '굄', at: { p: [-1.8, 0, 0] } }, { kind: '굄', at: { p: [1.8, 0, 0] } }, { kind: '긴널', at: { p: [0, 0.5, 0] } }, { kind: '짐', at: { p: [3, 0, 3] } }];
    for (const who of ['아무것도 없음', '돌', '사람']) {
      const w = world([man(1, [0, 0, 4], { kg: 63 })], F, { 1: [[rest(9999)]] }, { more: { mats: { 나무: M.나무, 돌: M.돌 }, kinds: K } }),
        t = () => w.own.time.read.now();
      w.run(3);
      const k = who === '돌' ? w.T.all().find((o) => o.kind === '짐').k : w.k(1);
      if (who !== '아무것도 없음') w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { p: [0, 0.517, 0] }]]);
      w.run(8);
      const L = w.T.all().filter((o) => o.kind === '긴널');
      console.log(' ', who, r(w.T.kg(k), 1) + 'kg', '| 널', L.length, '토막 | 얹힌 것의 높이', r(w.T.at(k, t()).p[1]));
    }
  }],
  헤엄: ['깊은 물에 열 분 떠 있다. 나이만 바꾼다(키, 무게, 힘은 같다). 짐작: 13과 14, 65와 66 사이에서 지치는 만큼이 1.6배로 뚝 갈린다', () => {
    const pool = [];
    for (let x = -4; x < 4; x += 0.5) for (let z = -4; z < 4; z += 0.5) pool.push([x + 0.1, z + 0.1, 250]);
    for (const age of [13, 14, 40, 65, 66]) {
      const w = live(yard('brook', { water: pool, people: [one(1, [0, -2.5, 0], { age })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } });
      w.run(30);
      const a = w.own.bodies.read.of(w.k(1)).g.tired;
      w.run(600);
      console.log(' ', '나이', age, '| 열 분에 는 지침', r(w.own.bodies.read.of(w.k(1)).g.tired - a, 1));
    }
  }],
  못먹는것: ['물려받은 기억에 「나뭇가지 · 양동이 · 불붙은 토막은 삼켜 보니 안 됐다」가 열몇 줄 있다. 짝: 그 줄들을 모두 지운다. 짐작: 마음이 그 줄을 안 읽어서 하는 일이 글자까지 같고, 둘 다 삼키려 든다', () => {
    const ids = [];
    for (const drop of [0, 1]) {
      let n = 0;
      const w = farm({ H: 3.3, n: 12, food: ['마'], x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], mut: (l) => {
          const old = l.body.length;
          if (drop) l.body = l.body.filter((q) => !(q.do === 'gulp' && q.no));
          n = old - l.body.length;
        }, init: (w) => w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() }) }),
        D = w.did(1);
      ids.push(JSON.stringify(D.map((d) => [d.act, d.sec])));
      console.log(' ', '지운 줄', n, '| 세 시간 남짓에 삼키려다 못 삼킨 것', JSON.stringify(D.filter((d) => d.do === 'gulp' && d.no).map((d) => d.act.what.like)));
    }
    console.log('  두 하루가 글자까지 같은가', ids[0] === ids[1]);
  }],
  참기: ['배가 98만큼 마렵다. 짝: 볼일을 보고 나면 조금 추워지더라(세 시간에 모두 0, 3, 6, 12). 한 시간을 산다. 짐작: 조금 추워질 줄 아는 것만으로 끝까지 참는다', () => {
    for (const c of [0, 1, 2, 4]) {
      const { w, m, V, R } = mind({ who: { body: { gut: 0, hunger: 5, thirst: 5 } } });
      m.self.g.full = 98;
      know(m, 'l s part', { cold: c });
      const t = V.tally(m),
        o = t.O.find(({ o }) => o.self === 'part').o,
        add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec')),
        u = t.gain(t.lasting(m.self.p, 'stand', t.R0, 0, o.min), add, t.v * o.min);
      console.log(' ', '볼일 뒤에 추워질 줄 아는 만큼', c * 3, '| 볼일의 값(0 아래면 안 한다)', r(u, 0), '| 98을 한 시간 그대로 견디는 것', r(V.bear(m, 'full', 98, 0, 60), 0), '| 풀면 던다고 센 것', r(t.owe('full', 98) - t.owe('full', 98 - 60.6), 0), '| 추위 때문에 더 든다고 센 것', r(t.owe('cold', (t.G.cold ?? 0) + 3 * c) - t.owe('cold', t.G.cold ?? 0), 0));
      void w, R;
    }
  }],
  참기둘: ['참기의 짐작이 틀려서 하루에서 정말 참던 때의 몸으로 다시 묻는다(배 82, 배김 21, 추위 3). 볼일 뒤에 조금 배기더라(세 시간에 모두 0, 2.4, 6). 배가 얼마나 마려운지도 바꾼다. 짐작: 볼일의 값이 스물 남짓에서 멎어 있어서, 2.4 더 배길 줄 아는 것만으로 0 아래가 된다', () => {
    for (const full of [30, 82, 100])
      for (const c of [0, 0.8, 2]) {
        const { m, V } = mind({ who: { body: { gut: 0, hunger: 5, thirst: 5 } } });
        Object.assign(m.self.g, { full, sore: 21, cold: 3 });
        know(m, 'l s part', { sore: c });
        const t = V.tally(m),
          o = t.O.find(({ o }) => o.self === 'part').o,
          add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec')),
          u = t.gain(t.lasting(m.self.p, 'stand', t.R0, 0, o.min), add, t.v * o.min);
        console.log(' ', '배', full, '| 더 배길 줄 아는 만큼', r(c * 3, 1), '| 볼일의 값(0 아래면 안 한다)', r(u, 0), '| 그대로 한 시간 견디는 것', r(V.bear(m, 'full', full, 0, 60), 0), '| 풀면 던다고 센 것', r(t.owe('full', full) - t.owe('full', Math.max(0, full - 60.6)), 0), '| 배김 때문에 더 든다고 센 것', r(t.owe('sore', 21 + 3 * c) - t.owe('sore', 21), 0));
      }
  }],
  한분: ['한 분 동안 40만큼 데었다. 59초는 불 곁(가)에 있었고 마지막 1초에 물 한 모금(나)을 마셨다. 짝: 법칙이 데는 것을 초마다 적나, 분 끝에 한꺼번에 적나. 마신 때에 한 번 돌아본다. 짐작: 한꺼번에 적으면 물이 혼자 탓을 뒤집어쓴다', () => {
    const run = (even) => {
      let b = { 가: 0, 나: 0 };
      const o = { idle: {}, doubt: 0.6 },
        cue = (key, x, one) => ({ key, x, b: { hurt: b[key] }, n: {}, one }),
        at = (s) => (even ? (40 * s) / 60 : s >= 60 ? 40 : 0);
      for (const [from, to, L] of [[0, 59, [cue('가', 59 / 3600, 1)]], [59, 60, null]]) {
        const C = L ?? [cue('가', 1 / 3600, 1), cue('나', 0.12, 1)];
        for (const [k, , v] of credit(C, { hurt: at(from) }, { hurt: at(to) }, { h: (to - from) / 3600, ...o }).know) b[k] = v;
      }
      return b;
    };
    for (const e of [1, 0]) ((b) => console.log(' ', e ? '초마다' : '분 끝에 한꺼번에', '| 불 곁 탓(한 시간에)', r(b.가, 1), '| 물 탓(1kg에)', r(b.나, 1)))(run(e));
  }],
};
const names = process.argv.slice(2);
for (const [n, [say, f]] of Object.entries(P)) {
  if (names.length && !names.some((q) => n.includes(q))) continue;
  console.log(`\n[${n}] ${say}`);
  const t = Date.now();
  try {
    await f();
  } catch (e) {
    console.log('  멈춤:', e.stack.split('\n').slice(0, 5).join(' / '));
  }
  console.log(`  (${((Date.now() - t) / 1000).toFixed(1)}초)`);
}
void TRUTH;
