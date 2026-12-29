// 추운 저녁의 짝: 앎을 하나 바꾼 이가 저녁에 하는 일이 달라지나. node scenes/82/eve.mjs [이름,…]
import fs from 'node:fs';
import { cooked, dim, eve, gulp, like, tale } from '../../engine/test/lives.js';
const chill = (l) => dim(l).forEach((r) => (r.l.find((x) => x.what === 'cold').rate = 6)), no = (l) => (l.body = l.body.filter((r) => r.gap === undefined)),
  cloth = { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] }, by = { bed: [-0.3, 0, -1.5], h: 7, cold: 0 }, H = process.env.H ? { H: +process.env.H } : {};
/* 불붙은 나뭇가지 위에 재를 얹어 두면 오래가더라 */ const banks = (l) => l.look.forEach((q, i) => q.like === '나뭇가지' && q.lit && l.things.push({ a: i, b: like(l, '재'), put: { over: 1, gap: 0 }, runs: 1, back: { lit: 1, at: 28800 } }));
const V = {
  그대로: [() => {}], 불곁안따뜻: [no], 불곁다침: [(l) => l.body.forEach((r) => r.gap !== undefined && r.l.push({ what: 'hurt', rate: 80, for: 3600 }))],
  덮개모름: [() => {}, by], 덮개앎: [(l) => banks(l), by], 저녁덮개앎: [(l) => banks(l)],
  옷모름: [no, cloth], 옷앎: [(l) => (no(l), l.body.find((r) => r.b === like(l, '옷') && r.over).l.push({ what: 'cold', rate: -60, for: 14400 })), cloth],
  먹으면따뜻: [(l) => (no(l), gulp(l, cooked(l)).push({ what: 'cold', rate: -60, for: 14400 }))],
  앉으면따뜻: [(l) => (no(l), l.body.forEach((r) => r.pose === 'sit' && !r.heal && (r.l.find((x) => x.what === 'cold').rate = -60)))],
};
const S = {};
for (const n of process.argv[2] ? process.argv[2].split(',') : Object.keys(V)) {
  const t0 = Date.now(), w = eve((l) => (chill(l), V[n][0](l)), { ...V[n][1], ...H }), t = tale(w);
  let s = 0; for (const c of t.id) s = (s * 31 + c.charCodeAt(0)) | 0; S[n] = s;
  console.log(n, s, JSON.stringify({ first: t.first, m: t.m, cold: t.g.cold, heat: t.g.heat }), `${Date.now() - t0}ms`);
  if (process.env.D) for (const d of w.did(1).slice(0, 14)) console.log('   ', d.do, d.how ?? d.act.pose ?? '', JSON.stringify(d.act.what ?? d.act.path?.at(-1) ?? d.act.at ?? ''), JSON.stringify(d.act.to ?? ''), d.sec, d.no ? '안됨' : '');
}
