// 검토 64(코드)의 짝. node scenes/64/pairs.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다. R64_ENGINE 으로 딴 판의 engine 폴더를 가리킬 수 있다
const at = process.env.R64_ENGINE ?? new URL('../../engine', import.meta.url).pathname,
  I = (p) => import(at + '/' + p);
const { scene, ground } = await I('test/kit4.js'),
  { steady } = await I('test/skies.js'),
  { world, man, rest, grip, force, tub, kinds: kitKinds } = await I('test/kit.js'),
  { more } = await I('test/tools.js'),
  { load } = await I('0-land/load.js');
const L = load('river'),
  r = (v, n = 2) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  M = (kinds = {}) => ({ ...more, kinds: { ...more.kinds, ...kinds }, mats: { ...more.mats, 나무: L.truth.mats.나무, 쇠: L.truth.mats.쇠, 돌: L.truth.mats.돌 } });
const night = (T, first = [], kinds = {}, sky = {}) =>
  scene([{ kind: '덩이돌', at: { p: [0, 0, 0] } }, ...first], { more: { kinds: { 덩이돌: box('돌', [0.12, 0.1, 0.12]), ...kinds }, top: { start: 23 * 3600, sky: steady({ wind: 0.5, air: { day: 12, night: 12 }, damp: 2, ...sky }), first: [{ s: T === undefined ? {} : { heat: T } }] } } });
