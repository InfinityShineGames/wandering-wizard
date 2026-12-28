// 어림의 두 카드를 깨 본다: 느낌은 여덟 칸(gist.js feel), 양은 제 배에 대어(marks.js much). 명사마다 열 배와 십분의 일, 없음 · 하나 · 여럿, 적은 적 없는 장면 셋. node scenes/sight/broke.mjs [느낌|양]
import { man, rest, tub } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const T = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 },
  kinds = { 솥: { mat: '쇠', holds: 400, opens: 1, parts: tub([0.4, 0.15, 0.4], 0.01) }, 콩: { mat: '날것', parts: [{ block: [0, 0.005, 0], h: [0.005, 0.005, 0.005] }] }, 흙더미: { mat: '흙', flows: 1 }, 알: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] }, 보따리: { mat: '천', parts: [{ block: [0, 0.15, 0], h: [0.15, 0.15, 0.15] }] } },
  world = (first, { who = {}, hour = 11, others = [], plans, sec = 1, set } = {}) => {
    const w = scene(first, { sky: { wind: 1 }, people: [man(1, [0, 0, 0], { body: T, ...who }), ...others], plans: { 1: [plans ?? [rest(1e6)]], 2: [[rest(1e6)]] }, more: { kinds, top: { start: hour * 3600 } } });
    set?.(w, w.k(1));
    w.run(sec);
    return w;
  },
  near = (w) => w.bench.sense.near(w.k(1)).self,
  round = (w) => w.bench.sense.round(w.k(1)),
  say = (n, L) => console.log(n + ' |', L.map(([a, b]) => `${a} → ${typeof b === 'object' ? JSON.stringify(b) : b}`).join(' · '));
