// 검토 74-1·2: 하루 재는 두 마당을 스물네 시간 살리며 (가) 때마다 저장해 이어 견주고 (나) 온 세계의 무게와 드나든 까닭을 센다. node scenes/74/day.mjs <날마|불없음> [시간] [잇는 분]
import { yard } from '../tmp/kit.mjs';
import { copy, diff } from './same.mjs';
const [which = '날마', H = 24, L = 20] = process.argv.slice(2), Y = which === '날마' ? { food: ['마', '마'] } : {}, cold = which !== '날마';
const FIRE = [-0.8, 0, 2], make = (saved) => { const w = yard({ n: 12, ...Y, H: 0, h: 6, saved, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: FIRE } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2.2] } }))] }); if (!saved && !cold) w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() }); return w; };
const w = make(), own = w.own, all = () => Object.fromEntries(Object.entries(own).flatMap(([k, o]) => (o.read?.total ? [[k, o.read.total()]] : []))), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const a0 = all(), me = w.k(1), kg0 = w.T.kg(me), t0 = Date.now(); let open = [], bad = 0, good = 0;
const AT = new Set([0.25, 1, 2, 3.5, 5, 7, 9, 11, 12.5, 13.3, 14, 15.5, 17, 18, 19, 20, 21.5, 23].map((h) => Math.round(h * 60)));
for (let i = 0; i < H * 60; i++) {
  if (AT.has(i)) open.push({ i, w: make(copy(w.save())) });
  w.run(60);
  if (!open.length) continue;
  const S = JSON.stringify(w.save());
  open = open.filter((o) => { o.w.run(60); const B = JSON.stringify(o.w.save());
    if (B !== S) { bad++; console.log(`${(o.i / 60).toFixed(2)}시간에 저장 → ${i + 1 - o.i}분 뒤 갈라짐:`, diff(JSON.parse(S), JSON.parse(B)).slice(0, 4).join(' ; ')); return false; }
    if (i + 1 - o.i >= L) { good++; return false; } return true; });
}
const a1 = all(), out = w.bench.sub.outside();
console.log(`[${which}] ${H}시간, ${((Date.now() - t0) / 1000).toFixed(0)}초. 이음 같음 ${good} 다름 ${bad}`);
console.log('무게 앞', JSON.stringify(a0), '뒤', JSON.stringify(a1), '달라짐', (sum(a1) - sum(a0)).toFixed(6), '드나든 것', JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, +v.toFixed(4)]))), '합', sum(out).toFixed(6), '어긋남', (sum(a1) - sum(a0) - sum(out)).toExponential(2));
console.log('몸', kg0.toFixed(2), '→', w.own.bodies.read.of(me) ? w.T.kg(me).toFixed(2) : '없음', '배 속', w.T.gut(me).map((o) => `${o.kind} ${w.T.kg(o.k).toFixed(2)}`).join(' '), '살았나', w.own.bodies.read.of(me)?.alive, '삼킨 것', JSON.stringify(w.did(1).filter((d) => d.do === 'gulp').reduce((s, d) => ((s[d.act.what?.like ?? 'hand'] = (s[d.act.what?.like ?? 'hand'] ?? 0) + (d.act.n ?? 0)), s), {})));
