// 삼키는 것을 어떻게 알아 가나(75-1 · 74-6). node scenes/하루8/eat.mjs <굶음|언물|하루|추운하루> [시간]
// 굶음: 덜 고플 때 거듭 먹어 본 앎으로 배고픔 60에서 먹나. 언물: 추위 46 · 목마름 29 · 공기 8도 · 개울 3m에서 찬물을 얼마나, 무슨 까닭으로 마시나. 하루: 날마 마당에서 사는 동안
import { yard, L as LOOK } from '../tmp/kit.mjs';
const [what = '굶음', H = '24'] = process.argv.slice(2),
  r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n,
  B = (w) => w.own.bodies.read.of(w.k(1)),
  F = (w) => w.bench.from.feels.of(w.k(1)),
  hm = (s) => `${String(Math.floor(s / 3600) % 24).padStart(2, 0)}:${String(Math.floor(s / 60) % 60).padStart(2, 0)}`,
  kin = (like) => LOOK.findIndex((q) => q.like === like),
  same = { clad: [{ kind: '옷' }] };
const line = (w, i) => { const m = w.mind(1), g = (k) => m.know[`${k} ${i}`] ?? {}; return `마 배고픔 ${g('e').hunger ?? '물려받음'} · 잠깐 ${g('l e').hunger ?? '물려받음'}`; };
const drinks = (w) => { const m = w.mind(1); return [10, 11, 12].map((i) => `${i}: 추위 ${m.know['e ' + i]?.cold ?? '-'} 잠깐 ${m.know['l e ' + i]?.cold ?? '-'}`).join(' | '); };
const live = (w, sec, step) => {
  let n = w.did(1).length, was = F(w), last = '';
  const top = { hunger: 0, cold: 0, thirst: 0 }, got = {};
  for (let t = 0; t < sec; t += step) {
    const why = w.mind(1).doing?.what;
    w.run(step);
    const g = F(w), now = w.own.time.read.now();
    for (const k in top) top[k] = Math.max(top[k], g[k]);
    const D = w.did(1).slice(n);
    n = w.did(1).length;
    for (const d of D) if (d.do === 'gulp' && d.n > 0) { const x = d.act.what.in ?? d.act.what.like; got[x] = (got[x] ?? 0) + d.n; console.log(' ', hm(now), x, r(d.n, 2), '까닭', why, '| 배고픔', r(was.hunger), '→', r(g.hunger), '추위', r(was.cold), '→', r(g.cold), '|', x === '개울물' ? drinks(w) : line(w, kin('마'))); }
    was = g;
  }
  console.log('  삼킨 것', JSON.stringify(Object.fromEntries(Object.entries(got).map(([k, v]) => [k, r(v, 2)]))), '가장', JSON.stringify(Object.fromEntries(Object.entries(top).map(([k, v]) => [k, r(v)]))), '살았나', B(w).alive);
};
if (what === '굶음')
  for (const h of [13, 60]) {
    console.log(`# 배고픔 ${h}에서 두 시간`);
    live(yard({ food: ['마'], n: 12, x: 5, h: 10, H: 0, who: { ...same, body: { hunger: h, thirst: 5, sleepy: 5 } } }), 7200, 30);
  }
if (what === '언물')
  for (const [c, t] of [[46, 29], [46, 60], [5, 29], [90, 29]]) {
    console.log(`# 추위 ${c} 목마름 ${t}`);
    live(yard({ food: [], n: 0, x: 3, h: 4, H: 0, sky: { air: { day: 8, night: 8 }, wind: 0.5, cover: 0.5, rain: 0 }, who: { ...same, body: { cold: c, thirst: t, hunger: 5, sleepy: 5 } } }), 3600, 30);
  }
if (what === '하루' || what === '추운하루')
  live(yard({ n: 12, food: ['마', '마'], H: 0, h: 6, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, ...same }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }] }), +H * 3600, 60);
