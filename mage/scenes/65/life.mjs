// 검토 65. 불이 없는 마당의 한 사람을 그때까지 살리고(tools/why.mjs 와 같은 마당), 그때의 마음과 세계를 값으로 본다. 엔진은 읽기만 한다
// node scenes/65/life.mjs 깔림     나뭇가지에 누운 4분 동안 무엇을 탓할 거리로 셌나
import { yard, K } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
import { looked } from '../../engine/2-mind/trust.js';
import { COOKED } from '../../engine/test/lives.js';
const N = 12,
  TOP = { first: Array.from({ length: 2 + N }, (_, i) => (i < 2 ? null : { s: COOKED })) };
export const start = (o = {}) => yard({ n: N, top: TOP, H: 0, h: 6, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], ...o });
const hm = (t) => new Date(t * 1000).toISOString().slice(11, 19);
if (process.argv[2] === '깔림') {
  const w = start(),
    me = w.k(1),
    M = w.bench.minds.get(me),
    now = w.own.time.read.now;
  while (now() < 7 * 3600 + 24 * 60) {
    const was = looked.get(M.save());
    w.run(2);
    const m = M.save(),
      o = looked.get(m);
    if (now() < 6 * 3600 + 53 * 60 || !o || o === was) continue;
    const p = w.T.at(me, now()).p;
    console.log(hm(now()), w.T.pose(me), '몸의 자리', p.map((v) => +v.toFixed(3)).join(' '), '배김', o.was.sore?.toFixed(1), '→', o.now.sore?.toFixed(1), '| 깔린 것으로 센 것', o.L.filter((c) => /^u /.test(c.key)).map((c) => c.key + ' ' + c.x.toFixed(3)).join(', ') || '없음', '| 곁', o.L.filter((c) => /^n /.test(c.key)).map((c) => c.key).join(', '));
  }
  for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) console.log('나뭇가지 바닥', w.T.at(o.k, now()).p.map((v) => +v.toFixed(3)).join(' '), '제 높이', w.T.form(o.k).hi[1].toFixed(3), JSON.stringify(o.shape ?? 0).slice(0, 80));
  console.log('디딤나무', w.T.form(w.T.all().find((o) => o.kind === '디딤나무').k).hi);
}
// node scenes/65/life.mjs 자세 [시간]    자세마다 정말 있은 분과, 배울 때 그 자세로 있었다고 센 분
if (process.argv[2] === '자세') {
  const w = start(),
    me = w.k(1),
    M = w.bench.minds.get(me),
    now = w.own.time.read.now,
    end = now() + 3600 * Number(process.argv[3] ?? 3),
    T = {},
    C = {},
    /* 돌아볼 때마다 [정말 누워 있은 초, 누웠다고 센 초] */ bad = [];
  let mine = {},
    seen = 0,
    off = 0;
  while (now() < end) {
    const was = looked.get(M.save()),
      p = w.T.pose(me);
    w.run(1);
    T[p] = (T[p] ?? 0) + 1;
    mine[p] = (mine[p] ?? 0) + 1;
    const o = looked.get(M.save());
    if (!o || o === was) continue;
    const c = {};
    for (const q of o.L) if (q.key.startsWith('p ')) c[q.key.split(' ')[1]] = (c[q.key.split(' ')[1]] ?? 0) + q.x * 3600;
    for (const k in c) C[k] = (C[k] ?? 0) + c[k];
    seen += o.t - o.from;
    const d = Math.abs((mine.lie ?? 0) - (c.lie ?? 0));
    off += Math.min(d, o.t - o.from);
    if (d > 60) bad.push(`${hm(o.from)}~${hm(o.t)} 누운 ${mine.lie ?? 0}초를 ${Math.round(c.lie ?? 0)}초로`);
    mine = {};
  }
  const min = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Math.round(v / 60)]));
  console.log('정말 있은 분', min(T), '· 배울 때 센 분(돌아본 데까지)', min(C));
  console.log(`돌아본 ${Math.round(seen / 60)}분 가운데 누움을 잘못 센 분 ${Math.round(off / 60)} · 1분 넘게 어긋난 때 ${bad.length}번`);
  console.log(bad.slice(0, 14).join('\n'));
}
