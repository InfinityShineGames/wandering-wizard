// 검토 69(대원칙) 2의 짝: 지각이 마음에 건네는 값의 결. node scenes/69/sense.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 흔듦: 살고 있는 사람의 어느 때를 잡아, 지각 한 칸만 사람이 못 느낄 만큼 바꿔 같은 마음에 다시 묻는다. 값(win)과 고름이 달라지면 그만큼 잘게 받는 것이다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const r = (v, n = 2) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v), say = (...a) => console.log(' ', ...a);
const start = (o = {}) => { const w = yard({ n: 6, x: 5, h: 8, H: 0, ...o }), k = w.k(1); return { w, k, M: w.bench.minds.get(k), S: w.bench.sense }; };
// 같은 마음에 near 와 round 를 건네고 다시 고르게 한다. mut(near, round) 이 지각 한 칸을 바꾼다
const ask = ({ M }, s, v, u, mut = () => {}) => {
  M.load(structuredClone(s));
  const a = structuredClone(v), b = structuredClone(u);
  mut(a, b);
  a.self.act = null; a.did = [];
  M.receive(a); M.receive(b);
  const m = M.save(); m.doing = null; m.why = { done: 1 };
  const g = M.judge(), c = compared.get(M.save()) ?? compared.get(m);
  const L = (c?.L ?? []).map((o) => ({ n: o.what + ' ' + JSON.stringify(o.key), D: o.D, at: o.at, l: o.loss?.(o.D ?? 0) }));
  return { why: g.why + ' ' + JSON.stringify((c?.L ?? [])[0]?.key ?? {}), acts: JSON.stringify(g.acts), at: JSON.stringify((c?.L ?? [])[0]?.at), L };
};
const P = {
  두더미: ['배고픈 사람의 양쪽 똑같은 거리에 똑같은 마가 하나씩 있다. 한쪽만 1cm, 2cm 멀리. 짐작: 1cm만 달라도 늘 가까운 쪽으로 간다', async () => {
    for (const [a, b] of [[0, 0], [0.01, 0], [0, 0.01], [0.02, 0], [0, 0.02]]) {
      const z = 3, x = start({ food: [], who: { p: [0, 0, 0], body: { hunger: 60, thirst: 5 }, at: { bed: 0, dir: [0, 1] } }, more: [{ kind: '익은 마', at: { p: [-2 - a, 0, z] } }, { kind: '익은 마', at: { p: [2 + b, 0, z] } }] });
      const s = structuredClone(x.M.save()), q = ask(x, s, x.S.near(x.k), x.S.round(x.k));
      say('왼쪽', r(-2 - a), '오른쪽', r(2 + b), '| 고른 것', q.why, q.at);
    }
  }],
  두물통: ['목마른 사람의 양쪽 같은 거리에 물 든 양동이. 물의 양만 5.00과 5.05kg. 짐작: 고름은 안 달라지나 값은 달라진다', async () => {
    for (const [a, b] of [[5, 5], [5.05, 5], [5, 5.05], [0.3, 0.32]]) {
      const x = start({ food: [], x: 7, who: { p: [0, 0, 0], body: { hunger: 5, thirst: 60 }, at: { bed: 0, dir: [0, 1] } }, more: [{ kind: '양동이', at: { p: [-1.5, 0, 2] } }, { kind: '양동이', at: { p: [1.5, 0, 2] } }] });
      const s = structuredClone(x.M.save()), V = x.S.near(x.k), U = x.S.round(x.k);
      const q = ask(x, s, V, U, (v, u) => { const L = u.things.filter((o) => (o.i !== undefined)); let i = 0; for (const o of L) if (o.look && o.i !== undefined || true) { if (o.i >= 2 && i < 2) o.look = { in: [{ like: '개울물', n: i++ ? b : a }] }; } });
      say(a, b, '| 고른 것', q.why, q.at, '| 견준 것', q.L.slice(0, 3).map((o) => o.n + ' ' + r(o.D, 3)).join(' ; '));
    }
  }],
  번호: ['침대와 양동이를 같은 자리의 똑같은 것으로 바꿔치기한다(모습 · 자리 · 무게가 같다). 짐작: 지각이 번호로 온 것이 아니게 되어, 눈이 못 가르는데 마음은 가른다', async () => {
    const x = start({ who: { p: [0, 0, 0], body: { sleepy: 70, tired: 40 }, at: { bed: 0, dir: [0, 1] } } }), t = x.w.own.time.read.now(), A = x.S.round(x.k).things.filter((o) => o.i !== undefined && o.i < 2);
    const s = structuredClone(x.M.save()), q0 = ask(x, s, x.S.near(x.k), x.S.round(x.k));
    for (const kind of ['침대', '양동이']) {
      const o = x.w.T.all().find((o) => o.kind === kind), p = x.w.T.at(o.k, t);
      x.w.bench.sub.submit([['things.lose', o.k, o.n, o.at], ['things.gain', { kind, n: 1, s: { ...o.s } }, { p: [...p.p], q: [...p.q] }]], 0, '검토');
    }
    x.w.run(1);
    const B = x.S.round(x.k).things.filter((o) => ['침대', '양동이'].includes(o.like) || o.i < 2);
    say('바꾸기 앞의 지각', JSON.stringify(A)); say('바꾼 뒤의 지각', JSON.stringify(B).slice(0, 400));
    const q1 = ask(x, s, x.S.near(x.k), x.S.round(x.k)), m = x.M.save();
    say('앞의 고름', q0.why, q0.at, '| 뒤의 고름', q1.why, q1.at, '| 마음이 제 침대를', 'bed ' + m.bed, 'on ' + m.on[m.bed], '없어진 때', m.gone[m.bed]);
  }],
  흔듦: ['한 사람이 아침부터 두 시간을 산다. 5분마다 지각 한 칸만 조금 흔들어 다시 묻는다. 짐작: 느낌 0.1과 자리 1cm로 값이 늘 달라지고, 고름도 열에 하나쯤 바뀐다', async () => {
    const x = start({ who: { p: [0, 0, 0], body: { hunger: 35, thirst: 30, tired: 15, sleepy: 10 }, at: { bed: 0, dir: [0, 1] } }, more: [{ kind: '나뭇가지', at: { p: [1, 0, 2] } }] });
    const near = (f) => (v) => f(v), things = (f) => (v, u) => u.things.forEach(f);
    const W = {
      '그대로': () => {},
      '배고픔 +0.1': near((v) => (v.self.g.hunger += 0.1)),
      '목마름 +0.1': near((v) => (v.self.g.thirst += 0.1)),
      '배김 +0.1': near((v) => (v.self.g.sore = (v.self.g.sore ?? 0) + 0.1)),
      '추위 +0.1': near((v) => (v.self.g.cold += 0.1)),
      '앓음 +1': near((v) => (v.self.sick += 1)),
      '몸통의 상처 0.3': near((v) => (v.self.wounds = { ...v.self.wounds, body: 0.3 })),
      '제 자리 1cm': near((v) => (v.self.p = [v.self.p[0] + 0.01, v.self.p[1], v.self.p[2]])),
      '물건 자리 1cm': things((o) => o.p && (o.p = [o.p[0] + 0.01, o.p[1], o.p[2]])),
      '속의 물 +0.01kg': things((o) => o.look?.in?.forEach((q) => (q.n += 0.01))),
      '젖은 만큼 +0.01': things((o) => o.look && o.look.wet && (o.look.wet += 0.01)),
      '찬 배 +0.01': near((v) => (v.self.belly += 0.01)),
      '공기 1% ': near((v) => v.weather && (v.weather.chill *= 1.01)),
    }, C = Object.fromEntries(Object.keys(W).map((n) => [n, { n: 0, pick: 0, val: 0, ex: null }]));
    for (let i = 0; i < 16; i++) {
      x.w.run(300);
      if (x.w.own.bodies.read.of(x.k).asleep) continue;
      const s = structuredClone(x.M.save()), v = x.S.near(x.k), u = x.S.round(x.k), a = ask(x, s, v, u);
      for (const n in W) {
        const b = ask(x, s, v, u, W[n]), c = C[n], sum = (q) => JSON.stringify(q.L.map((o) => [o.n, r(o.D, 6), r(o.l, 6)]));
        c.n++;
        if (sum(a) !== sum(b)) c.val++;
        if (a.why !== b.why) (c.pick++, (c.ex ??= a.why + ' → ' + b.why));
      }
      x.M.load(s);
    }
    for (const n in C) say(n, '| 물은 때', C[n].n, '| 견준 값이 달라짐', C[n].val, '| 고름이 바뀜', C[n].pick, C[n].ex ?? '');
  }],
};
P.목마름 = ['할 일이 없는 사람의 목마름만 0, 0.1, 0.5, 1, 3, 8로 바꿔 묻는다(다른 느낌은 0, 배는 반쯤 참). 양을 구간으로 안다면 0과 1은 같은 고름이어야 한다. 짐작: 0에서는 쉬고 0.1부터 먹거나 마시러 나선다', async () => {
  for (const food of [['마'], []]) {
    const x = start({ food, h: 14, who: { p: [0, 0, 0], body: { hunger: 0, thirst: 0, tired: 0, sleepy: 0 }, at: { bed: 0, dir: [0, 1] } } });
    x.w.run(60);
    const s = structuredClone(x.M.save()), v = x.S.near(x.k), u = x.S.round(x.k);
    for (const t of [0, 0.1, 0.2, 0.5, 1, 3, 8]) { const q = ask(x, s, v, u, (a) => { for (const g in a.self.g) a.self.g[g] = 0; a.self.g.thirst = t; a.self.belly = 0.5; }); say(food[0] ?? '먹을 것 없음', '목마름', t, '| 고른 것', q.why, q.at ?? '', '|', q.acts.slice(0, 160)); }
    x.M.load(s);
  }
}];
const want = process.argv.slice(2);
for (const [n, [t, f]] of Object.entries(P)) {
  if (want.length && !want.some((x) => n.includes(x))) continue;
  console.log('\n[' + n + '] ' + t);
  try { await f(); } catch (e) { console.log('  멈춤:', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')); }
}
