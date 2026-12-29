// 타고난 꺼림(2-mind/parts/dread.js). 겪지 않아도 어둠과 다가오는 낯선 것과 갑작스러운 소리가 마음에 걸린다. 까닭을 뒤집은 짝으로 적는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man } from './kit.js';
import { cave, world } from '../../scenes/G12/dread.mjs';
const calm = { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 },
  mind = (w) => w.bench.minds.get(w.k(1)).save(),
  /* 십오 분에 굴 안에 있은 분 */ inside = (roof, 겁, hunger = 20) => {
    const w = world({ h: 19.2, things: [...cave(roof), { kind: '마', n: 1, at: { p: [0, 0, 5.8] } }], body: { hunger }, nature: { 겁 } });
    let n = 0,
      ate = 0;
    for (let t = 0; t < 15; t++) {
      w.run(60);
      if (w.at(1)[2] > 2 && Math.abs(w.at(1)[0]) < 2.1) n++;
      ate += w.did(1).some((d) => d.do === 'gulp' && d.n > 0) ? 1 : 0;
    }
    return { n, ate };
  };
test('어두운 굴에는 겁이 많을수록 덜 있는다. 트인 굴이면 겁이 갈리지 않는다. 몹시 고프면 겁이 많아도 들어가 먹는다', () => {
  const [dim, bold, starved, light, brave] = [inside(1, 0.9), inside(1, 0.1), inside(1, 0.9, 90), inside(0, 0.9, 90), inside(0, 0.1, 90)];
  ok.ok(dim.n <= 3 && bold.n >= 12, `겁 0.9 ${dim.n}분, 겁 0.1 ${bold.n}분`);
  ok.ok(light.n >= 12 && light.n === brave.n, `트인 굴 ${light.n}분 ${brave.n}분`);
  ok.ok(starved.ate > 0, '배고픔 90');
});
/* 옆으로 스쳐 가는 줄로 오거나 가는 몸 하나 앞에서 [불안의 끝, 옮긴 만큼] */ const pass = ({ 겁 = 0.9, back, tall = 1.7, kg = 63, pace = 0.3, kin }) => {
  const P = [[1.5, 0, 7], [1.5, 0, 0.5]],
    w = world({
      people: [man(1, [0, 0, -2], { nature: { 겁, 창의력: 0 }, body: calm }), man(2, back ? P[1] : P[0], { tall, kg, nature: { 겁: 0 }, body: calm })],
      force: { 1: [[{ act: { do: 'rest' }, for: 5 }]], 2: [[{ act: { do: 'rest' }, for: 5 }, { act: { do: 'go', path: back ? [...P].reverse() : P, pace } }, { act: { do: 'rest' }, for: 600 }]] },
    });
  w.run(1);
  if (kin) mind(w).who[2] = { ...mind(w).who[2], nm: '나', kin: 1 };
  w.run(4);
  const a = w.at(1);
  let most = 0;
  for (let s = 0; s < 14; s++) {
    w.run(1);
    most = Math.max(most, mind(w).eerie);
  }
  return [most, Math.hypot(w.at(1)[0] - a[0], w.at(1)[2] - a[2])];
};
test('다가오는 낯선 것은 크고 빠를수록 꺼리고 물러난다. 멀어지는 것과 아는 이는 안 꺼린다', () => {
  const big = pass({ tall: 2.6, kg: 200, pace: 0.9 }),
    small = pass({ tall: 0.8, kg: 11, pace: 0.9 }),
    walks = pass({});
  ok.ok(big[0] > small[0] && big[0] > walks[0] && walks[0] > 0, [big[0], small[0], walks[0]].join());
  ok.ok(big[1] > 3, `옮긴 만큼 ${big[1]}`);
  for (const o of [{ tall: 2.6, kg: 200, pace: 0.9, back: 1 }, { pace: 0.9, kin: 1 }, { 겁: 0, tall: 2.6, kg: 200, pace: 0.9 }]) ok.deepEqual(pass(o).map((v) => Math.round(v)), [0, 0], JSON.stringify(o));
});
test('갑자기 커진 소리에 놀라고, 되풀이되면 덜 놀라고, 줄곧 나면 안 놀란다. 여느 말만 한 소리에는 안 놀란다', () => {
  const hear = (when, loud = 8) => {
    const w = world({}),
      E = [];
    w.run(2);
    for (let s = 0; s < 80; s++) {
      if (when(s)) w.own.news.do.put({ kind: 'sound', t: w.own.time.read.now() + 1, p: [3, 0, -2], loud, noise: '쿵' });
      w.run(1);
      if (when(s)) E.push(mind(w).bang?.t === mind(w).t ? mind(w).bang.v : 0);
    }
    return E;
  };
  const many = hear((s) => s % 10 === 5),
    long = hear((s) => s >= 5);
  ok.ok(many[0] > 0.5 && many[3] < 0.8 * many[0], many.join(' '));
  ok.ok(long[0] === many[0] && long.at(-1) === 0, `${long[0]} ${long.at(-1)}`);
  ok.deepEqual(hear((s) => s === 5, 0.3), [0]);
});
test('캄캄한 데서 아무 일이 없으면 무뎌지고, 거기서 아프면 더해진다', () => {
  const after = (sting) => {
    const w = world({ h: 21, people: [man(1, [0, 0, 4.6], { nature: { 겁: 0.5 }, body: calm })], things: cave(1), force: { 1: [[{ act: { do: 'rest' }, for: 7200 }]] } });
    w.run(600);
    /* 앞의 아픔을 낮춰 두면 지금의 것이 갑자기 온 것이 된다 */ if (sting) mind(w).sting = -50;
    w.run(1200);
    return mind(w).tame.find((o) => o.k === 'dark').n;
  };
  const [calmed, hurt] = [after(0), after(1)];
  ok.ok(calmed > 1000 && hurt < 0.5 * calmed, `${calmed} ${hurt}`);
});
