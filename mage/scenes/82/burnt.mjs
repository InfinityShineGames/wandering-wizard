// 뜨거운 줄 모르는 돌을 쥐었다가 덴 사람은 닮은 돌을 덜 만지나. 짝: 그 돌이 식어 있던 사람 · 안 닮은 것(마) · 돌을 늘 만지고 산 사람(old). node scenes/82/burnt.mjs
import { yard } from '../tmp/kit.mjs';
const KIN = { 돌: 34, 마: 0 }, B1 = (w, n) => KIN[n];
export const burnt = (heat, { other = '돌', old = 0, sec = 600 } = {}) => {
  const w = yard({ H: 0, h: 10, n: 0, x: 60, /* 돌에 닿아 본 적이 없다 */ mut: (l) => { const i = l.look.flatMap((q, j) => (q.like === '돌' ? [j] : [])); if (!old) l.body = l.body.filter((r) => !i.includes(r.b)); },
    who: [{ at: {}, p: [0, 0, 0], body: { hunger: 0, thirst: 50, tired: 0, sleepy: 0 } }],
    force: { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.6], like: '돌' }, n: 1 } }, { act: { do: 'rest' }, for: 20 }]] },
    more: [{ kind: '돌', at: { p: [0, 0, 0.6] } }, { kind: other, at: { p: [1.5, 0, -1] } }] });
  const T = w.own.things.read, [A, O] = T.all().filter((o) => o.at.p && ['돌', other].includes(o.kind)), k = w.k(1), now = () => w.own.time.read.now();
  if (heat) w.own.things.do.turn(A.k, { heat });
  w.run(18);
  const m = w.mind(1), wounds = { ...w.own.bodies.read.of(k).wounds }, did = w.did(1).length;
  /* 그 뒤에 그런 것에 몸을 대면 목이 풀린다고 알게 한다: 덴 이도 안 덴 이도 만질 까닭이 같다 */ const [i, j] = [B1(w, '돌'), B1(w, other)], hurt = m.know[`n ${i} 0`]?.hurt ?? 0;
  m.know[`n ${j} 0`] = { ...m.know[`n ${j} 0`], thirst: -120 }; m.kv++; m.next = m.t + 1;
  if (!T.of(A.k).at.hand) w.own.things.do.turn(A.k, { heat: 20 - (heat || 20) });
  let near = 0;
  for (let t = 0; t < sec; t += 5) { w.run(5); const p = T.at(k, now()).p, F = T.boxes(O.k, now()); if (T.of(O.k).at.hand || F.some((b) => Math.hypot(Math.max(0, Math.abs(p[0] - b.c[0]) - b.h[0]), Math.max(0, Math.abs(p[2] - b.c[2]) - b.h[2])) < 0.3)) near += 5; }
  return { hurt, near, more: w.did(1).slice(did).map((d) => (d.how ?? d.do) + (d.act.what?.like ?? d.act.pose ?? '') + (d.no ? '!' : '')).join(' ').slice(0, 160), wounds, know: Object.fromEntries(Object.entries(m.know).filter(([q, e]) => /^(n|u|c) /.test(q) && e.hurt).map(([q, e]) => [q, e.hurt])), held: T.held(k).length, did: w.did(1).map((d) => (d.how ?? d.do) + (d.act.what?.like ?? '') + (d.no ? '!' : '')).join(' ') };
};
if (process.argv[1].endsWith('burnt.mjs')) for (const o of [{}, { old: 1 }, { other: '마' }]) for (const h of [0, 300, 600, 900]) console.log(h, JSON.stringify(o), JSON.stringify(burnt(h, o)));
