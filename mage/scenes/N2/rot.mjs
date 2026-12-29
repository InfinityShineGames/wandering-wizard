// 썩은 마가 앓게 하는 줄 모르는 사람이 먹고 앓는다. 무엇을 탓하나. node scenes/N2/rot.mjs [시간] [앎 파일]
// 옷 입고 썩은 마 / 벗고 썩은 마 / 벗고 성한 마 / 썩은 마를 두 번. 시간마다 앓음과, 썩은 마 · 성한 마 · 옷의 앎
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man, grip, gulp, rest } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { looked } from '../../engine/2-mind/trust.js';
const { known: K, truth: B } = load('brook'),
  H = +(process.argv[2] ?? 5),
  FILE = process.argv[3] ?? new URL('../../engine/test/lived.json', import.meta.url),
  NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름'];
const run = (name, { rot = 0, clad = [], twice = 0, start = 9, blank = 1 }) => {
  const lived = JSON.parse(fs.readFileSync(FILE));
  /* 썩은 마를 먹어 본 줄을 뺀다. 먹어 본 적 없는 모습이 된다 */ const bad = lived.look.flatMap((l, i) => (l.like === '마' && (l.smell?.foul ?? 0) > 0 ? [i] : []));
  if (blank) lived.body = lived.body.filter((r) => !(r.do === 'gulp' && bad.includes(r.b)));
  /* 쥔 것을 보고 나서 먹는다. 마음은 4분에 한 번 돌아본다 */ const eat = (n) => [grip([0.6, 0, 1], '마', n), rest(300), gulp({ hand: 0, like: '마' }, n)],
    w = home([man(1, [0, 0, 1], { clad, body: { hunger: 60, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0 }, force: 1 })], [{ kind: '마', n: 4, at: { p: [0.6, 0, 1] } }], {
      ground: ground(), start: start * 3600,
      force: { 1: [twice ? [...eat(1), { ...rest(4 * 3600) }, ...eat(1), rest(1e7)] : [...eat(2), rest(1e7)]] },
      more: { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름' }, known: { lived } },
    });
  if (rot) w.own.things.do.turn(w.T.all().find((o) => o.kind === '마').k, { rot });
  console.log(`== ${name}`);
  let at = -1;
  const show = (m) => Object.entries(m.know).filter(([k, v]) => /^(l )?(e|c) /.test(k) && Math.abs(v.sick ?? 0) > 0.05).map(([k, v]) => `${k}:${v.sick}`).join(' ');
  for (let s = 0; s < H * 3600; s += 300) {
    w.run(300);
    const m = w.mind(1), q = looked.get(m), b = w.own.bodies.read.of(w.k(1));
    if (q && q.t !== at && 'sick' in q.now) {
      at = q.t;
      console.log(`  돌아봄 ${((q.t - start * 3600) / 3600).toFixed(2)}시 앓음 ${q.was.sick} → ${q.now.sick}${q.jolt ? ' 놀람' : ''}`);
      for (const c of q.L.filter((c) => /^(l )?(e|c|p) /.test(c.key))) console.log(`     ${c.key} ×${c.x.toFixed(2)} 믿던 것 ${(c.b?.sick ?? 0).toFixed?.(1)} 겪은 ${c.n?.sick ?? '물려'} → ${q.know.find(([k, g]) => k === c.key && g === 'sick')?.[2]?.toFixed(1)}`);
    }
    if ((s + 300) % 3600 === 0) console.log(`  ${(s + 300) / 3600}시간 앓음(몸) ${b.sick.toFixed(0)} 추위 ${b.g.cold.toFixed(0)} | ${show(m) || '-'}`);
  }
};
const only = process.argv[4];
for (const [n, o] of Object.entries({
  '옷 입고 썩은 마': { rot: 0.9, clad: [{ kind: '옷' }] },
  '벗고 썩은 마': { rot: 0.9 },
  '벗고 성한 마': {},
  '옷 입고 성한 마': { clad: [{ kind: '옷' }] },
  '옷 입고 썩은 마 두 번': { rot: 0.9, clad: [{ kind: '옷' }], twice: 1 },
  '벗고 썩은 마 두 번': { rot: 0.9, twice: 1 },
})) if (!only || n === only) run(n, o);
