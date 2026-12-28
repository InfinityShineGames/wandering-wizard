// 검토 72(대원칙) 초점 1의 짝: 새로 든 법칙 넷(문질림 · 온도 · 떨어짐 · 튄 물). node scenes/72/laws.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, go, tub } from '../../engine/test/kit.js';
import { plunge, dent } from '../../engine/0-kernel/harm.js';
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  say = (...a) => console.log(' ', ...a),
  slab = (h, y = 0) => [{ block: [0, y + h[1], 0], h }],
  kinds = {
    살덩이: { mat: '살', parts: [{ rod: [[0, 0.14, -0.85], [0, 0.14, 0.85]], r: 0.14, fill: 0.6017 }] },
    판돌: { mat: '돌', parts: slab([0.5, 0.05, 1.1]) }, 딴이름판돌: { mat: '돌', parts: slab([0.5, 0.05, 1.1]) },
    토막: { mat: '돌', parts: slab([0.2, 0.1, 0.2]) }, 큰돌: { mat: '돌', parts: slab([0.2, 0.2, 0.2]) }, 작은돌: { mat: '돌', parts: slab([0.093, 0.093, 0.093]) }, 아주큰돌: { mat: '돌', parts: slab([0.431, 0.431, 0.431]) },
    요: { mat: '마른풀', parts: slab([0.6, 0.05, 1.1]) }, 두꺼운요: { mat: '마른풀', parts: slab([0.6, 0.3, 1.1]) },
    다리널: { mat: '나무', parts: [...slab([3, 0.05, 0.1], 0.5), { block: [-2.9, 0.25, 0], h: [0.05, 0.25, 0.1] }, { block: [2.9, 0.25, 0], h: [0.05, 0.25, 0.1] }, { block: [0, 0.25, 0], h: [0.05, 0.25, 0.1] }] },
    큰통: { mat: '나무', holds: 600, opens: 1, parts: tub([0.6, 0.35, 0.6], 0.03) },
    짐: { mat: '돌', parts: slab([0.2, 0.2, 0.2]), fill: 1 },
  },
  meat = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.1 } },
  S = (first, x = {}) => scene(first, { ...x, more: { ...x.more, kinds: { ...kinds, ...x.more?.kinds }, truth: { 살덩이: meat, ...x.more?.truth } } }),
  who = (key, p, x = {}) => man(key, p, { ...x, at: { p, dir: [0, 1], pose: x.pose ?? 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0, ...x.body } }),
  still = { 1: [[rest(1e6)]], 2: [[rest(1e6)]] },
  now = (w) => w.own.time.read.now(),
  sleep = (w) => w.own.bodies.do.sleep(w.k(1), now(w)),
  put = (w, k, p) => w.bench.sub.submit([['things.move', k, w.T.of(k).n, w.T.of(k).at, { p, q: [0, 0, 0, 1] }]], 0, '검토'),
  blows = (w, k) => w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put' && o[1].on === k).map((o) => o[1])),
  W = (w, k = w.k(1)) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(k).wounds ?? {}).map(([a, b]) => [a, r(b, 1)])));
