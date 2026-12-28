// 하늘은 이름이 아니라 저마다 이어지는 양이다. 네 땅의 하늘만 백 날씩 굴려 보고, 까닭(물기 · 기압 · 구름)을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { load, LAND_NAMES } from '../0-land/load.js';
import { make as skyOf } from '../1-world/1-own/sky.js';
import { make as weather } from '../2-law/weather.js';
import { calm, coverOf, pass, rainOf, windOf } from '../0-kernel/air.js';
import { steady } from './skies.js';
// 하늘과 날씨만 있는 세계. 반 시간마다의 하늘
const roll = (A, days = 100, seed = 1, saved) => {
  let t = saved?.t ?? 0;
  const sky = skyOf({ truth: { sky: A } }),
    law = weather({ time: { now: () => t, seed: () => seed }, sky: sky.read }, (ops) => ops.forEach(([f, d]) => f === 'sky.turn' && sky.do.turn(d)), { sky: A }),
    L = [];
  if (saved) sky.load(saved.S);
  for (; t < days * 86400; t += 1800) {
    law.run();
    const r = sky.read;
    L.push({ rain: r.rain(), wind: r.wind(), veil: r.veil(), fog: r.fog(), air: r.air(t), sun: r.sun(t), dir: r.blows() });
  }
  return { L, S: sky.save(), t };
};
const skyData = (l) => load(l).truth.sky,
  share = (L, f) => L.filter(f).length / L.length;
test('비바람이 있다. 바람 없는 비도, 마른 바람도, 비 없이 흐린 날도, 맑고 잔잔한 날도 있다', () => {
  for (const l of LAND_NAMES) {
    const { L } = roll(skyData(l), 200);
    for (const [what, f] of Object.entries({
      비바람: (o) => o.rain > 5 && o.wind > 10,
      '잔잔한 비': (o) => o.rain > 5 && o.wind < 3,
      '마른 바람': (o) => !o.rain && o.wind > 10 && o.veil < 0.3,
      '비 없는 흐림': (o) => !o.rain && o.veil > 0.9,
      '맑고 잔잔함': (o) => !o.rain && o.wind < 3 && o.veil < 0.1,
    })) ok.ok(share(L, f) > 0, `${l}에 ${what}이 없다`);
  }
});
test('하늘은 건너뛰지 않는다: 바람도 구름도 반 시간 앞에서 이어진다', () => {
  for (const l of LAND_NAMES) {
    const { L } = roll(skyData(l)),
      near = (f) => L.slice(1).reduce((s, o, i) => s + Math.abs(f(o) - f(L[i])), 0) / L.reduce((s, o, i) => s + Math.abs(f(o) - f(L[(i * 7919 + 1003) % L.length])), 0);
    /* 앞뒤 반 시간의 차이가 아무 때나 둘을 고른 차이의 열에 셋보다 작다 */ for (const k of ['wind', 'veil', 'rain']) ok.ok(near((o) => o[k]) < 0.3, `${l} ${k} ${near((o) => o[k])}`);
  }
});
test('물기가 많은 땅에 비가 잦고, 기압이 낮은 데에 비와 센 바람이 함께 온다', () => {
  const A = skyData('river'),
    wet = [-3, 0, 3, 6].map((d) => share(roll({ ...A, damp: { ...A.damp, mean: A.damp.mean + d } }).L, (o) => o.rain > 0));
  for (let i = 1; i < wet.length; i++) ok.ok(wet[i] > wet[i - 1], String(wet));
  const low = [0, -15, -30].map((press) => roll({ ...A, press }).L);
  for (let i = 1; i < low.length; i++) for (const f of [(o) => o.rain > 0, (o) => o.wind > 8]) ok.ok(share(low[i], f) > share(low[i - 1], f), String(i));
});
test('구름 낀 낮은 덜 덥고 구름 낀 밤은 덜 춥다. 가린 만큼씩이다', () => {
  const at = (cover, h) => ((s) => (s.do.turn(calm(steady({ cover }))), s.read.air(h * 3600)))(skyOf({}));
  const day = [0, 0.5, 1].map((c) => at(c, 13)),
    night = [0, 0.5, 1].map((c) => at(c, 2));
  ok.ok(day[0] > day[1] && day[1] > day[2] && night[0] < night[1] && night[1] < night[2], String([day, night]));
});
test('안개는 맑고 잔잔하고 물기 있는 밤에 짙어지고, 볕과 바람에 걷힌다', () => {
  const night = (o) => {
    const A = steady({ wind: o.wind ?? 0.5, cover: o.cover ?? 0 });
    A.damp.mean = o.q ?? A.damp.mean;
    let S = { ...calm(A), q: A.damp.mean };
    for (let i = 0; i < 16; i++) S = pass(S, A, { T: 12, sun: 0 }, 0.5, () => 0);
    const dawn = S.mist;
    for (let i = 0; i < 6; i++) S = pass(S, A, { T: 18, sun: 1 }, 0.5, () => 0);
    return [dawn, S.mist];
  };
  const [thick, gone] = night({});
  ok.ok(thick > 0.5 && gone < thick / 3, String([thick, gone]));
  for (const o of [{ wind: 5 }, { cover: 1 }, { q: 2 }]) ok.ok(night(o)[0] < thick / 2, JSON.stringify([o, night(o)]));
});
test('하늘을 적어 두었다 이으면 줄곧 산 하늘과 같다', () => {
  const A = skyData('hill'),
    half = roll(A, 10);
  ok.deepEqual(roll(A, 20, 1, JSON.parse(JSON.stringify(half))).L, roll(A, 20).L.slice(480));
});
test('시험이 쓰는 머무는 하늘은 시킨 만큼 오고 분다', () => {
  for (const o of [{ rain: 1 }, { rain: 12, wind: 15, to: [0, 1] }, { wind: 3 }, { cover: 0.6 }]) {
    const A = steady(o);
    let S = calm(A);
    for (let i = 0; i < 96; i++) S = pass(S, A, { T: 22, sun: 1 }, 0.5, () => 0);
    ok.ok(Math.abs(rainOf(S) - (o.rain ?? 0)) < 0.05 && Math.abs(windOf(S).v - (o.wind ?? 4.5)) < 0.05 && (o.rain || Math.abs(coverOf(S) - (o.cover ?? 0)) < 0.02), JSON.stringify([o, rainOf(S), windOf(S), coverOf(S)]));
  }
});
