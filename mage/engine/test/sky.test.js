// 하늘은 이름이 아니라 저마다 이어지는 양이다. 네 땅의 하늘만 백 날씩 굴려 보고, 까닭(물기 · 기압 · 구름)을 하나씩 바꿔 본다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { load, LAND_NAMES } from '../0-land/load.js';
import { make as skyOf } from '../1-world/1-own/sky.js';
import { make as weather } from '../2-law/weather.js';
import { calm, column, coverOf, fogOf, pass, rainOf, windOf } from '../0-kernel/air.js';
import { steady } from './skies.js';
// 하늘과 날씨만 있는 세계. 반 시간마다의 하늘. rises 땅에서 하루에 오르는 물(mm), tilt 땅의 기울기
const roll = (A, days = 100, { seed = 1, saved, rises = 0, tilt = [0, 0] } = {}) => {
  let t = saved?.t ?? 0;
  const sky = skyOf({ truth: { sky: A } }),
    law = weather({ time: { now: () => t, seed: () => seed }, sky: sky.read, ground: { wide: () => 1, tilt: () => tilt } }, (ops) => ops.forEach(([f, d]) => f === 'sky.turn' && sky.do.turn(d)), { sky: A }),
    L = [];
  if (saved) sky.load(saved.S);
  for (; t < days * 86400; t += 1800) {
    sky.do.rise(rises / 48);
    law.run();
    const r = sky.read;
    L.push({ rain: r.rain(), wind: r.wind(), veil: r.veil(), fog: r.fog(), air: r.air(t), sun: r.sun(t), dir: r.blows(), dew: r.dew(t), S: r.plan() });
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
    /* 앞뒤 반 시간의 차이가 아무 때나 둘을 고른 차이의 열에 넷보다 작다. 소나기는 한 덩이가 반 시간이면 지나므로 비는 절반까지 본다 */ for (const [k, most] of [['wind', 0.4], ['veil', 0.4], ['rain', 0.5]]) ok.ok(near((o) => o[k]) < most, `${l} ${k} ${near((o) => o[k])}`);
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
    if (o.q !== undefined) Object.assign(A, { damp: { mean: o.q, spread: 0 }, start: {} });
    let S = calm(A);
    for (let i = 0; i < 16; i++) S = pass(S, A, { T: 12, high: 0 }, 0.5, () => 0);
    const dawn = fogOf(S);
    for (let i = 0; i < 6; i++) S = pass(S, A, { T: 18, high: 1 }, 0.5, () => 0);
    return [dawn, fogOf(S)];
  };
  const [thick, gone] = night({});
  ok.ok(thick > 0.5 && gone < thick / 3, String([thick, gone]));
  for (const o of [{ wind: 5 }, { cover: 1 }, { q: 4 }]) ok.ok(night(o)[0] < thick / 2, JSON.stringify([o, night(o)]));
});
// 물의 셈
const kept = (S) => S.V + S.low + S.cloud + S.mist;
test('공기의 물은 생기지도 없어지지도 않는다: 든 것은 땅에서 오른 물과 바깥에서 실려 온 물이고 나간 것은 내린 비다', () => {
  for (const l of LAND_NAMES) {
    const { L } = roll(skyData(l), 60, { rises: 3 });
    for (let i = 1; i < L.length; i++) ok.ok(Math.abs(kept(L[i].S) - kept(L[i - 1].S) - 3 / 48 - L[i].S.came + L[i].S.rain / 2) < 1e-9, `${l} ${i}`);
    ok.ok(L.some((o) => o.rain > 0));
  }
});
test('내린 만큼 공기가 마른다. 많이 내릴수록 더 마른다', () => {
  const A = { ...skyData('brook'), steep: { mean: [0.1, 0], spread: 0 }, damp: { mean: 10, spread: 0 }, lumps: 0 },
    after = (lump) => {
      let S = { ...calm(A), lump };
      const was = kept(S);
      let rain = 0;
      for (let i = 0; i < 6; i++) {
        S = pass(S, A, { T: 18, high: 1 }, 0.5, () => 0);
        rain += S.rain / 2;
      }
      return { rain, lost: was - kept(S) };
    },
    [none, some, much] = [0, 1, 3].map(after);
  ok.ok(none.rain === 0 && some.rain > 0 && much.rain > some.rain + 2, JSON.stringify([none, some, much]));
  ok.ok(none.lost < 0.1 && some.lost > none.lost + 0.3 && much.lost > some.lost + 0.3, JSON.stringify([none, some, much]));
});
test('젖은 땅의 하늘은 축축하고 구름과 비가 잦다. 메마른 땅의 하늘은 그렇지 않다', () => {
  const A = skyData('river'),
    R = [0, 3, 8].map((rises) => roll(A, 200, { rises }).L),
    mean = (L, f) => L.reduce((s, o) => s + f(o), 0) / L.length;
  for (let i = 1; i < R.length; i++) for (const [what, f] of Object.entries({ 이슬점: (o) => o.dew, 구름: (o) => coverOf(o.S), 비: (o) => o.rain })) ok.ok(mean(R[i], f) > mean(R[i - 1], f), `${what} ${R.map((L) => mean(L, f))}`);
});
test('바람이 타고 오르는 비탈에 비가 더 온다. 평평하거나 바람이 내려가는 데는 그렇지 않다', () => {
  const D = skyData('river'),
    /* 여느 바람이 늘 한쪽에서 분다 */ A = { ...D, steep: { mean: D.steep.mean.map((v) => v * 2), spread: 0.15 }, damp: { mean: 11, spread: 2.5 } },
    { dir } = windOf({ p: 0, g: A.steep.mean }),
    [down, flat, up] = [-0.2, 0, 0.2].map((k) => roll(A, 200, { rises: 3, tilt: dir.map((v) => v * k) }).L.reduce((s, o) => s + o.rain, 0));
  ok.ok(up > 1.15 * flat && up > 1.15 * down, String([down, flat, up]));
});
test('하늘을 적어 두었다 이으면 줄곧 산 하늘과 같다', () => {
  const A = skyData('hill'),
    half = roll(A, 10);
  ok.deepEqual(roll(A, 20, { saved: JSON.parse(JSON.stringify(half)) }).L, roll(A, 20).L.slice(480));
});
test('시험이 쓰는 머무는 하늘은 시킨 만큼 오고 분다', () => {
  for (const o of [{ rain: 1 }, { rain: 12, wind: 15, to: [0, 1] }, { wind: 3 }, { cover: 0.6 }]) {
    const A = steady(o);
    let S = calm(A);
    for (let i = 0; i < 96; i++) S = pass(S, A, { T: 17, high: 0 }, 0.5, () => 0);
    ok.ok(Math.abs(rainOf(S) - (o.rain ?? 0)) < 0.05 && Math.abs(windOf(S).v - (o.wind ?? 4.5)) < 0.05 && (o.rain || Math.abs(coverOf(S) - (o.cover ?? 0)) < 0.02), JSON.stringify([o, rainOf(S), windOf(S), coverOf(S)]));
  }
});
test('책의 비: 습도 60%인 봄날의 판판한 땅에 한 달 70 ~ 140mm가 오고, 비 오는 때는 스물에 하나에서 여덟에 하나다', () => {
  const { L } = roll(skyData('sky'), 600, { rises: 3 }),
    month = (L.reduce((s, o) => s + o.rain / 2, 0) / 600) * 30.4,
    often = share(L, (o) => o.rain > 0);
  ok.ok(month > 70 && month < 140 && often > 0.05 && often < 0.125, `${month} ${often}`);
});
