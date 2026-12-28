// 검토 44(대원칙, 54번)의 뒤집은 짝. node scenes/54/pairs.mjs <이름>. 엔진은 읽기만 한다
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man, rest, world } from '../../engine/test/kit.js';
import { ground, wild } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { calm, pass, rainOf, windOf } from '../../engine/0-kernel/air.js';
const { known: K, truth: B } = load('brook'),
  RAW = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
// o: who 사람 · food [[종류, 자리, 상태], …] · water 물까지(없으면 물이 없다) · sky · h 때 · mut 앎을 바꿈 · more 더 놓을 것 · nobed
export const yard = (o = {}) => {
  const lived = structuredClone(RAW);
  o.mut?.(lived);
  const x0 = o.water ?? 5, IN = (x, z) => o.water !== null && x > x0 && x < x0 + 2 && z > -2.5 && z < 2.5, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', ...(o.pick ?? [])],
    KIN = (n) => ((k) => (o.look?.(k, n), k))(structuredClone(K.kinds[n])),
    F = [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [0, 0, 3.5] } }, ...(o.more ?? [])];
  const w = home([man(1, o.p ?? [0, 0, 1], { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...o.nature }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...o.body }, ...(o.kg ? { kg: o.kg, tall: o.tall } : {}) })], F.map(({ s, ...q }) => q), { ground: g, sky: o.sky, start: (o.h ?? 9) * 3600, more: { kinds: Object.fromEntries(names.filter((n) => K.kinds[n]).map((n) => [n, KIN(n)])), mats: B.mats, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived }, top: { stuff: B.stuff, dung: '뒷거름', why: B.why, first: F.map((q) => (q.s ? { s: q.s } : {})) } } });
  return w;
};
const G = (w) => Object.fromEntries(Object.entries(w.mind(1).self.g).map(([a, b]) => [a, Math.round(b)])),
  acts = (w) => { const c = {}; for (const x of w.did(1)) { const s = (x.do === 'join' ? x.how : x.do) + (x.act.what?.like ? ':' + x.act.what.like : x.act.pose ? ':' + x.act.pose : ''); c[s] = (c[s] ?? 0) + 1; } return JSON.stringify(c); },
  seq = (w) => JSON.stringify(w.did(1).map((d) => [d.act, d.sec])),
  asleep = (w, H) => { let n = 0, first = null; for (let t = 0; t < H * 60; t += 5) { w.run(300); if (w.mind(1).self.asleep || w.own.bodies.read.of(w.k(1)).asleep) { n += 5; first ??= t; } } return [n, first]; };
