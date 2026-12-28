// 검토 45(55번)의 도구. 54번의 마당에서 살린다. 엔진은 읽기만 한다
import { yard } from '../54/pairs.mjs';
export { yard };
export const G = (w, k = 1) => JSON.stringify(Object.fromEntries(Object.entries(w.mind(k).self.g).map(([a, b]) => [a, Math.round(b)]))) + ' 앓음 ' + Math.round(w.mind(k).self.sick ?? 0);
export const name = (d) => (d.act.do === 'join' ? d.act.how : d.act.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '');
export const acts = (w, from = 0) => { const c = {}; for (const x of w.did(1).slice(from)) c[name(x)] = (c[name(x)] ?? 0) + 1; return JSON.stringify(c); };
export const know = (w, re = /./, g) => JSON.stringify(Object.fromEntries(Object.entries(w.mind(1).know).filter(([k, e]) => re.test(k) && (!g || e[g])).map(([k, e]) => [k, g ? e[g] : e])));
// 분마다 살리고 f(분) 를 부른다. 두 번째 값은 나중에 앓게 할 만큼의 줄
export const live = (w, H, f) => { for (let i = 0; i < H * 60; i++) { w.run(60); f?.(i, w); } };
// 생각한 횟수와 드는 때를 잰다
export const meter = (w) => { const o = { n: 0, ms: [], why: {} }; const M = w.bench.minds.get(w.k(1)), j = M.judge; M.judge = () => { const by = M.save().why; const t = performance.now(), r = j(); o.ms.push(performance.now() - t); o.n++; const k = (by.done ? 'done ' : '') + (by.by ?? []).join('+') + (by.stuck ? ' stuck' : '') + (by.soon ? ' soon' : ''); o.why[k] = (o.why[k] ?? 0) + 1; return r; }; return o; };
export const ms = (o) => { const a = [...o.ms].sort((x, y) => x - y); return `생각 ${o.n}번, 가운데 ${a[a.length >> 1]?.toFixed(0)}ms, 열에 아홉 ${a[Math.floor(a.length * 0.9)]?.toFixed(0)}ms, 가장 김 ${a.at(-1)?.toFixed(0)}ms`; };
// 뒷거름이 더해질 때 무게 검사가 거짓으로 선다(mass.mjs). 그 검사의 자를 맞춰 오래 살린다
export const calmMass = (w) => { const D = w.own.things.do, R = w.own.things.read, g = D.gain, T = R.total; let once = 0; R.total = () => { const v = T() + once; once = 0; return v; }; D.gain = (th, ...a) => { const b = T(), k = g(th, ...a), kg = (R.kg(k) / R.of(k).n) * (th.n ?? 1); once = kg - (T() - b); return k; }; return w; };
