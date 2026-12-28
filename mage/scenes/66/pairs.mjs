// 검토 66(대원칙)의 뒤집은 짝: 63이 못 본 큰 법칙. node scenes/66/pairs.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, grip, pose, tub, inner } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
const { truth: B } = load('brook');
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  say = (...a) => console.log(' ', ...a),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  /* 온 모양은 같고 조각으로만 가른다: 축마다 a, b, c 로 */ cut = (mat, [X, Y, Z], [a, b, c]) => ({
    mat,
    parts: Array.from({ length: a * b * c }, (_, i) => {
      const [x, y, z] = [i % a, Math.floor(i / a) % b, Math.floor(i / a / b)],
        h = [X / a, Y / b, Z / c];
      return { block: [-X + h[0] * (2 * x + 1), h[1] * (2 * y + 1), -Z + h[2] * (2 * z + 1)], h };
    }),
  }),
  LIE = { rod: [[0, 0.14, -0.85], [0, 0.14, 0.85]], r: 0.14 },
  kinds = {
    인형: { mat: '살', parts: [{ ...LIE, fill: 0.6017 }] },
    뜬인형: { mat: '살', parts: [{ ...LIE, fill: 0.6017 }] },
    판돌: box('돌', [0.4, 0.05, 1.1]),
    불돌: box('돌', [0.3, 0.3, 0.3]),
    조약돌: box('돌', [0.01, 0.01, 0.01]),
    주먹돌: box('돌', [0.05, 0.05, 0.05]),
    돌1: cut('돌', [0.1, 0.1, 0.1], [1, 1, 1]),
    돌8: cut('돌', [0.1, 0.1, 0.1], [2, 2, 2]),
    돌64: cut('돌', [0.1, 0.1, 0.1], [4, 4, 4]),
    나무1: cut('나무', [0.1, 0.1, 0.3], [1, 1, 1]),
    나무12: cut('나무', [0.1, 0.1, 0.3], [2, 2, 3]),
    천1: cut('천', [0.2, 0.02, 0.2], [1, 1, 1]),
    천16: cut('천', [0.2, 0.02, 0.2], [4, 1, 4]),
    고기: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] },
    고기알: { mat: '날것', parts: [{ block: [0, 0.01, 0], h: [0.01, 0.01, 0.01] }] },
    초: { mat: '밀랍', parts: [{ rod: [[0, 0, 0], [0, 0.21, 0]], r: 0.0137 }] },
    큰밀랍: { mat: '밀랍', parts: [{ rod: [[0, 0, 0], [0, 0.21, 0]], r: 0.0434 }] },
    대야: { mat: '나무', holds: 20, opens: 1, parts: tub([0.25, 0.1, 0.25], 0.01) },
    벽: { mat: '나무', parts: [{ block: [0, 1.5, 0], h: [3, 1.5, 0.05] }] },
  },
  meat = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.1 } },
  truth = { 고기: meat, 고기알: meat, 초: { of: { 밀랍: 1 } }, 큰밀랍: { of: { 밀랍: 1 } } },
  S = (first, x = {}) => scene(first, { ...x, more: { ...x.more, kinds: { ...kinds, ...x.more?.kinds }, truth: { ...truth, ...x.more?.truth } } }),
  who = (key, p, x = {}) => man(key, p, { ...x, at: { p, dir: [0, 1], pose: x.pose ?? 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0, ...x.body } }),
  still = { 1: [[rest(1e6)]] };
