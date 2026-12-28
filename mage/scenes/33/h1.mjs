// 참값만 바꾸기: 겉으로 같아 보이는데 속만 다르면 고르는 것이 같아야 한다
import { go } from './s.js';
const act = (w) => JSON.stringify([w.acts[1].map((a) => [a.t, a.why]), w.said.filter((s) => s.by === 1).map((s) => [s.t, s.c.s])]);
const a = go({ sec: 300, d: 320, tired: 97 }), b = go({ sec: 0, d: 320, tired: 97 });
b.run(100); b.own.bodies.do.die(b.k(0), b.own.time.read.now(), '몸이 씀'); b.run(200);
console.log('잠긴 뒤 숨졌나(속만 다름) 곁의 이가 같은가', act(a) === act(b));
if (act(a) !== act(b)) console.log(act(a).slice(0, 500), '\n', act(b).slice(0, 500));
for (const [x, y] of [[20, 60], [60, 84]]) { const p = go({ sec: 200, tired: x, hold: 200 }), q = go({ sec: 200, tired: y - 0, hold: 200 }); console.log('떠 있는 이의 지침', x, y, '곁의 이 같은가', act(p) === act(q)); }
const s = go({ sec: 300, v: { mate: undefined, strong: 5 } }), u = go({ sec: 300, v: { mate: undefined, strong: 14 } }); console.log('빠진 이의 힘만 바꿈', act(s) === act(u));