const P = {
  느낌: () => {
    const thirst = (v, who = {}) => near(world([], { who: { ...who, body: { ...T, thirst: v } } })).g.thirst;
    say('목마름을 십분의 일에서 열 배로', [0, 0.4, 4, 6, 7, 18, 19, 40, 94, 100].map((v) => [v, thirst(v)]));
    say('같은 모자람 40, 몸이 열 배', [[6.3, 0.8], [63, 1.7], [630, 3.6]].map(([kg, tall]) => [kg + 'kg', thirst(40, { kg, tall })]));
    say('느낌이 하나 · 셋 · 여섯 함께', [['thirst'], ['thirst', 'hunger', 'tired'], ['thirst', 'hunger', 'tired', 'cold', 'sore', 'dirt']].map((L) => [L.length, ((g) => L.map((n) => g[n]))(near(world([], { who: { body: { ...T, ...Object.fromEntries(L.map((n) => [n, 40])) } } })).g)]));
    const load = (n, strong) => near(world([{ kind: '알', n, at: { p: [0.5, 0, 0] } }], { who: { strong }, set: (w, k) => n && w.own.things.do.move(w.T.all().find((o) => o.kind === '알').k, n, w.T.all().find((o) => o.kind === '알').at, { back: k }, 0) })).load;
    say('힘 0.5 · 5 · 50 인 이가 같은 돌 하나를 진다', [0.5, 5, 50].map((s) => [s, load(1, s)]));
    say('지지 않음 · 하나 · 열', [0, 1, 10].map((n) => [n, n ? load(n, 5) : near(world([])).load]));
    // 적은 적 없는 장면 셋
    const w = world([], { who: { body: { ...T, thirst: 0 } } }), L = [];
    for (let m = 1, was = near(w).g.thirst; m <= 600; m++) {
      w.run(60);
      const now = near(w).g.thirst;
      if (now !== was) L.push([m + '분', now]);
      was = now;
    }
    say('목마르지 않던 사람이 열 시간을 앉아 있으면 언제 아나', L);
    say('배를 조금씩 채운다. 찬 만큼', [0, 0.1, 0.5, 1, 1.5].map((n) => [n + 'kg', near(world([], { set: (w, k) => n && w.own.things.do.gain({ kind: '흙더미', n, s: {} }, { gut: k }, 999) })).belly]));
    say('젖은 몸', [0, 0.02, 0.05, 0.2, 0.9].map((v) => [v, near(world([], { set: (w, k) => w.own.things.do.turn(k, { wet: v }) })).wet]));
  },
  양: () => {
    const pot = (n, { who, z = 1.2, hour, kind = '국' } = {}) => ((q) => q?.look?.in?.find((o) => o.like === kind)?.n ?? (q?.look?.in ? 1 : q?.look?.deep ? '속이 안 보임' : q ? '빔' : '솥이 안 보임'))(round(world([{ kind: '솥', at: { p: [0, 0, z] } }, ...(n ? [{ kind, n, at: { in: 0 } }] : [])], { who, hour })).things.find((o) => o.i === 0));
    say('국을 열 배와 십분의 일로', [0, 0.06, 0.6, 5.9, 6, 7.5, 60].map((n) => [n + 'kg', pot(n)]));
    say('같은 국 6kg, 몸이 열 배', [[6.3, 0.8], [63, 1.7], [630, 3.6]].map(([kg, tall]) => [kg + 'kg', pot(6, { who: { kg, tall } })]));
    say('같은 국 6kg, 멀리', [0.5, 1.2, 2.5, 5, 12].map((z) => [z + 'm', pot(6, { z })]));
    say('같은 국 6kg, 어두워지면', [11, 18, 23].map((hour) => [hour + '시', pot(6, { hour })]));
    const heap = (n, z = 1, kind = '콩') => ((v) => (v.length ? (v[0].look?.n ?? v[0].look?.look?.n ?? 1) : '안 보임'))(round(world([{ kind, n, at: { p: [0, 0, z] } }, { kind: '알', at: { p: [3, 0, 3] } }])).things.filter((o) => o.i === 0));
    say('콩 하나 · 넷 · 다섯 · 마흔 · 사백', [1, 4, 5, 39, 40, 400].map((n) => [n, heap(n)]));
    say('돌 넷과 마흔, 1m 와 8m', [[4, 1], [40, 1], [4, 8], [40, 8]].map(([n, z]) => [n + '개 ' + z + 'm', heap(n, z, '알')]));
    // 적은 적 없는 장면 셋
    const wash = (n) => ((q) => q.hands[0]?.in?.[0]?.n ?? '빔')(near(world([{ kind: '솥', at: { p: [0.5, 0, 0] } }, { kind: '물', n, at: { in: 0 } }], { who: { strong: 80 }, set: (w, k) => ((o) => w.own.things.do.move(o.k, 1, o.at, { hand: [k] }, 0))(w.T.all().find((o) => o.kind === '솥')) })));
    say('물 든 솥을 눈감고도 쥐어서 안다', [1, 3, 3.1, 30].map((n) => [n + 'kg', wash(n)]));
    say('마당의 흙더미를 어른과 아이가', [[18, 1.1], [63, 1.7]].map(([kg, tall]) => [kg + 'kg', ((q) => q?.look?.n ?? 1)(round(world([{ kind: '흙더미', n: 50, at: { p: [0, 0, 2] } }], { who: { kg, tall } })).things.find((o) => o.i === 0))]));
    say('이웃이 안은 콩 한 더미', [3, 30, 300].map((n) => [n, ((q) => q?.hands[0]?.n ?? 1)(round(world([{ kind: '콩', n, at: { p: [1, 0, 1] } }], { others: [man(2, [0, 0, 2], { body: T })], set: (w) => ((o) => w.own.things.do.move(o.k, n, o.at, { hand: [w.k(2)] }, 0))(w.T.all().find((o) => o.kind === '콩')) })).people[0])]));
  },
};
for (const n of process.argv[2] ? [process.argv[2]] : Object.keys(P)) console.log('## ' + n), P[n]();
