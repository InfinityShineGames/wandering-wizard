// 작은 장면에서 무엇을 견주어 무엇을 골랐나. node scenes/하루8/trace.mjs <장면> [초] [줄 수]
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { load } from '../../engine/0-land/load.js';
import { compared } from '../../engine/2-mind/think.js';
const { known: K, truth: B } = load('brook'),
  [WHAT = '쬠', SEC = '1080', ROWS = '4'] = process.argv.slice(2),
  yams = [0, 1, 2].map((i) => ({ kind: '마', at: { p: [1, 0, 1 + 0.2 * i] } })),
  S = {
    쬠: { h: 6, sky: { air: { day: 14, night: 8 } }, first: [{ kind: '디딤나무', at: { p: [1.5, 0, 0] } }], body: { cold: 40 }, lit: '디딤나무' },
    침대: { h: 6, sky: { air: { day: 14, night: 8 } }, first: [{ kind: '침대', at: { p: [2, 0, 0] } }], body: { cold: 40 }, lit: '침대' },
    가지: { h: 9, body: { hunger: 20 }, first: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [1 + i * 0.3, 0, 1] } })) },
    가지모름: { h: 9, body: { hunger: 20 }, first: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [1 + i * 0.3, 0, 1] } })), mut: (l) => (l.body = l.body.filter((r) => !(r.do === 'gulp' && r.no))) },
    옷불: { h: 12, body: { hunger: 60 }, first: yams, lit: '옷' },
    먹다불: { h: 12, body: { hunger: 60 }, first: yams, lit: '옷', at: 30 },
    두벌: { h: 12, body: { hunger: 20 }, first: yams, lit: '옷', clad: ['옷', '옷'] },
    맨몸: { h: 21, sky: { air: { day: 6, night: 2 } }, body: { cold: 20 }, clad: [], first: [{ kind: '옷', at: { p: [1.2, 0, 0.5] } }] },
  }[WHAT],
  lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
S.mut?.(lived);
const w = home([man(1, [0, 0, 0], { at: { pose: 'stand' }, clad: (S.clad ?? ['옷']).map((kind) => ({ kind })), nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...S.body } })], S.first, { ground: { ...ground(), rain: '개울물' }, start: S.h * 3600, more: { kinds: Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '침대', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived }, top: { sky: steady(S.sky ?? {}) } } }),
  me = w.k(1),
  T = w.own.things.read,
  M = w.bench.minds.get(me),
  t0 = w.own.time.read.now(),
  r = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v),
  light = () => T.all().filter((q) => q.kind === S.lit).forEach((q) => w.own.fire.do.light({ k: q.k, t: w.own.time.read.now() }));
if (S.lit && !S.at) light();
let last, was = '';
for (let t = 1; t <= +SEC; t++) {
  if (S.at === t) light();
  w.run(1);
  const m = M.save(),
    c = compared.get(m),
    g = m.self.g,
    now = JSON.stringify([m.self.worn.map((q) => q.lit ?? 0), Object.fromEntries(Object.entries(m.self.wounds).map(([k, v]) => [k, Math.round(v)]))]);
  if (now !== was) console.log(`${t}초 · 입은 것과 불 ${JSON.parse(now)[0].join() || '없음'} · 다침 ${JSON.stringify(JSON.parse(now)[1])} · 선 데 ${m.self.p.map(r)}`);
  was = now;
  if (c && c !== last) {
    last = c;
    console.log(`${t}초 고름 ${m.doing?.what} ${JSON.stringify(m.doing?.key)} · 추위 ${r(g.cold)} 더위 ${r(g.heat)} 배고픔 ${r(g.hunger)} · 쥔 것 ${m.self.hands.map((q) => q.like + (q.lit ? '불' + q.lit : ''))} · 할 것 ${(m.doing?.acts ?? []).map((a) => (a.act.how ?? a.act.pose ?? a.act.do) + (a.act.path ? ' ' + a.act.path.at(-1).map(r) : ''))}`);
    for (const x of (c.L ?? c).slice(0, +ROWS)) console.log('     ', JSON.stringify({ what: x.what, key: x.key, D: r(x.D), win: r(x.win), ...((q) => ({ to: q?.to && r(q.to.hurt), luck: r(q?.luck), gain: r(q?.gain), toil: r(q?.toil) }))(x.tell?.()) }));
  }
  if (!w.own.bodies.read.of(me).alive) { console.log(`${t}초 숨짐`); break; }
}
