// 처음 기억(겪은 줄)으로 하루를 사는 작은 장면 둘과, 그 하루를 한 줄로 적는 것. 앎을 뒤집은 짝은 life.test.js
import fs from 'node:fs';
import { home } from './home.js';
import { man } from './kit.js';
import { ground } from './kit4.js';
import { load } from '../0-land/load.js';
import { apart, many, rough } from '../2-mind/lore.js';
const RAW = fs.readFileSync(new URL('./lived.json', import.meta.url));
const { known: K, truth: B } = load('brook');
/* 숯 곁에서 익혀 식힌 마의 속. raise 가 겪게 해서 얻은 것과 같은 꼴이다 */ export const COOKED = { dead: 1, sere: 0.27, set: 1, brown: 0.82 };
/* 장면에 놓는 것 가운데 「익은 마」는 익은 속을 가진 마다. 이름이 따로 있는 물건이 아니다. { F 놓는 것, top 처음의 속 } */ export const laid = (F, top = {}) => ({ F: F.map((o) => (o.kind === '익은 마' ? { ...o, kind: '마' } : o)), top: { ...top, first: F.map((o, i) => ({ ...top.first?.[i], ...(o.kind === '익은 마' ? { s: COOKED } : {}) })) } });
/* 겪은 것들 가운데 이런 모습인 것의 자리 */ export const like = (l, kind, look = {}) => l.look.map((q, i) => [q.like === kind ? apart(rough(q, K.kinds[kind].hue), rough(look, K.kinds[kind].hue)) + (look.n ? many(look.n, q.n) : 0) : 9, i]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][1];
export const cooked = (l) => like(l, '마', { hue: [0.6, 0.4, 0.2], thin: 0.3, smell: { toast: 0.2 } });
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
export const day = (mut = () => {}, o = {}) => {
  const lived = JSON.parse(RAW); mut(lived);
  const x0 = o.x ?? 5.5, IN = (x, z) => x > x0 && x < x0 + 2 && z > -2 && z < 3, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const fx = o.fx ?? 2, F = [{ kind: '침대', at: { p: [-2, 0, 0] } }, ...[0, 1, 2].map((i) => ({ kind: '익은 마', at: { p: [fx + i * 0.3, 0, 1] } })), ...[0, 1, 2, 3, 4].map((i) => ({ kind: '마', at: { p: [fx + i * 0.3, 0, 1.4] } })), { kind: '양동이', at: { p: [-1, 0, 1.5] } }, ...(o.more ?? [])];
  const kinds = { ...pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', ...(o.kinds ?? [])]), ...(o.own ?? {}) };
  const w = home([man(1, [0, 0, 0], { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...o.nature }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body } })], laid(F).F, { ground: g, start: (o.h ?? 6) * 3600, more: { kinds, top: laid(F).top, truth: { ...B.kinds, ...(o.truth ?? {}) }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
  w.run((o.H ?? 16) * 3600);
  return w;
};
export const eve = (mut = () => {}, o = {}) => {
  const lived = JSON.parse(RAW); mut(lived);
  const F = [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, ...[0, 1, 2, 3, 4, 5].slice(0, o.twigs ?? 6).map((i) => ({ kind: '나뭇가지', at: { p: [3 + i * 0.25, 0, -1.5] } })), { kind: '침대', at: { p: o.bed ?? [-2, 0, 0] } }, { kind: '익은 마', at: { p: [2, 0, 1] } }, { kind: o.lid ?? '재', ...(o.lid ? {} : { n: 2 }), at: { p: [2.2, 0, -1.2] } }, ...(o.more ?? [])];
  const w = home([man(1, [0, 0, 0], { at: { bed: 1 + (o.twigs ?? 6) }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...o.nature }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: o.cold ?? 45 } })], laid(F).F, { ground: ground(), start: (o.h ?? 20) * 3600, more: { kinds: { ...pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), ...(o.own ?? {}) }, truth: B.kinds, known: { lived }, top: laid(F, { first: [{ s: { burnt: 0.8 } }] }).top } });
  const twig = w.T.all().find((q) => q.kind === '나뭇가지').k;
  w.own.fire.do.light({ k: twig, t: w.own.time.read.now() });
  w.run((o.H ?? 5) * 3600);
  return w;
};
export const tale = (w) => {
  const D = w.did(1), L = D.map((d) => (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : '')),
    n = {}; for (const s of L) if (!/^go|^rest/.test(s)) n[s] = (n[s] ?? 0) + 1;
  const g = w.mind(1).self.g;
  return { n, first: L.filter((s) => !/^go/.test(s)).slice(0, 7).join(' '), m: Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), g: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, Math.round(v)])), wounds: Object.keys(w.mind(1).self.wounds ?? {}).length, id: JSON.stringify(D.map((d) => [d.act, d.sec])) };
};
/* 겪은 것들 가운데 이 이름의 처음 모습(마른 것, 많고 적음은 여럿)의 자리들 */ export const those = (l, kind) => l.look.flatMap((q, i) => (q.like === kind && !q.lit && !q.wet && !q.steam ? [i] : []));
/* 어두운 하늘 아래 맨몸이 한 시간에 이만큼 추워지더라고 아는 저녁. 겪은 하늘은 이름이 아니라 지각이 준 양이다. 하늘을 안 적은 줄(물에 든 몸)과 낫는 줄은 맨몸의 줄이 아니다 */ export const cold = (rate) => (l) => {
  for (const r of l.body)
    if (r.pose && !r.heal && l.skies[r.sky]?.sky.light < 0.4) {
      const c = r.l.find((x) => x.what === 'cold');
      if (c) c.rate = rate;
      else r.l.push({ what: 'cold', rate, for: 3600 });
    }
};
export const gulp = (l, b) => l.body.find((r) => r.b === b && r.do === 'gulp').l;
// 흩뜨린 하루. 씨로 먹을 것 · 물 · 잠자리 · 그릇의 자리를 바꾼다. 만든 쪽이 고르지 않은 장면이다
const rng = (s) => () => {
  s = (s * 1103515245 + 12345) % 2147483648;
  return s / 2147483648;
};
export const spots = (seed, R = 6.5) => {
  const r = rng(seed * 7919 + 13);
  for (let i = 0; i < 5; i++) r();
  const side = r() < 0.5 ? 1 : -1,
    x0 = side * (3 + r() * 2.5),
    z0 = (r() - 0.5) * 9,
    wet = (p, m = 1.2) => p[0] > Math.min(x0, x0 + 2 * side) - m && p[0] < Math.max(x0, x0 + 2 * side) + m && p[1] > z0 - 2.5 - m && p[1] < z0 + 2.5 + m,
    at = () => {
      for (;;) {
        const p = [(r() * 2 - 1) * R, (r() * 2 - 1) * R];
        if (!wet(p) && p[0] * p[0] + p[1] * p[1] > 1) return p;
      }
    };
  return { x0, z0, side, bed: at(), pot: at(), cooked: at(), raw: at() };
};
export const scat = (S, o = {}) => {
  const lived = JSON.parse(RAW);
  o.mut?.(lived);
  const IN = (x, z) => x > Math.min(S.x0, S.x0 + 2 * S.side) && x < Math.max(S.x0, S.x0 + 2 * S.side) && z > S.z0 - 2.5 && z < S.z0 + 2.5,
    g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0)),
    at = ([x, z], i = 0) => ({ p: [x + i * 0.3, 0, z] });
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null));
  g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
  g.rain = '개울물';
  const F = [{ kind: '침대', at: at(S.bed) }, ...[0, 1, 2].map((i) => ({ kind: '익은 마', at: at(S.cooked, i) })), ...[0, 1, 2, 3, 4].map((i) => ({ kind: '마', at: at(S.raw, i) })), { kind: '양동이', at: at(S.pot) }, ...(o.more ?? [])],
    kinds = { ...pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), ...(o.own ?? {}) };
  /* 사람은 옷을 입고 산다. 맨몸으로 한데서 자면 떠느라 더 배고프다(cold.test.js) */ return home([man(1, [0, 0, 0], { at: { bed: 0 }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...o.nature }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body } })], laid(F).F, { ground: g, start: (o.h ?? 6) * 3600, ...(o.saved ? { saved: o.saved } : {}), more: { kinds, top: laid(F).top, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
};
export const kindsOf = (k) => K.kinds[k];
