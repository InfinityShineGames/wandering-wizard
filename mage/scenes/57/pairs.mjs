// 검토 47(대원칙, 57번)의 뒤집은 짝. node scenes/57/pairs.mjs <이름>. 엔진은 읽기만 한다
import { world, man, grip, rest, force, drop, wind, tub } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { wild, scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { yard, one, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
const L = Object.fromEntries(['brook', 'hill', 'river', 'sky'].map((n) => [n, load(n)])),
  r = (v, n = 3) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  copy = (land, kind) => [structuredClone(L[land].known.kinds[kind]), structuredClone(L[land].truth.kinds[kind] ?? {})],
  now = (w) => w.own.time.read.now(),
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  at = (w, k) => w.T.at(k, now(w)),
  push = (like, dir, x = {}) => ({ act: { do: 'force', with: null, on: { p: [0, 0, 0], like }, dir, size: 1 }, ...x });
const DUMMY = { mat: '살', parts: [{ rod: [[0, 0.17, 0], [0, 1.53, 0]], r: 0.17, fill: 0.51 }] };
const P = {
  // 까닭: 이름. 억새와 물성이 글자까지 같은 풀 「띠」를 똑같이 비빈다
  이름만: () => {
    for (const kind of ['억새', '띠']) {
      const w = live(yard('brook', { kinds: { 띠: copy('brook', '억새') }, first: [{ kind, n: 2, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.6], { dir: [0, -1] })] }), { plans: { 1: [[push(kind, [1, 0, 0], { for: 7200 }), rest(9)]] } });
      w.run(7300);
      console.log(kind, '두 시간 비빔 | 끈', w.many('끈'), '남은', w.many(kind), JSON.stringify(all(w, kind).map((o) => o.s)));
    }
  },
  // 까닭: 마을. 같은 밀, 같은 돌, 같은 사람
  마을만: () => {
    for (const land of ['sky', 'river', 'hill', 'brook']) {
      const w = live(yard(land, { kinds: { 밀: copy('sky', '밀'), 가루: copy('sky', '가루'), 겨: copy('sky', '겨') }, first: [{ kind: '밀', n: 1, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.6], { dir: [0, -1] })] }), { plans: { 1: [[rest(99999)]] } });
      w.bench.sub.submit([['things.turn', all(w, '밀')[0].k, { work: { press: 130000 } }]], 0, '대역');
      w.run(2);
      console.log(land, '밀 1kg에 130kJ를 눌러 줌 | 밀', w.many('밀'), '가루', w.many('가루'), '겨', w.many('겨'));
    }
  },
  // 까닭: 연장의 재질과 이름. 돌을 오래 친다
  날: () => {
    const wood = copy('sky', '도끼'); wood[0].mat = '나무'; wood[0].parts[1].mat = '나무';
    for (const [n, kind, K, land] of [['쇠 도끼', '도끼', {}, 'sky'], ['나무 도끼(무른 날)', '나무도끼', { 나무도끼: wood }, 'sky'], ['칼', '칼', {}, 'sky'], ['뒤지개', '뒤지개', {}, 'river']]) {
      const w = live(yard(land, { kinds: K, first: [{ kind: '너럭바위', at: { p: [0, 0, 0] } }, { kind, at: { p: [0.3, 0, 0.9] } }].map((o) => (L[land].known.kinds[o.kind] || K[o.kind] ? o : { ...o, kind: '돌' })), people: [one(1, [0, 0, 1], { dir: [0, -1] })] }), { plans: { 1: [[grip([0.3, 0, 0.9], kind), rest(99999)]] } });
      w.run(30);
      const o = all(w, kind)[0], k = w.k(1), b = all(w, '돌').concat(all(w, '너럭바위'))[0];
      const p = at(w, b.k).p;
      w.run(1);
      const w2 = live(yard(land, { kinds: K, first: [{ kind: b.kind, at: { p: [0, 0, 0] } }, { kind, at: { p: [0.3, 0, 0.9] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1] })] }), { plans: { 1: [[grip([0.3, 0, 0.9], kind), { act: { do: 'force', with: { hand: 0 }, on: { p, like: b.kind }, dir: [0, -1, 0], size: 1 }, for: 36000 }, rest(9)]] } });
      w2.run(36100);
      const q = all(w2, kind)[0];
      console.log(n, '| 친 것', b.kind, '| 열 시간 뒤', JSON.stringify(q?.s ?? null), JSON.stringify(q?.marks ?? null), JSON.stringify(w2.did(1).map((d) => [d.do, d.sec, d.no ?? ''])));
      void o; void k;
    }
  },
  // 까닭: 산 몸인가 같은 꼴의 물건인가. 센 바람
  바람: () => {
    for (const v of [1, 12, 18, 25, 40]) {
      const w = scene([{ kind: '허수', at: { p: [2, 0, 0] } }], { sky: { wind: v }, people: [man(1, [-2, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 허수: DUMMY } } });
      const d = all(w, '허수')[0].k, k = w.k(1), a = at(w, d), b = at(w, k);
      w.run(1900);
      const x = at(w, d), y = at(w, k);
      console.log('바람', v, '| 허수 kg', r(w.T.kg(d)), '옮겨짐', r(x.p.map((c, i) => c - a.p[i])), '쏠림', r(x.q), '| 몸 kg', r(w.T.kg(k)), '옮겨짐', r(y.p.map((c, i) => c - b.p[i])), w.T.pose(k), JSON.stringify(w.own.bodies.read.of(k).wounds));
    }
  },
  // 까닭: 같다. 날아온 40kg 돌에 맞는다
  날아온돌: () => {
    for (const live of [0, 1]) {
      const w = scene([{ kind: '허수', at: { p: [live ? 5 : 0, 0, 0] } }, { kind: '큰돌', at: { p: [-3, 0, 3] } }], { sky: { wind: 1 }, people: [man(1, [live ? 0 : 5, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 허수: DUMMY, 큰돌: { mat: '돌', parts: [{ block: [0, 0.125, 0], h: [0.125, 0.125, 0.125] }] } } } });
      w.run(3);
      const s = all(w, '큰돌')[0], t = now(w), hit = live ? w.k(1) : all(w, '허수')[0].k, a = at(w, hit).p;
      w.bench.sub.submit([['things.move', s.k, 1, s.at, { way: [[-1.2, 0.9, 0]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [7, 1, 0], w: [0, 0, 0] } }]]);
      w.run(20);
      console.log(live ? '산 몸' : '허수', '| 돌 kg', r(w.T.kg(s.k)), '맞은 것이 간 거리', r(at(w, hit).p.map((c, i) => c - a[i])), '돌이 멎은 데', r(at(w, s.k).p), live ? w.T.pose(hit) + ' ' + JSON.stringify(w.own.bodies.read.of(hit).wounds) + ' ' + JSON.stringify((w.log[1] ?? []).flatMap((v) => v.felt ?? []).slice(-4)) : r(at(w, hit).q));
    }
  },
  // 까닭: 씨가 떨어진 데. 표에 적힌 포기 자리와, 거기서 2m 옆의 똑같은 젖은 흙
  씨: () => {
    for (const x of [0, 2]) {
      const w = live(yard('sky', { sky: '비', mm: 1, plants: [{ kind: '밀 포기', p: [0, 0, 0], bears: ['밀'], t: { grown: 0, sown: 0 } }], first: [{ kind: '밀', n: 1, at: { p: [x, 0, 0] } }], grow: [{ kind: '밀', plants: [0], grown: 0.2, gives: { 밀: 18, 밀짚: 18 }, wears: 0.3, dry: { times: 0.7, worst: 0.25 } }] }), { plans: {} });
      w.run(9 * 86400);
      console.log('밀 1kg을 둔 데 x =', x, '| 흙의 물기', r(w.own.ground.read.moist(x, 0)), '| 아흐레 뒤 포기', JSON.stringify(w.own.growth.read.all().map((o) => ({ p: r(o.p, 1), sown: o.sown, grown: r(o.grown) }))), '| 밀', w.many('밀'));
    }
  },
  // 까닭: 눈높이. 속이 보이나, 얼마나 정확히 세나, 마른 돌의 뜨거움이 보이나
  눈: () => {
    const SH = (h) => ({ mat: '나무', parts: [{ block: [0, h / 2, 0], h: [0.3, h / 2, 0.3] }] });
    for (const [n, h] of [['바닥의 통', 0], ['높이 1.9m 선반의 통(눈은 1.6m쯤)', 1.9]]) {
      const w = scene([...(h ? [{ kind: '높은상', at: { p: [0, 0, 3] } }] : []), { kind: '통', at: { p: [0, h, 3] } }, { kind: '콩', n: 137, at: { in: h ? 1 : 0 } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 높은상: SH(1.9) } } });
      w.run(2);
      console.log(n, '3m 앞 | 보인 것', JSON.stringify(w.bench.sense.round(w.k(1)).things));
    }
    for (const n of [137, 138]) {
      const w = scene([{ kind: '통', at: { p: [0, 0, 6] } }, { kind: '콩', n, at: { in: 0 } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(99999)]] } });
      w.run(2);
      console.log('6m 앞 통 속의 콩', n, '알 |', JSON.stringify(w.bench.sense.round(w.k(1)).things));
    }
    for (const heat of [20, 40, 50, 300]) {
      const w = scene([{ kind: '바윗돌', at: { p: [0, 0, 5] } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 바윗돌: { mat: '돌', parts: [{ block: [0, 0.25, 0], h: [0.25, 0.25, 0.25] }] } } } });
      w.own.things.do.turn(all(w, '바윗돌')[0].k, { heat });
      w.run(1);
      console.log('마른 돌', heat, '도, 5m 앞 |', JSON.stringify(w.bench.sense.round(w.k(1)).things));
    }
  },
  // 까닭: 끈의 이름. 같은 재질 · 같은 모양 · 같은 감은 수, 그리고 열 배 굵은 것
  끈이름: () => {
    const rope = structuredClone(L.sky.known.kinds.끈), fat = structuredClone(rope);
    fat.per = 1; fat.parts[0].h = [0.11, 0.04, 0.11];
    for (const [n, K, T] of [['끈', rope, L.sky.truth.kinds.끈], ['새끼(끈과 물성이 같음)', rope, {}], ['동아줄(굵기 네 곱절 넘음)', fat, {}]]) {
      const kind = n.split('(')[0], tie = (x) => [[rest(2), grip([x * 1.3, 0, 0.1], kind), wind(0, [x, 0.975, 0.3], {})], [rest(9000)]];
      const w = world([man(1, [0, 0, 0]), man(2, [-1.4, 0, 0.5]), man(3, [1.4, 0, 0.5])], [{ kind: '기둥', at: { p: [-1, 0, 0.36] } }, { kind: '기둥', at: { p: [1, 0, 0.36] } }, { kind: '장대', at: { p: [0, 0, 0.5] } }, { kind, at: { p: [-1.3, 0, 0.1] } }, { kind, at: { p: [1.3, 0, 0.1] } }], { 1: [[grip([0, 0, 0.5], '장대'), rest(400), drop(0), rest(2), force({ p: [0, 0.935, 0.3], like: '장대', at: [0, 0.98, 0.3] }, [0, -1, 0], 0.15, 5), rest(9000)]], 2: tie(-1), 3: tie(1) }, { more: { ...more, mats: { ...more.mats, 꼰풀: L.sky.truth.mats.꼰풀 }, kinds: { ...more.kinds, [kind]: K }, truth: { ...more.truth, [kind]: T } } });
      w.run(405);
      const J = w.own.joins.read.all().length, y0 = at(w, all(w, '장대')[0].k).p[1];
      w.run(30);
      console.log(n, '| 한 개 kg', r(w.T.formOf(kind).kg), '| 버티는 힘(N)', r(w.bench.from.tieOf?.(kind) ?? null), '| 손 놓은 뒤 이음', J, '장대 높이', r(y0), '| 살짝 누른 뒤', r(at(w, all(w, '장대')[0].k).p[1]), '이음', w.own.joins.read.all().length);
    }
  },
  // 까닭: 재질의 이름. 기둥 둘에 널 하나를 얹고, 나무와 물성이 같은 「참죽」으로 바꿔 짓는다. 그리고 여린 재질
  짓기: () => {
    const M = L.sky.truth.mats, weak = { ...M.나무, hold: M.나무.hold / 40, across: { ...M.나무.across, hold: M.나무.across.hold / 40 } };
    for (const [n, mat, x] of [['나무', '나무', {}], ['참죽(이름만)', '참죽', { 참죽: M.나무 }], ['썩은나무(세기만 1/40)', '썩은나무', { 썩은나무: weak }]]) {
      const K = { 버팀: { mat, parts: [{ rod: [[0, 0, 0], [0, 1, 0]], r: 0.08 }] }, 긴널: { mat, parts: [{ block: [0, 0.02, 0], h: [1.6, 0.02, 0.15] }] }, 짐: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.14, 0.15, 0.14] }] } };
      const w = world([man(1, [0, 0, 4])], [{ kind: '버팀', at: { p: [-1.45, 0, 0] } }, { kind: '버팀', at: { p: [1.45, 0, 0] } }, { kind: '긴널', at: { p: [0, 1, 0] } }, { kind: '짐', at: { p: [3, 0, 3] } }], { 1: [[rest(99999)]] }, { more: { kinds: K, mats: { 나무: M.나무, 돌: M.돌, ...x } } });
      w.run(3);
      const y = at(w, all(w, '긴널')[0].k).p[1], s = all(w, '짐')[0];
      w.bench.sub.submit([['things.move', s.k, 1, s.at, { p: [0, 1.04, 0] }]]);
      w.run(5);
      console.log(n, '| 널 높이', r(y), '| 돌', r(w.T.kg(s.k)), 'kg을 얹은 뒤 널 조각', all(w, '긴널').length, '돌 높이', r(at(w, s.k).p[1]));
    }
  },
  // 까닭: 크기 1m 의 앞뒤, 놓인 높이. 훤한 데 놓여 아무것도 안 가린다
  높은데: () => {
    for (const [h, W] of [[1.2, 0.3], [1.9, 0.3], [1.9, 0.49], [1.9, 0.51], [2.6, 0.49], [2.6, 0.51]]) {
      const w = scene([{ kind: '기단', at: { p: [0, 0, 4] } }, { kind: '궤', at: { p: [0, h, 4] } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 기단: { mat: '나무', parts: [{ block: [0, h / 2, 0], h: [0.6, h / 2, 0.6] }] }, 궤: { mat: '나무', parts: [{ block: [0, 0.25, 0], h: [W, 0.25, 0.25] }] } } } });
      w.run(2);
      const v = w.bench.sense.round(w.k(1)).things.map((o) => o.i);
      console.log('높이', h, 'm에 얹은 너비', 2 * W, 'm 궤, 4m 앞 | 보이나', v.includes(1), '밑의 단', v.includes(0));
    }
  },
  // 까닭: 거기 나무가 있나
  가지: () => {
    for (const n of [0, 4]) {
      const w = live(yard('brook', { first: Array.from({ length: n }, (_, i) => ({ kind: '나무', at: { p: [-4 + 2 * (i % 2), 0, -4 + 2 * (i >> 1)] } })), grow: [{ kind: '나뭇가지', at: [-3, -3], r: 3, day: 6, wet: 6, max: 40 }, { kind: '달걀', near: 0, each: '닭', starved: 0.2, fed: 0.45, eats: { kind: '겨', kg: 1.2 } }].slice(0, 1) }), { plans: {} });
      w.run(4 * 86400);
      console.log('나무', w.many('나무'), '그루 | 나흘 뒤 가지', w.many('나뭇가지'));
    }
  },
  // 까닭: 닭이 있나. 하늘섬 자료의 닭장
  닭: () => {
    const { known: K, truth: T } = L.sky, g = T.grow.find((x) => x.each), T0 = K.first[g.near];
    for (const pull of [0, 1]) {
      const y = yard('sky', { first: [{ kind: T0.kind, at: { p: [0, 0, 0] } }], grow: [{ ...g, near: 0 }] });
      y.truth.beasts = T.beasts;
      const w = live(y, { plans: {} });
      if (pull) w.own.things.do.lose(all(w, T0.kind)[0].k, 1);
      w.run(3 * 86400);
      console.log('닭장', pull ? '없앰' : '있음', '| 세계에 있는 닭', all(w, '닭').length, '몸', w.own.bodies.read.all().length, '| 사흘 뒤 달걀', w.many('달걀'));
    }
  },
  // 까닭: 발밑의 문질림. 너비 한 뼘 널다리, 사람이 1시간 오간다
  미끄럼: () => {
    for (const [n, rub, wet] of [['깔깔한 널', 0.95, 0], ['얼음 같은 널', 0.03, 0], ['깔깔한 젖은 널', 0.95, 1]]) {
      const w = scene([{ kind: '다리', at: { p: [0, 1, 0] } }, { kind: '발치', at: { p: [0, 0, -4.4] } }, { kind: '발치', at: { p: [0, 0, 4.4] } }], { sky: { wind: 1 }, people: [man(1, [0, 1.06, -4], { body: { hunger: 0, thirst: 0, tired: 0, sleepy: 0, gut: 0 } })], plans: { 1: Array.from({ length: 400 }, (_, i) => [{ act: { do: 'go', path: [[0, 1.06, i % 2 ? -4 : 4]], pace: 0.3 } }]) }, more: { kinds: { 다리: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [0.13, 0.03, 4.6] }] }, 발치: { mat: '나무', parts: [{ block: [0, 0.5, 0], h: [0.6, 0.5, 0.3] }] } }, truth: { 다리: { rub } } } });
      if (wet) w.own.things.do.turn(all(w, '다리')[0].k, { wet: 1 });
      let first = null;
      for (let m = 0; m < 120 && first === null; m++) { w.run(60); if ((w.log[1] ?? []).some((v) => v.felt?.some((f) => f.what === 'slip'))) first = m + 1; }
      console.log(n, '문질림', rub, '| 걸은 몸짓', w.did(1).filter((d) => d.do === 'go').length, '처음 미끄러진 분', first, '지금', r(at(w, w.k(1)).p, 2), w.T.pose(w.k(1)));
    }
  },
  // 까닭: 살로 된 몸인가 살로 된 물건인가. 누운 것을 도끼로 스무 분
  살: () => {
    const LIE = { mat: '살', parts: [{ rod: [[0, 0.17, -0.68], [0, 0.17, 0.68]], r: 0.17, fill: 0.51 }] };
    for (const body of [0, 1]) {
      const w = scene([{ kind: '손도끼', at: { p: [0.7, 0, 0.3] } }, ...(body ? [] : [{ kind: '허수', at: { p: [0, 0, 0] } }])], { sky: { wind: 1 }, people: [man(1, [0.6, 0, 0], { dir: [-1, 0] }), man(2, body ? [0, 0, 0] : [5, 0, 0], { at: { pose: 'lie' } })], plans: { 1: [[rest(3), grip([0.7, 0, 0.3], '손도끼'), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: body ? '사람' : '허수', at: [0, 0.33, 0] }, dir: [0, -1, 0], size: 1 }, for: 1200 }, rest(99999)]], 2: [[rest(99999)]] }, more: { kinds: { 허수: LIE, 손도끼: L.sky.known.kinds.도끼 }, mats: L.sky.truth.mats, truth: { 손도끼: {} } } });
      if (body) w.bench.sub.submit([['bodies.die', w.k(2), now(w), 'body']], 0);
      w.run(1300);
      console.log(body ? '주검' : '살로 된 물건', '| 조각', body ? w.T.all().filter((o) => o.kind === '사람').length - 1 : all(w, '허수').length, '| 상처', body ? JSON.stringify(w.own.bodies.read.of(w.k(2)).wounds) : JSON.stringify(all(w, '허수').map((o) => o.marks ?? null)), JSON.stringify(w.did(1).slice(-2).map((d) => [d.do, d.sec, d.no ?? ''])), '하는 중', JSON.stringify(w.own.bodies.read.of(w.k(1)).hands), '휘두른 때', w.own.bodies.read.of(w.k(1)).swung - 36000);
    }
  },
  // 까닭: 날의 재질. 두 시간 돌을 친 뒤 무뎌진 만큼
  무뎌짐: () => {
    const wood = copy('sky', '도끼'); wood[0].mat = '나무'; wood[0].parts[1].mat = '나무';
    for (const [n, kind, K] of [['쇠 도끼', '도끼', {}], ['나무 도끼', '나무도끼', { 나무도끼: wood }], ['쇠 칼', '칼', {}]]) {
      const w = live(yard('sky', { kinds: K, first: [{ kind: '돌', at: { p: [0, 0, 0] } }, { kind, at: { p: [0.3, 0, 0.9] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1] })] }), { plans: { 1: [[grip([0.3, 0, 0.9], kind), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: '돌' }, dir: [0, -1, 0], size: 1 }, for: 7200 }, rest(9)]] } });
      w.run(7000);
      console.log(n, '| 무뎌진 만큼', r(all(w, kind)[0].s.worn ?? 0, 4));
    }
  },
  // 까닭: 재질의 단단함. 같은 크기의 토막을 같은 칼로 가로 벤다
  칼질: () => {
    const M = L.sky.truth.mats;
    for (const [mat, x] of [['나무', M.나무], ['밀랍', M.밀랍], ['천', M.천], ['민밀랍', { ...M.밀랍, takes: undefined }]]) {
      const w = world([man(1, [0, 0, 0.6], { dir: [0, -1] })], [{ kind: '토막', at: { p: [0, 0, 0] } }, { kind: '손칼', at: { p: [0.4, 0, 0.6] } }], { 1: [[rest(2), grip([0.4, 0, 0.6], '손칼'), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: '토막', at: [0, 0.04, 0] }, dir: [0, -1, 0], size: 1 }, for: 3600 }, rest(9999)]] }, { more: { kinds: { 토막: { mat, parts: [{ block: [0, 0.02, 0], h: [0.2, 0.02, 0.02] }] }, 손칼: { mat: '쇠', edge: L.sky.known.kinds.칼.edge, parts: [{ block: [0, 0.02, 0], h: [0.02, 0.02, 0.25] }], fill: 0.2 } }, mats: { ...M, [mat]: x } } });
      let sec = null;
      for (let i = 0; i < 180 && sec === null; i++) { w.run(20); if (all(w, '토막').length > 1) sec = (i + 1) * 20; }
      console.log(mat, '단단함', x.hard, '| 두 토막이 된 초', sec, '느낀 버팀', JSON.stringify((w.log[1] ?? []).flatMap((v) => v.felt ?? []).filter((f) => f.what === 'gives').slice(-1)), JSON.stringify(w.did(1).slice(-1).map((d) => [d.do, d.sec, d.no ?? ''])));
    }
  },
  // 까닭: 그릇의 깊이. 6m 앞, 바닥에 콩 한 줌. 눈높이보다 높은 독도 있다
  독: () => {
    for (const H of [0.3, 1.4, 2]) {
      const w = scene([{ kind: '독', at: { p: [0, 0, 6] } }, { kind: '콩', n: 37, at: { in: 0 } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(99999)]] }, more: { kinds: { 독: { mat: '나무', holds: 4 * 0.09 * 0.09 * H * 900, opens: 1, parts: tub([0.1, H / 2, 0.1], 0.01) } } } });
      w.run(2);
      console.log('높이', H, 'm 독 |', JSON.stringify(w.bench.sense.round(w.k(1)).things));
    }
  },
  // 까닭: 길이 10cm, 그리고 그 사람의 힘. 하나를 쥔 뒤 딴 손으로 하나를 더 쥔다
  손: () => {
    const K = (len) => ({ mat: '나무', parts: [{ rod: [[-len / 2, 0.012, 0], [len / 2, 0.012, 0]], r: 0.012 }] }),
      B = (kg) => ({ mat: '돌', parts: [{ block: [0, 0.08, 0], h: [0.08, 0.08, kg / 2500 / 0.0256 / 2] }] });
    const run = (n, kind, k, strong) => {
      const w = world([man(1, [0, 0, 0], { strong })], [{ kind, at: { p: [-0.3, 0, 0.4] } }, { kind, at: { p: [0.3, 0, 0.4] } }], { 1: [[rest(2), grip([-0.3, 0, 0.4], kind), grip([0.3, 0, 0.4], kind), rest(9)]] }, { more: { kinds: { [kind]: k }, mats: { 돌: L.sky.truth.mats.돌 } } });
      w.run(30);
      console.log(n, '| 하나의 무게', r(w.T.formOf(kind).kg), 'kg, 힘', strong, '| 손에 든 것', w.T.held(w.k(1)).reduce((s, o) => s + o.n, 0), JSON.stringify((w.log[1] ?? []).flatMap((v) => v.felt ?? []).map((f) => f.what)));
    };
    run('막대 50cm', '막대', K(0.5), 12);
    run('막대 60cm', '막대', K(0.6), 12);
    for (const strong of [6, 12, 30]) for (const kg of [4, 8.9, 9.1]) run('돌', '돌덩', B(kg), strong);
  },
};
const n = process.argv[2];
for (const k of n ? [n] : Object.keys(P)) { console.log('##', k); try { P[k](); } catch (e) { console.log('섬:', e.message.slice(0, 300), e.stack.split('\n').slice(1, 5).join(' < ')); } }
