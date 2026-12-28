// 변하는 법마다 재료를 몫에 맞게 넣고, 젖음 · 탐 · 뜨거움을 달리해 바꾼 뒤 무게가 맞는지 본다
import { build } from '../../engine/3-run/build.js';
import { load } from '../../engine/0-land/load.js';
import { land, man } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
let ok = 0; const bad = new Map();
for (const name of ['brook', 'hill', 'river', 'sky']) {
  const { known: K, truth: B } = load(name);
  B.turns.forEach((r, ri) => {
    const ks = Object.keys(r.of), flows = ks.some((k) => K.kinds[k].flows);
    for (const s of [{}, { wet: 0.5 }, { burnt: 0.1 }, { heat: 180 }, { wet: 0.3, burnt: 0.2, heat: 200 }, { rot: 0.4 }]) for (const kg of [0.37, 2, 7.77]) {
      const F = [], S = [], pot = ks.length > 1 && flows;
      if (pot) { F.push({ kind: '큰통', at: { p: [0, 0, 0] } }); S.push({}); }
      for (const k of ks) {
        const v = r.of[k], sh = Array.isArray(v) ? (v[0] + v[1]) / 2 : 1;
        F.push({ kind: k, n: 1, sh, at: pot ? { in: 0 } : { p: [0, 0, 0] }, ...(r.marks?.[k] ? { marks: Object.fromEntries(Object.entries(r.marks[k]).filter(([, v]) => v)) } : {}) });
        S.push({ s: K.kinds[k].flows ? Object.fromEntries(Object.entries(s).filter(([n]) => n !== 'wet')) : s });
      }
      const more = wild(null, { kinds: { ...K.kinds, 큰통: { mat: '나무', holds: 400, opens: 1, parts: [{ block: [0, 0.5, 0], h: [0.5, 0.5, 0.5], fill: 0.1 }] } }, truth: B.kinds, top: { mats: B.mats, bare: B.bare, spoil: B.spoil, ash: B.ash, skills: B.skills, first: S, turns: B.turns, why: { ...B.why }, start: 36000, ground: { mat: '흙', grip: 6200, digs: 300000, damp: 0.4, soils: { 흙: { in: 7, hold: 24, film: 0.6 } }, draws: [] } } });
      const L = land(F, ground(), more), unit = (k) => (K.kinds[k].flows ? 1 : null);
      try {
        const probe = build(land([...ks.map((k, i) => ({ kind: k, n: 1, at: { p: [i, 0, 3] } }))], ground(), { ...more, top: { ...more.top, first: [] } }), { strict: true, people: [], minds: {} });
        for (const f of F) if (f.sh) { const u = unit(f.kind) ?? probe.bench.own.things.read.formOf(f.kind).kg; f.n = unit(f.kind) ? kg * f.sh : Math.max(1, Math.round((kg * f.sh) / u)); }
        const w = build(L, { strict: true, people: [], minds: {} }), { own, sub, from } = w.bench, T = own.things.read;
        const k = T.all().find((o) => o.kind === ks[0]).k, by = r.work ? 'work' : r.heat ? 'heat' : 'air';
        const m = from.turns.match(k, by, r.work ? Object.keys(r.work)[0] : undefined);
        if (!m) continue;
        for (const b of r.hard ? [false, true] : [false]) {
          const t0 = T.total(), why0 = JSON.stringify(sub.gone?.() ?? null);
          const ops = from.turns.into(m, { way: r.work ? Object.keys(r.work)[0] : undefined, bad: b });
          const res = sub.submit(ops, k);
          ok++;
          const neg = T.all().filter((o) => o.n < 0 || Object.entries(o.s).some(([n, v]) => typeof v === 'number' && v < -1e-9) || Object.values(o.s.work ?? {}).some((v) => v < -1e-9));
          const frac = T.all().filter((o) => !K.kinds[o.kind]?.flows && o.kind !== '큰통' && Math.abs(o.n - Math.round(o.n)) > 1e-6).map((o) => o.kind + ' ' + o.n.toFixed(3));
          if (res === false || res?.no || neg.length) { const e = name + ' ' + (r.as ?? ks) + ' 거절/음수'; bad.set(e, [...(bad.get(e) ?? []), JSON.stringify([s, kg, b, res, neg.map((o) => [o.kind, o.n, o.s])]).slice(0, 200)]); }
          if (frac.length) { const e = name + ' ' + (r.as ?? ks) + ' 온전치 않은 수'; bad.set(e, [...(bad.get(e) ?? []), JSON.stringify([s, kg]) + frac]); }
          break;
        }
      } catch (e) { const q = name + ' ' + (r.as ?? ks) + ' 멈춤 ' + e.message.slice(0, 160); bad.set(q, [...(bad.get(q) ?? []), JSON.stringify([s, kg])]); }
    }
  });
}
console.log('바꾼 판', ok); for (const [k, v] of bad) console.log(k, v.length, '|', v[0]);
