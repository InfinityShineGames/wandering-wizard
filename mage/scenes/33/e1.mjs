// 건네기
import { town, rest, go as walk, grip } from '../../engine/test/kit.js';
const TWO = { homes: [[-4, -4], [5, 5]] }, T0 = 36000, bread = (n, p = [-4, 0, -4], home = 0) => ({ kind: '빵', n, home, at: { p } }), t0 = Date.now();
const once = (F) => (m, v) => { if (F[m.me] && !m.__d) { m.__d = 1; F[m.me](m, v); } };
const show = (n, L, first, o = {}, sec = 1500) => { try { const w = town(L, first, { ...TWO, start: T0, ...o }); w.run(sec);
  const c = (k) => (w.log[k] ?? []).flatMap((v) => v.did ?? []);
  console.log('##', n, '|', L.map((_, k) => `${k}: 걱정${(w.acts[k] ?? []).filter((a) => a.why === '걱정').length} 집기${c(k).filter((d) => d.how === 'grip' && d.got?.length).length} 내밀기${c(k).filter((d) => d.act.to?.hand).length} 손${JSON.stringify(w.hands(k))} 준때${Object.keys(w.mind(k).goods.gave).length} 빚${w.mind(k).goods.owe.length}/${w.mind(k).goods.lent.length}`).join(' | '), '| 먹은', L.map((_, k) => w.T.all().filter((q) => q.kind === '빵' && q.at.gut === w.k(k)).reduce((s, q) => s + q.n, 0).toFixed(1)).join(','), '바닥', w.T.all().filter((q) => q.kind === '빵' && q.at.p).map((q) => q.n + '@' + q.at.p.map((v) => v.toFixed(1)).join(',')).join(' '), ((Date.now() - t0) / 1000).toFixed(1)); return w; } catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 4).join(' ')); } };
const G = (x = {}) => ({ home: 0, at: [-4, 0, -2.5], nature: { 인정: 0.9 }, likes: { 1: 70, 2: 70 }, ...x }), H = (x = {}) => ({ home: 1, at: [2, 0, 2], body: { hunger: 90 }, likes: { 0: 60 }, ...x });
const know = (f = 1) => (m, v) => { m.said[f] = { s: 'hunger', t: v.t }; m.spot[f] = [[2, 0, 2], v.t]; };
show('보통', [G(), H()], [bread(12)], { watch: once({ 0: know() }) });
show('받을 이가 떠남', [G(), H()], [bread(12)], { watch: once({ 0: know() }), force: { 1: [[rest(5), walk([7, 0, -7]), rest(1400)]] } });
show('손이 참', [G(), H({ kids: undefined })], [bread(12), { kind: '함', at: { p: [2.4, 0, 2] } }, { kind: '통', at: { p: [1.6, 0, 2] } }], { watch: once({ 0: know() }), force: { 1: [[grip([2.4, 0, 2], '함'), rest(1400)]] } });
show('자고 있음', [G(), H({ at: { p: [2, 0, 2], pose: 'lie' }, body: { hunger: 90, sleepy: 95, tired: 80 } })], [bread(12)], { watch: once({ 0: know() }) }, 3600);
show('둘이 한꺼번에', [G(), H(), G({ at: [-3.5, 0, -2.5], likes: { 1: 70, 0: 70 } })], [bread(12)], { watch: once({ 0: know(), 2: know() }) });
show('둘이 한꺼번에(받는 이 가만)', [G(), H(), G({ at: [-3.5, 0, -2.5], likes: { 1: 70, 0: 70 } })], [bread(12)], { watch: once({ 0: know(), 2: know() }), force: { 1: [[rest(1500)]] } });
show('벽에 갇힘 둘', [G(), H({ at: [5, 0, 5] })], [bread(12), ...[{ p: [5, 0, 3.2] }, { p: [5, 0, 6.8] }].map((at) => ({ kind: '벽', at }))], { watch: once({ 0: (m, v) => { m.said[1] = { s: 'hunger', t: v.t }; m.spot[1] = [[5, 0, 5], v.t]; } }) });
