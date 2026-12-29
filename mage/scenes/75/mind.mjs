// 검토 75(대원칙) 초점 1 · 2의 짝: 까닭 하나만 뒤집는다. node scenes/75/mind.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard, K, L as LOOK } from '../tmp/kit.mjs';
const T0 = Date.now(),
  r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n,
  say = (...a) => console.log(' ', ...a),
  now = (w) => w.own.time.read.now(),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  acts = (w, n = 8) => { const L = []; for (const d of w.did(1)) { const s = (d.do === 'join' || d.do === 'part' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : d.act.to?.worn ? ':입기' : '') + (d.no ? '!' : ''); if (/^go/.test(s)) continue; L.at(-1)?.[0] === s ? L.at(-1)[1]++ : L.push([s, 1]); } return L.slice(0, n).map(([s, c]) => s + (c > 1 ? '×' + c : '')).join(' '); },
  ate = (w, like) => r(w.did(1).filter((d) => d.do === 'gulp' && d.n > 0 && (d.act.what.in ?? d.act.what.like) === like).reduce((s, d) => s + d.n, 0), 2),
  watch = (o, sec, step, f) => { const w = yard({ ...o, H: 0 }), L = []; o.go?.(w); for (let t = 0; t < sec; t += step) { if (Date.now() - T0 > 100000) throw new Error('때가 다 됨(100초)'); w.run(step); L.push(f(w)); } return [w, L]; },
  base = { food: [], x: 30, n: 0 };
