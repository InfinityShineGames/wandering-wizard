// 검토 78 · 초점 1: 배우는 셈. 네가 지은 것 둘에도 같은 셈으로 배우나. node scenes/78/learn.mjs [열매|찬물|서늘돌]
import { yard, L as LOOK } from '../tmp/kit.mjs';
const r = (v, n = 1) => (v === undefined ? '-' : Math.round(v * 10 ** n) / 10 ** n), T0 = Date.now(),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  acts = (w) => w.did(1).filter((d) => d.do === 'gulp').map((d) => (d.act.what.in ?? d.act.what.like) + r(d.n, 2)).join(' ');
const know = (w, re) => Object.entries(w.mind(1).know).filter(([k]) => re.test(k)).map(([k, v]) => { const i = +k.split(' ').filter((x) => /^\d+$/.test(x))[0]; return `${k}(${LOOK[i]?.like ?? '낯선것'}) ${JSON.stringify(Object.fromEntries(Object.entries(v).filter(([, x]) => Math.abs(x) > 0.3)))}`; }).join('\n      ');
const J = {
  // 짐작: 두 시간 뒤에 온 앓음은 그때 곁에 있던 것과 자세에 가고 열매에는 조금만 간다. 여러 번 겪으면 열매로 모인다
  열매() {
    for (const late of [0, 2]) {
      const w = yard({ H: 0, x: 5, n: 0, food: [], h: 8, who: { clad: [{ kind: '옷' }], body: { hunger: 45, thirst: 5, sleepy: 5 } }, kinds: (k) => { k.붉은열매 = structuredClone(k.마); }, truth: {}, more: Array.from({ length: 12 }, (_, i) => ({ kind: '붉은열매', at: { p: [1 + (i % 4) * 0.3, 0, -1 - Math.floor(i / 4) * 0.3] } })) });
      const seen = [], due = []; let n = 0;
      for (let m = 0; m < 10 * 60 && Date.now() - T0 < 80000; m += 5) {
        w.run(300);
        const G = w.did(1).filter((d) => d.do === 'gulp' && d.n > 0.05 && (d.act.what.in ?? d.act.what.like) === '붉은열매');
        for (; n < G.length; n++) due.push(m + late * 60);
        while (due.length && due[0] <= m) { due.shift(); if (late !== 0) w.own.bodies.do.ail(w.k(1), Math.min(60, B(w).sick + 25)); }
        if (m % 120 === 0) seen.push(`${8 + m / 60}시:${G.length}`);
      }
      console.log(late ? `먹고 ${late}시간 뒤 앓음 +25` : '안 앓는 열매', '| 먹은 수', seen.join(' '), '| 앓음', r(B(w).sick), '\n     ', know(w, /^(l )?e /).slice(0, 900));
    }
  },
  // 짐작: 추위 60인 이는 물려받은 앎 그대로면 찬물을 안 마신다
  // 창의력(나을 쪽을 무겁게 치는 만큼)만 0으로 · 짝: 겁만 1로
  까닭() {
    for (const [n, nature] of [['그대로', {}], ['창의력 0', { 창의력: 0 }], ['겁 1', { 겁: 1 }]]) for (const cold of [60, 90]) { const w = yard({ H: 0, x: 3, n: 6, food: ['마'], h: 23, sky: { air: { day: 8, night: 8 }, wind: 1, cover: 0.5, rain: 0 }, who: { clad: [{ kind: '옷' }], nature, body: { cold, thirst: 10, hunger: 10, sleepy: 10 } } }); let top = 0; for (let i = 0; i < 12; i++) { w.run(300); top = Math.max(top, B(w).g.cold); } console.log(`${n} 추위 ${cold} | 한 시간에 삼킨 것 ${acts(w) || '없음'} | 가장 추울 때 ${r(top, 0)}`); }
  },
  찬물() {
    for (const [cold, thirst] of [[0, 10], [60, 10], [60, 50], [90, 10]]) for (const air of [8]) {
      const w = yard({ H: 0, x: 3, n: 6, food: ['마'], h: 23, sky: { air: { day: air, night: air }, wind: 1, cover: 0.5, rain: 0 }, who: { clad: [{ kind: '옷' }], body: { cold, thirst, hunger: 10, sleepy: 10 } } }), L = [];
      for (let i = 0; i < 12; i++) { w.run(300); L.push(r(B(w).g.cold, 0)); }
      console.log(`추위 ${cold} 목마름 ${thirst} 공기 ${air}도 | 한 시간에 삼킨 것 ${acts(w) || '없음'} | 추위 5분마다 ${L.join(' ')}`);
    }
  },
};
const A = process.argv.slice(2); for (const n of A.length ? A : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 400)); } } console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
