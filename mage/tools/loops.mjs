// 헛돎 찾기: 사람마다 10분 안에 새로 고른 횟수를 세어, 같은 일을 거듭 고른 때를 보인다. node tools/loops.mjs <땅> <시간> [많다고 볼 횟수] [비|맑음] [시작 시각]
// <땅>은 하루까지만 처음부터 산다. 그보다 뒤는 마을의 저장을 연다: 'sky-1-30' 은 마지막 저장, 'sky-1-30@7200' 은 그때(분)부터
import { pick } from './village.mjs';
import { build } from '../engine/3-run/build.js';
const [land = 'brook', hours = 24, many = 12, sky, from] = process.argv.slice(2);
const { land: L0, ...save } = await pick(land),
  L = sky || from ? structuredClone({ known: L0.known, truth: L0.truth }) : L0;
if (sky) L.truth.sky = { ...L.truth.sky, start: sky, rain: { ...L.truth.sky.rain, start: 0, stop: 0, mm: [{ of: 1, from: 12, to: 12 }] } };
if (from) L.truth.start = +from * 3600;
const w = build(L, save),
  { minds, own } = w.bench,
  T = own.time.read,
  hm = (t) => `${Math.floor(t / 86400) + 1}일 ${String(Math.floor(t / 3600) % 24).padStart(2, 0)}:${String(Math.floor(t / 60) % 60).padStart(2, 0)}`,
  W = new Map();
let all = 0,
  sum = 0;
for (const [k, h] of minds) {
  const j = h.judge;
  h.judge = () => {
    const r = j(),
      m = h.save();
    all++;
    if (r.keep) return r;
    sum++;
    const key = `${k} ${Math.floor(m.t / 600)}`,
      o = W.get(key) ?? W.set(key, { k, me: m.me, t: Math.floor(m.t / 600) * 600, n: 0, by: {} }).get(key);
    o.n++;
    o.by[m.doing?.what ?? '?'] = (o.by[m.doing?.what ?? '?'] ?? 0) + 1;
    return r;
  };
}
const c0 = process.cpuUsage();
w.run(hours * 3600);
const c = process.cpuUsage(c0);
console.log(`${land} ${hours}시간 · 한 분에 ${((c.user + c.system) / 1000 / (hours * 60)).toFixed(1)}ms · 따져 봄 ${all} · 새로 고름 ${sum} · 사람 ${minds.size}`);
for (const o of [...W.values()].filter((o) => o.n >= many).sort((a, b) => b.n - a.n).slice(0, 25)) console.log(hm(o.t), L.known.faces[o.me]?.name ?? o.me, o.n + '번', JSON.stringify(o.by));
