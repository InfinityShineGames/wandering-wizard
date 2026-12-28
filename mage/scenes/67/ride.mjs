// 검토 67: 밤 22:59에 세계가 멈춘 슬롯을 다시 연다. node scenes/67/ride.mjs scenes/67/bucket.save (22:11에 적어 둔 것)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { yard } from '../tmp/kit.mjs';
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])));
const w = yard({ n: 12, food: ['마', '마'], H: 0, h: 6, saved: old.world, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], init: () => {} });
const me = w.k(1), now = w.own.time.read.now, T = (t) => [t / 3600, (t % 3600) / 60, t % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':'),
  b = () => w.T.all().find((o) => o.kind === '양동이'),
  show = () => console.log(T(now()), '사람', w.T.pose(me), JSON.stringify(w.T.at(me, now()).p.map((v) => +v.toFixed(2))), JSON.stringify(w.T.of(me).at).slice(0, 140), '| 양동이', JSON.stringify(b().at), '실제', JSON.stringify(w.T.at(b().k, now()).p.map((v) => +v.toFixed(2))), '| 양동이가 사람 위에', b().at.on === me);
show();
try { while (now() < 83000) { w.run(300); show(); } } catch (e) { console.log('멈춤', T(now()), e.message.slice(0, 600)); show(); }
