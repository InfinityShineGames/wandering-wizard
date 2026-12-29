// 검토 43: 세 갈래(성분 · 몸 · 쏟은 물)가 함께 있을 때의 짝. 엔진은 읽기만 한다. node scenes/53/pairs.mjs
import { world, man, rest, tub } from '../../engine/test/kit.js';
import { bring, all, L } from '../49/lib.mjs';
import { load } from '../../engine/0-land/load.js';
const H = load('hill'),
  r = (v) => Math.round(v * 1e4) / 1e4,
  tot = (w) => w.T.total() + w.own.ground.read.total();
let bad = 0;
const pair = (name, f) => {
  let ok = false,
    say;
  try {
    [ok, say] = f();
  } catch (e) {
    say = '멈춤: ' + e.message.slice(0, 140);
  }
  if (!ok) bad++;
  console.log((ok ? '됨   ' : '떨어짐 ') + name + '\n       ' + say);
};
const HK = ['메밀', '샘물'],
  more = (x = {}, top = {}) => {
    const m = bring(['물', '뒷거름', '빵', '나물', '채소']);
    return { ...m, kinds: { ...m.kinds, 통: { mat: '나무', parts: tub([0.3, 0.2, 0.3], 0.02) }, 널판: { mat: '생나무', parts: [{ block: [0, 0.03, 0], h: [0.4, 0.03, 0.4] }] }, 돌멩이: { mat: '돌', parts: [{ block: [0, 0.02, 0], h: [0.02, 0.02, 0.02] }] }, ...Object.fromEntries(HK.map((k) => [k, H.known.kinds[k]])), ...x }, mats: { ...H.truth.mats, ...m.mats }, truth: { ...m.truth, ...Object.fromEntries(HK.filter((k) => H.truth.kinds[k]).map((k) => [k, H.truth.kinds[k]])) }, top: { dung: '뒷거름', ...top } };
  },
  set = (first = [], { ground, top } = {}) => world([man(1, [-6, 0, -6], { body: { hunger: 60, thirst: 50, tired: 20, sleepy: 8, gut: 0 } })], first, { 1: [[rest(1e6)]] }, { more: more({}, top), ground }),
  body = (w) => w.own.bodies.read.of(w.k(1));
