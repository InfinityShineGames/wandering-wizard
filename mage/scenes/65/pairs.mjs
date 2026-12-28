// 검토 65(코드)의 짝: 공기와 잠김. node scenes/65/pairs.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다. R65_ENGINE 으로 딴 판의 engine 폴더를 가리킬 수 있다
const at = process.env.R65_ENGINE ?? new URL('../../engine', import.meta.url).pathname,
  I = (p) => import(at + '/' + p);
const { scene, ground } = await I('test/kit4.js'),
  { man, rest, grip, pose, tub } = await I('test/kit.js'),
  r = (v, n = 3) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
const kinds = {
  말뚝: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.025 }] },
  담: { mat: '나무', parts: [{ block: [0, 1.5, 0], h: [0.1, 1.5, 4] }] },
  조약돌: box('돌', [0.05, 0.05, 0.05]),
  담돌: box('돌', [0.05, 0.05, 4]),
  콩: { mat: '낟알', parts: [{ block: [0, 0.01, 0], h: [0.01, 0.01, 0.01] }] },
  통: { mat: '나무', holds: 200, opens: 1, parts: tub([0.3, 0.2, 0.3], 0.01) },
  자루: { mat: '천', holds: 40, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.01) },
  천조각: box('천', [0.1, 0.02, 0.1]),
  긴널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1.5, 0.03, 0.15] }] },
  쇳돌: box('돌', [0.05, 0.05, 0.05]),
};
const S = (first, x = {}) => scene(first, { ...x, more: { kinds, ...x.more } });
const v = (w, p, k) => w.bench.from.breeze.wind(p, k ? { k } : {}).v;
const cast = {
  말뚝: {
    guess: '굵기 5cm 말뚝은 몇 m 뒤의 바람을 거의 안 줄인다. 옆으로 10cm 비껴도 비슷하다',
    run: () => {
      const one = (first) => ((w) => (w.run(60), v(w, [0, 1, 0])))(S(first, { sky: { wind: 6 } })),
        open = one([]);
      console.log('  트인 데 1m 높이', r(open), 'm/s');
      for (const d of [1, 4, 8, 8.9, 9.1]) for (const z of [0, 0.1]) console.log(`  말뚝 ${d}m 앞, 옆으로 ${z}m: ${r(one([{ kind: '말뚝', at: { p: [-d, 0, z] } }]) / open)}배`);
      for (const d of [1, 4]) console.log(`  너비 8m 담 ${d}m 앞: ${r(one([{ kind: '담', at: { p: [-d, 0, 0] } }]) / open)}배`);
      const ring = (n) => one(Array.from({ length: n }, (_, i) => ({ kind: '말뚝', at: { p: [-4 * Math.cos(((i - (n - 1) / 2) * Math.PI) / 4), 0, 4 * Math.sin(((i - (n - 1) / 2) * Math.PI) / 4)] } })));
      console.log('  말뚝 하나 · 셋(45도씩, 4m):', r(ring(1) / open), r(ring(3) / open));
    },
  },
  낮은돌: {
    guess: '10cm 높이의 돌은 1m 뒤(제 키의 열 배)를 넘으면 바람을 안 막는다. 발치의 불과 빨래는 8m 앞의 조약돌에 안 가린다',
    run: () => {
      const one = (first, h) => ((w) => (w.run(60), v(w, [0, h, 0])))(S(first, { sky: { wind: 6 } }));
      for (const h of [0.05, 0.12]) {
        const open = one([], h);
        for (const [k, d] of [['조약돌', 1], ['조약돌', 8], ['담돌', 1], ['담돌', 8]]) console.log(`  바닥에서 ${h}m, ${d}m 앞의 ${k}(높이 10cm): ${r(one([{ kind: k, at: { p: [-d, 0, 0] } }], h) / open)}배`);
      }
      /* 빨래가 마르는 만큼 */ const dry = (first) => {
        const w = S([{ kind: '천조각', at: { p: [0, 0, 0] } }, ...first], { sky: { wind: 6 } }),
          k = w.find('천조각').k;
        w.own.things.do.turn(k, { wet: 0.9 });
        w.run(3600);
        return r(0.9 - (w.find('천조각').s.wet ?? 0));
      };
      console.log('  한 시간에 마른 만큼: 트인 데', dry([]), '· 8m 앞에 조약돌', dry([{ kind: '조약돌', at: { p: [-8, 0, 0] } }]), '· 8m 앞에 높이 10cm 긴 돌', dry([{ kind: '담돌', at: { p: [-8, 0, 0] } }]));
    },
  },
  콩: {
    guess: '물 0.3kg 에 콩이 많을수록 잠기는 몫이 준다. 한 알은 다 잠기고, 가득 쌓인 것은 밑만 잠긴다',
    run: () => {
      for (const n of [1, 100, 1000, 4000]) {
        const w = S([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: 1, at: { in: 0 } }, { kind: '콩', n, at: { in: 0 } }]),
          k = w.find('콩').k,
          b = w.bench.from.bath(k),
          f = w.T.form(k);
        w.run(610);
        console.log(`  콩 ${n}알(${r(w.T.load(k), 1)}kg, 부피 ${r((f.bulk * n) / 1, 2)}L) 물 1kg: 잠긴 몫 ${r(b?.part)} · 10분 뒤 젖음 ${r(w.find('콩').s.wet)} · 남은 물 ${r(w.find('물')?.n ?? 0)}`);
      }
    },
  },
  담긴채: {
    guess: '웅덩이 바닥에 둔 천 자루 속의 천조각도 젖는다. 자루 없이 둔 것과 비슷하다',
    run: () => {
      const g = ground(() => -100, () => 80);
      for (const [name, first] of [
        ['그냥 둔 것', [{ kind: '천조각', at: { p: [0, -1, 0] } }]],
        ['천 자루 속', [{ kind: '자루', at: { p: [0, -1, 0] } }, { kind: '천조각', at: { in: 0 } }]],
        ['뚜껑 없는 나무 통 속(돌을 넣어 가라앉힘)', [{ kind: '통', at: { p: [0, -1, 0] } }, { kind: '천조각', at: { in: 0 } }, ...Array.from({ length: 8 }, () => ({ kind: '돌', at: { in: 0 } }))]],
      ]) {
        const w = S(first, { ground: g });
        const L0 = [w.bench.from.bath(w.find('천조각').k)?.part ?? 0, w.own.ground.read.level(0, 0)];
        w.run(1210);
        console.log('   처음 잠긴 몫 · 물낯', L0.map((x) => r(x)).join(' · '), '→ 20분 뒤 물낯', r(w.own.ground.read.level(0, 0)), '천조각 자리', w.T.at(w.find('천조각').k, w.own.time.read.now()).p.map((x) => r(x, 2)).join(' '));
        const o = w.find('천조각'),
          h = o.at.in !== undefined ? w.T.at(o.at.in, w.own.time.read.now()).p[1] : null;
        console.log(`  ${name}: 20분 뒤 젖음 ${r(o.s.wet ?? 0)} · 잠긴 몫 ${r(w.bench.from.bath(o.k)?.part ?? 0)}`, h === null ? '' : `· 그릇 바닥 ${r(h, 2)}m(물낯 -0.2m)`);
      }
    },
  },
  긴널: {
    guess: '반이 물 위로 나온 3m 널은 반쯤 잠긴다. 널을 물 쪽으로 조금씩 밀면 잠긴 몫이 이어져 는다',
    run: () => {
      /* x > 0 이 깊이 30cm 의 물. 바닥 높이는 땅과 물 바닥이 같다 */ const g = ground(() => 0, (x) => (x > 0 ? 30 : 0));
      for (const x of [-1.6, -1, -0.5, -0.01, 0.01, 0.5, 1, 1.6]) {
        const w = S([{ kind: '긴널', at: { p: [x, 0, 0] } }], { ground: g }),
          k = w.find('긴널').k,
          b = w.bench.from.bath(k),
          s = w.bench.from.mantle.skin(k);
        console.log(`  가운데가 물가에서 ${x}m: 물에 든 길이 ${r(Math.max(0, Math.min(3, x + 1.5)) / 3, 2)} · 잠긴 몫(bath) ${r(b?.part ?? 0, 2)} · 물에 닿은 겉(열) ${r(s.sea / (s.sea + s.open), 2)}`);
      }
    },
  },
  반잠김: {
    guess: '같은 물에 놓인 돌 하나를 두고 잠긴 몫, 물에 닿은 겉(열), 불의 겉이 비슷하게 는다',
    run: () => {
      for (const cm of [0, 2, 5, 8, 10, 15, 19, 21]) {
        const w = S([{ kind: '돌', at: { p: [0, 0, 0] } }], { ground: ground(() => 0, () => cm) }),
          k = w.find('돌').k,
          s = w.bench.from.mantle.skin(k),
          L = w.bench.from.sunk(k);
        console.log(`  물 ${cm}cm, 높이 20cm 돌: 잠긴 몫 ${r(w.bench.from.bath(k)?.part ?? 0, 2)} · 잠긴 겉 ${r(L.reduce((a, x) => a + x.A, 0), 3)}㎡ · 열이 보는 잠긴 겉 ${r(s.sea, 3)}㎡`);
      }
    },
  },
  물속불: {
    guess: '반 잠긴 채 타는 통나무의 힘은 물 밖의 반쯤이다. 잠긴 몫을 한 번만 뺀다',
    run: () => {
      for (const cm of [0, 6, 12, 18]) {
        const w = S([{ kind: '통나무', at: { p: [0, 0, 0] } }], { ground: ground(() => 0, () => cm), light: [['통나무', 0]] }),
          f = w.fires()[0],
          d = w.bench.from.burn.strength(f),
          u = w.bench.from.bath(f.k)?.part ?? 0;
        w.run(600);
        console.log(`  물 ${cm}cm, 지름 24cm: 공기가 드는 몫 s ${r(d.s)} · 잠긴 몫 u ${r(u)} · 불이 쓰는 s×(1-u) ${r(d.s * (1 - u))} · 열을 잃는 몫 l ${r(d.l)} · 처음 W ${r(d.W, 0)} · 10분 뒤 ${w.fires()[0] ? r(w.fires()[0].W, 0) + 'W' : '꺼짐'}`);
      }
    },
  },
  빠진물: {
    guess: '물이 빠지면 떠 있던 것은 물낯을 따라 내려와 바닥에 앉는다. 얇든 두껍든 같다',
    run: () => {
      for (const th of [0.02, 0.03, 0.04, 0.06, 0.1, 0.2]) {
        const w = S([{ kind: '널쪽', at: { p: [0, -0.5, 0] } }], { ground: ground(() => -100, () => 80), more: { kinds: { ...kinds, 널쪽: box('나무', [0.2, th / 2, 0.2]) } } }),
          at = () => w.T.at(w.find('널쪽').k, w.own.time.read.now()).p[1],
          L = [];
        for (const s of [60, 540, 600, 2400, 18000]) {
          w.run(s);
          L.push(`${r(at(), 2)}/${r(w.own.ground.read.level(0, 0) ?? NaN, 2)}`);
        }
        const slow = S([{ kind: '널쪽', at: { p: [0, -0.5, 0] } }], { ground: ground(() => -100, () => 80), more: { kinds: { ...kinds, 널쪽: box('나무', [0.2, th / 2, 0.2]) }, ground: { soils: { 흙: { in: 0.7, hold: 24, film: 0.6 } } } } });
        slow.run(3 * 3600);
        L.push(`천천히 빠지는 땅 3시간: ${r(slow.T.at(slow.find('널쪽').k, slow.own.time.read.now()).p[1], 2)}/${r(slow.own.ground.read.level(0, 0) ?? NaN, 2)}`);
        console.log(`  두께 ${th * 100}cm 널(잠기는 깊이 ${r(th * 56, 1)}cm): 1분 · 10분 · 20분 · 1시간 · 6시간 뒤 바닥의 높이/물낯(땅은 -1): ${L.join(' · ')}`);
      }
    },
  },
  턱밭: {
    guess: '높이 10cm 턱은 4m 뒤의 젖은 땅을 거의 안 가린다. 네 시간에 마른 만큼이 턱이 없을 때와 비슷하다',
    run: () => {
      const dry = (first) => {
        const w = S(first, { sky: { wind: 6 }, more: { kinds: { ...kinds, 턱: box('돌', [0.05, 0.05, 7]) }, ground: { soils: { 흙: { in: 60, hold: 60, film: 0 } } } } }),
          G = w.own.ground.read,
          c = [0.1, 2.1, 4.1].map((x) => G.cellOf(x, 0.1)),
          was = c.map((c) => G.damp(c));
        w.run(4 * 3600);
        return c.map((c, i) => r(was[i] - G.damp(c), 4)).join(' · ');
      };
      console.log('  턱에서 2 · 4 · 6m 뒤의 땅이 네 시간에 마른 만큼: 턱 없음', dry([]), '| 10cm 턱', dry([{ kind: '턱', at: { p: [-2, 0, 0] } }]));
    },
  },
  먼담: {
    guess: '바람을 막는 거리는 담의 높이를 따라 는다(높이의 열 배쯤). 3m 담은 9m 앞이든 7m 앞이든 비슷하게 막는다',
    run: () => {
      const one = (first, p) => ((w) => (w.run(60), v(w, p)))(S(first, { sky: { wind: 6 }, more: { kinds: { ...kinds, 턱: box('돌', [0.05, 0.05, 7]), 높은담: box('돌', [0.05, 3, 7]) } } }));
      for (const [k, h] of [['턱', 0.1], ['높은담', 6]]) for (const d of [1, 4, 8.5, 9.5, 12]) {
        const p = [7, 0.05, 0];
        console.log(`  높이 ${h}m 가 ${d}m 앞(높이의 ${r(d / h, 1)}배): 바닥 5cm의 바람 ${r(one([{ kind: k, at: { p: [7 - d, 0, 0] } }], p) / one([], p))}배`);
      }
    },
  },
  쥔열: {
    guess: '뜨거운 돌은 물 바닥에 두나 물속에 선 몸이 손에 쥐나 비슷하게 식는다',
    run: () => {
      /* 물이 안 스미는 바닥, 깊이 90cm */ const g = ground(() => -90, () => 90);
      for (const hold of [0, 1]) {
        const w = S([{ kind: '쇳돌', at: { p: [0, -0.9, 0.4] } }], { ground: g, people: [man(1, [0, -0.9, 0])], plans: { 1: [[...(hold ? [grip([0, -0.9, 0.4], '쇳돌'), pose('sit')] : []), rest(1e6)]] } }),
          o = () => w.find('쇳돌');
        w.run(8);
        w.own.things.do.turn(o().k, { heat: 80 });
        const L = [60, 240, 300].map((s) => (w.run(s), r(o().s.heat ?? NaN, 1)));
        console.log(`  ${hold ? '손에 쥠' : '물 바닥에 놓음'} ${JSON.stringify(o().at)}: 높이 ${r(w.T.at(o().k, w.own.time.read.now()).p[1], 2)}, 물낯 ${r(w.own.ground.read.level(0, 0), 2)}, 잠긴 몫 ${r(w.bench.from.bath(o().k)?.part ?? 0)} · 80도에서 1 · 5 · 10분 뒤 ${L.join(' · ')}`);
      }
    },
  },
  온그릇: {
    guess: '땅에 있는 그릇마다 물을 조금 · 반 · 가득 붓고 천과 나무를 담가도 잠긴 몫이 0에서 1 사이이고 무게가 맞고 세계가 안 멈춘다',
    run: async () => {
      const { load } = await I('0-land/load.js');
      let n = 0;
      for (const name of ['river', 'brook', 'hill']) {
        const L = load(name);
        for (const [kind, K] of Object.entries(L.known.kinds)) {
          if (!K.holds || !K.parts) continue;
          for (const kg of [1e-4, 0.3, K.holds * 0.5, K.holds * 0.98]) for (const many of [1, 40]) {
            const tag = `${name} ${kind}(${K.holds}L) 물 ${r(kg, 4)}kg 천조각 ${many}`;
            try {
              const w = S([{ kind, at: { p: [0, 0, 0] } }, { kind: '물', n: kg, at: { in: 0 } }, ...Array.from({ length: many }, () => ({ kind: '작은천', at: { in: 0 } })), { kind: '콩', n: 30, at: { in: 0 } }], { more: { kinds: { ...kinds, 작은천: box('천', [0.02, 0.005, 0.02]), [kind]: K }, mats: L.truth.mats, truth: { [kind]: L.truth.kinds[kind] } } }),
                b = () => w.T.all().filter((o) => o.at.in !== undefined && o.kind !== '물').map((o) => w.bench.from.bath(o.k)?.part ?? 0);
              const was = b();
              w.run(620);
              n++;
              if ([...was, ...b()].some((x) => !(x >= 0 && x <= 1)) || w.even() > 1e-6) console.log('  어긋남', tag, was.slice(0, 2), w.even());
            } catch (e) {
              console.log('  멈춤', tag, String(e.message).slice(0, 160));
            }
          }
        }
      }
      console.log('  돌린 짝', n);
    },
  },
  누운물가: {
    guess: '허리 아래만 물에 잠긴 채 물가에 누운 몸은 반쯤 잠긴다. 옷도 그만큼 젖는다',
    run: () => {
      const g = ground((x) => (x > 0 ? -12 : 0), (x) => (x > 0 ? 12 : 0));
      for (const x of [-1.2, -0.2, 0.3, 1.2]) {
        const w = S([], { ground: g, people: [man(1, [x, x > 0 ? -0.12 : 0, 0], { clad: [{ kind: '옷' }] })], plans: { 1: [[pose('lie', undefined, [1, 0]), rest(1e6)]] } });
        w.run(5);
        const k = w.k(1),
          b = w.T.boxes(k, w.own.time.read.now()),
          lo = Math.min(...b.map((q) => q.c[0] - q.e[0])),
          hi = Math.max(...b.map((q) => q.c[0] + q.e[0]));
        console.log(`  몸이 x ${r(lo, 2)} ~ ${r(hi, 2)}(물은 0부터): 물에 든 길이 ${r(Math.max(0, hi - Math.max(0, lo)) / (hi - lo), 2)} · 잠긴 몫 ${r(w.bench.from.bath(k)?.part ?? 0, 2)}`);
      }
    },
  },
  저장: {
    guess: '바람 · 웅덩이 · 통의 물에 젖고 마르는 것을 끊어 이어도 글자까지 같다',
    run: () => {
      const first = [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: 5, at: { in: 0 } }, { kind: '천조각', at: { in: 0 } }, { kind: '짚단', at: { p: [2, 0, 0] } }, { kind: '담', at: { p: [-2, 0, 0] } }, { kind: '돌', at: { p: [4, -0.3, 0] } }],
        x = { ground: ground((x) => (x > 3 ? -30 : 0), (x) => (x > 3 ? 12 : 0)), sky: { wind: 7, rain: 5 } },
        all = (w) => JSON.stringify(w.save());
      const a = S(first, x);
      a.run(5400);
      for (const cut of [1, 601, 3000]) {
        const b = S(first, x);
        b.run(cut);
        const c = S(first, { ...x, saved: JSON.parse(JSON.stringify(b.save())) });
        c.run(5400 - cut);
        console.log(`  ${cut}초에 끊음:`, all(a) === all(c) ? '같다' : '다르다', '· 무게 어긋남', r(a.even(), 9));
      }
    },
  },
};
const ask = process.argv.slice(2);
for (const [name, c] of Object.entries(cast)) {
  if (ask.length && !ask.some((a) => name.includes(a))) continue;
  console.log(`${name} — 짐작: ${c.guess}`);
  try {
    await c.run();
  } catch (e) {
    console.log('  멈춤:', String(e.stack).slice(0, 500));
  }
}
