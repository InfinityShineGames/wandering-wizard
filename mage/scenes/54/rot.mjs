// 썩은 마 셋(1.5m)과 성한 마 셋(4m). 무엇을 먹고, 무엇을 탓하나
import { yard } from './pairs.mjs';
if (process.argv[2] !== '탓') for (const [name, near, far] of [['가까운 것 성함', 0, 0], ['가까운 것 썩음', 0.9, 0], ['모두 썩음', 0.9, 0.9]]) {
  const w = yard({ body: { hunger: 85 }, more: [...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] }, s: { rot: near } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-1, 0, -3 - i * 0.3] }, s: { rot: far } }))] });
  w.run(60);
  const m0 = w.mind(1), seen = JSON.stringify((m0.more ?? []).concat(m0.look ?? []).filter((x) => x && JSON.stringify(x).includes('foul')).slice(0, 1));
  const out = [];
  let n = 0;
  for (let h = 0; h < 10; h++) {
    w.run(3600 - (h ? 0 : 60));
    const m = w.mind(1), D = w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마' && d.n > 0);
    out.push(`${h + 1}시 먹음 ${D.length - n} 고픔 ${Math.round(m.self.g.hunger)} 앓음 ${Math.round(m.self.sick)}`);
    n = D.length;
    if (!m.self) break;
  }
  const L = w.T.all().filter((o) => o.kind === '마' && o.at.p);
  console.log(`# ${name}\n코에 닿은 모습 ${seen}\n${out.join(' | ')}\n남은 마 ${L.map((o) => (o.s.rot ?? 0).toFixed(2) + ' x' + o.n.toFixed(2)).join(' ')} | 고친 앎 ${JSON.stringify(Object.fromEntries(Object.entries(w.mind(1).know).filter(([k]) => /^[el] /.test(k))))}`);
}
// 앓아서 못 먹는 것인가, 탓해서 안 먹는 것인가: 세 시간 뒤 마의 앎을 통째로 태어날 때로 되돌린 짝, 썩은 것 없이 앓기만 하는 짝
for (const how of ['그대로', '앎을 되돌림', '성한 마만 있고 앓기만 함']) {
  const ill = how[0] === '성', w = yard({ body: { hunger: ill ? 88 : 85 }, more: [...(ill ? [] : [0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] }, s: { rot: 0.9 } }))), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-1, 0, -3 - i * 0.3] } }))] });
  if (ill) w.own.bodies.do.ail(w.k(1), 100);
  else w.run(3 * 3600);
  const m = w.mind(1), n = () => w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마' && d.n > 0).reduce((s, d) => s + d.n, 0), a = ill ? 0 : n();
  if (how[0] === '앎') { m.know = Object.fromEntries(Object.entries(m.know).filter(([k]) => k !== 'e 0' && k !== 'l 0')); m.meals = []; m.kv++; }
  w.run(2 * 3600);
  console.log(how, '| 두 시간에 먹은 마', +(n() - a).toFixed(2), '고픔', Math.round(w.mind(1).self.g.hunger), '앓음', Math.round(w.mind(1).self.sick));
}
