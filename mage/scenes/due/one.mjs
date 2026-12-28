// 고쳤다고 적힌 것이 지금도 나오는지 값으로 본다. node scenes/due/one.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { place, body, hurt, now, acts, mind, play, say, r, K, RAW } from './kit.mjs';
import { yard as farm } from '../tmp/kit.mjs';
import { yard, live } from '../../engine/test/yard.js';
import { pose, rest } from '../../engine/test/kit.js';
import { credit } from '../../engine/2-mind/credit.js';
await play({
  '66-1': ['5도에 둔 고기를 한 시간에 몇 분씩 36도로 데우며 열두 시간. 고장: 정각의 온도만 봐서 58분을 데워도 안 데운 것과 같다. 바른 답: 데운 분에 따라 는다. 정각이 들었는지는 상관없다', () => {
    for (const [n, from, min] of [['안 데움', 0, 0], ['정각 빼고 58분', 1, 58], ['정각 앞뒤 4분', 58, 4], ['정각 뒤 4분', 20, 4], ['정각 빼고 30분', 15, 30]]) {
      const w = live(yard('river', { start: 36060, air: { day: 5, night: 5, rain: 0 }, first: [{ kind: '물고기', at: { p: [0, 0, 0] }, s: { dead: 1 } }] }), { plans: {} });
      for (let i = 1; i <= 720; i++) {
        const o = w.all('물고기')[0],
          T = min && (i - from + 60) % 60 < min ? 36 : 5;
        w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), core: T - (o.s.core ?? 0) });
        w.run(60);
      }
      say(n, '| 열두 시간 뒤 상한 만큼과 균', JSON.stringify(r(Object.fromEntries(Object.entries(w.all('물고기')[0].s).filter(([k]) => /rot|germ|spoil|foul|teem|bad/.test(k))), 5)));
    }
  }],
  '58-4': ['처음 기억의 하늘마다: 누우면 한 시간에 앓음이 얼마나 느는 줄 아나. 고장: 저절로 낫는 만큼(heal)이 겪은 앓음을 덮어 여덟 하늘이 모두 -0.786. 바른 답: 겪은 앓음 + 낫는 만큼. 추운 밤은 앓음이 느는 줄 안다', () => {
    const { A } = mind(farm({ H: 0.004 }));
    for (const i of A.skies.keys()) {
      const of = (h) => RAW.body.find((q) => q.pose === 'lie' && q.sky === i && !!q.heal === h)?.l.find((x) => x.what === 'sick')?.rate ?? 0;
      say('하늘', i, '밝기', r(RAW.skies[i].sky.light ?? 0), '| 겪은 앓음', of(false), '+ 낫는 만큼', of(true), '→ 아는 것', r(A.bare('lie', i).sick ?? 0), '| 맞나', Math.abs((A.bare('lie', i).sick ?? 0) - of(false) - of(true)) < 0.01 ? '맞다' : '틀리다');
    }
    for (const night of [0, 16]) {
      const w = place({ h: 22, sky: { wind: 5, air: { day: night, night } }, who: { body: { cold: 60 } }, force: [[pose('lie'), rest(9999)]] });
      w.run(60);
      const a = body(w).sick ?? 0, { A: Q, R, m } = mind(w), think = r(R.bare(m, 'lie', R.sky(m, m.self.p)).sick ?? 0);
      void Q;
      w.run(3600);
      say('밤', night + '도에 맨몸으로 한 시간 누움 | 정말 는 앓음', r((body(w).sick ?? 0) - a), '| 그럴 줄 안 것', think, '| 추위', r(body(w).g.cold, 0));
    }
  }],
  '60-9': ['돌 곁에 한 시간 앉아 있는 동안 까닭 없이 몸이 분마다 조금씩 식는다 · 그대로 · 조금씩 데워진다. 고장: 나빠진 데만 「여기가 그렇다」고 남고 나아진 데는 아무것도 안 남는다. 바른 답: 두 쪽이 거꾸로 남는다. 데워졌던 이는 그 돌 곁이 딴 데보다 나은 줄로 내다본다', () => {
    for (const [g, d] of [['cold', -1], ['cold', 0], ['cold', 1], ['tired', 1], ['tired', 0], ['tired', -1]]) {
      const w = place({ h: 11, sky: { wind: 1, air: { day: 18, night: 18 } }, who: { body: { cold: 50, tired: 50 } }, first: [{ kind: '돌', at: { p: [0.6, 0, 0] } }], force: [[pose('sit'), rest(3700)]] });
      w.run(5);
      const see = () => ((q) => [[0, 0, 0], [0, 0, 5]].map((x) => (q.F.rates(q.m, q.F.world(q.m, q.B.things(q.m)), x, 'sit', q.R.sky(q.m, x))[g] ?? 0) * 60))(mind(w)),
        q0 = mind(w), a = see(), c0 = w.mind(1).self.g[g], stone = q0.B.about(q0.m, { ...q0.m.self, act: null }).map(([k]) => k).find((k) => /^n /.test(k) && q0.A.looks[q0.A.base(+k.split(' ')[1])].like === '돌');
      for (let i = 0; i < 61; i++) {
        w.run(60);
        /* 0.6 만큼씩. 추위는 몸이 지닌 열에서 읽으므로 몸을 데우고 식힌다 */ if (d && g === 'cold') w.own.things.do.turn(w.k(1), { heat: 0.03 * d, core: 0.03 * d });
        if (d && g !== 'cold') w.own.bodies.do.need(w.k(1), { [g]: Math.max(-body(w).g[g], 0.6 * d) });
      }
      const b = see(), know = mind(w).m.know;
      say(g === 'cold' ? '추위' : '지침', d === 0 ? '그대로' : (d < 0) === (g === 'cold') ? '나빠짐' : '나아짐', '|', r(c0, 0), '→', r(w.mind(1).self.g[g], 0), '| 앉아 있으면 한 시간에 달라질 줄 아는 만큼: 돌 곁', r(a[0], 1), '→', r(b[0], 1), '· 5m 떨어진 데', r(a[1], 1), '→', r(b[1], 1), '| 돌에게 돌린 것', know[stone]?.[g] ?? 0, '| 앉아 있기에', JSON.stringify(Object.fromEntries(Object.entries(know).filter(([k, e]) => /^p sit/.test(k) && e[g] !== undefined).map(([k, e]) => [k, e[g]]))));
    }
  }],
  '60-9나': ['배김 60인 이가 처음 보는 화로 곁에 두 시간 앉아 있는다. 까닭 없이 배긴 것이 분마다 0.6씩 풀린다 · 여느 때대로다. 바른 답: 풀렸던 이는 화로 곁이 딴 데보다 덜 배기는 데인 줄 안다', () => {
    for (const d of [-0.6, 0]) {
      const w = place({ h: 9, sky: { wind: 0, air: { day: 22, night: 22 } }, pick: ['화로'], who: { body: { tired: 5 } }, first: [{ kind: '화로', at: { p: [0.9, 0, 0] } }], force: [[pose('sit'), rest(7200)]] }), g = () => r(body(w).g.sore ?? 0, 0);
      w.own.bodies.do.need(w.k(1), { sore: 60 });
      for (let i = 0; i < 119; i++) { w.run(60); if (d) w.own.bodies.do.need(w.k(1), { sore: Math.max(-(body(w).g.sore ?? 0), d) }); }
      const q = mind(w), T = q.F.world(q.m, q.B.things(q.m)), S = (x) => (q.F.rates(q.m, T, x, 'sit', q.R.sky(q.m, x)).sore ?? 0) * 60;
      say(d ? '풀렸다' : '여느 때', '| 배김 60 →', g(), '| 한 시간에 배길 줄 아는 만큼: 화로 곁', r(S([0, 0, 0]), 1), '· 5m 떨어진 데', r(S([0, 0, 5]), 1), '| 곁의 것에 돌린 것', JSON.stringify(Object.fromEntries(Object.entries(q.m.know).filter(([k, e]) => /^(l )?n /.test(k) && e.sore).map(([k, e]) => [k, e.sore]))));
    }
  }],
  '59-9': ['나물 포기를 한 분 누른다. 고장: 1kg에 깔리나 600kg에 깔리나 같다. 바른 답: 무거울수록, 좁게 디딜수록 더 꺾인다', () => {
    const pressed = (h, kg, parts = [{ block: [0, 0.1, 0], h: [h, 0.1, h] }]) => {
        const w = live(yard('river', { start: 36060, first: [{ kind: '짐', at: { p: [0, 0, 0] } }], kinds: { 짐: [{ mat: '돌', parts, fill: 1 }, {}] }, plants: [{ kind: '나물 포기', p: [0, 0, 0], t: {} }] }), { plans: {} }), o = w.all('짐')[0], F = w.T.kg(o.k), put = (a, b) => w.bench.sub.submit([['things.move', o.k, 1, a, b]], 0);
        w.own.things.do.shape(o.k, parts.map((p) => ({ ...p, fill: kg / F })));
        put(o.at, { p: [6, 0, 6] });
        put({ p: [6, 0, 6] }, { p: [0, 0, 0] });
        w.run(60);
        put(w.all('짐')[0].at, { p: [6, 0, 6] });
        w.run(1);
        return r(w.own.growth.read.all()[0].live, 3);
      }, leg = [{ block: [0, 0.2, 0], h: [0.05, 0.2, 0.05] }, { block: [0, 0.45, 0], h: [0.4, 0.05, 0.4] }];
    say('바닥 40cm 네모 | 남은 풀', [1, 60, 300, 600, 1500].map((kg) => kg + 'kg ' + pressed(0.2, kg)).join(' · '), '| 80kg인데 발이 10cm', pressed(0, 80, leg), '발이 80cm', pressed(0.4, 80));
  }],
  '63-6': ['1분에 100이 나빠졌고 그때 새로 있던 것은 하나. 고장: 숨만 0을 배우고 놀라지도 않는다. 바른 답: 다침 · 추위와 비슷하게 배운다. 그다음, 정말 물속에 눕혀 숨이 막힌 사람이 무엇을 배우나', () => {
    const { A } = mind(farm({ H: 0.004 })), idle = {};
    for (const p of ['stand', 'sit', 'lie']) for (const i of A.skies.keys()) for (const [g, v] of Object.entries(A.bare(p, i))) idle[g] = [Math.max(idle[g]?.[0] ?? 0, v), Math.max(idle[g]?.[1] ?? 0, -v)];
    for (const g of ['hurt', 'cold', 'breath']) {
      const { know, shock } = credit([{ key: '새것', x: 1 / 60, b: {}, n: {}, one: 1 }], { [g]: 0 }, { [g]: 100 }, { h: 1 / 60, idle, doubt: 0.6 });
      say(g, '| 저절로 한 시간에 [느는, 주는]', JSON.stringify(r(idle[g] ?? [0, 0])), '| 100 가운데 그것 탓', r((know[0]?.[2] ?? 0) / 60, 1), '| 놀랐나', shock);
    }
    const w = place({ h: 12, water: 1, who: { p: [2, -0.6, 0], body: { thirst: 5 } }, sky: { air: { day: 24, night: 24 } }, force: [[pose('lie'), rest(40)]] }), L = [];
    let top = 0;
    for (let t = 0; t < 180; t += 5) { w.run(5); const b = w.bench.sense.near(w.k(1)).self.g.breath ?? 0; top = Math.max(top, b); L.push(Math.round(b)); }
    const m = w.mind(1);
    say('물에 눕힘 | 5초마다 숨 막힘', L.slice(0, 16).join(' '), '… 가장 큰 것', r(top, 0), '| 숨에 대해 배운 것', JSON.stringify(Object.fromEntries(Object.entries(m.know).filter(([, e]) => e.breath).map(([k, e]) => [k, e.breath]))), '| 산 채인가', body(w).alive, '|', w.did(1).slice(0, 26).map((d) => `${now(w) - 180 <= d.t ? r(d.t - now(w) + 180, 0) + '초 ' : ''}${d.do}${d.act.pose ? ':' + d.act.pose : ''}${d.no ? '!' + d.no : ''}`).join(' '));
  }],
  'V-2': ['익은 마를 5m 밖에서 거칠게 본다. 모습에는 얼마나 거칠게 봤나(r 4)가 함께 온다. 짝: 그 r만 지운 같은 모습. 바른 답: 거칠게 본 것은 모습이 아니다. 둘 다 배를 채울 줄 안다', () => {
    const w = farm({ H: 0.05, h: 9, n: 5 }), { m, B: T, R, A } = mind(w);
    for (const s of T.things(m)) if (s.like === '마' && s.look?.r) {
      const { r: far, ...look } = s.look, i = A.kin({ like: '마', n: 1, look }).i, e = (k) => r(R.eats(m, k)?.hunger ?? 0, 1);
      say('온 모습', JSON.stringify({ hue: s.look.hue, thin: s.look.thin, smell: s.look.smell, r: far }), '| 닮은 만큼', r(R.akin(m, s.kin)), '하나에 배고픔', e(s.kin), '| r을 지우면', r(R.akin(m, i)), e(i));
    }
  }],
  '55-4': ['55cm 물에 20초 · 40초 누웠다가 제가 고르게 둔 사람. 고장: 일어선 채로 1분 동안 스무 번 다시 일어선다. 바른 답: 한 번 일어서고, 머리가 나온 그때 숨이 트인 줄 안다', () => {
    for (const lie of [20, 40]) {
      const w = place({ h: 12, water: 1, who: { p: [2, -0.6, 0] }, sky: { air: { day: 24, night: 24 } }, force: [[pose('lie'), rest(lie)]] }), L = [];
      for (let i = 3; i <= 180; i += 3) { w.run(3); const m = w.mind(1), v = `${['물 밖', '뜬 줄', '잠긴 줄'][m.deep]} ${m.self.pose === 'stand' ? '섬' : '누움'} 숨 ${Math.round(m.self.g.breath)}`; if (L.at(-1)?.[1] !== v) L.push([i, v]); }
      say('누운 초', lie, '| 3분에 일어선 수', w.did(1).filter((d) => d.act.pose === 'stand').length, '|', L.map(([i, v]) => i + '초 ' + v).join(' · '));
    }
  }],
  '하루-5': ['시험 마당에 익은 마 다섯과 날마 다섯을 놓는다. 고장: 익은 마에 익은 속이 안 들어가 모두 날마다. 바른 답: 다섯은 익은 속(set 1), 다섯은 날것. 배고픈 이의 눈에도 두 가지로 보인다', () => {
    const w = farm({ H: 0.05, h: 9, n: 5 }), Y = w.T.all().filter((o) => o.kind === '마'), { m, B: T, A, R } = mind(w);
    for (const s of T.things(m)) if (s.like === '마') say('  아는 마', r(s.p, 1).join(), '모습', JSON.stringify(s.look ?? {}).slice(0, 90), '| 하나에 배고픔', r(R.eats(m, s.kin)?.hunger ?? 0, 1), '| 겪은 것과 닮은 만큼', r(A.of?.(s.kin)?.sure ?? R.akin(m, s.kin)));
    say('놓인 마', Y.length, '| 익은 속', Y.filter((o) => o.s.set === 1).length, '날것', Y.filter((o) => !o.s.set).length, '| 익은 것의 속', JSON.stringify(r(Y.find((o) => o.s.set)?.s ?? {})));
  }],
});
void K; void hurt;
