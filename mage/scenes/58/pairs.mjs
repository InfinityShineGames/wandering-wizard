// 검토 48(58번)의 뒤집은 짝. node scenes/58/pairs.mjs <이름>. 엔진은 읽기만 한다
import fs from 'node:fs';
import { load } from '../../engine/0-land/load.js';
import { make } from '../../engine/2-mind/lore.js';
import { build } from '../../engine/3-run/build.js';
import { world, man, rest, land } from '../../engine/test/kit.js';
import { ground, wild } from '../../engine/test/kit4.js';
import { yard } from '../54/pairs.mjs';
import { calmMass, name, acts, G, meter, ms } from '../55/kit.mjs';
import { home } from '../../engine/test/home.js';
const calmMass2 = (w) => calmMass(w);
const { known: K, truth: B } = load('brook'),
  lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
  A = make({ kinds: K.kinds }, lived),
  mix = (L, pose, g) => L.reduce((s, [i, w]) => s + w * (A.bare(pose, i)[g] ?? 0), 0),
  say = (L) => L.map(([i, w]) => i + ':' + w.toFixed(2)).join(' ');
const night = { rain: 0, wind: 3, fog: 0, sun: 0, wets: 0, warm: 0, light: 0.05 };
const P = {
  // 까닭: 바람의 세기. 셀수록 정말 더 추운데, 믿는 추위는 거꾸로 준다
  센바람: () => {
    for (const wind of [1, 3, 6, 10, 15]) {
      const L = A.skyOf({ ...night, wind }), w = yard({ h: 23, sky: { wind }, body: { cold: 10 } });
      const real = () => w.own.bodies.read.of(w.k(1));
      console.log('밤 바람', wind, 'm/s | 믿는 선 추위(한 시간)', mix(L, 'stand', 'cold').toFixed(1), '누운 추위', mix(L, 'lie', 'cold').toFixed(1), '선 앓음', mix(L, 'stand', 'sick').toFixed(1), '| 닮은 하늘', say(L));
    }
    for (const rain of [0, 1, 2, 3]) { const L = A.skyOf({ ...night, wind: 4, light: 0.7, rain, wets: rain ? 1 : 0 }); console.log('낮 비 세기', rain, '| 믿는 선 추위', mix(L, 'stand', 'cold').toFixed(1), '젖음', mix(L, 'stand', 'wet').toFixed(2), say(L)); }
  },
  // 정말로는 얼마나 추워지나(같은 밤 하늘, 바람만 다르게. 맨몸으로 서 있는다)
  센바람참: () => {
    for (const wind of [1, 3, 6, 10, 15]) {
      const w = world([man(1, [0, 0, 0])], [], { 1: [rest(1e9)] }, { ground: ground(), more: wild({ wind, air: { day: 12, night: 12 }, light: 0 }) });
      const g = () => w.bench.sense.near(w.k(1)).self.g.cold.toFixed(1), a = g(); w.run(3600); console.log('밤 12도 바람', wind, 'm/s | 정말로 한 시간 선 추위', a, '→', g());
    }
  },
  // 까닭: 추운 밤에 맨땅에 누우면 앓더라고 겪었다. 앎에는 낫는다고 적힌다
  누운앓음: () => {
    for (const i of A.skies.keys()) console.log('하늘', i, '겪은 줄', lived.body.find((r) => r.pose === 'lie' && r.sky === i).l.find((x) => x.what === 'sick')?.rate ?? 0, '→ 마음이 아는 것', A.bare('lie', i).sick);
    const { heal, ...x } = {}; const l2 = structuredClone(lived); l2.body = l2.body.filter((r) => !r.heal); const A2 = make({ kinds: K.kinds }, l2); console.log('낫는 줄(heal)을 빼면 하늘 7의 누운 앓음', A2.bare('lie', 7).sick);
  },
  // 까닭: 누우면 잠드나. 새 처음 기억의 잠 줄
  잠: () => {
    console.log('하늘마다 잠드는 분', A.skies.map((_, i) => A.sleeps(i)).join(' '), '| sleep 이 적힌 줄', lived.body.filter((r) => r.sleep).length, '| 하늘 7 에 누우면 졸림', A.bare('lie', 7).sleepy);
  },
  // 살려 본다: 밤 아홉 시 반, 졸림 70. 잠자리가 있다
  밤잠: () => {
    for (const sleepy of [5, 70, 95]) {
      const w = calmMass(yard({ h: 21.5, sky: { wind: 1, air: { day: 20, night: 16 } }, body: { sleepy, tired: 40 }, more: [{ kind: '옷', at: { p: [-2.4, 0, 0.6] } }] })), o = meter(w);
      let n = 0, first = null; for (let t = 0; t < 420; t += 5) { w.run(300); if (w.own.bodies.read.of(w.k(1)).asleep) { n += 5; first ??= t; } }
      console.log('졸림', sleepy, '| 일곱 시간에 잔 분', n, '처음 잠든 때', first, G(w), acts(w), ms(o));
    }
  },
  // 까닭: 처음 기억에 잠이 있나. 앞 판(df39e19)의 lived.json 에 적혀 있던 줄(침대에 누우면 한 시간에 졸림 -3.75, 밤에 누우면 38분 만에 잠들어 437분)을 어두운 하늘에 도로 넣어 본다
  밤잠앎: () => {
    for (const put of [0, 1]) {
      const mut = (l) => { if (!put) return; const bed = l.look.findIndex((q) => q.like === '침대'); l.body.find((r) => r.b === bed && r.under).l.push({ what: 'sleepy', rate: -3.75, for: 14400 }); for (const r of l.body) if (r.pose === 'lie' && [0, 2, 3, 7].includes(r.sky)) r.sleep = [2280, 26220]; };
      const w = calmMass(yard({ h: 21.5, mut, sky: { wind: 1, air: { day: 20, night: 16 } }, body: { sleepy: 70, tired: 40 }, more: [{ kind: '옷', at: { p: [-2.4, 0, 0.6] } }] }));
      let n = 0, first = null; for (let t = 0; t < 420; t += 5) { w.run(300); if (w.own.bodies.read.of(w.k(1)).asleep) { n += 5; first ??= t; } }
      console.log(put ? '잠의 줄을 도로 넣음' : '지금 처음 기억', '| 일곱 시간에 잔 분', n, '처음 잠든 때', first, G(w), acts(w));
    }
  },
  // 졸림 95 의 밤에 양동이를 몇백 번 쥔다
  양동이: () => {
    const w = calmMass(yard({ h: 21.5, sky: { wind: 1, air: { day: 20, night: 16 } }, body: { sleepy: 95, tired: 40 }, more: [{ kind: '옷', at: { p: [-2.4, 0, 0.6] } }] })), why = {};
    const M = w.bench.minds.get(w.k(1)), j = M.judge; M.judge = () => { const m = M.save(), k = JSON.stringify(m.why); why[k] = (why[k] ?? 0) + 1; return j(); };
    w.run(+(process.argv[3] ?? 420) * 60);
    const D = w.did(1), g = D.filter((d) => name(d) === 'grip:양동이');
    console.log('쥐기', g.length, '안 됨', g.filter((d) => d.no).length, '처음', D.indexOf(g[0]), '번째 몸짓, 끝', D.indexOf(g.at(-1)), '번째', JSON.stringify(g[5]).slice(0, 300)); console.log('까닭', JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4)));
    const i = D.findIndex((d) => name(d) === 'grip:양동이' && d.no); console.log('처음 안 된 때의 앞뒤', D.slice(i - 6, i + 4).map((d) => name(d) + (d.no ? ' 안됨' : '') + ' ' + (d.sec ?? '') + '초 @' + d.at?.map((v) => v.toFixed(2)).join()).join(' · ')); const m = w.mind(1); console.log('안 됐던 것', JSON.stringify(m.fails).slice(0, 400), '| 자세', m.self.pose, '손', JSON.stringify(m.self.hands).slice(0, 200)); console.log('양동이', w.T.all().filter((q) => q.kind === '양동이').map((q) => JSON.stringify(q.at) + w.T.load(q.k)).join());
  },
  // 일어서는 몸. 까닭을 하나씩 바꾼다: 위의 널이 가벼운가 · 매였나(끈의 세기) · 얹힌 것이 있나 · 몸에 바로 얹혔나
  일어서기: () => {
    const post = (z) => [{ kind: '받침', at: { p: [-0.75, 0, z] } }, { kind: '받침', at: { p: [0.75, 0, z] } }],
      run = (n, F, o = {}) => {
        const w = world([man(1, [0, 0, 0], { strong: o.strong ?? 12, at: { pose: 'lie' } })], F, { 1: [[rest(5), { act: { do: 'pose', pose: 'stand' } }], [rest(30)]] }, { more: { kinds: o.kinds, joins: o.joins } });
        const at = (k) => { const q = w.T.at(k, w.own.time.read.now()); return q.p.map((v) => +v.toFixed(2)).join(','); };
        const P = w.T.all().filter((q) => q.kind.startsWith('널') || q.kind === '추'), a = P.map((q) => at(q.k));
        for (let i = 0; i < 200 && w.T.pose(w.k(1)) === 'lie'; i++) w.run(0.1); const b = P.map((q) => { try { return at(q.k); } catch { return '없음'; } }); w.run(20);
        console.log(n, '| 자세', w.T.pose(w.k(1)), '| 널', a.join(' / '), '→ 일어선 그때', b.join(' / '), '→ 끝', P.map((q) => { try { return at(q.k); } catch { return '없음'; } }).join(' / '), '| 조각', w.T.all().filter((q) => q.kind.startsWith('널')).length, '| 다침', JSON.stringify(w.own.bodies.read.of(w.k(1)).wounds));
      };
    const N = (y = 0.4) => ({ kind: '널', at: { p: [0, y, 0] } });
    run('받침 둘 위의 널', [...post(0), N()]);
    run('널 위에 30kg 돌', [...post(0), N(), { kind: '추', at: { p: [0.75, 0.46, 0] } }], { kinds: { 추: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [0.15, 0.15, 0.15], fill: 1 }] } } });
    for (const strong of [3, 12, 60]) run('널 20kg대 · 힘 ' + strong, [...post(0), N()], { strong });
    const 널가 = { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1.5, 0.03, 0.2], fill: 0.25 }] }, 추 = { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1], fill: 1 }] };
    run('10kg 널', [...post(0), { kind: '널가', at: { p: [0, 0.4, 0] } }], { kinds: { 널가 } });
    run('10kg 널 위에 4kg 추', [...post(0), { kind: '널가', at: { p: [0, 0.4, 0] } }, { kind: '추', at: { p: [0.4, 0.46, 0] } }], { kinds: { 널가, 추 } });
    run('10kg 널, 옆 1.2m에 벽', [...post(0), { kind: '널가', at: { p: [0, 0.4, 0] } }, { kind: '벽', at: { p: [0, 0, 1.2] } }], { kinds: { 널가 } });
    run('몸에 바로 얹힌 10kg 널', [{ kind: '널가', at: { p: [0, 0.36, 0] } }], { kinds: { 널가 } });
    run('몸에 바로 얹힌 널', [{ kind: '널', at: { p: [0, 0.36, 0] } }]);
    run('널이 앞뒤로 긴 것', [{ kind: '받침', at: { p: [0, 0, -1.3] } }, { kind: '받침', at: { p: [0, 0, 1.3] } }, { kind: '널길이', at: { p: [0, 0.4, 0] } }], { kinds: { 널길이: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [0.2, 0.03, 1.5] }] } } });
    run('종잇장처럼 얇은 널', [...post(0), { kind: '널얇', at: { p: [0, 0.4, 0] } }], { kinds: { 널얇: { mat: '나무', parts: [{ block: [0, 0.001, 0], h: [1.5, 0.001, 0.2] }] } } });
  },
  // 저장했다 이으면. 땅의 하늘 그대로(바뀌는 하늘), 해 지는 때를 넘긴다. 저장하는 때를 바꿔 가며
  저장: () => {
    const mk = () => calmMass(yard({ h: 16, sky: null, body: { hunger: 40, cold: 20, tired: 30 }, more: [{ kind: '마', at: { p: [1.5, 0, 1] } }, { kind: '마', at: { p: [1.5, 0, 1.3] } }, { kind: '옷', at: { p: [-1.5, 0, 0.5] } }] }));
    const seq = (w) => w.did(1).map((d) => JSON.stringify([d.act, d.n, d.at?.map((v) => +v.toFixed(4))]));
    for (const cut of [1800, 5400, 9000]) {
      const X = mk(); X.run(cut); const s = JSON.parse(JSON.stringify(X.save())), n = X.did(1).length; X.run(12600 - cut);
      const Y = mk(); for (const k in Y.own) if (s.own[k] !== undefined) Y.own[k].load(structuredClone(s.own[k])); for (const [k, m] of s.minds) Y.bench.minds.get(k)?.load(structuredClone(m)); Y.run(12600 - cut);
      const a = seq(X).slice(n), b = seq(Y), i = a.findIndex((v, j) => v !== b[j]), x = X.mind(1), y = Y.mind(1);
      console.log('자른 때', cut, '| 이은 뒤 몸짓', a.length, b.length, i < 0 && a.length === b.length ? '같음' : '다른 첫 자리 ' + i + ' ' + a[i] + ' / ' + b[i], '| 마음 다른 칸', Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).join(' ') || '없음', '| 하늘', JSON.stringify({ ...x.sky, light: x.light }));
    }
  },
  // 외운 값의 열쇠: 하늘의 몫을 천분의 일로 깎아 외운다. 조금 다른 두 하늘을 어느 차례로 보았나로 값이 갈리나
  외움: () => {
    let n = 0, all = 0, big = 0; const seen = new Map();
    for (let light = 0; light <= 1.0001; light += 0.01) for (let wind = 0; wind <= 8; wind++) for (const sun of [0, 1]) { const L = A.skyOf({ ...night, light: Math.round(light * 100) / 100, wind, sun }), key = L.map(([i, w]) => i + ':' + Math.round(w * 1000)).join(), v = mix(L, 'stand', 'cold'); all++; if (seen.has(key) && seen.get(key) !== v) { n++; big = Math.max(big, Math.abs(seen.get(key) - v)); } else seen.set(key, v); }
    console.log('지각할 수 있는 하늘', all, '가운데 같은 열쇠에 다른 값', n, '가장 크게 다른 만큼', big);
  },
  // 하늘이 바뀌면 다시 따진다: 경계에서 오락가락하나. 땅의 하늘 하루
  오락: () => {
    const w = calmMass(yard({ h: 5, sky: null, body: { hunger: 5 }, more: [0, 1, 2, 3].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] } })) })), o = meter(w); let top = null, flips = 0, seen = []; const M = w.bench.minds.get(w.k(1));
    for (let i = 0; i < 900; i++) { w.run(60); const m = w.mind(1); if (!m.sky) continue; const L = A.skyOf({ ...m.sky, light: m.light }); if (top !== null && L[0][0] !== top) { flips++; seen.push(((300 + i) / 60).toFixed(1) + ' ' + top + '→' + L[0][0]); } top = L[0][0]; }
    console.log('열다섯 시간에 닮은 하늘이 바뀐 번', flips, seen.slice(0, 24).join(' · '), '|', ms(o), G(w), acts(w));
  },
  // 사람 번호를 바꿔도 같은가: 똑같은 마당에 열쇠만
  번호: () => {
    const R = [1, 7].map((key) => { const g = ground(); g.rain = '개울물'; const w = calmMass2(home([man(key, [0, 0, 1], { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 60, thirst: 5, tired: 30, sleepy: 40, gut: 0, cold: 20 } })], [{ kind: '침대', at: { p: [-3, 0, 2] } }, ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] } })), { kind: '옷', at: { p: [-1.5, 0, 0.5] } }], { ground: g, start: 17 * 3600, more: { kinds: Object.fromEntries(['마', '개울물', '침대', '옷', '흙', '뒷거름'].map((n) => [n, K.kinds[n]])), mats: B.mats, truth: B.kinds, known: { lived }, top: { stuff: B.stuff, dung: '뒷거름', why: B.why, first: [] } } })); w.run(3 * 3600); return [JSON.stringify(w.did(key).map((d) => [d.act, d.sec])), JSON.stringify(w.mind(key).know), w.did(key).length]; });
    { const a = JSON.parse(R[0][0]), b = JSON.parse(R[1][0]), i = a.findIndex((v, j) => JSON.stringify(v) !== JSON.stringify(b[j])); console.log('갈린 첫 자리', i, JSON.stringify(a.slice(i - 1, i + 2)).slice(0, 330), '/', JSON.stringify(b.slice(i - 1, i + 2)).slice(0, 330)); }
    console.log('번호 1 과 7: 몸짓', R[0][2], R[1][2], R[0][0] === R[1][0] ? '같음' : '다름', '| 배운 것', R[0][1] === R[1][1] ? '같음' : '다름');
  },
  // 까닭: 해가 곧 지나. 옷을 곁에 둔다
  해질녘: () => {
    for (const h of [9, 16.5]) { const w = calmMass(yard({ h, sky: { wind: 3, air: { day: 20, night: 8 } }, body: { sleepy: 5, tired: 10, cold: 0 }, more: [{ kind: '옷', at: { p: [-1.5, 0, 0.5] } }] })); const T = []; for (let i = 0; i < 6; i++) { w.run(3600); const m = w.mind(1); T.push(((h + i + 1) % 24) + '시 추위' + Math.round(m.self.g.cold) + (m.self.asleep ? '잠' : '') + ' ' + m.self.pose + ' 옷' + ((m.self.worn ?? []).length + m.self.hands.filter((q) => q.like === '옷').length)); } console.log(h + '시부터', T.join(' | '), acts(w)); }
  },
  // 까닭: 빛 하나. 같은 밤에 불빛이 비치면
  불빛: () => {
    for (const light of [0.05, 0.3, 0.5, 0.9]) { const L = A.skyOf({ ...night, light }); console.log('밤, 빛', light, '믿는 선 추위', mix(L, 'stand', 'cold').toFixed(1), say(L)); }
  },
  // 까닭: 공기의 온도. 눈에 보이는 하늘은 같다
  온도: () => {
    for (const air of [2, 14, 30]) {
      const w = yard({ h: 11, sky: { wind: 1, air: { day: air, night: air } } }); w.run(5); const m = w.mind(1);
      console.log('공기', air, '도 | 마음의 하늘', JSON.stringify({ ...m.sky, light: m.light }), '믿는 선 추위', mix(A.skyOf({ ...m.sky, light: m.light }), 'stand', 'cold').toFixed(1));
    }
  },
};
const n = process.argv[2];
if (import.meta.url === 'file://' + process.argv[1]) for (const k of n ? [n] : Object.keys(P)) { console.log('== ' + k); await P[k](); }
