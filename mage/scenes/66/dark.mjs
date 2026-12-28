import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const meat = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.1 } }, kinds = { 고기: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] }, 큰고기: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.3, 0.05, 0.3] }] } };
// 검토 66: 냄새가 눈에 보인 것에만 붙어 온다. node scenes/66/dark.mjs
for (const kind of ['고기', '큰고기']) for (const sky of ['맑음']) for (const start of [43200, 82800]) for (const d of [0.4, 1.5]) {
  const w = scene([{ kind, at: { p: [0, 0, d] } }], { sky, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, more: { kinds, truth: { 고기: meat, 큰고기: meat }, top: { start } } });
  w.own.things.do.turn(w.find(kind).k, { rot: 0.6 });
  w.run(2);
  const v = w.bench.from.sense?.round?.(w.k(1)) ?? (w.log[1] ?? []).findLast((v) => v.things) ?? {};
  console.log(kind, sky, start / 3600 + '시', d + 'm', '밝기', w.bench.from.see.lit([0, 0.1, d], w.own.time.read.now()).toFixed(4), '냄새', JSON.stringify(v).match(/"smell":\{[^}]*\}/g)?.join(' ') ?? '없음', '공기에서', JSON.stringify(v.smells ?? '칸 없음'));
}
