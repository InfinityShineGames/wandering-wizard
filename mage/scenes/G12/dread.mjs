// 타고난 꺼림의 장면 짝. node scenes/G12/dread.mjs [이름 …]
import { K, B, RAW } from './../tmp/kit.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]])),
  Q = Math.SQRT1_2;
export const world = ({ people, things = [], h = 10, sky, nature = {}, body = {}, more = {}, force }) =>
  home(
    people ?? [man(1, [0, 0, -2], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0, 끌림: 0.5, 의지: 0.5, ...nature }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0, ...body } })],
    things,
    { ground: ground(), start: h * 3600, force, sky: sky ?? { air: { day: 32, night: 26 } }, more: { kinds: { ...pick(['마', '개울물', '침대', '나뭇가지', '돌', '재', '옷', '흙']), 덮개: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [2.6, 0.05, 2.6] }] }, ...more.kinds }, truth: { ...B.kinds, ...more.truth }, known: { lived: RAW } } },
  );
/* 굴: 옆벽 둘과 뒷벽, 앞은 너비 1m 만 트였다. 덮개를 얹으면 어둡다 */
export const cave = (roof) => [
  ...[0, 1, 2, 3, 4].flatMap((i) => [-2.1, 2.1].map((x) => ({ kind: '담', at: { p: [x, 0, 2.5 + i], q: [0, Q, 0, Q] } }))),
  ...[-1.5, -0.5, 0.5, 1.5].map((x) => ({ kind: '담', at: { p: [x, 0, 7.1] } })),
  ...[-1.5, 1.5].map((x) => ({ kind: '담', at: { p: [x, 0, 2] } })),
  ...(roof ? [{ kind: '덮개', at: { p: [0, 2.4, 4.6] } }] : []),
];
/* 처음 먹은 분과, 굴 안에 있은 분 */ const eats = (w, sec) => {
  let ate = null, inside = 0;
  for (let t = 0; t < sec; t += 20) {
    w.run(20);
    if (ate === null && w.did(1).some((d) => d.do === 'gulp' && d.n > 0)) ate = +((t + 20) / 60).toFixed(1);
    const p = w.at(1);
    if (p[2] > 2 && Math.abs(p[0]) < 2.1) inside += 20 / 60;
  }
  return [ate, Math.round(inside)];
};
const S = {
  굴: () => {
    for (const roof of [0, 1]) for (const hunger of [20, 40, 90]) for (const 겁 of [0, 0.1, 0.5, 0.9]) {
      const w = world({ h: 19.2, things: [...cave(roof), { kind: '마', n: 1, at: { p: [0, 0, 5.8] } }, { kind: '마', n: 1, at: { p: [0.3, 0, 5.8] } }], body: { hunger }, nature: { 겁 } });
      const [ate, inside] = eats(w, 1800);
      console.log(roof ? '어두운 굴' : '트인 굴', '배고픔', hunger, '겁', 겁, '먹은 분', ate, '굴 안에 있은 분', inside);
    }
  },
  /* 낯선 몸이 옆으로 1.5m 를 스쳐 가는 줄로 오거나 간다. tall 키, pace 빠르기 */ 오는것: () => {
    for (const [n, { tall = 1.7, kg = 63, back, pace = 0.3, kin }] of Object.entries({ '큰 낯선 것이 뛰어옴': { tall: 2.6, kg: 200, pace: 0.9 }, '큰 낯선 것이 뛰어감': { tall: 2.6, kg: 200, pace: 0.9, back: 1 }, '작은 낯선 것이 뛰어옴': { tall: 0.8, kg: 11, pace: 0.9 }, '낯선 사람이 걸어옴': {}, '낯선 사람이 걸어감': { back: 1 }, '아는 사람이 뛰어옴': { kin: 1, pace: 0.9 }, '아는 사람이 걸어옴': { kin: 1 } }))
      for (const 겁 of [0.1, 0.5, 0.9]) {
        const P = [[1.5, 0, 7], [1.5, 0, 0.5]],
          w = world({ people: [man(1, [0, 0, -2], { nature: { 겁, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 } }), man(2, back ? P[1] : P[0], { tall, kg, nature: { 겁: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5 } })], force: { 1: [[{ act: { do: 'rest' }, for: 5 }]], 2: [[{ act: { do: 'rest' }, for: 5 }, { act: { do: 'go', path: back ? [...P].reverse() : P, pace } }, { act: { do: 'rest' }, for: 600 }]] } });
        w.run(1);
        if (kin) { const m = w.bench.minds.get(w.k(1)).save(); m.who[2] = { ...m.who[2], nm: '나', kin: 1 }; }
        w.run(4);
        const a0 = w.at(1), did = new Set(), gone = [];
        let most = 0, raw = 0;
        for (let s = 0; s < 14; s++) {
          w.run(1);
          const m = w.mind(1), q = w.at(2), p = w.at(1);
          most = Math.max(most, m.eerie);
          if (m.doing) did.add(m.doing.what);
          gone.push(Math.hypot(p[0] - q[0], p[2] - q[2]));
        }
        console.log(n, '겁', 겁, '불안', most, '옮긴 만큼', Math.hypot(w.at(1)[0] - a0[0], w.at(1)[2] - a0[2]).toFixed(1), '가장 가까웠던 때', Math.min(...gone).toFixed(1), [...did].join());
      }
  },
  소리: () => {
    for (const [n, L] of [['큰 소리 한 번(110dB)', [5]], ['열 번', [5, 15, 25, 35, 45, 55, 65, 75, 85, 95]], ['줄곧', Array.from({ length: 95 }, (_, i) => i + 5)], ['여느 말 세기', [5]]]) for (const 겁 of [0.1, 0.5, 0.9]) {
      const w = world({ nature: { 겁 } }), E = [];
      w.run(2);
      for (let s = 0; s < 100; s++) {
        if (L.includes(s)) w.own.news.do.put({ kind: 'sound', t: w.own.time.read.now() + 1, p: [3, 0, -2], loud: n.startsWith('여느') ? 0.3 : 8, noise: '쿵' });
        w.run(1);
        if (L.includes(s)) E.push(w.mind(1).bang?.t === w.mind(1).t ? w.mind(1).bang.v : 0);
      }
      console.log(n, '겁', 겁, '놀람', E.filter((_, i) => i < 4 || i === E.length - 1).join(' '), '불안 끝', w.mind(1).eerie);
    }
  },
  밤잠: () => {
    for (const 겁 of [0, 0.5, 0.9]) for (const mine of [1, 0]) {
      const w = world({ people: [man(1, [0, 0, -2], { ...(mine ? { at: { bed: 0 } } : {}), nature: { 겁, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 60, gut: 0 } })], things: [{ kind: '침대', at: { p: [1.2, 0, 1] } }], h: 21.5 });
      let when = null, slept = 0;
      for (let t = 0; t < 32400; t += 300) { w.run(300); if (w.mind(1).self.asleep) { when ??= t / 60; slept += 5; } }
      console.log('밤', mine ? '제 침대' : '남의 침대', '겁', 겁, '잠든 분', when, '아홉 시간에 잔 분', slept);
    }
  },
  냄새: () => {
    for (const rot of [0, 0.9]) for (const hunger of [20, 60, 90]) {
      const w = world({ things: [{ kind: '마', n: 1, at: { p: [0.6, 0, -2] } }], body: { hunger } });
      if (rot) w.own.things.do.turn(w.T.all().find((o) => o.kind === '마').k, { rot });
      w.run(1800);
      console.log(rot ? '썩은 냄새' : '성한 것', '배고픔', hunger, '삼킨 것', +w.did(1).filter((d) => d.do === 'gulp').reduce((s, d) => s + (d.n ?? 0), 0).toFixed(3));
    }
  },
  /* 캄캄한 굴 속에 시켜서 있게 한다. 아프면 다른 짝 */ 익숙: () => {
    for (const [n, sting] of [['아무 일 없음', 0], ['십 분째에 다침', 1]]) {
      const w = world({ h: 21, people: [man(1, [0, 0, 4.6], { nature: { 겁: 0.5, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 } })], things: cave(1), force: { 1: [[{ act: { do: 'rest' }, for: 7200 }]] } }),
        E = [],
        m = () => w.bench.minds.get(w.k(1)).save();
      for (let i = 0; i < 6; i++) {
        w.run(i ? 600 : 5);
        /* 아픔이 갑자기 온 것으로 마음에 적는다: 앞 초의 아픔을 낮춰 둔다 */ if (sting && i === 1) { m().sting = -50; w.run(1); }
        E.push(m().tame?.find((o) => o.k === 'dark')?.n);
      }
      console.log('캄캄한 굴에 십 분마다', n, '겪은 초', E.join(' '), '남은 몫', E.map((x) => (x >= 0 ? 1 / (1 + x / 1200) : 1 + Math.min(1, -x / 1200)).toFixed(2)).join(' '));
    }
  },
  화려: () => {
    for (const hunger of [10, 25]) for (const [n, hue] of [['흙빛', [0.5, 0.45, 0.4]], ['새빨간', [0.9, 0.1, 0.1]]]) for (const 겁 of [0.1, 0.5, 0.9]) {
      const w = world({ things: [{ kind: '열매', n: 5, at: { p: [0.6, 0, -2] } }], body: { hunger }, nature: { 겁, 창의력: 0.9 }, more: { kinds: { 열매: { ...K.kinds.마, hue } }, truth: { 열매: { ...B.kinds.마, hue } } } });
      w.run(900);
      console.log('배고픔', hunger, n, '처음 보는 열매, 겁', 겁, '첫 입', w.did(1).find((d) => d.do === 'gulp' && d.n > 0)?.n ?? 0, '십오 분에', +w.did(1).filter((d) => d.do === 'gulp').reduce((s, d) => s + (d.n ?? 0), 0).toFixed(2));
    }
  },
};
if (process.argv[1].endsWith("dread.mjs")) for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) S[n]();
