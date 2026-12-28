// 카드 112 · 122 · 147 을 진짜 엔진 길로 다시 본다. node scenes/laws/a6b.mjs <번호>
import { weather0 } from './a6w.mjs';
import { man, rest, grip, world } from '../../engine/test/kit.js';
import { ground, scene } from '../../engine/test/kit4.js';
import { live } from '../../engine/test/live.js';
import { home } from '../../engine/test/home.js';
import fs from 'node:fs';
const N = process.argv[2], r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d, out = (...x) => console.log(x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('  '));
if (N === '112') for (const n of ['brook', 'river', 'hill', 'sky']) out(n, weather0(n, 365));
if (N === '122') {
  const w = scene([{ kind: '그릇', at: { p: [0, 0, 0.4] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([0, 0, 0.4], '그릇'), rest(1e6)]] }, more: { top: { first: [{ s: { heat: 300 } }] } } });
  w.run(240);
  const L = w.log[1].flatMap((v) => (v.felt ?? []).filter((f) => f.what === 'pain' || f.what === 'hit').map((f) => [v.t, f.what, f.where, f.n]));
  out('300도 그릇을 쥐고 4분. 느낀 것', L, '받은 수', w.log[1].length, '상처', w.own.bodies.read.of(w.k(1)).wounds);
}
if (N === '147') {
  const lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
  for (const tall of [1.7, 1.9]) {
    const deep = (x) => x > -3, G = ground((x) => (deep(x) ? -250 : 0), (x) => (deep(x) ? 245 : 0)),
      w = home([man(1, [2, -2.5, 0], { tall, body: { hunger: 10, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [], { ground: G, start: 36000, more: { known: { lived } } });
    const B = [];
    for (let i = 0; i < 30; i++) { w.run(6); const s = w.bench.sense.near(w.k(1)).self; B.push(s.g.breath); }
    const m = w.mind(1);
    out('키', tall, '숨', B, '간 데', w.at(1).map((v) => r(v)), '숨 이야기가 든 기억', Object.fromEntries(Object.entries(m.know ?? {}).filter(([, e]) => e && e.breath !== undefined).map(([k, e]) => [k, r(e.breath)])), '까닭 모를', m.odd);
  }
}
if (N === '147b') { /* 못 뜨는 사람이 키보다 깊은 못에 서 있다. 3m 옆이 뭍 */
  const lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
  const deep = (x) => x > -1, G = ground((x) => (deep(x) ? -180 : x > -3 ? -60 : 0), (x) => (deep(x) ? 175 : x > -3 ? 55 : 0)),
    w = home([man(1, [1, -1.8, 0], { tall: 1.7, body: { hunger: 10, thirst: 5, tired: 99, sleepy: 5, gut: 0 } })], [], { ground: G, start: 36000, more: { known: { lived } } }), B = [];
  for (let i = 0; i < 30; i++) { w.run(10); const b = w.own.bodies.read.of(w.k(1)); if (!b.alive) { B.push('숨짐'); break; } B.push([w.bench.sense.near(w.k(1)).self.g.breath, ...w.at(1).slice(0, 2).map((v) => r(v))]); }
  out('못 뜨는 사람 10초마다 [숨, x, y]', B);
}
