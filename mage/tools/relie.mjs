// 그 위에 눕는 줄을 추운 하늘에서도 다시 겪는다: 여느 밤 · 10도 · 2도. 맨바닥에 누운 것과 다른 만큼을 처음 한 시간(l)과 네 시간으로 재고, 그 차이를 오래 있으면 차차 오는 몫(slow)으로 적는다
//   node tools/relie.mjs 침대 [써 넣기]     안 대면 재기만 한다. 겪는 길은 raise.mjs 의 것(trial · tell)이다
import fs from 'node:fs';
import { BODY, EVE, make } from './raise.mjs';
const [like, put] = process.argv.slice(2), HOUR = 3600, HOLD = 3 /* 2-mind/recall.js 의 LATE */,
  Q = make('brook'), hand = [Q.size(like).r + 0.3, 0.02, 0], r3 = (v) => Math.round(v * 1000) / 1000,
  AIRS = [{ day: 22, night: 12 }, { day: 10, night: 10 }, { day: 2, night: 2 }], got = [], near = [], left = [];
for (const air of AIRS) {
  const o = { a: { like: 'me', body: EVE }, air: { t: 21 * HOUR, sky: { air } }, pose: 'lie', sec: 4 * HOUR, step: 300, fine: 1 }, alone = Q.trial(o), T = Q.trial({ ...o, b: { like, s: {} }, put: { under: 1, hand } });
  if (T.no) throw new Error('못 누웠다');
  const by = (sec) => Object.fromEntries(Q.tell(alone, T, sec).filter((x) => x.what !== 'sleeps').map((x) => [x.what, x.rate]));
  /* 떠난 뒤 여섯 시간에 마저 오거나 도로 풀리는 것도 잰다. 빼면 거기 있던 덕이 거저 남는 줄 안다 */ const gone = (q, put, from) => { const x = { ...q, sec: from + 6 * HOUR }; return Object.fromEntries(Q.tell(Q.trial(x), Q.trial({ ...x, b: { like, s: {} }, put, leave: from }), from + 6 * HOUR, from).filter((v) => v.what !== 'sleeps').map((v) => [v.what, v.rate])); };
  got.push([by(HOUR), by(4 * HOUR), gone(o, { under: 1, hand }, 4 * HOUR)]);
  /* 거기 닿아 앉아 있기만 한 것 */ const s = { ...o, a: { like: 'me', body: BODY }, pose: 'sit', sec: HOUR }, A = Q.trial(s), S = Q.trial({ ...s, b: { like, s: {} }, put: { gap: 0 } });
  left.push(gone(s, { gap: 0 }, HOUR));
  near.push(Object.fromEntries(Q.tell(A, S, HOUR).filter((x) => x.what !== 'sleeps').map((x) => [x.what, x.rate])));
  console.log('닿아 앉음', JSON.stringify(near.at(-1)));
  console.log(JSON.stringify(air), '한 시간', JSON.stringify(got.at(-1)[0]), '네 시간', JSON.stringify(got.at(-1)[1]));
}
const /* 한 번이라도 느낄 만큼(1) 달라진 것만 */ names = [...new Set(got.flatMap((g) => g.slice(0, 2).flatMap((o, k) => Object.keys(o).filter((n) => Math.abs(o[n]) * (k ? 4 : 1) >= 1))))].sort(), mean = (k, n) => got.reduce((s, g) => s + (g[k][n] ?? 0), 0) / got.length,
  /* 첫 한 시간의 고른 빠르기가 겪은 것과 같게: 차차 오는 몫은 HOLD 시간에 걸쳐 옅어지며 온다 */ first = HOLD * (1 - Math.exp(-1 / HOLD)),
  L = names.map((n) => ({ n, long: mean(1, n), gap: (mean(0, n) - mean(1, n)) / first })),
  l = L.map(({ n, long, gap }) => ({ what: n, rate: r3(long + gap), for: HOUR })).filter((x) => x.rate), slow = L.map(({ n, gap }) => ({ what: n, rate: r3(-gap) })).filter((x) => x.rate);
console.log('줄', JSON.stringify(l), '차차', JSON.stringify(slow));
const touch = [...new Set(near.flatMap(Object.keys))].sort().map((n) => ({ what: n, rate: r3(near.reduce((a, q) => a + (q[n] ?? 0), 0) / near.length), for: HOUR })).filter((x) => Math.abs(x.rate) >= 1);
/* 여섯 시간에 느낄 만큼 달라지는 것만 */ const late = (L) => [...new Set(L.flatMap(Object.keys))].sort().map((n) => ({ what: n, rate: r3(L.reduce((a, q) => a + (q[n] ?? 0), 0) / L.length), for: 6 * HOUR })).filter((x) => Math.abs(x.rate) * 6 >= 1),
  after = late(got.map((g) => g[2])), after0 = late(left);
console.log('떠난 뒤', JSON.stringify(after), '닿아 앉았다 떠난 뒤', JSON.stringify(after0));
if (put) for (const f of ['../engine/test/lived.json', '../engine/0-land/brook/lived.json', '../engine/0-land/hill/lived.json', '../engine/0-land/river/lived.json']) {
  const u = new URL(f, import.meta.url), d = JSON.parse(fs.readFileSync(u, 'utf8'));
  let k = 0;
  for (const r of d.body) if (r.under && !r.no && d.look[r.b].like === like && !d.look[r.b].lit) Object.assign(r, { runs: got.length, l, slow, late: after }), k++;
    else if (r.gap === 0 && d.look[r.b].like === like && !d.look[r.b].lit) Object.assign(r, { runs: near.length, l: touch, late: after0 }), k++;
  fs.writeFileSync(u, JSON.stringify(d));
  console.log(f, k);
}