const heats = (w, kind, n = 6, sec = 1800) => Array.from({ length: n }, () => (w.run(sec), r(w.find(kind)?.s.heat ?? NaN))).join(' ');
const cast = {
  밤돌: {
    guess: '처음 온도만 조금 다른 같은 돌은 세 시간 뒤 거의 같은 온도다(둘레 12도보다 낮게)',
    run: () => {
      for (const T of [undefined, 11.7, 12.3, 13, 14]) console.log(`  처음 ${T ?? '안 적힘(둘레 12)'}:`, heats(night(T), '덩이돌'));
      const w = night(undefined, [{ kind: '작은돌', at: { p: [0.17, 0, 0] } }], { 작은돌: box('돌', [0.05, 0.05, 0.05]) });
      w.own.things.do.turn(w.find('작은돌').k, { heat: 13.5 });
      console.log('  안 적힌 돌 + 곁에 닿은 13.5도 작은 돌:', heats(w, '덩이돌'));
    },
  },
  지붕: {
    guess: '받침 없는 지붕은 떨어진다. 시험의 「돌」은 지붕 밑의 돌이 아니라 깔려 부서진 돌이다',
    run: () => {
      for (const [mat, up] of [['나무'], ['돌'], ['나무', 1], ['돌', 1]]) {
        const post = (x, z) => ({ block: [x, 1, z], h: [0.05, 1, 0.05] }),
          w = night(14, [{ kind: '덮개', at: { p: [0, 0, 0] } }], { 덮개: { mat, parts: [{ block: [0, 2.05, 0], h: [2, 0.05, 2] }, ...(up ? [post(1.9, 1.9), post(-1.9, 1.9), post(1.9, -1.9), post(-1.9, -1.9)] : [])] } });
        w.run(5);
        const A = w.own.things.read.all().filter((o) => o.kind === '덩이돌'),
          b = w.own.things.read.boxes(A[0].k, w.own.time.read.now())[0];
        console.log(`  ${mat} 지붕${up ? ' + 기둥' : ''}: 5초 뒤 돌 ${A.map((o) => o.n).join('+')}개, 윗면 ${r(b.c[1] + b.e[1])}m |`, heats(w, '덩이돌', 4));
      }
    },
  },
  껍질열: {
    guess: '껍질의 열 + 그 안쪽의 열 = 섞는 셈의 열. 모든 종류와 처지에서',
    run: () => {
      const S = [{}, { wet: 0.8 }, { burnt: 0.3 }, { rot: 0.4 }, { sere: 0.5 }];
      let bad = 0,
        n = 0;
      for (const kind of Object.keys(L.known.kinds)) {
        if (L.truth.kinds[kind]?.alive) continue;
        for (const s of S) {
          try {
            const w = world([man(1, [0, 0, -4])], [{ kind, n: 1, at: { p: [0, 0, 0] } }], { 1: [[rest(9)]] }, { more: { kinds: L.known.kinds, mats: L.truth.mats, stuff: L.truth.stuff, truth: L.truth.kinds } }),
              o = w.T.all().find((x) => x.kind === kind);
            for (const q in s) w.own.things.do.turn(o.k, { [q]: s[q] });
            const R = w.bench.from.burn.rind(o.k),
              a = R.C + R.deep,
              b = w.T.warmth(o.k);
            n++;
            if (Math.abs(a - b) > 1e-6 * b) bad++ < 6 && console.log('  어긋남', kind, JSON.stringify(s), r(a), r(b));
          } catch (e) {
            bad++ < 6 && console.log('  못 세움', kind, JSON.stringify(s), String(e.message).slice(0, 120));
          }
        }
      }
      console.log(`  ${n}가지 가운데 어긋난 것 ${bad}`);
      for (const q of [0.01, 1, 30]) {
        const w = scene([{ kind: '큰통', at: { p: [0, 0, 0] } }, { kind: '물', n: q, at: { in: 0 } }], { more: { kinds: { 큰통: { mat: '돌', parts: tub([0.3, 0.3, 0.3], 0.03), open: 1, cave: { lo: [-0.27, 0.03, -0.27], hi: [0.27, 0.6, 0.27] } } } } }),
          o = w.find('물');
        if (!o) return console.log('  물을 못 담음');
        const R = w.bench.from.burn.rind(o.k);
        console.log(`  물 ${q}kg: 껍질 + 속 ${r(R.C + R.deep)} · 섞는 셈 ${r(w.own.things.read.warmth(o.k))}`);
      }
    },
  },
  숯베기: {
    guess: '반 탄 장대와 반 썩은 장대는 성한 것보다 빨리 갈린다. 꺾는 힘이 준 만큼과 비슷하게',
    run: () => {
      for (const [n, s] of Object.entries({ 성함: {}, '반 탐': { burnt: 0.4 }, '반 썩음': { rot: 0.5 }, '거의 썩음': { rot: 0.85 }, 젖음: { wet: 1 } })) {
        const D = [0, -1, 0],
          on = { p: [0, 0.06, 0.5], like: '장대', at: [0, 0.14, 0.5] },
          w = world([man(1, [-0.4, 0, 0])], [{ kind: '널', at: { p: [0, 0, 0.5] } }, { kind: '장대', at: { p: [0, 0.06, 0.5] } }, { kind: '도끼', at: { p: [-0.6, 0, 0] } }], { 1: [[grip([-0.6, 0, 0], '도끼'), force(on, D, 1, 0, { with: 0, till: { give: 0 } }), rest(3000)]] }, { more: { kinds: { ...more.kinds, 널: kitKinds.널 ?? box('나무', [0.6, 0.03, 0.3]) }, mats: { ...more.mats, 나무: L.truth.mats.나무 }, truth: more.truth } }),
          o = w.T.all().find((x) => x.kind === '장대');
        for (const q in s) w.own.things.do.turn(o.k, { [q]: s[q] });
        const need = w.bench.from.need(o.k, 0);
        let t = 0;
        while (w.T.all().filter((x) => x.kind === '장대').length < 2 && t < 900) w.run(1), t++;
        console.log(`  ${n}: ${t}초에 갈라짐, 한 자리를 다 베는 일 ${r(need, 0)}J`);
      }
    },
  },
  칼집: {
    guess: '성할 때 반 벤 막대는 젖든 썩든 불에 그을리든 아무 힘이 없으면 그대로 한 덩이다',
    run: () => {
      for (const cut of [0.3, 0.5, 0.7])
        for (const [n, s] of Object.entries({ 그대로: {}, 젖음: { wet: 1 }, '반 썩음': { rot: 0.55 }, 탐: { burnt: 0.45 } })) {
          const w = world([man(1, [0, 0, -4])], [{ kind: '막대', at: { p: [0, 0, 0] } }], { 1: [[rest(99)]] }, { more: M() }),
            o = w.T.all().find((x) => x.kind === '막대');
          w.bench.sub.submit([['things.turn', o.k, { work: { 'cut:0:0': cut * w.bench.from.need(o.k, 0) } }]]);
          w.run(1);
          for (const q in s) w.bench.sub.submit([['things.turn', o.k, { [q]: s[q] }, q === 'wet' ? '하늘이 내림' : '탐']]);
          w.run(2);
          console.log(`  ${cut * 100}% 벤 것 · ${n}: ${w.T.all().filter((x) => x.kind === '막대').length}덩이, 벤 몫 ${r((w.T.of(o.k)?.s.work?.['cut:0:0'] ?? NaN) / w.bench.from.need(o.k, 0))}`);
        }
    },
  },
  부서짐: {
    guess: '무거운 것에 깔려 여럿이 되어도 무게 · 열 · 물 · 먹을 힘이 앞뒤로 같고, 조각은 저마다 제 자리를 차지한다',
    run: () => {
      for (const [kind, s] of [['덩이', { heat: 200 }], ['널', { wet: 0.6, burnt: 0.2 }], ['널', { rot: 0.4 }]]) {
        const w = world([man(1, [0, 0, -6])], [{ kind, at: { p: [0, 0, 0] } }, { kind: '바위덩이', at: { p: [0, 3, 0] } }], { 1: [[rest(99)]] }, { more: M({ 덩이: box('돌', [0.12, 0.1, 0.12]), 널: box('나무', [0.4, 0.02, 0.1]), 바위덩이: box('돌', [0.6, 0.5, 0.6]) }) }),
          all = () => w.T.all().filter((o) => o.kind === kind),
          sum = (f) => all().reduce((a, o) => a + f(o), 0),
          now = () => ({ 개: all().map((o) => o.n).join('+'), kg: r(sum((o) => w.T.kg(o.k)), 4), J도: r(sum((o) => w.T.warmth(o.k)), 1), 열: r(sum((o) => w.T.warmth(o.k) * (o.s.heat ?? 0)), 0) });
        for (const q in s) w.own.things.do.turn(all()[0].k, { [q]: s[q] });
        const a = now();
        w.run(3);
        console.log(' ', kind, JSON.stringify(s), JSON.stringify(a), '→', JSON.stringify(now()));
        for (const o of all().slice(0, 2)) {
          const b = w.T.boxes(o.k, w.own.time.read.now())[0];
          console.log('     한 조각', b.h.map((v) => r(2000 * v, 1)).join('×') + 'mm', '윗면', r(b.c[1] + b.e[1], 3), '밑면', r(b.c[1] - b.e[1], 3), 'n', o.n, JSON.stringify(o.s));
          /* 64-5: 무더기가 점 하나에 겹쳐 있나, 자리를 차지하나. 무더기의 자리와 그 상자들이 덮는 너비(V, 12-29) */ const Q = w.T.boxes(o.k, w.own.time.read.now()),
            span = (i) => r(Math.max(...Q.map((q) => q.c[i] + q.e[i])) - Math.min(...Q.map((q) => q.c[i] - q.e[i])), 3);
          console.log('       무더기의 자리', JSON.stringify(w.T.at(o.k, w.own.time.read.now()).p?.map((v) => r(v, 3))), '상자', Q.length, '개가 덮는 너비', span(0), '×', span(2), 'm, 높이', span(1), 'm');
        }
      }
    },
  },
  저장: {
    guess: '떨어지고 부서지고 식는 가운데에서 끊어 이어도 물건이 같다',
    run: () => {
      const K = { 덩이: box('돌', [0.12, 0.1, 0.12]), 널: box('나무', [0.4, 0.02, 0.1]), 바위덩이: box('돌', [0.5, 0.3, 0.5]) },
        first = [{ kind: '덩이', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [0.2, 1.4, 0] } }, { kind: '널', at: { p: [0.1, 0.9, 0.3] } }, { kind: '바위덩이', at: { p: [0.1, 2.5, 0] } }],
        go = (saved) => world([man(1, [0.6, 0, 0.6])], first, { 1: [[rest(999)]] }, { more: M(K), saved });
      for (const t of [1, 2, 3, 5]) {
        const a = go();
        a.own.things.do.turn(a.T.all().find((o) => o.kind === '덩이').k, { heat: 60 });
        a.run(t);
        const b = go(JSON.parse(JSON.stringify(a.save())));
        a.run(200);
        b.run(200);
        console.log(`  ${t}초에 끊음:`, JSON.stringify(a.save().own) === JSON.stringify(b.save().own) ? '같다' : '다르다', a.T.all().length);
      }
    },
  },
  박힘: {
    guess: '한 번 부딪힌 일은 땅에 박는 데 쓰거나 깨는 데 쓴다. 박힌 만큼은 덜 깨진다',
    run: () => {
      for (const [n, hard] of [['여느 땅', 1.4e6], ['안 박히는 땅', 1e12]])
        for (const h of [1, 2, 4]) {
          const K = M({ 덩이: box('돌', [0.12, 0.1, 0.12]), 판: box('돌', [0.6, 0.05, 0.6]) }),
            w = world([man(1, [0, 0, -6])], [{ kind: '덩이', at: { p: [0, 0, 0] } }, { kind: '판', at: { p: [0, 0.2 + h, 0] } }], { 1: [[rest(99)]] }, { more: { ...K, mats: { ...K.mats, 흙: { ...L.truth.mats.흙, hard } } } });
          const kg = w.T.kg(w.T.all().find((o) => o.kind === '판').k),
            S = w.bench.from.soil([0, 0, 0]),
            down0 = 0.0576 * S.hard;
          w.run(4);
          const A = w.T.all().filter((o) => o.kind === '덩이'),
            b = w.T.boxes(A[0].k, w.own.time.read.now())[0],
            x = 0.2 - (A.length > 1 || A[0].n > 1 ? b.c[1] + b.e[1] + (0.1 - b.e[1]) : b.c[1] + b.e[1]);
          console.log(`  ${n}, ${r(kg, 0)}kg 판이 ${h}m에서: 떨어진 일 ${r(kg * 9.8 * h, 0)}J, 돌이 들어간 깊이 ${r(x, 3)}m(흙을 누른 일 적어도 ${r(down0 * x, 0)}J), 돌 ${A.reduce((s, o) => s + o.n, 0)}개, 판 ${w.T.all().filter((o) => o.kind === '판').reduce((s, o) => s + o.n, 0)}개`);
        }
    },
  },
  다시깨짐: {
    guess: '한 번 잘게 부서진 조각을 또 치거나 베어도 무게가 맞고 세계가 이어진다',
    run: () => {
      const stop = (f) => {
          try {
            return f();
          } catch (e) {
            return '세계가 섬: ' + String(e.message).slice(0, 60);
          }
        },
        K = { 덩이: box('돌', [0.12, 0.1, 0.12]), 널판: box('나무', [0.4, 0.02, 0.1]), 바닥돌: box('돌', [1.5, 0.3, 1.5]), 판: box('돌', [0.6, 0.05, 0.6]) };
      for (const [what, base] of [['덩이', 0], ['덩이', 1], ['널판', 0], ['널판', 1]])
        for (const h of [1.5, 2, 3, 4]) {
          const y = base ? 0.6 : 0,
            w = world([man(1, [0, 0, -6])], [...(base ? [{ kind: '바닥돌', at: { p: [0, 0, 0] } }] : []), { kind: what, at: { p: [0, y, 0] } }, { kind: '판', at: { p: [0, y + 0.2 + h, 0] } }], { 1: [[rest(99)]] }, { more: M(K) }),
            n = () => w.T.all().filter((o) => o.kind === what).reduce((a, o) => a + o.n, 0);
          console.log(`  ${base ? '바닥돌' : '맨땅'} 위의 ${what}, 360kg 판이 ${h}m에서: ` + stop(() => (w.run(6), n() + '개, 판 ' + w.T.all().filter((o) => o.kind === '판').reduce((a, o) => a + o.n, 0) + '개')));
        }
      /* 낮게 떨어진 것이 두 번 */ for (const h of [0.8, 1.5]) {
        const w = world([man(1, [0, 0, -6])], [{ kind: '바닥돌', at: { p: [0, 0, 0] } }, { kind: '덩이', at: { p: [0, 0.6, 0] } }, { kind: '판', at: { p: [0, 0.8 + h, 0] } }, { kind: '판', at: { p: [6, 0, 0] } }], { 1: [[rest(99)]] }, { more: M(K) });
        const far = w.T.all().find((o) => o.kind === '판' && w.T.at(o.k, w.own.time.read.now()).p[0] > 3);
        w.run(6);
        const was = w.T.all().filter((o) => o.kind === '덩이').reduce((a, o) => a + o.n, 0);
        console.log(`  바닥돌 위의 덩이, ${h}m에서 두 장을 차례로: ${was}개 → ` + stop(() => (w.bench.sub.submit([['things.move', far.k, 1, far.at, { p: [0, 0.9 + h, 0], q: [0, 0, 0, 1] }]]), w.run(6), w.T.all().filter((o) => o.kind === '덩이').reduce((a, o) => a + o.n, 0) + '개')));
      }
      /* 부서진 조각 하나를 놓고 가르는 물음만: 엔진이 낼 줄의 무게 */ const w = world([man(1, [0, 0, -6])], [{ kind: '덩이', at: { p: [0, 0, 0] } }], { 1: [[rest(99)]] }, { more: M(K) }),
        o = w.T.all().find((x) => x.kind === '덩이'),
        cut = w.bench.from.cut(o.k, 0, 0, { broken: 1 }, { many: 16 });
      w.bench.sub.submit(cut);
      const c = w.T.all().find((x) => x.kind === '덩이' && x.n > 1);
      console.log('  16으로 깬 뒤의 한 무더기:', c.n + '개', r(w.T.kg(c.k), 2) + 'kg');
      console.log('  그 하나를 다 베면:', stop(() => (w.bench.sub.submit([['things.turn', c.k, { work: { 'cut:0:0': 2 * w.bench.from.need(c.k, 0) } }]]), w.run(2), '이어진다')));
    },
  },
  사이: {
    guess: '두 점을 바꿔 물어도 걸린 것과 두께의 합이 같다. 없음 · 하나 · 스물 · 흙 둔덕',
    run: () => {
      const K = { 판자: box('나무', [0.5, 0.5, 0.02]), 돌담: box('돌', [0.5, 0.6, 0.15]) },
        hill = ground((x, z) => (z > 2 && z < 3.1 ? 200 : 0));
      for (const [n, first, g] of [['없음', []], ['하나', [{ kind: '돌담', at: { p: [0, 0, 1] } }]], ['스물', Array.from({ length: 20 }, (_, i) => ({ kind: '판자', at: { p: [0, 0, 0.3 + i * 0.12] } }))], ['둔덕', [{ kind: '판자', at: { p: [0, 0, 1] } }], hill]]) {
        const w = world([man(1, [3, 0, -3])], first, { 1: [[rest(9)]] }, { more: M(K), ...(g ? { ground: g } : {}) }),
          a = [0.1, 0.5, -0.5],
          b = [0.2, 0.6, 5],
          T = (L) => `${L.length}개 두께 ${r(L.reduce((s, x) => s + x.thick, 0), 4)}m 1㎡에 ${r(L.reduce((s, x) => s + x.kg, 0), 1)}kg`;
        console.log(`  ${n}: ${T(w.bench.from.between(a, b))} | 거꾸로 ${T(w.bench.from.between(b, a))}`);
      }
    },
  },
  마름: {
    guess: '온도가 적힌 것과 안 적힌 것은 마르는 식이 다르다(heat 와 wet). 처음 온도가 둘레와 같으면 마르는 만큼도 같아야 한다',
    run: () => {
      for (const [n, sky, start] of [['바람 부는 낮', { wind: 3, air: { day: 20, night: 20 }, damp: 8 }, 12], ['맑은 밤', { wind: 1, air: { day: 20, night: 20 }, damp: 8 }, 23]])
        for (const T of [undefined, 20.3, 21]) {
          const w = scene([{ kind: '빨래', at: { p: [0, 0, 0] } }], { more: { kinds: { 빨래: box('천', [0.4, 0.01, 0.4]) }, top: { start: start * 3600, sky: steady(sky), first: [{ s: { wet: 0.9, ...(T ? { heat: T } : {}) } }] } } }),
            out = [];
          for (let i = 0; i < 4; i++) w.run(1800), out.push(`${r(w.find('빨래').s.wet ?? 0, 3)}(${r(w.find('빨래').s.heat ?? NaN, 1)}도)`);
          console.log(`  ${n}, 처음 ${T ?? '안 적힘(20)'}: 반 시간마다 젖은 몫`, out.join(' '));
        }
    },
  },
  번호: {
    guess: '번호를 매기는 씨를 바꿔도 부서진 뒤가 같다',
    run: () => {
      const K = { 덩이: box('돌', [0.12, 0.1, 0.12]), 널: box('나무', [0.4, 0.02, 0.1]), 바위덩이: box('돌', [0.5, 0.3, 0.5]) },
        first = [{ kind: '덩이', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [0.2, 1.4, 0] } }, { kind: '널', at: { p: [0.1, 0.9, 0.3] } }, { kind: '바위덩이', at: { p: [0.1, 2.5, 0] } }],
        out = [undefined, 'a', 'b', 'c'].map((salt) => {
          const w = world([man(1, [0.6, 0, 0.6])], first, { 1: [[rest(999)]] }, { more: M(K), salt });
          w.run(60);
          return w.T.all().map((o) => `${o.kind}${o.n}@${w.T.at(o.k, w.own.time.read.now()).p.map((v) => r(v, 3))}`).sort().join(' ');
        });
      console.log(' ', new Set(out).size === 1 ? '같다' : '다르다', '\n  ' + [...new Set(out)].join('\n  ').slice(0, 900));
    },
  },
};
const want = process.argv.slice(2);
for (const [n, c] of Object.entries(cast)) {
  if (want.length && !want.some((x) => n.includes(x))) continue;
  console.log(`\n## ${n}\n  짐작: ${c.guess}`);
  try {
    await c.run();
  } catch (e) {
    console.log('  섰다:', String(e.stack).split('\n').slice(0, 4).join(' | ').slice(0, 600));
  }
}
