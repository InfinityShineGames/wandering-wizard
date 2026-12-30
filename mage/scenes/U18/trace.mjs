// 저장한 순간부터 초마다 이 사람의 자리 · 자세 · 데임 · 하는 일. node scenes/U18/trace.mjs <저장.save> <몇 초> [몇 초부터 적나]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { yard } from '../tmp/kit.mjs';
const [f, n = 600, from = 0] = process.argv.slice(2),
  old = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))),
  w = yard({ n: 12, food: ['마', '마'], H: 0, h: 6, saved: old.world, x: 5, pick: ['디딤나무'] }),
  me = w.k(1), M = w.bench.minds.get(me), now = w.own.time.read.now, r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const J = M.judge, R = M.receive;
let log = [];
M.judge = () => { const a = J(), m = M.save(); log.push('  고름 ' + JSON.stringify({ keep: a.keep, a, doing: m.doing && { what: m.doing.what, key: m.doing.key }, why: Object.keys(m.why ?? {}) }).slice(0, 400)); return a; };
M.receive = (v) => { log.push('  느낌 ' + JSON.stringify({ floor: v.floor, felt: v.felt, did: (v.did ?? []).map((d) => [d.act.do, d.act.how, d.act.pose, d.sec, d.no, d.cut]) }).slice(0, 300)); return R(v); };
const t0 = now(); let last = '';
while (now() < t0 + +n) {
  w.run(1);
  const b = w.own.bodies.read.of(me), at = w.T.of(me).at, p = w.T.at(me, now()).p;
  const L = Object.entries(b.sear ?? {}).map(([k, x]) => `${k}(${w.T.of(+k.split(':')[0])?.kind ?? '둘레'} ${x.S !== undefined ? '힘 ' + r(x.S, 3) : `T${r(x.x.T, 0)} R${r(x.x.R ?? 0)} F${r(x.F, 0)} a${r(x.a)} J${r(x.J ?? 0)} j${r(x.j ?? 0)}`} p${r(x.p)} u${r(x.u, 3)})`);
  const s = [p.map((v) => r(v)), w.T.pose(me), 'on', w.T.of(at.on)?.kind ?? at.on, at.way ? '감' : '', b.asleep ? '잠' : '', '다침', JSON.stringify(b.wounds), 'bear', b.hands?.act?.bear, b.hands?.act?.do, '손', w.T.held(me).map((o) => o.kind + r(o.n)).join(), L.join(' ')].join(' ');
  if (now() - t0 >= +from && (s !== last || log.length)) { console.log(now(), Math.floor((now() - 21600) / 60) + '분', s); log.forEach((x) => console.log(x)); }
  last = s; log = [];
}
