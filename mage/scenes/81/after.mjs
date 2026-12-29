// 1초 덴 뒤의 하루: 서 있기를 아파하는 줄 알게 된 이가 무엇을 달리하나, 그 믿음은 언제 풀리나. 짝: 식은 돌 · 데었으나 그 믿음만 지움. node scenes/81/after.mjs [시간] [이름]
import { yard } from '../tmp/kit.mjs';
const [H = 6, ONLY] = process.argv.slice(2);
const go = (label, { T = 65, wipe } = {}) => {
  const grab = [{ act: { do: 'join', how: 'grip', what: { like: '돌', p: [0.4, 0, 1] }, bear: 100 } }, { act: { do: 'rest', bear: 100 }, for: 1 }, { act: { do: 'part', how: 'drop', what: { hand: 0 } } }];
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 9, who: { at: {}, p: [0, 0, 1], clad: [{ kind: '옷' }], body: { hunger: 30, thirst: 40, tired: 5, sleepy: 5, gut: 0 } }, more: [{ kind: '돌', at: { p: [0.4, 0, 1] } }], force: { 1: [grab] } });
  const R = w.own.things.read, o = R.all().find((x) => x.kind === '돌'); if (T) w.own.things.do.turn(o.k, { heat: T });
  w.run(20); const m = w.mind(1); if (wipe) { for (const k in m.know) if (/^(l )?p /.test(k) && m.know[k].hurt) delete m.know[k].hurt; m.kv = (m.kv ?? 0) + 1; }
  const pose = {}, L = []; let far = 0;
  for (let i = 0; i < +H * 60; i++) { w.run(60); const q = R.pose(w.k(1)); pose[q] = (pose[q] ?? 0) + 1; if ([5, 30, 60, 120, 240, 360].includes(i + 1)) L.push(`${i + 1}분 서기 ${JSON.stringify(Object.fromEntries(Object.entries(w.mind(1).know).filter(([k]) => /^p (stand|go|sit|lie)/.test(k)).map(([k, e]) => [k.slice(2), +(e.hurt ?? 0).toFixed(1)]).filter(([, v]) => v)))}`); }
  const c = {}; for (const d of w.did(1)) { const n = d.how ?? d.act.pose ?? d.do; c[n] = (c[n] ?? 0) + 1; }
  const g = w.own.bodies.read.of(w.k(1)).g; console.log(label.padEnd(14), '자세(분)', JSON.stringify(pose), '한 일', JSON.stringify(c), '배고픔', g.hunger.toFixed(0), '목마름', g.thirst.toFixed(0), '팔', (w.own.bodies.read.of(w.k(1)).wounds.arm ?? 0).toFixed(1), '\n   ', L.join(' | ').slice(0, 700));
};
for (const [l, o] of [['식은 돌', { T: 0 }], ['65도', {}], ['300도', { T: 300 }], ['65도 믿음 지움', { wipe: 1 }]]) if (!ONLY || ONLY === l) go(l, o);
