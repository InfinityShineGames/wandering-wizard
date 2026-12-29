// 앉아서 가만히 있는 이의 몸에 불붙은 나뭇가지가 닿아 있다(떨어지거나 굴러 오는 동안은 마음이 모른다: 물건의 빠르기가 눈에 안 든다). 곁의 이가 제 손을 데면서 집어 치우나
// node scenes/V/shield.mjs [보이기]
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const S0 = [], put = compared.set.bind(compared);
compared.set = (m, s) => (S0.push(s), put(m, s));
// near 그 사람이 곁에 있나 · like 정 · 인정 · know 불에 데는 줄 아나 · lit 불이 붙었나
export const fall = ({ near = 1, like = 60, 인정 = 0.8, 가족 = 0, know = 1, lit = 1, sec = 90, x = 0.3, y = 0, show } = {}) => {
  S0.length = 0;
  const F = near ? [0, 0, -1.5] : [0, 0, -40], w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, force: { 2: [[{ act: { do: 'rest', bear: 100 }, for: 1e5 }]] },
    mut: know === 1 ? undefined : (l) => { for (const r of l.body) for (const k of ['l', 'late']) if (r[k]) r[k] = r[k].filter((x) => know === null ? x.what !== 'hurt' : !['hurt', 'sick', 'heat'].includes(x.what)); },
    who: [{ face: 0, at: {}, p: [0, 0, 0], home: 0, nature: { 인정 }, likes: { 1: like }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: { pose: 'sit' }, p: F, home: 가족 ? 0 : 1, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40 } }],
    more: [{ kind: '나뭇가지', at: { p: [x, y, -1.5] } }] });
  const b = w.T.all().filter((q) => q.kind === '나뭇가지')[0], L = [], R = { grip: 0, bear: 0 };
  const me = w.mind(1); /* 작은 마당에는 이웃 명부가 없어 사이를 손으로 넣는다 */ me.rel[1] = { like, sore: 0, no: -1e9, base: like }; me.who[1] = { f: 0, nm: '세찬', told: 1, ...(가족 ? { kin: 1 } : {}) };
  let last = '';
  if (lit) w.own.fire.do.light({ k: b.k, t: w.own.time.read.now() });
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    const m = w.mind(1), q = `${m.doing?.what} ${JSON.stringify(m.doing?.key)} ${(m.doing?.acts ?? []).map((x) => x.act.do + ':' + (x.act.how ?? x.act.pose ?? '') + (x.act.bear ? ' bear ' + x.act.bear : '')).join('/')}`;
    if (show && q !== last) console.log(s, q.slice(0, 200), '손', m.self.hands.map((h) => h.like).join(), '가지', w.T.at(b.k, w.own.time.read.now())?.p?.map((v) => +v.toFixed(2)).join());
    last = q;
  }
  for (const d of w.did(1)) if (d.act.how === 'grip' && d.act.what?.like === '나뭇가지') { R.grip++; R.bear = Math.max(R.bear, d.act.bear ?? 0); }
  const m = w.mind(1);
  if (show) {
    const B = S0.at(-1).P.find((p) => p.name === 'life'), A = S0.at(-1).C.lore;
    for (const q of m.more.filter((q) => q.look?.lit || q.like === '나뭇가지' || q.look?.burnt)) { const r = A.kin({ like: q.like, look: q.look, n: 1 }); console.log('가지로 아는 것', q.p.map((v) => +v.toFixed(2)).join(), JSON.stringify(q.look), '← 닮은', r.base, [0, 0.4, 0.8, 1.6].map((d) => d + ' ' + JSON.stringify(B.belief(m, `n ${A.same(r.i)} ${d}`))).join(' | ')); }
    console.log('사이', JSON.stringify([m.rel, m.who, m.home])); console.log('아는 남', JSON.stringify(m.folk).slice(0, 300)); for (const c of S0.flatMap((s) => s.L).filter((c) => c.key?.off).slice(0, 3)) console.log('치우기 덕', c.win, 'v', c.v); for (const c of (S0.findLast((s) => s.L.length > 1)?.L ?? []).slice(0, 5)) console.log('견줌', c.what, JSON.stringify(c.key), +c.v.toFixed(1), +(c.win ?? 0).toFixed?.(0)); console.log('겨룬 것', S0.map((s) => s.L.length).join()); }
  return { ...R, off: Math.max(0, ...S0.flatMap((s) => s.L).filter((c) => c.key?.off).map((c) => Math.round(c.win))), 막은이: w.own.bodies.read.of(w.k(1)).wounds, 닿은이: w.own.bodies.read.of(w.k(2)).wounds };
};
if (process.argv[1].endsWith('shield.mjs')) {
  const P = (n, o) => console.log(n, JSON.stringify(fall(o)));
  if (process.argv[2]) P('가까운 이', { show: 1 });
  else {
    P('가까운 이', { sec: 20 });
    P('그 사람이 없으면', { near: 0, sec: 20 });
    P('인정 0.1 · 정 60', { 인정: 0.1, sec: 20 });
    P('인정 0.8 · 정 0', { like: 0, sec: 20 });
    P('인정 0.1 · 정 0', { 인정: 0.1, like: 0, sec: 20 });
    P('인정 0 · 정 0', { 인정: 0, like: 0, sec: 20 });
    P('인정 0 · 정 -60(미움)', { 인정: 0, like: -60, sec: 20 });
    P('데는 줄만 모름(덥고 앓는 줄은 앎)', { know: null, sec: 20 });
    P('나쁜 줄 모름', { know: 0, sec: 20 });
    P('식구', { 가족: 1, 인정: 0, like: 75, sec: 20 });
    P('불이 없는 가지', { lit: 0, sec: 20 });
    P('안 닿고 1m 떨어진 불', { x: 1.2, sec: 20 });
  }
}