const P = {
  굶음: ['배고픔 60, 마 열둘이 5m 안. 마에 대한 앎만: 물려받은 그대로(-27.5) · 하루에서 14:40에 된 것(-11.59, 나중 몫은 그대로) · 그 나중 몫도 뺀 것. 짐작: 가운데 사람만 마를 안 먹는다', () => {
    for (const [nm, k] of [['그대로', {}], ['14:40의 앎', { 'e 0': { hunger: -11.59, thirst: -8.37, heat: -2.02, cold: 1.56 } }], ['나중 몫을 뺌', { 'e 0': { hunger: -11.59, thirst: -8.37 }, 'l e 0': { hunger: 0, thirst: 0 } }]]) {
      const [w] = watch({ food: ['마'], n: 12, x: 5, h: 10, who: { clad: [{ kind: '옷' }], body: { hunger: 60, thirst: 5, sleepy: 5 } }, go: (w) => { const m = w.mind(1); Object.assign(m.know, structuredClone(k)); m.kv++; } }, 7200, 600, () => 0);
      say(nm, '| 두 시간에 먹은 마', ate(w, '마'), '물', ate(w, '개울물'), '| 배고픔', r(B(w).g.hunger), '|', acts(w));
    }
  }],
  낯선물: ['목마름 60, 개울이 3m. 앎만: 그대로 · 물을 마셔도 목마름이 안 준다고 앎(모든 물의 줄에서 목마름을 0으로). 짐작: 뒤의 사람은 목말라서는 안 마신다', () => {
    const water = LOOK.flatMap((q, i) => (q.like === '개울물' ? [i] : []));
    for (const flip of [0, 1]) {
      const [w] = watch({ ...base, x: 3, h: 10, who: { clad: [{ kind: '옷' }], body: { thirst: 60, hunger: 5, sleepy: 5 } }, mut: (l) => { if (flip) for (const q of l.body) if (q.do === 'gulp' && water.includes(q.b)) for (const s of ['l', 'late']) if (q[s]) q[s] = q[s].filter((x) => x.what !== 'thirst'); } }, 1800, 300, () => 0);
      say(flip ? '안 풀린다고 앎' : '그대로', '| 삼십 분에 마신 물', ate(w, '개울물'), '| 목마름', r(B(w).g.thirst), '|', acts(w, 5));
    }
  }],
  맨몸: ['맨몸, 2m 옆에 옷 한 벌. 공기만 2 · 14 · 24 · 34도, 바람 0.5. 짐작: 추울수록 입고, 34도면 안 입는다', () => {
    for (const T of [2, 14, 24, 34]) {
      const [w, L] = watch({ ...base, h: 10, sky: { air: { day: T, night: T }, wind: 0.5, cover: 0.5, rain: 0 }, more: [{ kind: '옷', at: { p: [1.5, 0, 0.5] } }], who: { body: { thirst: 5, hunger: 5, sleepy: 5 } } }, 3600, 60, (w) => (w.T.worn(w.k(1)).length ? 1 : 0));
      say('공기', T + '도 | 처음 입은 분', L.indexOf(1) < 0 ? '안 입음' : L.indexOf(1) + 1, '입고 있던 몫', r(L.reduce((a, b) => a + b, 0) / L.length, 2), '| 추위', r(B(w).g.cold), '더위', r(B(w).g.heat ?? 0), '|', acts(w, 6));
    }
  }],
  안데는불: ['추위 45, 공기 2도, 밤 아홉 시. 2m 옆에 타는 나뭇가지 셋. 앎만: 그대로 · 불이 다치게도 앓게도 안 하던 세상(불붙은 모습의 모든 줄에서 다침 · 앓음 · 죽음을 뺌). 짐작: 뒤의 사람은 불에 더 바싹 간다', () => {
    for (const flip of [0, 1]) {
      const at = (w) => { const p = w.at(1); return Math.min(...[0, 1, 2].map((i) => Math.hypot(p[0] - 2.6, p[2] + 1.5 - 0.02 * i))); },
        [w, L] = watch({ ...base, h: 21, sky: { air: { day: 2, night: 2 }, wind: 0.5, cover: 0.5, rain: 0 }, more: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [2.6, 0.1 * i, -1.5 + 0.02 * i] } })), who: { clad: [{ kind: '옷' }], body: { cold: 45, sleepy: 5, hunger: 5, thirst: 5 } }, mut: (l) => { if (flip) for (const q of l.body) if (LOOK[q.b]?.lit) { delete q.dead; for (const s of ['l', 'late', 'turn']) if (q[s]) q[s] = q[s].filter((x) => !['hurt', 'sick'].includes(x.what)); } }, init: (w) => { for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: now(w) }); } }, 1800, 20, at);
      say(flip ? '안 데는 세상을 겪음' : '그대로', '| 가장 가까이', r(Math.min(...L), 2), '가운데', r([...L].sort((a, b) => a - b)[L.length >> 1], 2), '| 상처', JSON.stringify(B(w).wounds), '추위', r(B(w).g.cold), '|', acts(w, 6));
    }
  }],
  졸림: ['낮 한 시와 밤 열 시, 침대 곁, 졸림 5 · 80. 짐작: 밤 열 시에 졸림 5인 이도 눕는다(72와 같다)', () => {
    for (const h of [13, 22]) for (const s of [5, 80]) {
      const [w, L] = watch({ ...base, h, who: { clad: [{ kind: '옷' }], body: { sleepy: s, hunger: 5, thirst: 5, tired: 5 } } }, 3600, 60, (w) => [w.pose(1), B(w).asleep ? 1 : 0]);
      say(h + '시 졸림', s, '| 누운 몫', r(L.filter((x) => x[0] === 'lie').length / L.length, 2), '잔 몫', r(L.filter((x) => x[1]).length / L.length, 2), '| 까닭', w.mind(1).doing?.what, '|', acts(w, 4));
    }
  }],
  무거운마: ['5m 떨어진 데의 마 스물, 배고픔 60. 마의 무게만 1 · 4 · 10 · 30배(빽빽함). 짐작: 무거울수록 한 번에 덜 쥔다', () => {
    for (const k of [1, 4, 10, 30]) {
      const [w, L] = watch({ ...base, h: 8, more: Array.from({ length: 20 }, (_, i) => ({ kind: '마', at: { p: [4 + (i % 5) * 0.3, 0, -3 + Math.floor(i / 5) * 0.3] } })), mats: (m) => { m[K.kinds.마.mat].dens *= k; }, who: { clad: [{ kind: '옷' }], body: { hunger: 60, thirst: 5, sleepy: 5 } } }, 1800, 5, (w) => w.T.held(w.k(1)).reduce((s, x) => s + (x.kind === '마' ? x.n : 0), 0));
      say(k + '배', '| 한 번에 쥔 가장 많은 수', Math.max(...L), '| 먹은 마', ate(w, '마'), '|', acts(w, 6));
    }
  }],
  몰래: ['배고픔 60, 새벽 두 시. 마 열둘을 12m 밖에 둔 줄 안다. 아무도 못 보는 사이 다 치웠다 · 그대로. 짐작: 가서 볼 때까지 하는 일이 같다', () => {
    const out = [0, 1].map((gone) => {
      const w = yard({ ...base, H: 0, h: 2, more: Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: [12 + (i % 4) * 0.35, 0, -6 + Math.floor(i / 4) * 0.3] } })), who: { clad: [{ kind: '옷' }], body: { hunger: 60, thirst: 5, sleepy: 5 } } });
      if (gone) for (const o of w.T.all().filter((o) => o.kind === '마')) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [-60, 0, -60], q: [0, 0, 0, 1] }]], 0, '검토');
      w.run(1200); return w;
    }), S = out.map((w) => w.did(1).map((d) => JSON.stringify([d.act, d.sec]))), i = S[0].findIndex((s, j) => s !== S[1][j]);
    out.forEach((w, g) => say(g ? '치움' : '그대로', '|', acts(w, 8), '| 먹은 마', ate(w, '마')));
    say('갈라지는 데: 몸짓', i, '번째 | 거기서 마까지', r(Math.hypot(...[0, 2].map((a) => (out[1].did(1)[Math.max(0, i - 1)]?.at?.[a] ?? 0) - [12.5, 0, -5.7][a])), 1) + 'm');
  }],
};
const only = process.argv.slice(2);
for (const [n, [guess, f]] of Object.entries(P)) {
  if (only.length && !only.some((q) => n.includes(q))) continue;
  /* 자리를 얻은 뒤로 90초를 넘기면 남은 것은 다음에 */ if (Date.now() - T0 > 90000) { console.log('# ' + n + ' 못 돌림(때가 다 됨)'); continue; }
  console.log(`# ${n}\n  ${guess}`);
  try { f(); } catch (e) { console.log('  못 돌림:', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
