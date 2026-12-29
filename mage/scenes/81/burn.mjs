// 잠깐 크게 덴 것: 1초 닿은 것에서 무엇을 배우나. 세계는 안 돌리고 배우는 셈(credit.js)에 여느 만큼(one)과 겪은 만큼(x)만 바꿔 넣는다. 그리고 진짜 세계에서 달군 돌을 쥐게 해 본다. node scenes/81/burn.mjs
import { yard, name } from '../tmp/kit.mjs';
import { pose, rest } from '../../engine/test/kit.js';
const go = (label, { T = 300, like = '돌', times = 1, hold = 1 } = {}) => {
  const grab = [{ act: { do: 'join', how: 'grip', what: { like, p: [0.4, 0, 1] }, bear: 100 } }, { act: { do: 'rest', bear: 100 }, for: hold }, { act: { do: 'part', how: 'drop', what: { hand: 0 } } }, { act: { do: 'rest' }, for: 5 }];
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, who: { at: {}, p: [0, 0, 1], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } }, more: [{ kind: like, at: { p: [0.4, 0, 1] } }], force: { 1: [Array.from({ length: times }, () => grab).flat()] } });
  const Tt = w.own.things, o = Tt.read.all().find((x) => x.kind === like); if (T) Tt.do.turn(o.k, { heat: T });
  const before = structuredClone(w.mind(1).know), L = [], self = () => { const g = w.mind(1).self?.g ?? {}; return 'hurt' in g ? g.hurt : Object.keys(g).join('/'); };
  const learnt = () => Object.entries(w.mind(1).know).map(([k, e]) => [k, (e.hurt ?? 0) - (before[k]?.hurt ?? 0)]).filter(([, v]) => Math.abs(v) > 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5).map(([k, v]) => `${k}(${name(k.replace(/^l /, ''))}) ${v.toFixed(2)}`).join(', ') || '없음';
  let max = 0, t = 0; for (const s of [20, 280]) { for (let i = 0; i < Math.min(s, 40); i++) { w.run(s <= 40 ? 1 : s / 40); const v = self(); if (typeof v === 'number') max = Math.max(max, v); else max = v; } t += s; L.push(`\n   ${t}초 ${learnt()}`); }
  const hurt = max, out = L;
  console.log(label.padEnd(16), '가장 아플 때', hurt, '팔', (w.own.bodies.read.of(w.k(1)).wounds.arm ?? 0).toFixed(1), '| 배운 것', out.join(''), '| 한 일', w.did(1).slice(0, 4).map((d) => d.do + (d.no ? '안됨' : '')).join());
};
for (const [l, o] of [['돌 300도', {}], ['돌 100도', { T: 100 }], ['돌 65도', { T: 65 }], ['돌 식은', { T: 0 }], ['돌 300도 60초', { hold: 60 }], ['나뭇가지 300도', { like: '나뭇가지' }], ['마 200도', { like: '마', T: 200 }]]) try { go(l, o); } catch (e) { console.log(l, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 400)); }