const P = {
  덴다: ['70도 넓은 돌판에 같은 몸이 누워 있다. 깬 이, 자는 이, 숨진 이, 앓음 65와 67. 닿은 넓이와 온도는 같다. 짐작: 깬 이만 넷에 하나를 데고, 앓음 66에서 네 배로 뛴다', () => {
    for (const [name, x] of [['깬 이', {}], ['자는 이', { sleep: 1 }], ['숨진 이', { die: 1 }], ['앓음 65', { ail: 65 }], ['앓음 67', { ail: 67 }]]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(1, [0, 0.1, 0])], plans: still }),
        k = w.k(1),
        D = w.own.bodies.do;
      w.own.things.do.turn(w.find('판돌').k, { heat: 70, core: 70 });
      if (x.sleep) D.sleep(k, 36000);
      if (x.die) D.die(k, 36000, 'x');
      if (x.ail) D.ail(k, x.ail);
      w.run(120);
      const b = w.own.bodies.read.of(k);
      say(name, '| 두 분에 덴 만큼', r(b.wounds), JSON.stringify(b.wounds), '| 산', b.alive, '| 자나', b.asleep, '| 앓음', r(b.sick), '| 움직였나', r(w.at(1)));
    }
  }],
  쥔것: ['같은 80도의 것을 쥔다: 2cm 조약돌 하나, 열, 10cm 돌. 짐작: 닿은 넓이를 안 읽어 하나와 큰 돌이 비슷하고, 나눠 쥐면 두 배다', () => {
    for (const [name, first, n] of [['조약돌 1', [{ kind: '조약돌', n: 1 }], 1], ['조약돌 10', [{ kind: '조약돌', n: 10 }], 1], ['10cm 돌 1', [{ kind: '주먹돌' }], 1], ['10cm 돌 둘', [{ kind: '주먹돌' }, { kind: '주먹돌' }], 2]]) {
      const w = S(first.map((o, i) => ({ ...o, at: { p: [0.3 * i - 0.1, 0, 0.35] } })), { people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: { 1: [[...first.map((o, i) => grip([0.3 * i - 0.1, 0, 0.35], o.kind, o.n ?? 1)), rest(1e6)]] } });
      w.run(30);
      const H = w.T.held(w.k(1));
      for (const o of H) w.own.things.do.turn(o.k, { heat: 80 });
      w.run(60);
      say(name, '| 쥔 것', H.map((o) => o.kind + o.n), '| 1분쯤에 덴 팔', JSON.stringify(w.own.bodies.read.of(w.k(1)).wounds), '| 지금 온도', r(H.map((o) => w.T.of(o.k)?.s.heat), 1));
    }
  }],
  조각: ['온 모양, 무게, 재질이 같은 것을 조각 1개와 여러 개로 적는다. 200도 돌이 식는 것, 젖은 천이 마르는 것, 나무가 타는 것. 짐작: 조각마다 겉을 세어 여럿이면 겉이 두 배, 네 배가 되고 그만큼 빨리 식고 마르고 센 불이 난다', () => {
    for (const k of ['돌1', '돌8', '돌64']) {
      const w = S([{ kind: k, at: { p: [0, 0, 0] } }]),
        o = w.find(k);
      w.own.things.do.turn(o.k, { heat: 200, core: 200 });
      const A = w.bench.from.burn.rind(o.k).A;
      w.run(1800);
      say(k, '| 무게', r(w.T.kg(o.k)), '| 겉(㎡)', r(A, 3), '| 반 시간 뒤', r(w.T.of(o.k).s.heat, 1), '도');
    }
    for (const k of ['천1', '천16']) {
      const w = S([{ kind: k, at: { p: [0, 0, 0] } }], { sky: '바람' }),
        o = w.find(k);
      w.own.things.do.turn(o.k, { wet: 0.9 });
      const A = w.bench.from.face.face(o.k).A;
      w.run(3601);
      say(k, '| 드러난 겉(㎡)', r(A, 3), '| 한 시간에 마른 몫', r(0.9 - (w.T.of(o.k).s.wet ?? 0), 3));
    }
    for (const k of ['나무1', '나무12']) {
      const w = S([{ kind: k, at: { p: [0, 0, 0] } }], { light: [[k, 0]] }),
        o = w.find(k),
        L = [];
      for (let i = 0; i < 4; i++) (w.run(300), L.push(r(w.fires().find((f) => f.k === o.k)?.W ?? 0, 0)));
      say(k, '| 무게', r(w.T.of(o.k) ? w.T.kg(o.k) : 0), '| 5분마다 불의 세기(W)', L.join(' '), '| 탄 몫', r(w.T.of(o.k)?.s.burnt));
    }
  }],
  불나눔: ['캄캄한 밤, 3m 밖. 같은 밀랍을 굵은 하나와 가는 열로 나눠 켠다. 초 하나, 열, 쉰. 짐작: 초 하나하나는 너무 여리다고 버려져, 몇 개를 켜도 방이 하나도 안 밝다', () => {
    for (const [name, k, n] of [['굵은 밀랍 하나(초 열의 무게)', '큰밀랍', 1], ['초 하나', '초', 1], ['초 열', '초', 10], ['초 쉰', '초', 50]]) {
      const w = S(Array.from({ length: n }, (_, i) => ({ kind: k, at: { p: [0.12 * (i % 10) - 0.5, 0, 0.12 * Math.floor(i / 10)] } })), { light: Array.from({ length: n }, (_, i) => [k, i]), more: { top: { start: 82800 } } });
      w.run(120);
      const F = w.fires(),
        t = w.own.time.read.now();
      say(name, '| 불의 세기 합(W)', r(F.reduce((s, f) => s + f.W, 0), 0), '| 눈에 보이는 불의 목록', w.bench.from.burn.lights().length, '| 1m, 3m 밖의 밝기', r(w.bench.from.see.lit([0, 0.3, -1], t), 3), r(w.bench.from.see.lit([0, 0.3, -3], t), 3), '| 불 없는 데의 밝기', r(w.own.sky.read.light(t), 3));
    }
  }],
  깨움: ['자는 사람 곁의 타는 나무. 거리만 바꾼다. 불은 켠 뒤로 천천히 세진다. 짐작: 처음부터 1500W/㎡를 넘는 데서는 깨고, 1300에서 시작해 2000을 넘어가는 데서는 「두 배가 안 됐다」고 안 깬다. 나중에 더 뜨거운 데가 안 깨는 일이 생긴다', () => {
    for (const d of [0.5, 0.6, 0.7, 0.8, 0.9, 1.1]) {
      const w = S([{ kind: '나무1', at: { p: [d, 0, 0] } }], { people: [who(1, [0, 0, 0], { body: { sleepy: 95, tired: 60 } })], plans: still, light: [['나무1', 0]] }),
        k = w.k(1),
        L = [];
      w.own.bodies.do.sleep(k, 36000);
      let woke = null;
      for (let i = 0; i < 20; i++) {
        w.run(60);
        const b = w.own.bodies.read.of(k),
          p = w.at(1),
          q = w.bench.from.burn.warmth([p[0], p[1] + 0.2, p[2]], 0.35, k).q;
        if (!b.asleep && woke === null) woke = i + 1;
        if (i % 3 === 0) L.push(r(q, 0) + '(적힌 것 ' + r(b.told.hot ?? 0, 0) + ')');
      }
      say(d, 'm | 3분마다 닿는 열(W/㎡)', L.join(' '), '|', woke === null ? '스무 분 내내 안 깸' : woke + '분째에 깸', '| 상처', JSON.stringify(w.own.bodies.read.of(k).wounds));
    }
  }],
  불곁잠: ['같은 세기의 불 곁. 깨어 있던 사람이 잠든다. 짐작: 벌써 적힌 열이라 새 느낌이 없어 안 깬다. 먼저 잠든 사람은 깬다', () => {
    for (const first of [1, 0]) {
      const w = S([{ kind: '나무1', at: { p: [0.5, 0, 0] } }], { people: [who(1, [0, 0, 0], { body: { sleepy: 95, tired: 60 } })], plans: still }),
        k = w.k(1),
        t = () => w.own.time.read.now();
      if (first) w.own.bodies.do.sleep(k, t());
      w.own.things.do.turn(w.find('나무1').k, { heat: 500 });
      w.own.fire.do.light({ k: w.find('나무1').k, t: t() });
      const L = [];
      for (let i = 0; i < 12; i++) {
        w.run(60);
        if (!first && i === 3) w.own.bodies.do.sleep(k, t());
        const b = w.own.bodies.read.of(k);
        L.push(r(b.told.hot ?? 0, 0) + (b.asleep ? '잠' : '깸'));
      }
      say(first ? '먼저 잠듦' : '4분째에 잠듦', '|', L.join(' '), '| 상처', JSON.stringify(w.own.bodies.read.of(k).wounds));
    }
  }],
  뜬다: ['깊이 2m 물에 63kg의 것. 깬 이, 자는 이, 숨진 이, 그리고 무게와 부피가 같은 살덩이 인형(사람이라고 안 적음). 살의 빽빽함을 940, 970, 1000, 1030으로. 짐작: 970이면 인형은 뜨는데 숨진 이와 자는 이는 바닥에 가라앉는다', () => {
    const g = ground(() => 0, () => 200);
    for (const dens of [940, 970, 1000, 1030]) {
      const out = [];
      for (const name of ['깬 이', '자는 이', '숨진 이', '인형']) {
        const m = { mats: { 살: { ...B.mats.살, dens } }, kinds: { /* 속이 꽉 찬 덩이라 부피가 무게 ÷ 빽빽함이다(처음에는 막대로 적어 부피가 두 배였다) */ 인형: { mat: '살', parts: [{ block: [0, 63.6 / dens / 0.952, 0], h: [0.14, 63.6 / dens / 0.952, 0.85] }] } } },
          w = S(name === '인형' ? [{ kind: '인형', at: { p: [0, 1.5, 0] } }] : [], { ground: g, more: m, people: name === '인형' ? [] : [who(1, [0, 1.5, 0])], plans: still });
        if (name === '자는 이') w.own.bodies.do.sleep(w.k(1), 36000);
        if (name === '숨진 이') w.own.bodies.do.die(w.k(1), 36000, 'x');
        w.run(180);
        const k = name === '인형' ? w.find('인형').k : w.k(1);
        out.push(name + ' ' + r(w.T.kg(k), 1) + 'kg ' + r(w.bench.from.float.hull(k) * 1000, 1) + 'L 바닥에서 ' + r(w.T.at(k, w.own.time.read.now()).p[1]) + 'm');
      }
      say('빽빽함', dens, '|', out.join(' | '));
    }
  }],
  얕은물: ['누워 자다 물이 든 사람. 물 깊이만 0.3에서 1.0m까지. 깬 이가 누웠을 때도. 짐작: 0.85m 언저리까지는 바닥에 누운 채 잠기고 그 위에서만 뜬다', () => {
    for (const d of [20, 30, 45, 60, 80, 90, 120]) {
      const w = S([], { ground: ground(() => 0, () => d), people: [who(1, [0, 0, 0])], plans: still });
      w.run(120);
      const b = w.own.bodies.read.of(w.k(1));
      say('깊이', d, 'cm | 깬 이가 누움 → 높이', r(w.at(1)[1]), '| 입이 잠겼나', w.bench.from.float.under(w.k(1), w.own.time.read.now()), '| 숨 모자란 만큼', r(b.gasp.v + b.gasp.r * (w.own.time.read.now() - b.gasp.t), 1), '| 자세', w.T.pose(w.k(1)));
    }
  }],
  비탈: ['30도 · 45도 · 60도 젖은 비탈에 63kg. 선 이, 누운 이, 숨진 이, 인형. 짐작: 인형만 미끄러지고 사람은 숨져서도 60도 비탈에 붙어 있다', () => {
    for (const a of [0.58, 1, 1.73]) {
      const g = ground((x) => 100 * a * x + 1400, () => 0),
        out = [];
      for (const name of ['선 이', '누운 이', '숨진 이', '인형']) {
        const y = 14,
          w = S(name === '인형' ? [{ kind: '인형', at: { p: [0, y, 0] } }] : [], { ground: g, sky: '비', people: name === '인형' ? [] : [who(1, [0, y, 0], { pose: name === '선 이' ? 'stand' : 'lie' })], plans: still });
        if (name === '숨진 이') w.own.bodies.do.die(w.k(1), 36000, 'x');
        if (name === '인형') w.own.things.do.place?.(w.find('인형').k, { p: [0, y + 0.05, 0] });
        w.run(120);
        const k = name === '인형' ? w.find('인형')?.k : w.k(1);
        if (k === undefined) { out.push(name + ' 땅 끝(8m)까지 굴러 나감'); continue; }
        const p = w.T.at(k, w.own.time.read.now()).p;
        out.push(name + ' ' + r(Math.hypot(p[0], p[2])) + 'm');
      }
      say('기울기', a, '| 두 분에 옆으로 간 만큼 |', out.join(' | '));
    }
  }],
  과식: ['배고픔 20에서 1000kcal, 2000kcal, 4000kcal을 하루에 나눠 삼키게 배에 넣는다. 서른 시간 뒤. 짐작: 배고픔이 0에 닿은 뒤로는 삼킨 기운이 사라져 셋이 거의 같다', () => {
    for (const kcal of [0, 1000, 2000, 4000]) {
      const w = S([], { people: [who(1, [0, 0, 0], { body: { hunger: 20, thirst: 5 } })], plans: still, more: { kinds: { 떡: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] } }, truth: { 떡: { of: { 당: 0.4, 물: 0.6 }, guard: 1, leak: 0 } } } }),
        k = w.k(1),
        L = [];
      const kg = w.T.kg(k);
      for (let i = 0; i < 4; i++) {
        if (kcal) w.own.things.do.gain({ kind: '떡', n: kcal / 4 / 1600 / w.T.formOf('떡').kg }, { gut: k }, 9000 + i);
        w.run(3 * 3600);
        const g = w.own.bodies.read.of(k).g;
        L.push(r(g.hunger, 1));
      }
      w.run(12 * 3600);
      const g = w.own.bodies.read.of(k).g;
      say(kcal, 'kcal | 세 시간마다 모자란 기운', L.join(' '), '| 스물네 시간 뒤', r(g.hunger, 1), '(1점 =', r(0.4 * w.T.dry(k), 1), 'kcal) | 몸무게', r(kg, 1), '→', r(w.T.kg(k), 1), '| 앓음', r(w.own.bodies.read.of(k).sick, 1));
    }
  }],
  정각: ['같은 고기를 두 시간 가운데 한 시간쯤은 36도로, 나머지는 5도로 둔다. 데운 때만 다르다: 정각을 뺀 58분, 정각을 낀 4분. 짐작: 오래 데운 쪽은 하나도 안 썩고, 4분 데운 쪽이 한 시간 데운 만큼 썩는다', () => {
    for (const [name, a, b] of [['줄곧 5도', 0, 0], ['정각 사이 58분을 36도', 60, 3540], ['정각을 낀 4분만 36도', 3480, 3720], ['줄곧 36도', -1, 1e9]]) {
      const w = S([{ kind: '고기', at: { p: [0, 0, 0] } }], { sky: { air: { day: 5, night: 5 } } }),
        k = w.find('고기').k;
      for (let s = 0; s < 6 * 3600; s += 60) {
        const m = (w.own.time.read.now() - 36000 + 0) % 3600,
          hot = b > 3600 && b < 1e8 ? m >= a || m < b - 3600 : m >= a && m < b;
        w.own.things.do.turn(k, { heat: (hot ? 36 : 5) - (w.T.of(k).s.heat ?? 0) });
        if (w.T.of(k).s.core !== undefined) w.own.things.do.turn(k, { core: (hot ? 36 : 5) - w.T.of(k).s.core });
        w.run(60);
      }
      say(name, '| 여섯 시간 뒤 썩은 몫', r(w.T.of(k).s.rot ?? 0, 4));
    }
  }],
  냄새: ['썩은 고기 곁의 사람. 낮, 캄캄한 밤, 얇은 벽 너머, 등 뒤, 양을 백 배로. 짐작: 냄새는 눈에 보인 것에만 붙어 와서, 캄캄하거나 벽 뒤면 1m 앞의 썩은 고기도 안 난다', () => {
    const one = (first, x = {}) => {
      const w = S(first, { people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: still, more: x.night ? { top: { start: 82800 } } : {}, sky: x.sky });
      for (const o of w.T.all()) if (/고기/.test(o.kind)) w.own.things.do.turn(o.k, { rot: 0.6 });
      w.run(2);
      const v = w.bench.from.sense?.round?.(w.k(1)) ?? (w.log[1] ?? []).findLast((v) => v.things) ?? {};
      const S1 = JSON.stringify(v).match(/"smell":\{[^}]*\}/g);
      return S1 ? S1.join(' ') : '안 남';
    };
    say('낮 1.5m 앞 고기 하나', one([{ kind: '고기', at: { p: [0, 0, 1.5] } }]));
    say('밤 1.5m 앞', one([{ kind: '고기', at: { p: [0, 0, 1.5] } }], { night: 1, sky: '흐림' }));
    say('낮 벽 너머 1.5m', one([{ kind: '고기', at: { p: [0, 0, 1.5] } }, { kind: '벽', at: { p: [0, 0, 0.7] } }]));
    say('낮 4.5m 앞 고기 부스러기 하나(8g)', one([{ kind: '고기알', at: { p: [0, 0, 4.5] } }]));
    say('낮 4.5m 앞 고기 쉰(100kg)', one([{ kind: '고기', n: 50, at: { p: [0, 0, 4.5] } }]));
    say('낮 5.5m 앞 고기 쉰(100kg)', one([{ kind: '고기', n: 50, at: { p: [0, 0, 5.5] } }]));
  }],
  숨진물: ['깊이 2m 물에 떠 있던 사람이 1분 뒤 숨진다. 열 분, 한 시간 뒤. 살의 빽빽함 940과 1030. 짐작: 물보다 가벼워도 무거워도, 뜨지도 가라앉지도 않고 그 높이에 멈춘다', () => {
    for (const dens of [940, 1030]) {
      const w = S([], { ground: ground(() => 0, () => 200), more: { mats: { 살: { ...B.mats.살, dens } } }, people: [who(1, [0, 1.6, 0])], plans: still });
      w.run(60);
      const a = w.at(1)[1];
      w.own.bodies.do.die(w.k(1), w.own.time.read.now(), 'x');
      w.run(600);
      const b = w.at(1)[1];
      w.run(3000);
      say('빽빽함', dens, '| 숨질 때 바닥에서', r(a), 'm | 열 분 뒤', r(b), '| 한 시간 뒤', r(w.at(1)[1]), '| 자세', w.T.pose(w.k(1)));
    }
  }],
  두께: ['물 1m에 잠긴 나무. 두께만 2mm, 2cm, 20cm. 짐작: 젖는 몫이 셋 다 같아, 20cm 토막이 2mm 널보다 1㎡에서 백 배 많은 물을 먹는다', () => {
    for (const th of [0.001, 0.01, 0.1]) {
      const w = S([{ kind: '널', at: { p: [0, 0, 0] } }, { kind: '돌', at: { p: [0, 2 * th, 0] } }], { ground: ground(() => 0, () => 100), more: { mats: { 나무: { ...B.mats.나무, dens: 1100 } }, kinds: { 널: { mat: '나무', parts: [{ block: [0, th, 0], h: [0.2, th, 0.2] }] } } } }),
        o = w.find('널');
      w.run(600);
      const a = w.T.of(o.k).s.wet ?? 0;
      w.run(3000);
      const wet = w.T.of(o.k).s.wet ?? 0,
        kg = w.T.sips(o.k);
      say('두께', r(200 * th, 1), 'cm | 10분, 1시간 뒤 젖은 몫', r(a, 3), r(wet, 3), '| 10분에 겉 1㎡마다 먹은 물(kg)', r((a * kg) / w.T.form(o.k).skin, 2), '| 스민 깊이로 치면(mm)', r((a * w.T.form(o.k).half[0]) * 1000, 1));
    }
  }],
  촛불: ['하늘섬 땅의 진짜 초 하나를 켠다. 짐작: 여느 초(80W)의 스무 배로 타고, 하룻밤은커녕 한 시간을 못 간다', () => {
    const { truth: SK, known: KS } = load('sky'),
      w = S([{ kind: '하늘초', at: { p: [0, 0, 0] } }], { more: { kinds: { 하늘초: KS.kinds.초 }, mats: { 밀랍: SK.mats.밀랍 }, truth: { 하늘초: SK.kinds.초 ?? {} } }, light: [['하늘초', 0]] }),
      o = w.find('하늘초'),
      kg = w.T.kg(o.k),
      L = [];
    let end = null;
    for (let i = 0; i < 48 && end === null; i++) {
      w.run(300);
      const f = w.fires().find((f) => f.k === o.k);
      if (!f) end = (i + 1) * 5;
      else L.push(r(f.W, 0));
    }
    say('무게', r(kg, 3), 'kg | 5분마다 세기(W)', L.join(' '), '| 다 탄 때(분)', end, '| 80W로 타면(시간)', r((kg * SK.mats.밀랍.heat) / 80 / 3600, 1));
  }],
  미지근: ['살과 만나는 데가 45, 48, 51도인 판돌에 자는 이가 여섯 시간 누워 있다(온도를 붙들어 둔다). 짐작: 52도를 안 넘으면 아무리 오래여도 하나도 안 덴다', () => {
    for (const T of [46, 50, 54, 58, 65]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(1, [0, 0.1, 0], { body: { sleepy: 95, tired: 60 } })], plans: still }),
        k = w.k(1),
        s = w.find('판돌').k;
      const x = T;
      for (let i = 0; i < 360; i++) {
        const o = w.T.of(s);
        w.own.things.do.turn(s, { heat: x - (o.s.heat ?? 0), ...(o.s.spot ? { spot: -o.s.spot } : {}) });
        w.run(60);
        if (!w.own.bodies.read.of(k).alive) break;
      }
      say('돌', T, '도 여섯 시간 | 상처', JSON.stringify(w.own.bodies.read.of(k).wounds), '| 산', w.own.bodies.read.of(k).alive, '| 앓음', r(w.own.bodies.read.of(k).sick, 1));
    }
  }],
  적힌열: ['위의 두 짝은 불 켜는 소리와 덴 아픔이 함께 깨워 못 가렸다. 여기서는 0.8m 곁에서 4분을 깨어 있다 잠든다. 앞에 느낀 세기가 적힌 채로와, 갓 온 사람처럼 지우고. 짐작: 같은 1900W/㎡(역치 1500)인데 지운 쪽만 곧 깬다', () => {
    for (const clear of [0, 1]) {
      const w = S([{ kind: '나무1', at: { p: [0.8, 0, 0] } }], { people: [who(1, [0, 0, 0], { body: { sleepy: 95, tired: 60 } })], plans: still, light: [['나무1', 0]] }),
        k = w.k(1),
        L = [];
      w.run(240);
      w.own.bodies.do.sleep(k, w.own.time.read.now());
      if (clear) w.own.bodies.do.told(k, 'hot', undefined);
      for (let i = 0; i < 12; i++) {
        w.run(60);
        const b = w.own.bodies.read.of(k),
          p = w.at(1);
        L.push(r(w.bench.from.burn.warmth([p[0], p[1] + 0.2, p[2]], 0.35, k).q, 0) + (b.asleep ? '잠' : '깸'));
      }
      say(clear ? '갓 온 사람(적힌 것 없음)' : '아까부터 있던 사람', '|', L.join(' '), '| 상처', JSON.stringify(w.own.bodies.read.of(k).wounds));
    }
  }],
  넘친밥: ['따뜻한 날. 모자란 기운이 20인 이와 60인 이에게 같은 4000kcal을 준다. 태우는 것은 같다. 짐작: 하루 뒤에도 40만큼 벌어져 있어야 하는데, 20이던 이는 0에서 잘려 그만큼 사라진다', () => {
    for (const kcal of [0, 4000]) {
      const out = [];
      for (const h of [20, 60]) {
        const w = S([], { sky: { air: { day: 29, night: 29 } }, people: [who(1, [0, 0, 0], { body: { hunger: h } })], plans: still, more: { kinds: { 떡: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] } }, truth: { 떡: { of: { 당: 0.4, 물: 0.6 }, guard: 1, leak: 0 } } } }),
          k = w.k(1);
        for (let i = 0; i < 4; i++) {
          if (kcal) w.own.things.do.gain({ kind: '떡', n: kcal / 4 / 1600 / w.T.formOf('떡').kg }, { gut: k }, 9000 + i);
          w.run(3 * 3600);
        }
        w.run(6 * 3600);
        out.push(w.own.bodies.read.of(k).g.hunger);
      }
      say(kcal, 'kcal | 열여덟 시간 뒤 모자란 기운', r(out, 1).join(' 과 '), '| 벌어진 만큼', r(out[1] - out[0], 1), '| 사라진 기운(kcal)', r((40 - out[1] + out[0]) * 25.2, 0), '(위에서도 100에서 잘리는지 볼 것)');
    }
  }],
  고침_헤엄: ['63-9. 떠 있는 열 분에 는 지침. 나이만. 짐작: 고쳤다니 쉰부터 조금씩만 는다', () => {
    for (const age of [8, 13, 14, 40, 50, 60, 65, 66, 80]) {
      const w = S([], { ground: ground(() => 0, () => 200), people: [who(1, [0, 1.6, 0], { age })], plans: still }),
        a = w.own.bodies.read.of(w.k(1)).g.tired;
      w.run(600);
      say('나이', age, '| 는 지침', r(w.own.bodies.read.of(w.k(1)).g.tired - a, 3));
    }
  }],
  고침_옷: ['감5-1. 찬 데(5도)에 두 시간 앉아 있다. 옷 0, 1, 2, 4벌. 짐작: 입을수록 덜 춥다', () => {
    for (const n of [0, 1, 2, 4]) {
      const w = S([], { sky: { air: { day: 5, night: 5 } }, people: [who(1, [0, 0, 0], { pose: 'sit', clad: Array.from({ length: n }, () => ({ kind: '옷' })) })], plans: still });
      w.run(7200);
      say('옷', n, '벌 | 입은 것', w.T.worn(w.k(1)).length, '| 추위', r(w.own.bodies.read.of(w.k(1)).g.cold, 1));
    }
  }],
  고침_숨: ['56-6. 90초 잠겼다 나온다. 분의 몇 초에 잠겼나만. 짐작: 같다', () => {
    for (const off of [0, 20, 45, 59]) {
      const w = S([], { ground: ground(() => 0, () => 60), people: [who(1, [0, 0, 0], { pose: 'stand' })], plans: { 1: [[rest(60 + off), pose('lie'), rest(90), pose('stand'), rest(1e6)]] } });
      w.run(400);
      const b = w.own.bodies.read.of(w.k(1));
      say(off, '초에 잠김 | 앓음', r(b.sick, 2), '| 산', b.alive);
    }
  }],
  나눔: ['대야의 물 1kg에 마른 천 셋. 놓은 차례를 뒤집는다. 짐작: 물의 합이 그대로이고 차례를 안 탄다', () => {
    for (const rev of [0, 1]) {
      const C = [{ kind: '천1', at: { in: 0 } }, { kind: '돌1', at: { in: 0 } }, { kind: '고기', at: { in: 0 } }];
      const w = S([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '물', n: 1, at: { in: 0 } }, ...(rev ? C.reverse() : C)]);
      w.run(1200);
      say(rev ? '거꾸로' : '바로', '| 천이 머금은 물', r(w.T.sips(w.find('천1').k) * (w.find('천1').s.wet ?? 0), 4), '| 고기 겉', r(w.T.sips(w.find('고기').k) * (w.find('고기').s.wet ?? 0), 4), '| 남은 물', r(w.find('물')?.n ?? 0, 4), '| 앞뒤 무게 차이', w.even().toExponential(1));
    }
  }],
};
const pick = process.argv.slice(2);
for (const [name, [guess, run]] of Object.entries(P)) {
  if (pick.length && !pick.some((x) => name.includes(x))) continue;
  console.log(`\n[${name}] ${guess}`);
  const t = Date.now();
  try {
    run();
  } catch (e) {
    console.log('  멈춤:', e.stack.split('\n').slice(0, 5).join('\n    '));
  }
  console.log(`  (${((Date.now() - t) / 1000).toFixed(1)}초)`);
}
