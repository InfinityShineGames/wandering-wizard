// 만들기와 살림을 본다: node tools/life.mjs <땅> <시간> [볼 까닭들 쉼표로 | - ] [글 줄 수]
// 하루마다 먹을 것의 수와 사람마다의 허기를 적고, 고른 까닭의 수와 까닭마다 드나든 무게를 적는다. 힘과 불의 묶음이 없으면 대역으로 돈다
import '../engine/test/stand.js';
import { embers } from '../engine/test/stand.js';
import { load } from '../engine/0-land/load.js';
import { build } from '../engine/3-run/build.js';
import { make as mindOf } from '../engine/2-mind/mind.js';
import { make as firstOf } from '../engine/3-run/first.js';
const [, , n = 'brook', hours = '12', only = '-', rows = '60'] = process.argv,
  land = load(n),
  M = mindOf(land.known),
  F = firstOf({ ...land, mind: M }),
  want = new Set(only.split(',')),
  name = (m) => land.known.faces[m.me]?.name,
  hm = (t) => `${Math.floor(t / 86400)}일 ${Math.floor((t % 86400) / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`,
  why = {},
  short = (a) => a.map((c) => { const g = c.act; return `${g.how ?? g.do}${g.do === 'pose' ? ':' + g.pose : ''}${g.what?.like ? ' ' + g.what.like : ''}${g.n ? '×' + g.n : ''}${g.to?.in ? '→' + (g.to.in.like ?? '손그릇') : g.to?.p ? '→자리' : g.to?.self ? '→몸' : ''}${g.on ? ' ' + g.on.like : ''}${c.for ? '(' + c.for + ')' : ''}`; }).join(' · ');
let left = +rows;
const say = (s) => left-- > 0 && console.log(s);
const minds = {
  born: F,
  receive: (m, v) => {
    if (m.doing && want.has(m.doing.what)) for (const d of v.did ?? []) if (d.no) say(`   ${hm(v.t)} ${name(m)} 안 됨 ${d.how ?? d.do} ${JSON.stringify(d.act.what ?? d.act.on ?? d.act.path?.at(-1))} 선 데 ${d.at.map((q) => q.toFixed(1))}`);
    return M.receive(m, v);
  },
  judge: (m) => {
    const r = M.judge(m);
    if (!r.keep) {
      ((why[name(m)] ??= {})[r.why] = (why[name(m)][r.why] ?? 0) + 1);
      if (want.has(r.why)) say(`${hm(m.t)} ${name(m)} ${r.why} ${JSON.stringify(m.doing.key?.w ?? m.doing.key?.like ?? '')} v${m.doing.v?.toFixed(1)} ${short(r.acts)}`);
    }
    return r;
  },
};
const w = build(land, { strict: false, minds }), { own, sub } = w.bench, T = own.things.read;
embers(w, land);
const foods = Object.keys(land.truth.kinds).filter((k) => land.truth.kinds[k].eat?.kcal && land.known.kinds[k]),
  tell = () => {
    const N = {}, G = {};
    for (const o of T.all()) if (foods.includes(o.kind)) (o.at.twig !== undefined ? G : N)[o.kind] = Math.round(((o.at.twig !== undefined ? G : N)[o.kind] ?? 0) + o.n);
    console.log(hm(own.time.read.now()), '있는 것', JSON.stringify(N), '달린 것', JSON.stringify(G), '허기', own.bodies.read.all().map((b) => Math.round(b.g.hunger) + (b.alive ? '' : '숨짐')).join(' '));
  };
tell();
const c = process.cpuUsage().user;
for (let h = 0; h < +hours; h += 12) { w.run(Math.min(12, +hours - h) * 3600); tell(); }
console.log('CPU', ((process.cpuUsage().user - c) / 1e6).toFixed(1), JSON.stringify(why), JSON.stringify(Object.fromEntries(Object.entries(sub.outside()).map(([k, v]) => [k, Math.round(v * 10) / 10]))));
