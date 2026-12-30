// 좁은 길에서 마주 온 둘. 폭 × 보임/가림 × 걷기/뛰기, 무거운 이, 앉은 이 곁. 더 다친 쪽의 상처와 둘 다 지나간 때를 잰다
// 둘 다 이 길을 다녀 본 사람이다(벽이 어디 있는지 안다)
// node scenes/J17/lane.mjs [고르기: 길|무거운|앉|뜀|가림] · ROOT=<다른 mage 폴더>/ 이면 그 엔진으로
import { fileURLToPath } from 'node:url';
const E = (process.env.ROOT ?? fileURLToPath(new URL('../../', import.meta.url))) + 'engine/',
  { home } = await import(E + 'test/home.js'),
  { man, pose, rest } = await import(E + 'test/kit.js'),
  { door, side } = await import(E + 'test/live.js'),
  { load } = await import(E + '0-land/load.js'),
  { known: K, truth: B } = load('brook');
const fs = await import('node:fs'),
  RAW = JSON.parse(fs.readFileSync(E + 'test/lived.json')),
  NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
  go = (path, pace) => ({ act: { do: 'go', path, pace } });
// width 길의 폭(m) · hid 가렸나: 둘 다 벽 너머 옆에서 온다 · run 저쪽이 이 빠르기로 곧장 온다(0이면 저도 스스로 간다) · load 저쪽이 이만큼 더 무겁다(kg) · sit 저쪽이 길 가운데 앉아 있다 · A B 성미
export const lane = ({ width = 0.7, hid = 0, run = 0, load = 0, sit = 0, A = 0.5, B: b = 0.5, sec = 60, show, off = 0 } = {}) => {
  const h = width / 2,
    L = hid ? 0.5 : 3,
    /* 벽의 반 두께 */ T = 0.08,
    walls = hid ? [...door(0.4, h), ...door(-0.4, h)] : [...door(L - T, h), ...door(T - L, h), ...side(h + T, -L, L), ...side(-h - T, -L, L)],
    first = [...walls, { kind: '마', n: 1, at: { p: [0, 0, 6] } }, { kind: '마', n: 1, at: { p: [0.3, 0, 6] } }, { kind: '양동이', at: { p: [0, 0, -6] } }],
    n = first.length - 1;
  first.push({ kind: '개울물', n: 6, at: { in: n } });
  const body = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 },
    nat = (x) => ({ 부지런: 0.5, 겁: 0.5, 창의력: 0, 성미: x }),
    a = [0, 0, -5],
    c = sit ? [0, 0, 0] : [off, 0, 5],
    /* 가린 길: 먼저 문 너머를 보아 두고 옆으로 갔다가 거기서 스스로 온다 */ turn = (s) => [go([[0, 0, s * 5], [s * 2.5, 0, s * 1.3]], 0.3), rest(2)],
    force = {};
  if (hid) force[1] = [turn(-1)];
  if (sit) force[2] = [[pose('sit', undefined, [1, 0]), rest(600)]];
  else if (run) force[2] = [[...(hid ? turn(1) : []), go(hid ? [[2.5, 0, 1.3], [0, 0, 1.0], [0, 0, -7]] : [c, [0, 0, 3], [0, 0, -7]], run), rest(600)]];
  else if (hid) force[2] = [turn(1)];
  const w = home([man(1, a, { roams: ['가', '길', '나'], dir: [0, 1], nature: nat(A), body: { ...body, hunger: 70 } }), { ...man(2, c, { roams: ['가', '길', '나'], dir: [0, -1], nature: nat(b), body: { ...body, thirst: 70 } }), ...(load ? { kg: 63 + load } : {}) }], first, {
      start: 10 * 3600,
      sky: { air: { day: 24, night: 24 } },
      force,
      more: { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌' }, known: { lived: RAW, places: { 가: { p: [0, 0, -5], r: 1.5 }, 길: { p: [0, 0, 0], r: 0.1 }, 나: { p: [0, 0, 5], r: 1.5 } } } },
    });
  const hurt = (i) => Object.values(w.own.bodies.read.of(w.k(i)).wounds).reduce((s, x) => s + x, 0),
    past = [0, 0];
  let hits = 0,
    was = 0;
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    const [p, q] = [w.at(1), w.at(2)];
    if (!past[0] && p[2] > (sit ? 0.6 : L + 0.3)) past[0] = s;
    if (!past[1] && (sit || q[2] < -L - 0.3)) past[1] = s;
    const x = hurt(1) + hurt(2);
    if (x > was + 0.01) hits++;
    was = x;
    if (show) console.log(s, [1, 2].map((i) => [w.at(i)[0].toFixed(2), w.at(i)[2].toFixed(2), w.pose(i), w.mind(i).doing?.what, (w.mind(i).doing?.acts ?? []).map((o) => o.act.do + (o.act.pace?.toFixed(1) ?? '')).join('/'), 'soon ' + w.mind(i).movers.map((m) => m.soon).join(), 'x' + hurt(i).toFixed(1)].join(' ')).join(' | '));
    if (past[0] && past[1] && s > 25) break;
  }
  return { 상처: [hurt(1), hurt(2)].map((x) => Math.round(x * 10) / 10), 부딪힘: hits, 지남: past };
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv[2],
    S = [];
  for (const width of [0.7, 0.9, 1.4])
    for (const [A, B] of [[0.5, 0.5], [0.2, 0.8], [0.9, 0.9]]) {
      S.push([`길 ${width} 보임 걷기 성미 ${A} ${B}`, { width, A, B }], [`길 ${width} 가림 걷기 성미 ${A} ${B}`, { width, A, B, hid: 1 }]);
      if (A === 0.5) S.push([`길 ${width} 보임 뜀`, { width, run: 1 }], [`길 ${width} 가림 뜀`, { width, run: 1, hid: 1 }], [`길 ${width} 무거운 이 +30kg`, { width, load: 30 }], [`길 ${width} 앉은 이`, { width, sit: 1 }]);
    }
  let worst = 0, late = 0, n = 0;
  for (const [name, o] of S) {
    if (only && !name.includes(only)) continue;
    const r = lane(o);
    n++;
    worst += Math.max(...r.상처);
    late += r.지남.includes(0) ? 1 : 0;
    console.log(name.padEnd(28), JSON.stringify(r));
  }
  console.log(`모두 ${n} · 더 다친 쪽 평균 ${(worst / n).toFixed(1)} · 못 지나간 것 ${late}`);
  process.exit();
}