const P = {
  문질림수: ['널 위의 돌이 버티는 몫(from.grips). 마름 · 반 젖음 · 다 젖음, 거친 만큼 열 배 · 십분의 일, 이름만 다름, 두 쪽을 바꿔 부름. 짐작: 이어지고, 이름은 안 읽고, 자리를 바꿔도 같다', async () => {
    const g = (rub, wetA, wetB, nm = '널') => {
      const w = S([{ kind: nm, at: { p: [0, 0, 0] } }, { kind: '토막', at: { p: [3, 0, 0] } }], { more: { kinds: { [nm]: { mat: '나무', parts: slab([1, 0.03, 0.3]) } }, truth: { [nm]: { rub } } } }), a = w.find('토막').k, b = w.find(nm).k;
      w.own.things.do.turn(b, { wet: wetB || 0 }); w.own.things.do.turn(a, { wet: wetA || 0 });
      return [r(w.bench.from.grips(a, b), 3), r(w.bench.from.grips(b, a), 3)];
    };
    for (const rub of [0.06, 0.6, 6]) say('널의 거친 만큼', rub, '| 널의 젖은 몫 0 · 0.1 · 0.5 · 1:', [0, 0.1, 0.5, 1].map((x) => g(rub, 0, x).join('/')).join('  '), '| 둘 다 1:', g(rub, 1, 1).join('/'));
    say('이름만 다름(젖은 몫 0.5)', g(0.6, 0, 0.5, '널빤지거시기').join('/'));
    const w = S([{ kind: '널', at: { p: [0, 0, 0] } }], { people: [who(1, [3, 0, 0]), who(2, [5, 0, 0])], plans: still, more: { kinds: { 널: { mat: '나무', parts: slab([1, 0.03, 0.3]) } } } }), b = w.find('널').k;
    w.own.bodies.do.die(w.k(2), now(w), 'x');
    say('산 이와 널', r(w.bench.from.grips(w.k(1), b), 3), '숨진 이와 널', r(w.bench.from.grips(w.k(2), b), 3));
  }],
  널걷기: ['높이 0.6, 너비 0.2m의 널 위를 오간다. 널의 거친 만큼만 0.06 · 0.6 · 6으로 바꾼다. 한 시간 안에 처음 미끄러진 때와 번 수. 짐작: 사람이 미끄러지는 데(slip.js)는 거친 만큼을 안 읽어 셋이 글자까지 같다', async () => {
    for (const [rub, wet] of [[0.06, 0], [0.6, 0], [6, 0], [0.6, 1]]) {
      const L = [];
      for (const key of [1, 2, 3, 4]) {
        const path = Array.from({ length: 160 }, (_, i) => [i % 2 ? -2.7 : 2.7, 0.6, 0]),
          w = S([{ kind: '다리널', at: { p: [0, 0, 0] } }], { people: [who(key, [-2.7, 0.6, 0], { pose: 'stand' })], plans: { [key]: [path.slice(0, 1).flatMap(() => path.map((p) => go(p))), [rest(1e6)]] }, more: { truth: { 다리널: { rub } } } });
        w.own.things.do.turn(w.find('다리널').k, { wet });
        let t = null;
        for (let i = 0; i < 40 && t === null; i++) { w.run(15); if (w.at(key)[1] < 0.5 || w.T.pose(w.k(key)) !== 'stand') t = (i + 1) * 15; }
        L.push(t);
      }
      say('거친 만큼', rub, '젖은 몫', wet, '| 네 사람이 널에서 벗어난 때(초)', L.join(' '));
    }
  }],
  끌기: ['등에 진 돌이 버거워 끌며 간다. 돌의 거친 만큼만 0.06 · 0.6 · 6. 짐작: 땅에 문질리는 것은 돌인데 사람의 겉을 읽어서 셋이 같다', async () => {
    for (const rub of [0.006, 0.6, 6]) {
      const w = S([{ kind: '짐', at: { p: [0.6, 0, 0] } }], { people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: { 1: [[rest(2)], [go([0, 0, 2])], [rest(1e6)]] }, more: { truth: { 짐: { rub } } } }), k = w.find('짐').k;
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { back: w.k(1) }]], 0, '검토');
      w.run(60);
      say('짐의 거친 만큼', rub, '| 무게', r(w.T.kg(k), 0), '| 진 데', JSON.stringify(w.T.of(k).at).slice(0, 40), '| 60초에 간 만큼', r(w.at(1)), '| 짐과 땅의 문질림', r(w.bench.from.grips(k, 0, [0, 0, 0]), 3), '| 셈에 든 것(사람과 땅)', r(w.bench.from.grips(w.k(1), 0, [0, 0, 0]), 3));
    }
  }],
  온도처음: ['온도를 안 적은 것들을 놓고, 60도 물을 그릇에 담고, 뜨거운 항아리를 깨뜨리고, 가지를 태운다. 짐작: 처음부터 놓인 것은 다 공기의 온도. 타고 남은 재는 불에서 나왔는데도 공기의 온도로 생긴다(burn.js:27에 열이 없다)', async () => {
    const w = S([{ kind: '판돌', at: { p: [3, 0, 3] } }, { kind: '살덩이', at: { p: [-3, 0, 3] } }, { kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]] });
    say('놓자마자', w.T.all().map((o) => o.kind + ' ' + r(o.s.heat, 1)).join(' | '), '| 공기', r(w.bench.from.room?.at?.([0, 0, 0], now(w)) ?? NaN, 1));
    const L = [];
    for (let i = 0; i < 12; i++) { w.run(300); const f = w.T.all().find((o) => o.kind === '가지'), a = w.T.all().filter((o) => o.kind === '재'); L.push(`${(i + 1) * 5}분 가지 ${f ? r(f.s.heat, 0) : '-'} 재 ${a.map((o) => r(o.n, 2) + 'kg ' + r(o.s.heat, 0) + '도').join(',') || '-'}`); }
    say(L.join(' | '));
    say('재가 생긴 줄', JSON.stringify(w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'things.gain' && o[1].kind === '재').map((o) => [r(o[1].n, 3), o[1].s?.heat ?? '안 적힘']))).slice(0, 300));
  }],
  온도짝: ['80도 토막을 20도쯤의 판돌 위에 둔다. 넣은 차례 · 이름 · 옮기는 빠르기 열 배와 십분의 일 · 토막이 0 · 1 · 3개. 30분. 짐작: 차례와 이름은 안 바꾸고, 나머지는 이어져 달라진다', async () => {
    const go1 = ({ n = 1, flip, nm = '판돌', lead = 1 } = {}) => {
      const A = [{ kind: nm, at: { p: [0, 0, 0] } }], B = Array.from({ length: n }, (_, i) => ({ kind: '토막', at: { p: [0, 0.1, -0.7 + 0.7 * i] } })),
        w = S(flip ? [...B, ...A] : [...A, ...B], { more: { mats: { 돌: { ...BASE, lead: BASE.lead * lead } } } });
      w.T.all().filter((o) => o.kind === '토막').forEach((o) => w.own.things.do.turn(o.k, { heat: 80 - o.s.heat, ...(o.s.core !== undefined ? { core: 80 - o.s.core } : {}) }));
      w.run(1800);
      const b = w.T.all().find((o) => o.kind === nm), t = w.T.all().find((o) => o.kind === '토막');
      return `판돌 ${r(b.s.heat, 2)} 토막 ${t ? r(t.s.heat, 2) : '-'}`;
    };
    const { load } = await import('../../engine/0-land/load.js'), BASE = load('brook').truth.mats.돌;
    say('여느', go1(), '| 차례를 바꿈', go1({ flip: 1 }), '| 이름을 바꿈', go1({ nm: '딴이름판돌' }));
    say('옮기는 빠르기 × 0.1', go1({ lead: 0.1 }), '| × 10', go1({ lead: 10 }));
    say('토막 없음', go1({ n: 0 }), '| 셋', go1({ n: 3 }));
  }],
  떨어진높이: ['자는 이가 돌판에 떨어진다. 0.03 ~ 5m. 짐작: 이어진다', async () => {
    const L = [];
    for (const h of [0.03, 0.05, 0.1, 0.2, 0.29, 0.31, 0.6, 1, 2, 5]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(1, [4, 0, 4])], plans: still });
      sleep(w); put(w, w.k(1), [0, 0.1 + h, 0]); w.run(3);
      L.push(`${h}m ${W(w)} 앓음 ${r(w.own.bodies.read.of(w.k(1)).sick, 0)}`);
    }
    L.forEach((x) => say(x));
  }],
  떨어진명사: ['1m에서 돌판에 떨어진다. 아이(1.0m 16kg) · 어른 · 거인(3.4m 500kg) · 숨진 이, 밑이 돌판 · 짚 10cm · 짚 60cm · 사람, 자세(누움 · 섬 · 앉음), 진 것 0 · 40kg. 짐작: 거인의 머리도 어른의 머리와 같은 23J에 금이 가서 무게만큼 더 다친다', async () => {
    const f = (nm, { x = {}, pose = 'lie', on = '판돌', top = 0.1, h = 1, awake, dead, load } = {}) => {
      const w = S([{ kind: '판돌', at: { p: [3, 0, 3] } }, ...(on && on !== '사람' ? [{ kind: on, at: { p: [0, 0, 0] } }] : []), ...(load ? [{ kind: '짐', at: { p: [6, 0, 6] } }] : [])], { people: [who(1, [4, 0, -4], { ...x, pose }), ...(on === '사람' ? [who(2, [0, 0, 0])] : [])], plans: still, more: { kinds: { 짐: { ...kinds.짐, fill: 0.25 } } } });
      if (load) { const k = w.find('짐').k; w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { back: w.k(1) }]], 0, '검토'); }
      if (dead) w.own.bodies.do.die(w.k(1), now(w), 'x'); else if (!awake) sleep(w);
      put(w, w.k(1), [0, top + h, 0]); w.run(3);
      say(nm, '| 상처', W(w), on === '사람' ? '밑의 이 ' + W(w, w.k(2)) : '', '| 멈춘 데', r(w.at(1)), load ? '짐 ' + r(w.T.kg(w.find('짐').k), 0) + 'kg' : '');
    };
    f('어른'); f('이름(열쇠)만 다름', { x: { face: 1 } }); f('아이', { x: { tall: 1, kg: 16, age: 5 } }); f('거인', { x: { tall: 3.4, kg: 500 } }); f('숨진 이', { dead: 1 });
    f('짚 10cm', { on: '요', top: 0.1 }); f('짚 60cm', { on: '두꺼운요', top: 0.6 }); f('사람 위', { on: '사람', top: 0.28 });
    f('깬 채 섬', { pose: 'stand', awake: 1 }); f('깬 채 앉음', { pose: 'sit', awake: 1 }); f('깬 채 섬 3m', { pose: 'stand', awake: 1, h: 3 }); f('깬 채 섬 3m 짐', { pose: 'stand', awake: 1, h: 3, load: 1 });
    say('셈만: 63kg 누운 몸이 0.6m에서 머리에 받는 세기', r(plunge(63, 0.6, 'lie').head, 1), 'J, 상처', r(100 * dent('head', plunge(63, 0.6, 'lie').head), 0), '| 16kg 아이 0.8m', r(plunge(16, 0.8, 'lie').head, 1), 'J, 상처', r(100 * dent('head', plunge(16, 0.8, 'lie').head), 0));
  }],
  튄물명사: ['돌이 물에 떨어진다. 돌 십분의 일 · 하나 · 열 배, 물가의 짚단 0 · 1 · 12. 그리고 같은 돌이 물이 찬 큰 통에 떨어진다. 짐작: 웅덩이의 물은 튀고 통의 물은 안 튄다(aside.js 의 b.on !== 0). 양은 맞는다', async () => {
    const g = ground((x) => (Math.abs(x) < 1 ? -60 : 0), (x) => (Math.abs(x) < 1 ? 60 : 0)),
      f = (stone, n) => {
        const w = S([{ kind: stone, at: { p: [4, 0, 4] } }, ...Array.from({ length: n }, (_, i) => ({ kind: '짚단', at: { p: [i % 2 ? 1.45 : -1.45, 0, -2.5 + 0.45 * i] } }))], { ground: g });
        put(w, w.find(stone).k, [0, 4, 0]); w.run(5);
        say(stone, r(w.T.kg(w.find(stone).k), 0) + 'kg | 짚단', n, '젖은 몫', w.T.all().filter((o) => o.kind === '짚단').map((o) => r(o.s.wet ?? 0, 3)).join(' '), '| 어긋난 양(kg)', w.even().toExponential(1));
      };
    f('작은돌', 1); f('큰돌', 0); f('큰돌', 1); f('큰돌', 12); f('아주큰돌', 1);
    const w = S([{ kind: '큰통', at: { p: [0, 0, 0] } }, { kind: '물', n: 400, at: { in: 0 } }, { kind: '짚단', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }]), a = w.find('물')?.n;
    put(w, w.find('큰돌').k, [0, 4, 0]); w.run(6);
    say('큰 통(물', r(a, 0) + 'kg) | 뒤의 물', r(w.T.all().filter((o) => o.kind === '물').reduce((s, o) => s + o.n, 0), 1), '| 통', w.T.all().filter((o) => o.kind === '큰통').length, w.find('큰통')?.shape ? '깨짐' : '온전', '| 짚단 젖은 몫', r(w.find('짚단').s.wet ?? 0, 3), '| 돌', r(w.T.at(w.find('큰돌').k, now(w)).p), '| 튀는 소리', w.own.news?.read?.all?.().filter((x) => x.what?.how === 'splash').length ?? '-');
  }],
  끌기둘: ['등에 진 돌을 100kg · 80kg · 60kg 으로 바꿔 다시. 돌의 거친 만큼만 0.006 · 0.6 · 6. 짐작: 돌이 얼음처럼 미끄러워도 못 끌고, 줄칼 같아도 끈다. 셈이 돌의 겉을 안 읽어서다', async () => {
    for (const fill of [0.63, 0.5, 0.38]) {
      const L = [];
      for (const rub of [0.006, 0.6, 6]) {
        const w = S([{ kind: '짐', at: { p: [0.6, 0, 0] } }], { people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: { 1: [[rest(2)], [go([0, 0, 2])], [rest(1e6)]] }, more: { kinds: { 짐: { ...kinds.짐, fill } }, truth: { 짐: { rub } } } }), k = w.find('짐').k;
        w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { back: w.k(1) }]], 0, '검토');
        w.run(60);
        L.push(`거친 만큼 ${rub}: ${r(w.at(1)[2], 2)}m(땅에 문질리는 힘 ${r(w.T.kg(k) * 9.8 * w.bench.from.grips(k, 0, [0, 0, 0]), 0)}N)`);
        if (rub === 6) say('돌', r(w.T.kg(k), 0) + 'kg |', L.join(' | '), '| 셈에 든 힘', r(w.T.kg(k) * 9.8 * w.bench.from.grips(w.k(1), 0, [0, 0, 0]), 0) + 'N, 들 수 있나', w.bench.from.burden(w.k(1)) <= w.bench.from.lift(w.k(1)));
      }
    }
  }],
  튄물까닭: ['튄 물이 사람에게만 여덟 배 드는 까닭. 선 사람 · 숨져 선 채인 이 · 선 살덩이 · 크기가 같은 선 통나무. 맞은 물(kg)과 젖은 물(kg)과 품을 수 있는 물(kg). 짐작: 품을 수 있는 물은 같고 맞은 물이 다르다', async () => {
    const g = ground((x) => (Math.abs(x) < 1 ? -60 : 0), (x) => (Math.abs(x) < 1 ? 60 : 0)), UP = (rr, mat, fill) => ({ mat, parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: rr, fill }] });
    for (const rr of [0.17, 0.05]) {
      const w = S([{ kind: '선살', at: { p: [1.4, 0, 0] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }], { ground: g, people: [who(1, [-1.4, 0, 0], { pose: 'stand' })], plans: still, more: { kinds: { 선살: UP(rr, '살', 0.4) }, truth: { 선살: meat } } }), a = w.k(1), b = w.find('선살').k;
      const f = (k) => { const x = w.T.form(k); return r([x.hi[0] - x.lo[0], x.hi[1] - x.lo[1], x.hi[2] - x.lo[2]]).join('×'); };
      put(w, w.find('큰돌').k, [0, 4, 0]); w.run(5);
      const O = w.own.ledger.read.lines().flatMap((l) => l.ops ?? []), G = O.filter((o) => o[0] === 'things.gain' && /물/.test(o[1].kind)).map((o) => [r(o[1].n, 3), o[2].p ? r(o[2].p, 1).join(',') : '']), T = (k) => O.filter((o) => o[0] === 'things.turn' && o[1] === k && o[2].wet).map((o) => r(o[2].wet, 3));
      say('살의 반지름', rr, '| 크기: 사람', f(a), '선살', f(b), '| 품을 수 있는 물: 사람', r(w.T.sips(a), 3), '선살', r(w.T.sips(b), 3), '| 젖은 몫이 는 줄: 사람', T(a).join(' '), '선살', T(b).join(' '), '| 튄 물', JSON.stringify(G).slice(0, 420));
    }
  }],
  짚두께: ['1m에서 누운 채 떨어진다. 밑의 짚(빽빽한 것)이 0 · 0.5 · 1 · 2 · 5 · 10cm. 짐작: 두꺼울수록 이어져 덜 다친다', async () => {
    const L = [];
    for (const t of [0, 0.005, 0.01, 0.02, 0.05, 0.1]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }, ...(t ? [{ kind: '얇은요', at: { p: [0, 0.1, 0] } }] : [])], { people: [who(1, [4, 0, -4])], plans: still, more: { kinds: { 얇은요: { mat: '마른풀', parts: slab([0.5, Math.max(t, 0.001) / 2, 1.1]) } } } });
      sleep(w); put(w, w.k(1), [0, 0.1 + t + 1, 0]); w.run(3); L.push(`${t * 100}cm ${W(w)}`);
    }
    say(L.join(' | '));
  }],
  통의물: ['같은 돌(160kg)이 4m에서 떨어진다. 빈 통 · 물 찬 통(400kg). 그리고 같은 깊이의 웅덩이 곁 같은 거리(1.1m 바깥)의 짚단. 짐작: 통의 물은 통에 가는 세기도 안 막고 튀지도 않는다', async () => {
    for (const n of [0, 400]) {
      const w = S([{ kind: '큰통', at: { p: [0, 0, 0] } }, ...(n ? [{ kind: '물', n, at: { in: 0 } }] : []), { kind: '짚단', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }]), k = w.find('큰통').k, s = w.find('큰돌').k;
      put(w, s, [0, 4, 0]); w.run(6);
      say('물', n, '| 통이 받은 세기(J)', blows(w, k).map((b) => r(b.J, 0)).slice(0, 4).join(' ') || '없음', '| 땅이 받은 세기', blows(w, 0).map((b) => r(b.J, 0) + (b.sea ? '(물낯)' : '')).slice(0, 4).join(' ') || '없음', '| 통', w.T.of(k) ? (w.T.of(k).marks ? JSON.stringify(w.T.of(k).marks) : '온전') : '없어짐', '| 남은 물', r(w.T.all().filter((o) => o.kind === '물').reduce((a, o) => a + o.n, 0), 1), '| 짚단 젖은 몫', r(w.find('짚단').s.wet ?? 0, 3));
    }
    const g = ground((x, z) => (Math.abs(x) < 0.6 && Math.abs(z) < 0.6 ? -60 : 0), (x, z) => (Math.abs(x) < 0.6 && Math.abs(z) < 0.6 ? 60 : 0)), w = S([{ kind: '짚단', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }], { ground: g });
    put(w, w.find('큰돌').k, [0, 4, 0]); w.run(6);
    say('웅덩이 | 짚단 젖은 몫', r(w.find('짚단').s.wet ?? 0, 3), '| 튄 물(kg)', r(w.own.ledger.read.lines().flatMap((l) => l.ops ?? []).filter((o) => o[0] === 'things.gain' && /물/.test(o[1].kind)).reduce((a, o) => a + o[1].n, 0), 1));
  }],
  재: ['짚단에 불을 놓아 다 태운다. 재가 생긴 줄의 온도와 그 초에 타던 짚의 온도. 짐작: 공기의 온도로 생긴다', async () => {
    const w = S([{ kind: '짚단', at: { p: [0, 0, 0] } }], { light: [['짚단', 0]] });
    let last = null;
    for (let i = 0; i < 2400 && !w.T.all().some((o) => o.kind === '재'); i++) { const f = w.find('짚단'); if (f) last = f.s.heat; w.run(5); }
    const a = w.T.all().filter((o) => o.kind === '재');
    say(r((now(w) - 36000) / 60, 1) + '분 | 마지막 짚의 온도', r(last ?? NaN, 0), '| 재', a.map((o) => r(o.n, 3) + 'kg ' + r(o.s.heat, 0) + '도').join(', ') || '안 생김', '| 줄에 적힌 온도', JSON.stringify(w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'things.gain' && o[1].kind === '재').map((o) => o[1].s?.heat ?? '안 적힘'))).slice(0, 200));
  }],
  끌기땅: ['같은 돌 101kg을 지고 마른 땅 · 젖은 땅 · 물이 밴 땅에서. 짐작: 미끄러운 땅일수록 더 무거운 것을 지고 간다(발이 미끄러지는 것은 안 센다)', async () => {
    for (const damp of [0, 0.4, 0.8, 1]) {
      const w = S([{ kind: '짐', at: { p: [0.6, 0, 0] } }], { people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: { 1: [[rest(2)], [go([0, 0, 2])], [rest(1e6)]] }, more: { kinds: { 짐: { ...kinds.짐, fill: 0.63 } }, ground: { damp } } }), k = w.find('짐').k;
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { back: w.k(1) }]], 0, '검토');
      w.run(60);
      say('땅의 물기', damp, '| 돌', r(w.T.kg(k), 0) + 'kg | 간 만큼', r(w.at(1)[2], 2) + 'm | 사람과 땅의 문질림', r(w.bench.from.grips(w.k(1), 0, [0, 0, 0]), 3));
    }
  }],
};
const want = process.argv.slice(2);
for (const [n, [t, f]] of Object.entries(P)) {
  if (want.length && !want.some((x) => n.includes(x))) continue;
  const at = Date.now();
  console.log('\n[' + n + '] ' + t);
  try { await f(); } catch (e) { console.log('  멈춤:', e.message.slice(0, 300), (e.stack ?? '').split('\n').slice(1, 4).join(' | ')); }
  console.log('  (' + ((Date.now() - at) / 1000).toFixed(1) + '초)');
}