const P = {
  // 까닭: 앞의 마가 썩었나. 가까운 것은 1.5m, 성한 것은 4m
  썩은것: () => {
    for (const rot of [0, 0.9]) {
      const w = yard({ body: { hunger: 85 }, more: [...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] }, s: { rot } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-1, 0, -3 - i * 0.3] } }))] });
      w.run(1);
      const see = w.log?.[1]?.at?.(-1);
      w.run(2 * 3600);
      const D = w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마');
      w.run(6 * 3600);
      const L = w.T.all().filter((o) => o.kind === '마');
      console.log('가까운 마의 썩은 만큼', rot, '| 두 시간에 삼킨 몸짓', D.length, '| 처음 삼킨 때', D[0]?.t, '| 남은 가까운 것', L.filter((o) => (o.s.rot ?? 0) > 0.5).length, '남은 것 모두', L.length, '| 여덟 시간 뒤 앓음', Math.round(w.mind(1).self.sick), G(w).hunger, seq(w).length);
      (P.q ??= []).push(JSON.stringify(D.map((d) => [d.act, d.t])));
    }
    console.log('썩었든 성하든 삼킨 차례가 초까지 같은가', P.q[0] === P.q[1]);
  },
  // 까닭: 밤에 비가 오나. 지붕이 없는 데의 침대
  밤비: () => {
    for (const rain of [0, 0.5]) {
      const w = yard({ h: 21.5, sky: rain ? { rain } : {}, body: { sleepy: 70, tired: 40 } }), [n, f] = asleep(w, 6);
      console.log('비 mm/h', rain, '| 여섯 시간에 잔 분', n, '처음 잠든 때(분)', f, JSON.stringify(G(w)), acts(w));
    }
  },
  // 까닭: 얼마나 졸린가. 한낮
  낮졸림: () => {
    for (const sleepy of [20, 95]) {
      const w = yard({ h: 11, body: { sleepy, tired: 40 }, more: [0, 1, 2, 3].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] } })) }), [n, f] = asleep(w, 4);
      console.log('졸림', sleepy, '| 네 시간에 잔 분', n, '처음 잠든 때(분)', f, JSON.stringify(G(w)), '앓음', w.mind(1).self.sick, acts(w));
    }
  },
  // 까닭: 온 데가 똑같이 춥다. 어디로 가도 덜 춥지 않다
  온데추움: () => {
    for (const [air, wind] of [[22, 1], [2, 1], [2, 12]]) {
      const w = yard({ h: 11, sky: { wind, air: { day: air, night: air } } });
      w.run(3 * 3600);
      const D = w.did(1), go = D.filter((d) => d.do === 'go' || d.act.do === 'go');
      console.log('기온', air, '바람', wind, '| 세 시간에 걸은 몸짓', go.length, '걸은 m', Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), JSON.stringify(G(w)), acts(w));
    }
  },
  // 까닭: 기온. 물통의 물과 하늘에서 떨어지는 것
  얼음: () => {
    for (const air of [20, -20]) {
      const w = yard({ water: null, h: 9, sky: { rain: 6, air: { day: air, night: air } }, body: { thirst: 60 } });
      const b = w.T.all().find((o) => o.kind === '양동이');
      w.own.things.do.gain({ kind: '개울물', n: 3, s: air < 0 ? { heat: air } : {} }, { in: b.k }, 900);
      w.run(2 * 3600);
      const g = w.own.ground.read, L = w.T.in(b.k).map((o) => [o.kind, +o.n.toFixed(2), JSON.stringify(o.s)]);
      console.log('기온', air, '| 통 속', JSON.stringify(L), '| 물 삼킴', w.did(1).filter((d) => d.act.do === 'gulp').map((d) => +(d.n ?? 0).toFixed(2)).join(' '), '| 옷과 몸 젖음', +(w.mind(1).self.wet ?? 0).toFixed(2), JSON.stringify(G(w)), '| 땅의 무게', Math.round(g.total?.() ?? 0));
    }
  },
  // 까닭: 비가 쏟아졌나. 쏟아진 뒤 공기의 물기가 주나. 우연은 0으로 묶는다
  하늘물기: () => {
    for (const cloud of [0, 6]) {
      const A = B.sky; let S = { ...calm(A), cloud, p: 0, lump: 0 }, mm = 0;
      const q0 = S.q;
      for (let i = 0; i < 12; i++) { mm += rainOf(S) * 0.5; S = pass(S, A, { T: 17, sun: 0.5 }, 0.5, () => 0); }
      console.log('처음 구름', cloud, '| 여섯 시간에 온 비 mm', +mm.toFixed(2), '| 이슬점', +q0.toFixed(3), '→', +S.q.toFixed(3), '| 기압', +S.p.toFixed(3), '바람', +windOf(S).v.toFixed(2));
    }
    for (const p of [0, -15, -30]) { const A = B.sky; let S = { ...calm(A), p }, mm = 0; for (let i = 0; i < 48; i++) { mm += rainOf(S) * 0.5; S = pass(S, A, { T: 17, sun: 0.5 }, 0.5, () => 0); } console.log('처음 기압', p, '| 하루에 온 비 mm', +mm.toFixed(1), '| 끝 이슬점', +S.q.toFixed(3)); }
  },
  // 까닭: 무엇을 만졌나. 흙을 두 시간 만진 몸과 돌을 두 시간 만진 몸의 때
  때: () => {
    for (const what of ['재', '돌', null]) {
      const w = yard({ water: null, more: what ? [{ kind: what, ...(what === '재' ? { n: 2 } : {}), at: { p: [0.4, 0, 1] } }] : [] }), k = w.k(1);
      w.own.bodies.do; const b0 = w.own.bodies.read.of(k).g.dirt;
      if (what) { const o = w.T.all().find((q) => q.kind === what); w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [0, 0.0, 1] }]], k); }
      w.run(1800);
      console.log('몸 밑에 깔린 것', what, '| 반 시간에 는 때', +(w.own.bodies.read.of(k).g.dirt - b0).toFixed(2), acts(w));
    }
  },
  // 까닭: 더위. 몸이 못 견디게 더운 것을 느끼는 자리가 있나
  더위: () => {
    for (const air of [22, 48]) {
      const w = yard({ h: 11, sky: { air: { day: air, night: air } } });
      w.run(3 * 3600);
      console.log('기온', air, '| 끝 느낌', JSON.stringify(G(w)), '앓음', w.mind(1).self.sick, '살아 있나', w.own.bodies.read.of(w.k(1)).alive, acts(w));
    }
  },
  // 까닭: 돌이 뜨거운가. 불은 없고 김만 오른다. 추운 사람
  달군돌: () => {
    const R = [];
    for (const heat of [0, 200]) {
      const w = yard({ h: 11, sky: { air: { day: 4, night: 4 } }, body: { cold: 60 }, more: [0, 1, 2, 3].map((i) => ({ kind: '돌', at: { p: [2.5 + i * 0.12, 0, -2] }, ...(heat ? { s: { heat } } : {}) })) });
      let near = 0;
      for (let t = 0; t < 3600; t += 60) { w.run(60); const p = w.mind(1).self.p; if (Math.hypot(p[0] - 2.7, p[2] + 2) < 1.2) near++; if (t < 1500) (R[heat] ??= []).push(p.map((v) => v.toFixed(1)).join()); }
      const o = w.T.all().filter((q) => q.kind === '돌').map((q) => Math.round(q.s.heat ?? 0));
      console.log('돌의 뜨거움', heat, '| 한 시간에 그 곁 1.2m 안에 있던 분', near, '끝 돌 온도', o.join(' '), JSON.stringify(G(w)), acts(w));
    }
    console.log('처음 25분의 자리가 같은가', JSON.stringify(R[0]) === JSON.stringify(R[200]));
  },
  // 까닭: 몸집. 같은 배고픔 85에서 첫 끼에 몇 개를 먹나
  몸집: () => {
    for (const [kg, tall] of [[14, 0.95], [63, 1.7], [110, 1.85]]) {
      const w = yard({ who: 1, body: { hunger: 85 }, tall, kg, more: Array.from({ length: 10 }, (_, i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.2] } })) });
      w.run(1800);
      console.log(kg + 'kg | 반 시간에 먹은 마', w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마').map((d) => +d.n.toFixed(2)).join(' '), JSON.stringify(G(w)), '배', w.mind(1).self.belly);
    }
  },
  // 까닭: 우연. 처음 기억은 「추위가 끝까지 간 몸」을 한 번만 겪어 적는다(tools/raise.mjs 의 bare). 우연만 바꾸면 적히는 것이 같은가
  추위끝: () => {
    const out = [];
    for (let key = 1; key <= 10; key++) {
      const w = world([man(key, [0, 0, 0], { body: { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 100, sore: 40, gut: 0 } })], [], { [key]: [[{ act: { do: 'pose', pose: 'sit' } }, rest(1e7)]] }, { look: 1, ground: ground(), think: () => 0, more: wild(null, { kinds: { 마: K.kinds.마 }, truth: B.kinds, top: { start: 11 * 3600, turns: B.turns, why: { ...B.why } } }) });
      w.run(7200);
      out.push(Math.round(w.own.bodies.read.of(w.k(key)).sick));
    }
    console.log('추위 100으로 두 시간 앉아 있은 뒤의 앓음, 사람 번호 1 ~ 10(우연만 다르다):', out.join(' '), '| 지금 처음 기억에 적힌 것', JSON.stringify(RAW.body.find((r) => r.brink === 'cold')?.l));
  },
  // 까닭: 비 오는 것이 낮인가 밤인가. 처음 기억은 비를 11시에만 겪고, 마음은 비가 오면 밤에도 그 줄을 읽는다(life.js 의 sky)
  비오는밤몸: () => {
    for (const h of [11, 22]) {
      const w = world([man(1, [0, 0, 0], { body: { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40, gut: 0 } })], [], { 1: [[{ act: { do: 'pose', pose: 'lie' } }, rest(1e7)]] }, { look: 1, ground: ground(), think: () => 0, more: wild({ rain: 1 }, { kinds: { 마: K.kinds.마, 개울물: K.kinds.개울물 }, truth: B.kinds, top: { start: h * 3600, turns: B.turns, why: { ...B.why } } }) }), b = () => w.own.bodies.read.of(w.k(1)), a = structuredClone(b().g);
      let s = 0; for (let i = 0; i < 48; i++) { w.run(300); if (b().asleep) s += 5; }
      console.log(h + '시, 비 1mm, 누운 네 시간 | 한 시간에 달라진 만큼', JSON.stringify(Object.fromEntries(['sleepy', 'tired', 'cold', 'hunger'].map((g) => [g, +((b().g[g] - a[g]) / 4).toFixed(2)]))), '잔 분', s);
    }
    console.log('마음이 비에 누우면 그렇다고 아는 것', JSON.stringify(RAW.body.find((r) => r.pose === 'lie' && r.sky === '비').l.filter((x) => /sleep|tired|cold/.test(x.what)).map((x) => [x.what, x.rate])));
  },
  // 까닭: 익었나. 같은 마의 겉과 속이 익었다
  익은것: () => {
    const Q = [];
    for (const c of [0, 1]) {
      const w = yard({ body: { hunger: 85 }, more: [0, 1, 2, 3, 4, 5].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] }, ...(c ? { s: { set: 1, brown: 0.6 } } : {}) })) });
      w.run(1200); Q.push(JSON.stringify(w.did(1).slice(0, 6).map((d) => d.act)));
      const n = () => w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마').reduce((s, d) => s + d.n, 0), a = n();
      w.run(4 * 3600);
      console.log('익은 만큼', c, '| 첫 끼에 먹은 마', +a.toFixed(2), '네 시간 뒤까지', +n().toFixed(2), JSON.stringify(G(w)), '마의 앎', JSON.stringify(w.mind(1).know['l 0']));
    }
    console.log('첫 여섯 몸짓이 같은가', Q[0] === Q[1], '첫 셋은', JSON.stringify(JSON.parse(Q[0]).slice(0, 3)) === JSON.stringify(JSON.parse(Q[1]).slice(0, 3)));
  },
  // 까닭: 겁. 하나도 안 닮은 먹을 것뿐이고 배가 고프다
  겁: () => {
    const Q = [];
    for (const f of [0, 1]) {
      const w = yard({ nature: { 겁: f }, body: { hunger: 80 }, look: (k, n) => n === '마' && Object.assign(k, { see: ['알록달록', '쓴내'], mat: '돌' }), more: [0, 1, 2, 3].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] } })) });
      let at = null; for (let t = 0; t < 180 && at === null; t++) { w.run(60); if (w.did(1).some((d) => d.act.do === 'gulp' && d.act.what.like === '마')) at = t + 1; }
      Q.push(seq(w)); console.log('겁', f, '| 처음 입에 댄 때(분)', at, JSON.stringify(G(w)), acts(w));
    }
    console.log('한 일이 같은가', Q[0] === Q[1]);
  },
  // 앞 검토(41)의 3번. 몸만 두고 굶긴다
  굶기: () => {
    for (const [kg, tall] of [[10, 0.8], [30, 1.3], [63, 1.7], [110, 1.8]]) {
      const w = world([man(1, [0, 0, 0], { kg, tall, body: { hunger: 20, thirst: 0, tired: 5, sleepy: 5, gut: 0 } })], [], { 1: [[rest(1e7)]] }, { ground: ground(), more: wild(null, { kinds: { 마: K.kinds.마 }, truth: B.kinds, top: { why: B.why } }) }); let h = 0;
      while (h < 60 && w.own.bodies.read.of(w.k(1)).g.hunger < 93) { w.run(3600); h++; }
      console.log(kg + 'kg', h + '시간');
    }
  },
  // 앞 검토(41)의 1번. 흙을 삼킨 배
  흙삼킴: () => {
    const w = world([man(1, [0, 0, 0], { body: { hunger: 20, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [], { 1: [[rest(1e7)]] }, { ground: ground(), more: wild(null, { kinds: { 흙: K.kinds.흙, 재: K.kinds.재, 뒷거름: K.kinds.뒷거름 }, truth: B.kinds, top: { why: B.why, dung: '뒷거름', stuff: B.stuff } }) }), k = w.k(1);
    w.own.things.do.gain({ kind: '흙', n: 1.9 }, { gut: k }, 800);
    for (const h of [1, 9, 20]) { w.run(h * 3600); console.log(h + '시간 더', '배가 찬 만큼(L)', +w.T.fed(k).toFixed(2), '볼일', Math.round(w.own.bodies.read.of(k).g.full)); }
  },
  // 앞 검토(41)의 5번. 비가 올 때와 안 올 때 가장 센 바람, 200일
  비바람: () => {
    const A = B.sky; let S = calm(A), s = 7, wet = 0, dry = 0, r = 0, both = 0;
    const roll = () => { let x = 0; for (let i = 0; i < 3; i++) { s = (s * 1103515245 + 12345) % 2147483648; x += s / 2147483648; } return (x - 1.5) * 2; };
    for (let i = 0; i < 9600; i++) { S = pass(S, A, { T: 17, sun: 0.5 }, 0.5, roll); const v = windOf(S).v; if (rainOf(S) > 0) { wet = Math.max(wet, v); r++; if (v > 9) both++; } else dry = Math.max(dry, v); }
    console.log('비 온 몫', +(r / 9600).toFixed(3), '| 비 올 때 가장 센 바람', +wet.toFixed(1), '안 올 때', +dry.toFixed(1), '| 9m/s 넘는 비바람 반 시간', both);
  },
  // 까닭: 덥고 추움의 끝. 몸만 두고 스무 시간. 추위는 앓게 하는데 더위는?
  더위끝: () => {
    for (const air of [-15, 22, 55]) {
      const w = world([man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [], { 1: [[{ act: { do: 'pose', pose: 'sit' } }, rest(1e7)]] }, { ground: ground(), more: wild({ air: { day: air, night: air } }, { kinds: { 마: K.kinds.마 }, truth: B.kinds, top: { start: 9 * 3600, why: B.why } }) }), out = [];
      for (const h of [5, 5, 10]) { w.run(h * 3600); const b = w.own.bodies.read.of(w.k(1)); out.push(`살아 있나 ${b.alive} 앓음 ${Math.round(b.sick)} 추위 ${Math.round(b.g.cold)} 고단함 ${Math.round(b.g.tired)} 목마름 ${Math.round(b.g.thirst)}`); }
      console.log(air + '도 | 5 · 10 · 20시간:', out.join(' | '));
    }
  },
};
const t = Date.now();
if (process.argv[1].endsWith("54/pairs.mjs")) for (const k of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(P)) { console.log('# ' + k); try { P[k](); } catch (e) { console.log('못 돌림', e.message.slice(0, 200), e.stack.split('\n').slice(1, 4).join(' ')); } }
if (process.argv[1].endsWith("54/pairs.mjs")) console.log('걸린 초', ((Date.now() - t) / 1000).toFixed(1));
