// 검토 76. 발이 땅을 미는 만큼만 걷는다: 기울기가 칸마다 조금씩 다르면 길이 칸마다 끊기나. 끊길 때마다 초를 올림하나. node scenes/76/walk.mjs
import { scene, ground } from '../../engine/test/kit4.js';
import { man } from '../../engine/test/kit.js';
const go = (pace, ...path) => ({ act: { do: 'go', path, pace } });
const run = (name, y, pace, mk = {}) => {
  const w = scene([], { sky: mk.sky, ground: ground(y, () => 0, mk.g), people: [man(1, [-6, y(-6) / 100, 0.25], { dir: [1, 0] })], plans: { 1: [[go(pace, [4, y(4) / 100, 0.25])]] }, more: mk.more });
 
  const k = w.k(1), G = w.bench.from.glide; let ideal = 0, segs = new Set(), t = 0, slow = 0; const p0 = w.at(1); 
  const v1 = G.walks(k, p0, [p0[0] + 1, p0[1], p0[2]]);
  let last = p0, vs = [];
  while (t < 200) { w.run(1); t++; const a = w.T.of(k).at; if (a.way) { segs.add(a.from); vs.push(a.v); } last = w.at(1); if (Math.abs(last[0] - 4) < 0.05 || (!a.way && t > 3)) break; }
  console.log(`${name} · 걸음 ${pace}: ${t}초에 ${(last[0] + 6).toFixed(1)}m(끝 ${last.map((v) => v.toFixed(2))}), 실제 ${((last[0] + 6) / t).toFixed(2)}m/s, 적힌 빠르기 ${Math.min(...vs).toFixed(2)} ~ ${Math.max(...vs).toFixed(2)}m/s, 길을 새로 뗀 번 ${segs.size}, 첫 칸에서 낼 수 있는 ${v1.toFixed(2)}`);
};
const up = (s) => (x) => (x + 7) * 100 * s; 
for (const s of [0, 0.1, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45]) run(`오르막 ${s}`, up(s), 1);
for (const s of [0, 0.3, 0.4, 0.42, 0.45, 0.5]) run(`오르막 ${s}`, up(s), 0.3);
run('내리막 0.4', (x) => (7 - x) * 40, 1);
