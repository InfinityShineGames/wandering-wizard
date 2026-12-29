// 검토 78 · 초점 2: 불붙은 토막을 「먹어 보려고」 쥐나. 짝: 안 붙은 토막 / 배부른 이 / 창의력 0. node scenes/78/price.mjs
import { yard } from '../tmp/kit.mjs';
const r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n, T0 = Date.now();
const go = (name, { lit = 1, hunger = 70, nature = {}, food = [], sec = 600 } = {}) => {
  let w; try { w = yard({ H: 0, x: 9, n: 2, food, h: 9, who: { clad: [{ kind: '옷' }], nature, body: { hunger, thirst: 5, sleepy: 5 } }, more: [{ kind: '나뭇가지', at: { p: [1.5, 0, 1] } }], init: (w) => { if (lit) w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '나뭇가지').k, t: w.own.time.read.now() }); } }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 200)); }
  const P = []; let seen = 0;
  for (let s = 0; s < sec; s += 10) { w.run(10); const m = w.mind(1).doing; const k = m ? m.what + JSON.stringify(m.key ?? {}) : ''; if (k && k !== P.at(-1)?.k) P.push({ k, s }); }
  const b = w.own.bodies.read.of(w.k(1)), A = w.did(1).filter((d) => /grip|gulp|drop|lay/.test(d.do === 'join' || d.do === 'part' ? d.how : d.do)).map((d) => (d.do === 'join' || d.do === 'part' ? d.how : d.do) + ':' + (d.act.what?.in ?? d.act.what?.like ?? '') + (d.n ? '×' + r(d.n, 2) : '') + (d.no ? '!' + d.no : '')).slice(0, 14).join(' ');
  console.log(name.padEnd(26), '| 쥐고 삼킨 것', A || '없음', '| 다침', JSON.stringify(Object.fromEntries(Object.entries(b.wounds).filter(([, v]) => v > 0.05).map(([k, v]) => [k, r(v)]))), '덴 아픔', r(Math.max(0, ...Object.values(b.sear ?? {}).map((x) => x.p ?? 0))), '| 고른 까닭', P.slice(0, 8).map((p) => p.s + '초 ' + p.k).join(' / ').slice(0, 600));
};
go('불붙은 토막, 배고픔 70'); go('안 붙은 토막, 배고픔 70', { lit: 0 }); go('불붙은 토막, 배고픔 5', { hunger: 5 }); go('불붙은, 창의력 0', { nature: { 창의력: 0 } }); go('불붙은, 창의력 1 겁 0', { nature: { 창의력: 1, 겁: 0 } }); go('불붙은, 마가 곁에', { food: ['마'] });
console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