// 1. 물 0.5kg을 갓 켠 널과 바싹 마른 널에
const pour = (sere) => {
  const w = set([{ kind: '널판', at: { p: [0, 0, 0] } }]),
    o = all(w, '널판')[0];
  if (sere) w.own.things.do.turn(o.k, { sere });
  const a = tot(w);
  w.own.things.do.gain({ kind: '물', n: 0.5 }, { p: [0, 0.3, 0] }, 777);
  w.bench.sub.placed([777]);
  try {
    w.run(3);
  } catch {}
  return r(tot(w) - a);
};
pair('쏟은 물 0.5kg은 널이 말랐든 아니든 0.5kg이다', () => {
  const [a, b] = [pour(0), pour(0.95)];
  return [Math.abs(a - 0.5) < 1e-6 && Math.abs(b - 0.5) < 1e-6, `는 무게: 갓 켠 널 ${a}kg, 마른 널 ${b}kg`];
});
// 2. 웅덩이의 물이 모자라면
const pool = (cm) => {
  const at = (v) => Array.from({ length: 1024 }, (_, i) => (i === 16 * 32 + 16 ? v : 0)),
    w = set([{ kind: '나물', n: 12, at: { p: [0.25, -0.1, 0.25] } }], { ground: { rain: '물', y: at(-10), water: at(cm) } }),
    o = all(w, '나물')[0];
  w.own.things.do.turn(o.k, { sere: 0.95 });
  let err = '';
  try {
    w.run(1300);
  } catch (e) {
    err = ' 멈춤(' + e.message.slice(0, 40) + ')';
  }
  return [w.T.of(o.k).s.sere ?? 0, err];
};
pair('마른 나물은 웅덩이가 얕으면 있는 물만큼은 먹는다', () => {
  const [a, b] = [pool(2), pool(1)];
  return [b[0] < 0.95 && !b[1], `남은 마른 만큼: 물 5kg ${r(a[0])}${a[1]}, 물 2.5kg ${r(b[0])}${b[1]}`];
});
const pot = (kg) => {
  const w = set([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: kg, at: { in: 0 } }, { kind: '나물', n: 4, at: { in: 0 } }]),
    o = all(w, '나물')[0];
  w.own.things.do.turn(o.k, { sere: 0.9 });
  w.run(7300);
  return w.T.of(o.k).s.sere ?? 0;
};
pair('통의 물도 있는 만큼은 먹는다', () => {
  const [a, b] = [pot(5), pot(1)];
  return [b < 0.9, `남은 마른 만큼: 물 5kg ${r(a)}, 물 1kg ${r(b)}(두 시간 뒤)`];
});
// 3. 삼킨 무게 = 몸이 얻은 물 + 얻은 마른 것 + 나올 것
const eat = (s) => {
  const run = (give) => {
      const w = set(),
        b = w.k(1);
      if (give) w.own.things.do.gain({ kind: '빵', n: 1, s }, { gut: b }, 5);
      const kg = give ? w.T.kg(5) : 0;
      w.run(3600 * 7);
      return { kg, g: body(w).g, me: w.T.dry(b), out: w.T.gut(b).reduce((n, o) => n + w.T.kg(o.k), 0) };
    },
    a = run(1),
    z = run(0);
  return r((z.g.thirst - a.g.thirst) * 0.0005 * a.me + ((z.g.hunger - a.g.hunger) * 0.4 * a.me) / 4000 + a.out - a.kg);
};
pair('똥에 든 물은 삼킨 것이나 몸에서 나온다', () => {
  const [a, b] = [eat({ set: 1 }), eat({})];
  return [Math.abs(a) < 0.005 && Math.abs(b) < 0.005, `빵 0.34kg에서 저절로 는 무게: 익은 것 ${a}kg, 날것 ${b}kg`];
});
// 4. 한 번 몸을 지나온 것
const again = (kind, n, s, sec) => {
  const w = set(),
    b = w.k(1);
  w.own.things.do.gain({ kind, n, s }, { gut: b }, 5);
  const L1 = r(w.T.fed(b));
  w.run(sec);
  return [L1, r(body(w).sick)];
};
pair('같은 돌은 두 번째 삼켜도 배를 채운다', () => {
  const [a, b] = [again('돌멩이', 20, {}, 60), again('돌멩이', 20, { spent: 1 }, 60)];
  return [a[0] === b[0], `배에 찬 L: 새 돌 ${a[0]}, 한 번 지나온 돌 ${b[0]}`];
});
pair('같은 똥은 누가 눈 것이든 똑같이 앓게 한다', () => {
  const [a, b] = [again('뒷거름', 1, { rot: 1 }, 36000), again('뒷거름', 1, { rot: 1, spent: 1 }, 36000)];
  return [Math.abs(a[1] - b[1]) < 1, `앓음: 처음부터 놓인 것 ${a[1]}, 사람이 눈 것 ${b[1]}`];
});
// 5. 썩은 메밀을 빻아 치대면(반죽이라는 이름은 2단계에서 없어졌다. 이제 메밀이 잘아지고 엉긴 것이 반죽이다)
const knead = (s) => {
  const w = set([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 0.7, at: { in: 0 } }], { top: { why: H.truth.why } }),
    o = () => all(w, '메밀')[0],
    give = (work) => (w.bench.sub.submit([['things.turn', o().k, { work }]], 0, '대역'), w.run(2));
  if (s.rot) w.own.things.do.turn(o().k, s);
  const m0 = w.T.meal(w.T.of(o().k)).taint * 0.7;
  give({ crush: 9e4 });
  w.own.things.do.gain({ kind: '샘물', n: 0.3 }, o().at, 777);
  give({ knead: 3e4 });
  const q = o(),
    m = w.T.meal(q);
  return [r(m0), r(m.taint * q.n), r(m.kcal * q.n), q.shape ? 1 : 0];
};
pair('썩은 메밀로 만든 반죽은 성한 메밀로 만든 것과 다르다', () => {
  const [a, b] = [knead({}), knead({ rot: 0.9 })];
  return [a[3] === 1 && b[1] > a[1] + 1, `해로움 앞 → 뒤: 성한 것 ${a[0]} → ${a[1]}, 썩은 것 ${b[0]} → ${b[1]} (반죽의 기운은 ${a[2]} · ${b[2]}kcal, 엉겼나 ${a[3]} · ${b[3]})`];
});
// 6. 숨진 몸의 배 속
pair('숨진 몸의 배 속에 든 것도 썩는다', () => {
  const w = set([{ kind: '채소', at: { p: [3, 0, 3] } }]),
    b = w.k(1);
  w.own.things.do.gain({ kind: '채소', n: 1, s: {} }, { gut: b }, 5);
  w.own.bodies.do.die(b, w.own.time.read.now(), 'body');
  w.run(864000);
  const [i, o] = [w.T.of(5), all(w, '채소').find((x) => x.at.p)];
  return [(i?.s.rot ?? 0) > 0, `열흘 뒤 썩은 만큼: 땅 ${r(o?.s.rot ?? 1)}, 배 속 ${r(i?.s.rot ?? 0)}, 그 몸 ${r(w.T.of(b).s.rot ?? 0)}`];
});
// 7. 같은 초에 두 물이 뜨거운 돌 하나에 닿는다. 번호만 바꾼다
const two = (salt) => {
  const w = world([man(1, [-6, 0, -6])], [{ kind: '돌판', at: { p: [0, 0, 0] } }, { kind: '저고리', at: { p: [0.55, 0, 0] } }, { kind: '저고리', at: { p: [-0.55, 0, 0] } }, { kind: '물', n: 1.5, at: { p: [0.3, 1, 0] } }, { kind: '물', n: 1.5, at: { p: [-0.3, 1, 0] } }], { 1: [[rest(1e6)]] }, { more: more({ 돌판: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.15, 0.05, 0.15] }] } }), salt });
  w.own.things.do.turn(all(w, '돌판')[0].k, { heat: 400 });
  w.run(5);
  return all(w, '저고리').sort((a, b) => a.at.p[0] - b.at.p[0]).map((o) => r(o.s.wet ?? 0));
};
pair('번호를 바꿔도 같은 초에 쏟은 두 물이 똑같이 적신다', () => {
  const R = [1, 2, 3, 4, 5, 6].map((s) => two(s).join(' · '));
  return [new Set(R).size === 1, `왼쪽 천 · 오른쪽 천이 젖은 만큼, 번호 여섯 벌: ${R.join(' | ')}`];
});
console.log(`\n떨어짐 ${bad}`);
