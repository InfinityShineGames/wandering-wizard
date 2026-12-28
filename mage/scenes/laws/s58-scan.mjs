// 때 · 하늘 · 몸을 바꿔 가며 첫 판단이 무엇인가. 엔진마다 돌려 견준다
import { yard } from '../45/kit.mjs';
import { calm as still } from '../../engine/0-kernel/air.js';
import { steady } from '../../engine/test/skies.js';
const B = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
export const BODY = { 편함: { ...B, cold: 5 }, 추움: { ...B, cold: 50 }, 배고픔: { ...B, hunger: 60, cold: 20 }, 졸림: { ...B, sleepy: 55, tired: 40, cold: 20 } };
export const first = (h, sky, body, food = ['익은 마'], more = []) => {
  const w = yard({ n: food.length ? 1 : 0, food, h, H: 3 / 3600, sky, more: [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, { kind: '옷', at: { p: [1, 0, 2.5] } }, ...more], who: { body: BODY[body] ?? body }, init: (w) => { const k = w.T.all().find((q) => q.kind === '나뭇가지').k; w.own.fire.do.light({ k, t: w.own.time.read.now() }); if (sky) w.own.sky.do.turn(still(steady(sky))); } });
  const m = w.mind(1), d = m.doing, a = d.acts.filter((x) => x.act.do !== 'go').map((x) => (x.act.how ?? x.act.do) + (x.act.pose ? ':' + x.act.pose : '') + (x.act.what?.like ? ':' + x.act.what.like : '') + (x.act.do === 'rest' ? ' ' + Math.round((x.for ?? 0) / 60) + '분' : '')).join(' ');
  return `${d.what} ${a}` + (d.key?.at ? ' @' + d.key.at.join() : '');
};
if (process.argv[1]?.endsWith('s58-scan.mjs')) {
  const out = {};
  for (const food of [['익은 마'], []]) for (const sky of [undefined, '비']) for (const h of [2, 5, 8, 12, 16, 17.5, 20, 23]) for (const b in BODY) out[`${food.length ? '먹을것' : '먹을것없음'} ${sky ?? '맑음'} ${h}시 ${b}`] = first(h, sky, b, food);
  console.log(JSON.stringify(out));
}
