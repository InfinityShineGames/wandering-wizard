// 검토 74-1: B 의 하중 견줌(gauge)을 저장 앞뒤로 견준다. node scenes/74/resume.mjs [장면 이름 한 토막]
import { scene, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { same } from './same.mjs';
const only = process.argv.slice(2), want = (n) => !only.length || only.some((x) => n.includes(x));
const mins = (a, b, s = 1) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => (a + i * s) * 60);
// 비탈(기울기 g)에 놓인 판이 비에 젖어 미끄러진다
const slope = (g) => ground((x) => 100 * g * x + 300);
const where = (w, k) => w.T.all().filter((o) => o.kind === k && o.at.p).map((o) => w.T.at(o.k, w.own.time.read.now()).p.map((v) => +v.toFixed(2)).join(','));
for (const g of [0.35, 0.42, 0.5]) for (const kind of ['판판', '돌']) if (want('비탈')) {
  const kinds = { 판판: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.3, 0.05, 0.3] }] } }, q = (() => { const a = Math.atan(g) / 2; return [0, 0, Math.sin(a), Math.cos(a)]; })();
  const make = (saved) => scene([{ kind, at: { p: [0, 3 + 0.002, 0], q } }], { saved, ground: slope(g), sky: undefined, more: { kinds, top: { start: 36000, sky: steady({ rain: 3, wind: 1 }) } } });
  const w = make(); let at = null; const p0 = where(w, kind)[0]; w.run(1); const p1 = where(w, kind)[0];
  for (let i = 1; i <= 120 && !at; i++) { w.run(60); if (Math.abs(+where(w, kind)[0].split(',')[0] - +p1.split(',')[0]) > 0.05) at = i; }
  console.log(`비탈 ${g} ${kind}: 처음 ${p0} → ${p1}, 움직인 분 ${at} 끝 ${where(w, kind)} 젖음 ${w.find(kind)?.s.wet?.toFixed(3)}`);
  if (at > 1) same(`비탈 ${g} ${kind}`, make, { at: mins(1, at + 1, Math.max(1, Math.floor(at / 12))), len: 60 * Math.max(5, Math.min(at, 20)) });
}
// 한쪽으로 무거운 돌 푯대가 비에 물러지는 땅에 박혀 있다. 바람은 없다
if (want('푯대')) for (const [deep, arm] of [[0.4, 0.9], [0.3, 0.9], [0.25, 0.7], [0.2, 0.7]]) {
  const kinds = { 푯대: { mat: '돌', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.06 }, { block: [arm / 2, 1.9, 0], h: [arm / 2, 0.06, 0.06] }] } };
  const make = (saved) => scene([{ kind: '푯대', at: { p: [0, -deep, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ rain: 6, wind: 1 }) } } });
  const w = make(); let at = null;
  const up = () => { const o = w.find('푯대'); return o ? Math.abs(w.T.at(o.k, w.own.time.read.now()).q[2]) + Math.abs(w.T.at(o.k, w.own.time.read.now()).q[0]) : 9; };
  for (let i = 1; i <= 240 && !at; i++) { w.run(60); if (up() > 0.05) at = i; }
  console.log(`푯대 ${deep} ${arm}: 쓰러진 분 ${at} 젖음 ${w.find('푯대')?.s.wet}`);
  if (at > 1) same(`푯대 ${deep} ${arm}`, make, { at: mins(1, at + 1, Math.max(1, Math.floor(at / 10))), len: 60 * Math.max(5, Math.min(at, 20)) });
}
